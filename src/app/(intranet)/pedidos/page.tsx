
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Search,
  Plus,
  ShoppingBag,
  Users,
  FileText,
  Download,
  Eye,
  X,
  Trash2,
  UserPlus,
  CreditCard,
  Package,
  RefreshCw,
  CheckCircle2,
  Clock3,
  ChevronDown,
  Receipt,
} from "lucide-react";
import { jsPDF } from "jspdf";
import { createClient } from "../../../lib/subpbase/client";

const supabase = createClient();

const LOGO_URL =
  "https://ortopedicos.co/wp-content/uploads/2026/04/Branding-Ortopedicos-y-Salud-1-e1776884500476.webp";

const COMPANY = {
  name: "ORTOPÉDICOS Y SALUD SAS",
  nit: "901.633.467-0",
  address: "Calle 72A # 62-14 Locales 4 y 5, Bogotá",
  phone: "300 812 3278",
  email: "ortopedicosysalud@gmail.com",
  website: "ortopedicos.co",
};

type Patient = {
  id: string;
  full_name: string;
  phone: string | null;
  city: string | null;
  document_number: string | null;
  address: string | null;
  email: string | null;
};

type OrderItem = {
  id?: string;
  item_type: string;
  product_name: string;
  description: string;
  sku: string;
  quantity: number;
  unit: string;
  unit_price: number;
  discount: number;
  line_total?: number;
  notes: string;
};

type Payment = {
  id?: string;
  amount: number;
  payment_method: string;
  payment_date: string;
  reference: string;
  notes: string;
};

type Order = {
  id: string;
  order_number: number;
  customer_id: string;
  status: string;
  payment_status: string;
  order_date: string;
  delivery_date: string | null;
  responsible: string | null;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  shipping: number;
  total: number;
  notes: string | null;
  patients?: Patient;
  order_items?: OrderItem[];
  order_payments?: Payment[];
};

const STATUS_OPTIONS = [
  "Pendiente",
  "En proceso",
  "Listo",
  "Entregado",
  "Cancelado",
];

const RESPONSIBLES = ["Paola", "Sthepanie", "Carlos", "Emily"];

const money = (value: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const today = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
};

const emptyItem = (): OrderItem => ({
  item_type: "Producto",
  product_name: "",
  description: "",
  sku: "",
  quantity: 1,
  unit: "Unidad",
  unit_price: 0,
  discount: 0,
  notes: "",
});

const emptyPayment = (paymentDate = ""): Payment => ({
  amount: 0,
  payment_method: "Transferencia",
  payment_date: paymentDate,
  reference: "",
  notes: "",
});

function paymentStatus(total: number, paid: number) {
  if (paid <= 0) return "Pendiente";
  if (paid >= total) return "Pagado";
  return "Abonado";
}

function formatDate(value?: string | null) {
  if (!value) return "Sin fecha";
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString(
    "es-CO",
    { day: "2-digit", month: "short", year: "numeric" }
  );
}

async function imageToDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { mode: "cors" });
    if (!response.ok) return null;
    const blob = await response.blob();

    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export default function PedidosPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [showForm, setShowForm] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [notice, setNotice] = useState("");

  const [currentDate, setCurrentDate] = useState("");

  const [customerMode, setCustomerMode] = useState<"existing" | "new">(
    "existing"
  );
  const [customerId, setCustomerId] = useState("");
  const [newCustomer, setNewCustomer] = useState({
    full_name: "",
    phone: "",
    document_number: "",
    email: "",
    city: "",
    address: "",
  });

  const [status, setStatus] = useState("Pendiente");
  const [responsible, setResponsible] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [shipping, setShipping] = useState(0);
  const [tax, setTax] = useState(0);
  const [items, setItems] = useState<OrderItem[]>([emptyItem()]);
  const [payments, setPayments] = useState<Payment[]>([]);

  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [newPayment, setNewPayment] = useState<Payment>(emptyPayment());
  const [addingPayment, setAddingPayment] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);

    const [patientsResult, ordersResult] = await Promise.all([
      supabase
        .from("patients")
        .select("id, full_name, phone, city, document_number, address, email")
        .order("full_name"),
      supabase
        .from("orders")
        .select(`
          *,
          patients (
            id, full_name, phone, city, document_number, address, email
          ),
          order_items (*),
          order_payments (*)
        `)
        .order("created_at", { ascending: false }),
    ]);

    if (patientsResult.error) {
      console.error("Error cargando clientes:", patientsResult.error);
    } else {
      setPatients((patientsResult.data || []) as Patient[]);
    }

    if (ordersResult.error) {
      console.error("Error cargando pedidos:", ordersResult.error);
      setNotice("No fue posible cargar los pedidos.");
    } else {
      setOrders((ordersResult.data || []) as Order[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const date = today();
    setCurrentDate(date);
    setNewPayment(emptyPayment(date));
  }, []);

  const resetForm = () => {
    setCustomerMode("existing");
    setCustomerId("");
    setNewCustomer({
      full_name: "",
      phone: "",
      document_number: "",
      email: "",
      city: "",
      address: "",
    });
    setStatus("Pendiente");
    setResponsible("");
    setDeliveryDate("");
    setNotes("");
    setShipping(0);
    setTax(0);
    setItems([emptyItem()]);
    setPayments([]);
    setShowPaymentForm(false);
    setShowForm(false);
  };

  const calculations = useMemo(() => {
    const subtotal = items.reduce(
      (sum, item) =>
        sum + Math.max(0, Number(item.quantity) * Number(item.unit_price)),
      0
    );

    const discount = items.reduce(
      (sum, item) => sum + Math.max(0, Number(item.discount) || 0),
      0
    );

    const total = Math.max(
      0,
      subtotal - discount + Number(tax || 0) + Number(shipping || 0)
    );

    const paid = payments.reduce(
      (sum, payment) => sum + Number(payment.amount || 0),
      0
    );

    return {
      subtotal,
      discount,
      total,
      paid,
      balance: Math.max(0, total - paid),
    };
  }, [items, tax, shipping, payments]);

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();

    return orders.filter((order) => {
      const customer = order.patients;
      const matchesSearch =
        !term ||
        String(order.order_number).includes(term) ||
        customer?.full_name?.toLowerCase().includes(term) ||
        customer?.phone?.toLowerCase().includes(term) ||
        customer?.document_number?.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "Todos" || order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const stats = useMemo(() => {
    const active = orders.filter(
      (order) => !["Entregado", "Cancelado"].includes(order.status)
    );

    const totalSales = orders
      .filter((order) => order.status !== "Cancelado")
      .reduce((sum, order) => sum + Number(order.total || 0), 0);

    const pending = orders.filter(
      (order) =>
        order.payment_status !== "Pagado" && order.status !== "Cancelado"
    );

    return {
      total: orders.length,
      active: active.length,
      sales: totalSales,
      pending: pending.length,
    };
  }, [orders]);

  const updateItem = (
    index: number,
    field: keyof OrderItem,
    value: string | number
  ) => {
    setItems((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const addItem = () => setItems((current) => [...current, emptyItem()]);

  const removeItem = (index: number) => {
    setItems((current) =>
      current.length === 1
        ? [emptyItem()]
        : current.filter((_, i) => i !== index)
    );
  };

  const addPaymentToDraft = () => {
    if (Number(newPayment.amount) <= 0) {
      setNotice("Ingresa un valor de abono mayor a cero.");
      return;
    }

    if (Number(newPayment.amount) > calculations.balance) {
      setNotice("El abono no puede superar el saldo pendiente.");
      return;
    }

    setPayments((current) => [...current, { ...newPayment }]);
    setNewPayment(emptyPayment(currentDate || today()));
    setShowPaymentForm(false);
    setNotice("");
  };

  const createOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice("");

    if (customerMode === "existing" && !customerId) {
      setNotice("Selecciona un cliente.");
      return;
    }

    if (
      customerMode === "new" &&
      (!newCustomer.full_name.trim() || !newCustomer.phone.trim())
    ) {
      setNotice("El nombre y el teléfono del cliente son obligatorios.");
      return;
    }

    const validItems = items.filter((item) => item.product_name.trim());

    if (!validItems.length) {
      setNotice("Agrega al menos un producto o servicio al pedido.");
      return;
    }

    if (
      validItems.some(
        (item) =>
          Number(item.quantity) <= 0 ||
          Number(item.unit_price) < 0 ||
          Number(item.discount) < 0 ||
          Number(item.discount) >
            Number(item.quantity) * Number(item.unit_price)
      )
    ) {
      setNotice("Revisa las cantidades, precios y descuentos de los artículos.");
      return;
    }

    if (calculations.paid > calculations.total) {
      setNotice("Los abonos no pueden superar el total del pedido.");
      return;
    }

    setSaving(true);

    try {
      let finalCustomerId = customerId;

      if (customerMode === "new") {
        const { data: customer, error: customerError } = await supabase
          .from("patients")
          .insert({
            full_name: newCustomer.full_name.trim(),
            phone: newCustomer.phone.trim(),
            document_number: newCustomer.document_number.trim() || null,
            email: newCustomer.email.trim() || null,
            city: newCustomer.city.trim() || null,
            address: newCustomer.address.trim() || null,
          })
          .select("id")
          .single();

        if (customerError) throw customerError;
        finalCustomerId = customer.id;
      }

      const orderPayload = {
        customer_id: finalCustomerId,
        status,
        payment_status: paymentStatus(
          calculations.total,
          calculations.paid
        ),
        delivery_date: deliveryDate || null,
        responsible: responsible || null,
        subtotal: calculations.subtotal,
        discount_total: calculations.discount,
        tax_total: Number(tax || 0),
        shipping: Number(shipping || 0),
        total: calculations.total,
        notes: notes.trim() || null,
      };

      const { data: createdOrder, error: orderError } = await supabase
        .from("orders")
        .insert(orderPayload)
        .select("*")
        .single();

      if (orderError) throw orderError;

      const itemPayload = validItems.map((item) => ({
        order_id: createdOrder.id,
        item_type: item.item_type,
        product_name: item.product_name.trim(),
        description: item.description.trim() || null,
        sku: item.sku.trim() || null,
        quantity: Number(item.quantity),
        unit: item.unit || "Unidad",
        unit_price: Number(item.unit_price),
        discount: Number(item.discount || 0),
        notes: item.notes.trim() || null,
      }));

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(itemPayload);

      if (itemsError) {
        await supabase.from("orders").delete().eq("id", createdOrder.id);
        throw itemsError;
      }

      if (payments.length) {
        const paymentPayload = payments.map((payment) => ({
          order_id: createdOrder.id,
          amount: Number(payment.amount),
          payment_method: payment.payment_method,
          payment_date: payment.payment_date
            ? `${payment.payment_date}T12:00:00`
            : new Date().toISOString(),
          reference: payment.reference.trim() || null,
          notes: payment.notes.trim() || null,
        }));

        const { error: paymentsError } = await supabase
          .from("order_payments")
          .insert(paymentPayload);

        if (paymentsError) {
          setNotice(
            "El pedido se creó, pero hubo un problema guardando los abonos. Revisa el pedido antes de continuar."
          );
          await loadData();
          setSaving(false);
          return;
        }
      }

      resetForm();
      await loadData();
      setNotice(`¡Pedido #${createdOrder.order_number} creado correctamente!`);
    } catch (error: any) {
      console.error("Error creando pedido:", error);
      setNotice(error?.message || "Ocurrió un error al crear el pedido.");
    } finally {
      setSaving(false);
    }
  };


const changeOrderStatus = async (order: Order, newStatus: string) => {
  setNotice("");

  try {
    // 1. Actualizar el estado del pedido comercial
    const { error: statusError } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", order.id);

    if (statusError) {
      console.error("Error actualizando pedido:", statusError);
      setNotice(`No fue posible actualizar el pedido: ${statusError.message}`);
      return;
    }

    // 2. Si el pedido queda Listo, crear su despacho si no existe
    if (newStatus === "Listo") {
      const { error: shipmentError } = await supabase
        .from("shipments")
        .upsert(
          {
            order_id: order.id,
            status: "Pendiente",
            shipping_address: order.patients?.address || null,
            city: order.patients?.city || null,
            responsible: order.responsible || null,
          },
          {
            onConflict: "order_id",
            ignoreDuplicates: true,
          }
        );

      if (shipmentError) {
        console.error("Error creando despacho:", shipmentError);

        await loadData();

        setSelectedOrder((current) =>
          current?.id === order.id
            ? { ...current, status: newStatus }
            : current
        );

        setNotice(
          `El pedido se actualizó a Listo, pero no se pudo crear el despacho: ${shipmentError.message}`
        );
        return;
      }
    }

    // 3. Actualizar la información en pantalla
    await loadData();

    setSelectedOrder((current) =>
      current?.id === order.id
        ? { ...current, status: newStatus }
        : current
    );

    setNotice(
      newStatus === "Listo"
        ? "¡Pedido actualizado! Su despacho ya está registrado o se creó correctamente."
        : "Estado del pedido actualizado correctamente."
    );
  } catch (error) {
    console.error("Error inesperado:", error);
    setNotice("Ocurrió un error inesperado al actualizar el pedido.");
  }
};


  const registerPayment = async () => {
    if (!selectedOrder || Number(newPayment.amount) <= 0) {
      setNotice("Ingresa un valor de abono válido.");
      return;
    }

    const alreadyPaid = (selectedOrder.order_payments || []).reduce(
      (sum, payment) => sum + Number(payment.amount),
      0
    );

    const balance = Math.max(0, Number(selectedOrder.total) - alreadyPaid);

    if (Number(newPayment.amount) > balance) {
      setNotice("El abono supera el saldo pendiente.");
      return;
    }

    setAddingPayment(true);

    const { error: paymentError } = await supabase
      .from("order_payments")
      .insert({
        order_id: selectedOrder.id,
        amount: Number(newPayment.amount),
        payment_method: newPayment.payment_method,
        payment_date: newPayment.payment_date
          ? `${newPayment.payment_date}T12:00:00`
          : new Date().toISOString(),
        reference: newPayment.reference.trim() || null,
        notes: newPayment.notes.trim() || null,
      });

    if (paymentError) {
      setNotice(paymentError.message);
      setAddingPayment(false);
      return;
    }

    const newPaid = alreadyPaid + Number(newPayment.amount);

    const newPaymentStatus = paymentStatus(
      Number(selectedOrder.total),
      newPaid
    );

    const { error: updateError } = await supabase
      .from("orders")
      .update({ payment_status: newPaymentStatus })
      .eq("id", selectedOrder.id);

    if (updateError) {
      setNotice("El abono se guardó, pero no se pudo actualizar su estado.");
    }

    setNewPayment(emptyPayment(currentDate || today()));
    setAddingPayment(false);
    setShowPaymentForm(false);

    await loadData();

    const { data: refreshed } = await supabase
      .from("orders")
      .select(`
        *,
        patients (
          id, full_name, phone, city, document_number, address, email
        ),
        order_items (*),
        order_payments (*)
      `)
      .eq("id", selectedOrder.id)
      .single();

    if (refreshed) setSelectedOrder(refreshed as Order);

    setNotice(
      updateError
        ? "El abono se guardó, pero no se pudo actualizar su estado."
        : "Abono registrado correctamente."
    );
  };

  const downloadPDF = async (order: Order) => {
    const doc = new jsPDF();
    const customer = order.patients;
    const orderItems = order.order_items || [];
    const orderPayments = order.order_payments || [];

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    let y = 18;

    const logo = await imageToDataUrl(LOGO_URL);

    if (logo) {
      try {
        doc.addImage(logo, "WEBP", margin, y, 35, 19);
      } catch {
        // Si el formato del logo no es compatible, se continúa sin imagen.
      }
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(23, 53, 74);
    doc.text(COMPANY.name, pageWidth - margin, y + 5, {
      align: "right",
    });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(90, 100, 110);
    doc.text(`NIT: ${COMPANY.nit}`, pageWidth - margin, y + 10, {
      align: "right",
    });
    doc.text(COMPANY.address, pageWidth - margin, y + 14, {
      align: "right",
    });
    doc.text(
      `${COMPANY.phone} · ${COMPANY.email}`,
      pageWidth - margin,
      y + 18,
      { align: "right" }
    );

    y += 29;
    doc.setDrawColor(210, 220, 230);
    doc.line(margin, y, pageWidth - margin, y);

    y += 11;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.setTextColor(22, 143, 218);
    doc.text(`PEDIDO #${order.order_number}`, margin, y);

    doc.setFontSize(9);
    doc.setTextColor(70, 80, 90);
    doc.setFont("helvetica", "normal");
    doc.text(`Fecha: ${formatDate(order.order_date)}`, pageWidth - margin, y, {
      align: "right",
    });

    y += 9;
    doc.setFillColor(245, 248, 252);
    doc.roundedRect(margin, y - 5, pageWidth - margin * 2, 31, 2, 2, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(23, 53, 74);
    doc.text("INFORMACIÓN DEL CLIENTE", margin + 5, y + 2);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(65, 75, 85);
    doc.text(
      `Nombre: ${customer?.full_name || "No disponible"}`,
      margin + 5,
      y + 9
    );
    doc.text(
      `Teléfono: ${customer?.phone || "No registrado"}`,
      margin + 5,
      y + 15
    );
    doc.text(
      `Documento: ${customer?.document_number || "No registrado"}`,
      pageWidth / 2,
      y + 9
    );
    doc.text(
      `Correo: ${customer?.email || "No registrado"}`,
      pageWidth / 2,
      y + 15
    );
    doc.text(
      `Ciudad: ${customer?.city || "No registrada"}`,
      margin + 5,
      y + 22
    );

    y += 39;

    const ensureSpace = (height: number) => {
      if (y + height > pageHeight - 20) {
        doc.addPage();
        y = 20;
      }
    };

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(23, 53, 74);
    doc.text("DETALLE DEL PEDIDO", margin, y);
    y += 7;

    const columns = [
      { x: margin, width: 65 },
      { x: 82, width: 27 },
      { x: 111, width: 35 },
      { x: 148, width: 22 },
      { x: 172, width: 23 },
    ];

    const drawTableHeader = () => {
      doc.setFillColor(23, 53, 74);
      doc.rect(margin, y - 4, pageWidth - margin * 2, 9, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(255, 255, 255);
      doc.text("DESCRIPCIÓN", columns[0].x + 2, y + 2);
      doc.text("CANT.", columns[1].x + 2, y + 2);
      doc.text("VALOR UNIT.", columns[2].x + 2, y + 2);
      doc.text("DESC.", columns[3].x + 2, y + 2);
      doc.text("TOTAL", columns[4].x + 2, y + 2);
      y += 10;
    };

    drawTableHeader();

    orderItems.forEach((item, index) => {
      const description = `${item.product_name}${
        item.description ? ` - ${item.description}` : ""
      }`;

      const lines = doc.splitTextToSize(description, 61);
      const rowHeight = Math.max(9, lines.length * 4 + 3);

      ensureSpace(rowHeight + 4);
      if (y === 20) drawTableHeader();

      if (index % 2 === 0) {
        doc.setFillColor(247, 249, 252);
        doc.rect(margin, y - 4, pageWidth - margin * 2, rowHeight, "F");
      }

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(45, 55, 65);
      doc.text(lines, columns[0].x + 2, y);
      doc.text(`${item.quantity} ${item.unit || ""}`, columns[1].x + 2, y);
      doc.text(money(Number(item.unit_price)), columns[2].x + 2, y);
      doc.text(money(Number(item.discount || 0)), columns[3].x + 2, y);
      doc.text(money(Number(item.line_total || 0)), columns[4].x + 2, y);

      y += rowHeight;
    });

    y += 7;
    ensureSpace(55);

    const totalsX = pageWidth - margin - 75;
    const totalsValueX = pageWidth - margin;

    const totalRows = [
      ["Subtotal", money(Number(order.subtotal))],
      ["Descuentos", `-${money(Number(order.discount_total))}`],
      ["Impuestos", money(Number(order.tax_total))],
      ["Envío", money(Number(order.shipping))],
      ["TOTAL", money(Number(order.total))],
    ];

    totalRows.forEach(([label, value], index) => {
      doc.setFont("helvetica", index === 4 ? "bold" : "normal");
      doc.setFontSize(index === 4 ? 11 : 8);
      doc.setTextColor(
        index === 4 ? 22 : 65,
        index === 4 ? 143 : 75,
        index === 4 ? 218 : 85
      );
      doc.text(label, totalsX, y);
      doc.text(value, totalsValueX, y, { align: "right" });
      y += index === 4 ? 9 : 6;
    });

    y += 3;
    ensureSpace(30);

    const paid = orderPayments.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0
    );

    const balance = Math.max(0, Number(order.total) - paid);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(23, 53, 74);
    doc.text("INFORMACIÓN DE PAGO", margin, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(65, 75, 85);
    doc.text(`Total abonado: ${money(paid)}`, margin, y);
    doc.text(`Saldo pendiente: ${money(balance)}`, margin + 65, y);
    y += 8;

    if (orderPayments.length) {
      orderPayments.forEach((payment) => {
        ensureSpace(7);
        doc.text(
          `• ${formatDate(payment.payment_date)} · ${payment.payment_method} · ${money(Number(payment.amount))}`,
          margin + 2,
          y
        );
        y += 5;
      });
    } else {
      doc.text("No se han registrado abonos.", margin + 2, y);
      y += 5;
    }

    y += 5;
    ensureSpace(35);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(23, 53, 74);
    doc.text("DATOS DEL PEDIDO", margin, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(65, 75, 85);
    doc.text(`Estado: ${order.status}`, margin, y);
    doc.text(`Estado de pago: ${order.payment_status}`, margin + 65, y);
    y += 6;
    doc.text(`Responsable: ${order.responsible || "No asignado"}`, margin, y);
    doc.text(
      `Fecha de entrega: ${formatDate(order.delivery_date)}`,
      margin + 65,
      y
    );

    if (order.notes) {
      y += 9;
      ensureSpace(25);
      doc.setFont("helvetica", "bold");
      doc.text("OBSERVACIONES", margin, y);
      y += 5;
      doc.setFont("helvetica", "normal");
      const noteLines = doc.splitTextToSize(
        order.notes,
        pageWidth - margin * 2
      );
      doc.text(noteLines, margin, y);
      y += noteLines.length * 4;
    }

    const pageCount = doc.getNumberOfPages();

    for (let page = 1; page <= pageCount; page++) {
      doc.setPage(page);
      doc.setDrawColor(220, 225, 230);
      doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
      doc.setFontSize(7);
      doc.setTextColor(130, 140, 150);
      doc.text(
        `${COMPANY.website} · ${COMPANY.phone}`,
        margin,
        pageHeight - 8
      );
      doc.text(
        `Página ${page} de ${pageCount}`,
        pageWidth - margin,
        pageHeight - 8,
        { align: "right" }
      );
    }

    doc.save(`PEDIDO-${order.order_number}.pdf`);
  };

  const openOrder = async (order: Order) => {
    const { data, error } = await supabase
      .from("orders")
      .select(`
        *,
        patients (
          id, full_name, phone, city, document_number, address, email
        ),
        order_items (*),
        order_payments (*)
      `)
      .eq("id", order.id)
      .single();

    if (error) {
      setNotice("No se pudo cargar el detalle del pedido.");
      return;
    }

    setSelectedOrder(data as Order);
  };

  return (
    <div className="min-h-screen bg-[#F5FAFD] p-4 md:p-7">
      <div className="mx-auto max-w-[1500px] space-y-6">

        {/* Encabezado */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#3FB9FE]">
              <ShoppingBag size={16} />
              Gestión comercial
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-[#17354A]">
              Pedidos
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Administra ventas, productos, servicios y pedidos personalizados.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={loadData}
              className="flex items-center gap-2 rounded-xl border border-[#DCE8EF] bg-white px-4 py-3 text-sm font-semibold text-[#17354A] transition hover:border-[#3FB9FE] hover:bg-[#E8F7FF]"
            >
              <RefreshCw size={16} />
              Actualizar
            </button>

            <button
              onClick={() => {
                setNotice("");
                setShowForm(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-[#3FB9FE] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#3FB9FE]/20 transition hover:bg-[#1179BA]"
            >
              <Plus size={18} />
              Crear pedido
            </button>
          </div>
        </div>

        {/* Notificaciones */}
        {notice && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-[#B9E2F5] bg-[#E8F7FF] px-4 py-3 text-sm text-[#17354A]">
            <span>{notice}</span>
            <button onClick={() => setNotice("")} className="text-[#3FB9FE]">
              <X size={17} />
            </button>
          </div>
        )}

        {/* Estadísticas */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Pedidos registrados"
            value={stats.total}
            subtitle="Todos los pedidos"
            icon={<ShoppingBag size={21} />}
            color="blue"
          />
          <StatCard
            title="Pedidos activos"
            value={stats.active}
            subtitle="En gestión o pendientes"
            icon={<Clock3 size={21} />}
            color="sky"
          />
          <StatCard
            title="Valor de pedidos"
            value={money(stats.sales)}
            subtitle="Excluye pedidos cancelados"
            icon={<Receipt size={21} />}
            color="green"
          />
          <StatCard
            title="Pagos pendientes"
            value={stats.pending}
            subtitle="Pedidos con saldo por cobrar"
            icon={<CreditCard size={21} />}
            color="amber"
          />
        </div>

        {/* Listado */}
        <section className="overflow-hidden rounded-2xl border border-[#E1EBF1] bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-[#EAF0F4] p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-bold text-[#17354A]">Listado de pedidos</h2>
              <p className="mt-1 text-xs text-slate-400">
                Consulta y administra los pedidos registrados.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar pedido o cliente..."
                  className="w-full rounded-xl border border-[#DCE8EF] bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#3FB9FE] focus:ring-2 focus:ring-[#3FB9FE]/10 sm:w-72"
                />
              </div>

              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="w-full appearance-none rounded-xl border border-[#DCE8EF] bg-white py-2.5 pl-3 pr-9 text-sm text-slate-600 outline-none focus:border-[#3FB9FE] sm:w-44"
                >
                  <option value="Todos">Todos los estados</option>
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-400">
              <RefreshCw size={19} className="animate-spin" />
              Cargando pedidos...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8F7FF] text-[#3FB9FE]">
                <ShoppingBag size={29} />
              </div>
              <h3 className="font-semibold text-[#17354A]">
                {search || statusFilter !== "Todos"
                  ? "No encontramos pedidos"
                  : "Todavía no hay pedidos"}
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-400">
                {search || statusFilter !== "Todos"
                  ? "Prueba con otro término de búsqueda o cambia el filtro."
                  : "Cuando registres un pedido, aparecerá aquí."}
              </p>
              {!search && statusFilter === "Todos" && (
                <button
                  onClick={() => setShowForm(true)}
                  className="mt-5 flex items-center gap-2 rounded-xl bg-[#3FB9FE] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1179BA]"
                >
                  <Plus size={16} />
                  Crear primer pedido
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F5FAFD] text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Pedido</th>
                      <th className="px-5 py-4 font-semibold">Cliente</th>
                      <th className="px-5 py-4 font-semibold">Fecha</th>
                      <th className="px-5 py-4 font-semibold">Entrega</th>
                      <th className="px-5 py-4 font-semibold">Total</th>
                      <th className="px-5 py-4 font-semibold">Estado</th>
                      <th className="px-5 py-4 font-semibold">Pago</th>
                      <th className="px-5 py-4 text-right font-semibold">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAF0F4]">
                    {filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="transition hover:bg-[#F8FCFE]"
                      >
                        <td className="px-5 py-4">
                          <span className="font-bold text-[#3FB9FE]">
                            #{order.order_number}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-[#17354A]">
                            {order.patients?.full_name || "Cliente no disponible"}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {order.patients?.phone || "Sin teléfono"}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-slate-500">
                          {formatDate(order.order_date)}
                        </td>
                        <td className="px-5 py-4 text-slate-500">
                          {formatDate(order.delivery_date)}
                        </td>
                        <td className="px-5 py-4 font-semibold text-[#17354A]">
                          {money(order.total)}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="px-5 py-4">
                          <PaymentBadge status={order.payment_status} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => openOrder(order)}
                              title="Ver detalle"
                              className="rounded-lg p-2 text-[#3FB9FE] transition hover:bg-[#E8F7FF]"
                            >
                              <Eye size={17} />
                            </button>
                            <button
                              onClick={() => downloadPDF(order)}
                              title="Descargar PDF"
                              className="rounded-lg p-2 text-[#69A132] transition hover:bg-[#E7F6EE]"
                            >
                              <Download size={17} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 p-4 md:hidden">
                {filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-xl border border-[#E1EBF1] bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-[#3FB9FE]">
                          Pedido #{order.order_number}
                        </p>
                        <p className="mt-1 font-semibold text-[#17354A]">
                          {order.patients?.full_name || "Cliente no disponible"}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {order.patients?.phone || "Sin teléfono"}
                        </p>
                      </div>
                      <StatusBadge status={order.status} />
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-slate-400">Fecha</p>
                        <p className="mt-1 font-medium text-slate-600">
                          {formatDate(order.order_date)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Entrega</p>
                        <p className="mt-1 font-medium text-slate-600">
                          {formatDate(order.delivery_date)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Total</p>
                        <p className="mt-1 font-bold text-[#17354A]">
                          {money(order.total)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Pago</p>
                        <div className="mt-1">
                          <PaymentBadge status={order.payment_status} />
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 flex gap-2 border-t border-[#EAF0F4] pt-3">
                      <button
                        onClick={() => openOrder(order)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#E8F7FF] py-2 text-xs font-semibold text-[#3FB9FE]"
                      >
                        <Eye size={15} /> Ver detalle
                      </button>
                      <button
                        onClick={() => downloadPDF(order)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#E7F6EE] py-2 text-xs font-semibold text-[#568A27]"
                      >
                        <Download size={15} /> PDF
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="border-t border-[#EAF0F4] px-5 py-3 text-xs text-slate-400">
            Mostrando {filteredOrders.length} de {orders.length} pedidos
          </div>
        </section>
      </div>

      {/* Modal: crear pedido */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#17354A]/50 p-3 backdrop-blur-sm md:p-6">
          <div className="my-auto w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E1EBF1] bg-[#F8FCFE] px-5 py-4 md:px-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#3FB9FE]">
                  Gestión comercial
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#17354A]">
                  Crear nuevo pedido
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Registra cualquier producto, servicio o artículo personalizado.
                </p>
              </div>
              <button
                onClick={resetForm}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-[#E8F7FF] hover:text-[#3FB9FE]"
              >
                <X size={21} />
              </button>
            </div>

            <form
              onSubmit={createOrder}
              className="max-h-[78vh] space-y-6 overflow-y-auto p-5 md:p-7"
            >
              {/* Cliente */}
              <section>
                <SectionHeading
                  icon={<Users size={18} />}
                  title="Información del cliente"
                  description="Selecciona un cliente registrado o crea uno nuevo."
                />

                <div className="mb-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomerMode("existing")}
                    className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      customerMode === "existing"
                        ? "bg-[#3FB9FE] text-white shadow-sm"
                        : "bg-[#F0F7FB] text-[#527084] hover:bg-[#E8F7FF]"
                    }`}
                  >
                    <Users size={16} />
                    Cliente existente
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomerMode("new")}
                    className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      customerMode === "new"
                        ? "bg-[#3FB9FE] text-white shadow-sm"
                        : "bg-[#F0F7FB] text-[#527084] hover:bg-[#E8F7FF]"
                    }`}
                  >
                    <UserPlus size={16} />
                    Registrar nuevo cliente
                  </button>
                </div>

                {customerMode === "existing" ? (
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#17354A]">
                      Seleccionar cliente *
                    </label>
                    <select
                      required
                      value={customerId}
                      onChange={(event) => setCustomerId(event.target.value)}
                      className="input-style"
                    >
                      <option value="">Selecciona un cliente...</option>
                      {patients.map((patient) => (
                        <option key={patient.id} value={patient.id}>
                          {patient.full_name} · {patient.phone || "Sin teléfono"}
                        </option>
                      ))}
                    </select>
                    {patients.length === 0 && (
                      <p className="mt-2 text-xs text-amber-600">
                        Aún no hay clientes registrados. Puedes crear uno desde aquí.
                      </p>
                    )}
                    {customerId && (
                      <div className="mt-3 rounded-xl border border-[#DCEEF8] bg-[#F3FAFE] p-3 text-sm text-[#355A70]">
                        {(() => {
                          const patient = patients.find((p) => p.id === customerId);
                          return patient ? (
                            <div className="grid gap-1 sm:grid-cols-2">
                              <p><strong>Teléfono:</strong> {patient.phone || "—"}</p>
                              <p><strong>Documento:</strong> {patient.document_number || "—"}</p>
                              <p><strong>Correo:</strong> {patient.email || "—"}</p>
                              <p><strong>Ciudad:</strong> {patient.city || "—"}</p>
                            </div>
                          ) : null;
                        })()}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid gap-4 rounded-xl border border-[#E1EBF1] bg-[#F8FCFE] p-4 sm:grid-cols-2">
                    <Field label="Nombre completo *">
                      <input
                        required
                        value={newCustomer.full_name}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, full_name: e.target.value })
                        }
                        placeholder="Nombre del cliente"
                        className="input-style"
                      />
                    </Field>
                    <Field label="Teléfono *">
                      <input
                        required
                        value={newCustomer.phone}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, phone: e.target.value })
                        }
                        placeholder="Número de contacto"
                        className="input-style"
                      />
                    </Field>
                    <Field label="Documento">
                      <input
                        value={newCustomer.document_number}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, document_number: e.target.value })
                        }
                        placeholder="Cédula o NIT"
                        className="input-style"
                      />
                    </Field>
                    <Field label="Correo electrónico">
                      <input
                        type="email"
                        value={newCustomer.email}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, email: e.target.value })
                        }
                        placeholder="correo@ejemplo.com"
                        className="input-style"
                      />
                    </Field>
                    <Field label="Ciudad">
                      <input
                        value={newCustomer.city}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, city: e.target.value })
                        }
                        placeholder="Ciudad"
                        className="input-style"
                      />
                    </Field>
                    <Field label="Dirección">
                      <input
                        value={newCustomer.address}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, address: e.target.value })
                        }
                        placeholder="Dirección"
                        className="input-style"
                      />
                    </Field>
                  </div>
                )}
              </section>

              <div className="h-px bg-[#EAF0F4]" />

              {/* Datos del pedido */}
              <section>
                <SectionHeading
                  icon={<FileText size={18} />}
                  title="Datos del pedido"
                  description="Define el estado, responsable y fecha de entrega."
                />
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Estado">
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="input-style"
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Responsable">
                    <select
                      value={responsible}
                      onChange={(e) => setResponsible(e.target.value)}
                      className="input-style"
                    >
                      <option value="">Sin asignar</option>
                      {RESPONSIBLES.map((person) => (
                        <option key={person}>{person}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Fecha de entrega">
                    <input
                      type="date"
                      min={currentDate || undefined}
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                      className="input-style"
                    />
                  </Field>
                </div>
              </section>

              <div className="h-px bg-[#EAF0F4]" />

              {/* Artículos */}
              <section>
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <SectionHeading
                    icon={<Package size={18} />}
                    title="Productos y servicios"
                    description="Agrega uno o varios artículos al pedido."
                  />
                  <button
                    type="button"
                    onClick={addItem}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#E8F7FF] px-4 py-2.5 text-xs font-bold text-[#3FB9FE] transition hover:bg-[#D9F0FC]"
                  >
                    <Plus size={15} />
                    Agregar artículo
                  </button>
                </div>

                <div className="space-y-4">
                  {items.map((item, index) => (
                    <div
                      key={index}
                      className="rounded-xl border border-[#E1EBF1] bg-white p-4"
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <span className="text-sm font-bold text-[#3FB9FE]">
                          Artículo {index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="rounded-lg p-2 text-rose-400 transition hover:bg-rose-50"
                          title="Eliminar artículo"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <Field label="Tipo">
                          <select
                            value={item.item_type}
                            onChange={(e) =>
                              updateItem(index, "item_type", e.target.value)
                            }
                            className="input-style"
                          >
                            <option>Producto</option>
                            <option>Servicio</option>
                            <option>Personalizado</option>
                            <option>Otro</option>
                          </select>
                        </Field>
                        <div className="sm:col-span-1 lg:col-span-2">
                          <Field label="Nombre del artículo *">
                            <input
                              required
                              value={item.product_name}
                              onChange={(e) =>
                                updateItem(index, "product_name", e.target.value)
                              }
                              placeholder="Producto o servicio"
                              className="input-style"
                            />
                          </Field>
                        </div>
                        <Field label="Referencia / SKU">
                          <input
                            value={item.sku}
                            onChange={(e) =>
                              updateItem(index, "sku", e.target.value)
                            }
                            placeholder="Opcional"
                            className="input-style"
                          />
                        </Field>
                        <div className="sm:col-span-2 lg:col-span-4">
                          <Field label="Descripción">
                            <input
                              value={item.description}
                              onChange={(e) =>
                                updateItem(index, "description", e.target.value)
                              }
                              placeholder="Detalles o características del artículo"
                              className="input-style"
                            />
                          </Field>
                        </div>
                        <Field label="Cantidad">
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={item.quantity}
                            onChange={(e) =>
                              updateItem(index, "quantity", Number(e.target.value))
                            }
                            className="input-style"
                          />
                        </Field>
                        <Field label="Unidad">
                          <select
                            value={item.unit}
                            onChange={(e) =>
                              updateItem(index, "unit", e.target.value)
                            }
                            className="input-style"
                          >
                            <option>Unidad</option>
                            <option>Par</option>
                            <option>Juego</option>
                            <option>Servicio</option>
                            <option>Hora</option>
                            <option>Día</option>
                            <option>Metro</option>
                            <option>Paquete</option>
                            <option>Otro</option>
                          </select>
                        </Field>
                        <Field label="Precio unitario">
                          <input
                            type="number"
                            min="0"
                            value={item.unit_price}
                            onChange={(e) =>
                              updateItem(index, "unit_price", Number(e.target.value))
                            }
                            className="input-style"
                          />
                        </Field>
                        <Field label="Descuento del artículo">
                          <input
                            type="number"
                            min="0"
                            value={item.discount}
                            onChange={(e) =>
                              updateItem(index, "discount", Number(e.target.value))
                            }
                            className="input-style"
                          />
                        </Field>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EAF0F4] pt-3">
                        <span className="text-xs text-slate-400">
                          Total del artículo
                        </span>
                        <strong className="text-sm text-[#17354A]">
                          {money(
                            Math.max(
                              0,
                              Number(item.quantity) * Number(item.unit_price) -
                                Number(item.discount)
                            )
                          )}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <div className="h-px bg-[#EAF0F4]" />

              {/* Totales */}
              <section>
                <SectionHeading
                  icon={<Receipt size={18} />}
                  title="Resumen de valores"
                  description="Los totales se calculan automáticamente."
                />

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-3 rounded-xl border border-[#EAF0F4] bg-[#F8FCFE] p-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Subtotal</span>
                      <strong className="text-[#17354A]">
                        {money(calculations.subtotal)}
                      </strong>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Descuentos</span>
                      <strong className="text-rose-500">
                        -{money(calculations.discount)}
                      </strong>
                    </div>
                    <Field label="Impuestos">
                      <input
                        type="number"
                        min="0"
                        value={tax}
                        onChange={(e) => setTax(Number(e.target.value))}
                        className="input-style"
                      />
                    </Field>
                    <Field label="Envío">
                      <input
                        type="number"
                        min="0"
                        value={shipping}
                        onChange={(e) => setShipping(Number(e.target.value))}
                        className="input-style"
                      />
                    </Field>
                  </div>

                  <div className="flex flex-col justify-between rounded-xl border border-[#B9E2F5] bg-[#E8F7FF] p-5">
                    <div>
                      <p className="text-sm font-medium text-[#3FB9FE]">
                        Total del pedido
                      </p>
                      <p className="mt-2 text-3xl font-bold text-[#17354A]">
                        {money(calculations.total)}
                      </p>
                    </div>
                    <div className="mt-5 border-t border-[#C8E8F7] pt-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-[#527084]">Abonos</span>
                        <strong className="text-[#17354A]">
                          {money(calculations.paid)}
                        </strong>
                      </div>
                      <div className="mt-2 flex justify-between text-sm">
                        <span className="text-[#527084]">Saldo pendiente</span>
                        <strong className="text-[#17354A]">
                          {money(calculations.balance)}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Abonos iniciales */}
              <section>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <SectionHeading
                    icon={<CreditCard size={18} />}
                    title="Abonos iniciales"
                    description="Puedes registrar uno o varios pagos al crear el pedido."
                  />
                  <button
                    type="button"
                    onClick={() => setShowPaymentForm(!showPaymentForm)}
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-[#E7F6EE] px-3 py-2 text-xs font-bold text-[#568A27] transition hover:bg-[#D9EFDF]"
                  >
                    <Plus size={14} />
                    Añadir abono
                  </button>
                </div>

                {showPaymentForm && (
                  <div className="mb-3 grid gap-3 rounded-xl border border-[#D6EBD9] bg-[#F5FBF5] p-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Field label="Valor del abono">
                      <input
                        type="number"
                        min="1"
                        value={newPayment.amount || ""}
                        onChange={(e) =>
                          setNewPayment({
                            ...newPayment,
                            amount: Number(e.target.value),
                          })
                        }
                        className="input-style"
                      />
                    </Field>
                    <Field label="Método de pago">
                      <select
                        value={newPayment.payment_method}
                        onChange={(e) =>
                          setNewPayment({
                            ...newPayment,
                            payment_method: e.target.value,
                          })
                        }
                        className="input-style"
                      >
                        <option>Transferencia</option>
                        <option>Efectivo</option>
                        <option>Nequi</option>
                        <option>Daviplata</option>
                        <option>Tarjeta</option>
                        <option>Consignación</option>
                        <option>Otro</option>
                      </select>
                    </Field>
                    <Field label="Fecha del pago">
                      <input
                        type="date"
                        value={newPayment.payment_date}
                        onChange={(e) =>
                          setNewPayment({
                            ...newPayment,
                            payment_date: e.target.value,
                          })
                        }
                        className="input-style"
                      />
                    </Field>
                    <Field label="Referencia">
                      <input
                        value={newPayment.reference}
                        onChange={(e) =>
                          setNewPayment({
                            ...newPayment,
                            reference: e.target.value,
                          })
                        }
                        placeholder="Opcional"
                        className="input-style"
                      />
                    </Field>
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={addPaymentToDraft}
                        className="w-full rounded-xl bg-[#69A132] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#568A27]"
                      >
                        Guardar abono
                      </button>
                    </div>
                  </div>
                )}

                {payments.length > 0 && (
                  <div className="space-y-2">
                    {payments.map((payment, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between rounded-lg border border-[#DCEEDF] bg-[#F5FBF5] px-4 py-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-[#355A35]">
                            {payment.payment_method}
                          </p>
                          <p className="text-xs text-slate-400">
                            {formatDate(payment.payment_date)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <strong className="text-[#568A27]">
                            {money(payment.amount)}
                          </strong>
                          <button
                            type="button"
                            onClick={() =>
                              setPayments((current) =>
                                current.filter((_, i) => i !== index)
                              )
                            }
                            className="text-rose-400"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Observaciones */}
              <section>
                <SectionHeading
                  icon={<FileText size={18} />}
                  title="Observaciones"
                  description="Información adicional para el pedido."
                />
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Escribe aquí las indicaciones, condiciones o detalles adicionales..."
                  className="input-style w-full resize-y"
                />
              </section>

              {notice && (
                <div className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                  {notice}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-[#EAF0F4] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className="rounded-xl border border-[#DCE8EF] px-5 py-3 text-sm font-semibold text-slate-500 transition hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#3FB9FE] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#3FB9FE]/20 transition hover:bg-[#1179BA] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={17} />
                      Crear pedido
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: detalle del pedido */}
      {selectedOrder && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-[#17354A]/50 p-3 backdrop-blur-sm md:p-6">
          <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E1EBF1] bg-[#F8FCFE] p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#3FB9FE]">
                  Detalle del pedido
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#17354A]">
                  Pedido #{selectedOrder.order_number}
                </h2>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-[#E8F7FF] hover:text-[#3FB9FE]"
              >
                <X size={21} />
              </button>
            </div>

            <div className="max-h-[75vh] space-y-5 overflow-y-auto p-5 md:p-6">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#DCEEF8] bg-[#F3FAFE] p-4">
                  <p className="text-xs font-semibold uppercase text-[#3FB9FE]">
                    Cliente
                  </p>
                  <p className="mt-2 font-bold text-[#17354A]">
                    {selectedOrder.patients?.full_name || "No disponible"}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {selectedOrder.patients?.phone || "Sin teléfono"}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {selectedOrder.patients?.email || ""}
                  </p>
                </div>
                <div className="rounded-xl border border-[#DCE8EF] bg-[#F8FCFE] p-4">
                  <p className="text-xs font-semibold uppercase text-[#3FB9FE]">
                    Información
                  </p>
                  <p className="mt-2 text-sm text-[#17354A]">
                    <strong>Fecha:</strong> {formatDate(selectedOrder.order_date)}
                  </p>
                  <p className="mt-1 text-sm text-[#17354A]">
                    <strong>Entrega:</strong> {formatDate(selectedOrder.delivery_date)}
                  </p>
                  <p className="mt-1 text-sm text-[#17354A]">
                    <strong>Responsable:</strong> {selectedOrder.responsible || "Sin asignar"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={selectedOrder.status} />
                <PaymentBadge status={selectedOrder.payment_status} />
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-bold text-[#17354A]">Artículos</h3>
                  <span className="text-xs text-slate-400">
                    {selectedOrder.order_items?.length || 0} artículos
                  </span>
                </div>
                <div className="overflow-hidden rounded-xl border border-[#E1EBF1]">
                  {(selectedOrder.order_items || []).map((item, index) => (
                    <div
                      key={item.id || index}
                      className="flex items-start justify-between gap-3 border-b border-[#EAF0F4] p-3 last:border-0"
                    >
                      <div>
                        <p className="font-semibold text-[#17354A]">
                          {item.product_name}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {item.item_type} · {item.quantity} {item.unit}
                        </p>
                        {item.description && (
                          <p className="mt-1 text-xs text-slate-500">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <p className="shrink-0 text-sm font-bold text-[#3FB9FE]">
                        {money(Number(item.line_total || 0))}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#DCEEF8] bg-[#F8FCFE] p-4">
                <h3 className="mb-3 font-bold text-[#17354A]">Resumen de valores</h3>
                <SummaryLine label="Subtotal" value={money(selectedOrder.subtotal)} />
                <SummaryLine
                  label="Descuentos"
                  value={`-${money(selectedOrder.discount_total)}`}
                />
                <SummaryLine label="Impuestos" value={money(selectedOrder.tax_total)} />
                <SummaryLine label="Envío" value={money(selectedOrder.shipping)} />
                <div className="mt-3 flex justify-between border-t border-[#DCE8EF] pt-3 text-base font-bold text-[#3FB9FE]">
                  <span>Total</span>
                  <span>{money(selectedOrder.total)}</span>
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="font-bold text-[#17354A]">Abonos registrados</h3>
                  <button
                    onClick={() => {
                      setNewPayment(emptyPayment(currentDate || today()));
                      setShowPaymentForm(!showPaymentForm);
                    }}
                    className="flex items-center gap-1 rounded-lg bg-[#E7F6EE] px-3 py-2 text-xs font-bold text-[#568A27] transition hover:bg-[#D9EFDF]"
                  >
                    <Plus size={14} />
                    Registrar abono
                  </button>
                </div>

                {showPaymentForm && (
                  <div className="mb-3 grid gap-3 rounded-xl border border-[#D6EBD9] bg-[#F5FBF5] p-4 sm:grid-cols-2">
                    <Field label="Valor">
                      <input
                        type="number"
                        min="1"
                        value={newPayment.amount || ""}
                        onChange={(e) =>
                          setNewPayment({
                            ...newPayment,
                            amount: Number(e.target.value),
                          })
                        }
                        className="input-style"
                      />
                    </Field>
                    <Field label="Método">
                      <select
                        value={newPayment.payment_method}
                        onChange={(e) =>
                          setNewPayment({
                            ...newPayment,
                            payment_method: e.target.value,
                          })
                        }
                        className="input-style"
                      >
                        <option>Transferencia</option>
                        <option>Efectivo</option>
                        <option>Nequi</option>
                        <option>Daviplata</option>
                        <option>Tarjeta</option>
                        <option>Consignación</option>
                        <option>Otro</option>
                      </select>
                    </Field>
                    <Field label="Fecha">
                      <input
                        type="date"
                        value={newPayment.payment_date}
                        onChange={(e) =>
                          setNewPayment({
                            ...newPayment,
                            payment_date: e.target.value,
                          })
                        }
                        className="input-style"
                      />
                    </Field>
                    <Field label="Referencia">
                      <input
                        value={newPayment.reference}
                        onChange={(e) =>
                          setNewPayment({
                            ...newPayment,
                            reference: e.target.value,
                          })
                        }
                        className="input-style"
                      />
                    </Field>
                    <button
                      type="button"
                      onClick={registerPayment}
                      disabled={addingPayment}
                      className="rounded-xl bg-[#69A132] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#568A27] disabled:opacity-60 sm:col-span-2"
                    >
                      {addingPayment ? "Guardando..." : "Guardar abono"}
                    </button>
                  </div>
                )}

                <div className="space-y-2">
                  {(selectedOrder.order_payments || []).length ? (
                    selectedOrder.order_payments?.map((payment, index) => (
                      <div
                        key={payment.id || index}
                        className="flex items-center justify-between rounded-lg border border-[#E1EBF1] px-3 py-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#17354A]">
                            {payment.payment_method}
                          </p>
                          <p className="text-xs text-slate-400">
                            {formatDate(payment.payment_date)}
                            {payment.reference ? ` · ${payment.reference}` : ""}
                          </p>
                        </div>
                        <strong className="text-sm text-[#568A27]">
                          {money(payment.amount)}
                        </strong>
                      </div>
                    ))
                  ) : (
                    <p className="rounded-lg bg-[#F8FCFE] p-3 text-sm text-slate-400">
                      Todavía no hay abonos registrados.
                    </p>
                  )}
                </div>

                {(() => {
                  const paid = (selectedOrder.order_payments || []).reduce(
                    (sum, payment) => sum + Number(payment.amount),
                    0
                  );

                  return (
                    <div className="mt-3 flex justify-between rounded-lg bg-[#E8F7FF] px-4 py-3 text-sm">
                      <span className="font-medium text-[#527084]">
                        Saldo pendiente
                      </span>
                      <strong className="text-[#17354A]">
                        {money(Math.max(0, Number(selectedOrder.total) - paid))}
                      </strong>
                    </div>
                  );
                })()}
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[#17354A]">
                  Actualizar estado del pedido
                </label>
                <select
                  value={selectedOrder.status}
                  onChange={(e) =>
                    changeOrderStatus(selectedOrder, e.target.value)
                  }
                  className="input-style"
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </div>

              {selectedOrder.notes && (
                <div className="rounded-xl bg-[#F8FCFE] p-4">
                  <p className="text-xs font-bold uppercase text-slate-400">
                    Observaciones
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
                    {selectedOrder.notes}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse justify-end gap-2 border-t border-[#E1EBF1] bg-[#F8FCFE] p-4 sm:flex-row">
              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-xl border border-[#DCE8EF] px-5 py-3 text-sm font-semibold text-slate-500 transition hover:bg-white"
              >
                Cerrar
              </button>
              <button
                onClick={() => downloadPDF(selectedOrder)}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#3FB9FE] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1179BA]"
              >
                <Download size={16} />
                Descargar PDF
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .input-style {
          width: 100%;
          border: 1px solid #dce8ef;
          border-radius: 0.75rem;
          background: #ffffff;
          padding: 0.7rem 0.85rem;
          font-size: 0.875rem;
          color: #17354a;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
        }

        .input-style:hover {
          border-color: #b8d9eb;
        }

        .input-style:focus {
          border-color: #3FB9FE;
          box-shadow: 0 0 0 3px rgba(22, 143, 218, 0.12);
        }

        .input-style::placeholder {
          color: #9aabb7;
        }

        .input-style:disabled {
          background: #f4f8fa;
          cursor: not-allowed;
        }

        .input-style option {
          color: #17354a;
          background: #ffffff;
        }
      `}</style>
    </div>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ReactNode;
  color: "blue" | "sky" | "green" | "amber";
}) {
  const colors = {
    blue: "bg-[#E8F7FF] text-[#3FB9FE]",
    sky: "bg-[#E8F7FF] text-[#1179BA]",
    green: "bg-[#E7F6EE] text-[#69A132]",
    amber: "bg-[#FFF5E8] text-[#C58A37]",
  };

  return (
    <div className="rounded-2xl border border-[#E1EBF1] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#17354A]">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
        </div>
        <div className={`rounded-xl p-3 ${colors[color]}`}>{icon}</div>
      </div>
    </div>
  );
}

function SectionHeading({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <div className="rounded-xl bg-[#E8F7FF] p-2.5 text-[#3FB9FE]">
        {icon}
      </div>
      <div>
        <h3 className="font-bold text-[#17354A]">{title}</h3>
        <p className="mt-1 text-xs text-slate-400">{description}</p>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-xs font-semibold text-[#526B7B]">
        {label}
      </span>
      {children}
    </label>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Pendiente: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
    "En proceso": "bg-[#E8F7FF] text-[#1179BA] ring-1 ring-[#CDEBFA]",
    Listo: "bg-[#E7F6EE] text-[#568A27] ring-1 ring-[#D3EBD6]",
    Entregado: "bg-[#E7F6EE] text-[#568A27] ring-1 ring-[#D3EBD6]",
    Cancelado: "bg-rose-50 text-rose-700 ring-1 ring-rose-100",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}

function PaymentBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Pendiente: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
    Abonado: "bg-[#E8F7FF] text-[#1179BA] ring-1 ring-[#CDEBFA]",
    Pagado: "bg-[#E7F6EE] text-[#568A27] ring-1 ring-[#D3EBD6]",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}

function SummaryLine({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex justify-between py-1.5 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-[#17354A]">{value}</span>
    </div>
  );
}
