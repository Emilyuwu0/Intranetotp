
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Truck,
  Package,
  PackageCheck,
  Clock3,
  AlertCircle,
  MapPin,
  CalendarDays,
  User,
  Eye,
  X,
  Save,
  CheckCircle2,
  FileText,
  Hash,
  Phone,
  Building2,
  RotateCw,
} from "lucide-react";

import { createClient } from "../../../lib/subpbase/client";

const supabase = createClient();

const SHIPMENT_STATUSES = [
  "Pendiente",
  "Preparando",
  "Enviado",
  "Entregado",
  "Novedad",
] as const;

type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

type Patient = {
  id: string;
  full_name: string;
  phone: string | null;
  city: string | null;
  address: string | null;
};

type Order = {
  id: string;
  order_number: number;
  customer_id: string;
  status: string;
  order_date: string;
  delivery_date: string | null;
  responsible: string | null;
  total: number;
  notes: string | null;
  patients: Patient | null;
};

type Shipment = {
  id: string;
  order_id: string;
  status: ShipmentStatus;
  carrier: string | null;
  tracking_number: string | null;
  shipping_address: string | null;
  city: string | null;
  dispatch_date: string | null;
  estimated_delivery_date: string | null;
  delivered_at: string | null;
  responsible: string | null;
  notes: string | null;
  created_at: string;
};

type ShipmentView = Shipment & {
  order: Order | null;
};

type ShipmentForm = {
  status: ShipmentStatus;
  carrier: string;
  tracking_number: string;
  shipping_address: string;
  city: string;
  dispatch_date: string;
  estimated_delivery_date: string;
  responsible: string;
  notes: string;
};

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

function formatDate(value?: string | null) {
  if (!value) return "Sin fecha";

  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString(
    "es-CO",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
}

function getStatusStyles(status: string) {
  const styles: Record<string, string> = {
    Pendiente: "bg-amber-50 text-amber-700 border-amber-100",
    Preparando: "bg-[#E8F7FF] text-[#1179BA] border-[#CDEBFA]",
    Enviado: "bg-indigo-50 text-indigo-700 border-indigo-100",
    Entregado: "bg-[#E7F6EE] text-[#568A27] border-[#D3EBD6]",
    Novedad: "bg-rose-50 text-rose-700 border-rose-100",
  };

  return styles[status] || "bg-slate-100 text-slate-600 border-slate-200";
}

function emptyForm(): ShipmentForm {
  return {
    status: "Pendiente",
    carrier: "",
    tracking_number: "",
    shipping_address: "",
    city: "",
    dispatch_date: "",
    estimated_delivery_date: "",
    responsible: "",
    notes: "",
  };
}

function StatCard({
  title,
  value,
  description,
  icon,
  color,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ReactNode;
  color: "blue" | "green" | "amber" | "rose";
}) {
  const styles = {
    blue: "bg-[#E8F7FF] text-[#3FB9FE]",
    green: "bg-[#E7F6EE] text-[#69A132]",
    amber: "bg-[#FFF5E8] text-[#C58A37]",
    rose: "bg-rose-50 text-rose-500",
  };

  return (
    <div className="rounded-2xl border border-[#E1EBF1] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-[#17354A]">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${styles[color]}`}>{icon}</div>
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
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${getStatusStyles(
        status
      )}`}
    >
      {status}
    </span>
  );
}

export default function DespachosPage() {
  const [shipments, setShipments] = useState<ShipmentView[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [notice, setNotice] = useState("");
  const [selectedShipment, setSelectedShipment] =
    useState<ShipmentView | null>(null);
  const [form, setForm] = useState<ShipmentForm>(emptyForm());

  const loadData = useCallback(async () => {
    setLoading(true);
    setNotice("");

    try {
      // 1. Consultar pedidos y sus clientes.
      const { data: ordersData, error: ordersError } = await supabase
        .from("orders")
        .select(`
          id,
          order_number,
          customer_id,
          status,
          order_date,
          delivery_date,
          responsible,
          total,
          notes,
          patients (
            id,
            full_name,
            phone,
            city,
            address
          )
        `)
        .order("order_date", { ascending: false });

      if (ordersError) throw ordersError;

      const orders = (ordersData || []) as unknown as Order[];

      // 2. Consultar los despachos existentes.
      const { data: existingData, error: existingError } = await supabase
        .from("shipments")
        .select("*")
        .order("created_at", { ascending: false });

      if (existingError) throw existingError;

      const existingShipments = (existingData || []) as Shipment[];

      // 3. Identificar pedidos listos que aún no tienen despacho.
      const existingOrderIds = new Set(
        existingShipments.map((shipment) => shipment.order_id)
      );

      const missingShipments = orders
        .filter(
          (order) =>
            order.status === "Listo" && !existingOrderIds.has(order.id)
        )
        .map((order) => ({
          order_id: order.id,
          status: "Pendiente",
          shipping_address: order.patients?.address || null,
          city: order.patients?.city || null,
          responsible: order.responsible || null,
        }));

      // 4. Crear los despachos faltantes.
      // UNIQUE(order_id) + ignoreDuplicates evita duplicados.
      if (missingShipments.length > 0) {
        const { error: insertError } = await supabase
          .from("shipments")
          .upsert(missingShipments, {
            onConflict: "order_id",
            ignoreDuplicates: true,
          });

        if (insertError) throw insertError;
      }

      // 5. Consultar nuevamente para obtener los registros recién creados.
      const { data: refreshedData, error: refreshedError } = await supabase
        .from("shipments")
        .select("*")
        .order("created_at", { ascending: false });

      if (refreshedError) throw refreshedError;

      const refreshedShipments = (refreshedData || []) as Shipment[];

      const ordersMap = new Map(
        orders.map((order) => [order.id, order])
      );

      const combined: ShipmentView[] = refreshedShipments.map(
        (shipment) => ({
          ...shipment,
          order: ordersMap.get(shipment.order_id) || null,
        })
      );

      setShipments(combined);
    } catch (error) {
      console.error("Error cargando despachos:", error);
      setNotice(
        error instanceof Error
          ? error.message
          : "No fue posible cargar los despachos."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredShipments = useMemo(() => {
    const term = search.trim().toLowerCase();

    return shipments.filter((shipment) => {
      const customer = shipment.order?.patients;

      const matchesSearch =
        !term ||
        String(shipment.order?.order_number || "").includes(term) ||
        customer?.full_name?.toLowerCase().includes(term) ||
        customer?.phone?.toLowerCase().includes(term) ||
        shipment.tracking_number?.toLowerCase().includes(term) ||
        shipment.carrier?.toLowerCase().includes(term) ||
        shipment.city?.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "Todos" || shipment.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [shipments, search, statusFilter]);

  const stats = useMemo(
    () => ({
      total: shipments.length,
      pending: shipments.filter((s) => s.status === "Pendiente").length,
      preparing: shipments.filter((s) => s.status === "Preparando").length,
      sent: shipments.filter((s) => s.status === "Enviado").length,
      delivered: shipments.filter((s) => s.status === "Entregado").length,
      issues: shipments.filter((s) => s.status === "Novedad").length,
    }),
    [shipments]
  );

  const openShipment = (shipment: ShipmentView) => {
    setSelectedShipment(shipment);

    setForm({
      status: shipment.status,
      carrier: shipment.carrier || "",
      tracking_number: shipment.tracking_number || "",
      shipping_address: shipment.shipping_address || "",
      city: shipment.city || "",
      dispatch_date: shipment.dispatch_date || "",
      estimated_delivery_date:
        shipment.estimated_delivery_date || "",
      responsible: shipment.responsible || "",
      notes: shipment.notes || "",
    });

    setNotice("");
  };

  const updateForm = (
    field: keyof ShipmentForm,
    value: string
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };


const saveShipment = async () => {
  if (!selectedShipment) return;

  if (form.status === "Enviado" && !form.carrier.trim()) {
    setNotice("Ingresa la transportadora para registrar el envío.");
    return;
  }

  if (form.status === "Enviado" && !form.tracking_number.trim()) {
    setNotice("Ingresa el número de guía para registrar el envío.");
    return;
  }

  setSaving(true);
  setNotice("");

  try {
    const payload = {
      status: form.status,
      carrier: form.carrier.trim() || null,
      tracking_number: form.tracking_number.trim() || null,
      shipping_address: form.shipping_address.trim() || null,
      city: form.city.trim() || null,
      dispatch_date:
        form.dispatch_date ||
        (form.status === "Enviado" ? today() : null),
      estimated_delivery_date:
        form.estimated_delivery_date || null,
      delivered_at:
        form.status === "Entregado"
          ? selectedShipment.delivered_at || new Date().toISOString()
          : selectedShipment.delivered_at,
      responsible: form.responsible.trim() || null,
      notes: form.notes.trim() || null,
    };

    // 1. Actualizar el despacho
    const { error: shipmentError } = await supabase
      .from("shipments")
      .update(payload)
      .eq("id", selectedShipment.id);

    if (shipmentError) throw shipmentError;

    // 2. Si se entrega, actualizar también el pedido comercial
    if (form.status === "Entregado" && selectedShipment.order_id) {
      const { error: orderError } = await supabase
        .from("orders")
        .update({ status: "Entregado" })
        .eq("id", selectedShipment.order_id);

      if (orderError) {
        console.error("Error actualizando pedido:", orderError);

        setNotice(
          "El despacho se marcó como Entregado, pero no fue posible actualizar el estado del pedido."
        );

        setSelectedShipment(null);
        setForm(emptyForm());
        await loadData();
        return;
      }
    }

    setSelectedShipment(null);
    setForm(emptyForm());

    setNotice(
      form.status === "Entregado"
        ? "¡Entrega registrada! El pedido también se actualizó a Entregado."
        : "Despacho actualizado correctamente."
    );

    await loadData();
  } catch (error) {
    console.error("Error guardando despacho:", error);

    setNotice(
      error instanceof Error
        ? error.message
        : "No fue posible guardar los cambios."
    );
  } finally {
    setSaving(false);
  }
};


  return (
    <div className="min-h-screen bg-[#F5FAFD] p-4 md:p-7">
      <div className="mx-auto max-w-[1500px] space-y-6">
        {/* Encabezado */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#3FB9FE]">
              <Truck size={17} />
              Logística y entregas
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[#17354A]">
              Despachos
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Gestiona el alistamiento, envío y entrega de los pedidos.
            </p>
          </div>

          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#DCE8EF] bg-white px-4 py-3 text-sm font-semibold text-[#17354A] transition hover:border-[#3FB9FE] hover:bg-[#E8F7FF] disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Actualizar
          </button>
        </div>

        {/* Notificaciones */}
        {notice && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-[#B9E2F5] bg-[#E8F7FF] px-4 py-3 text-sm text-[#17354A]">
            <span>{notice}</span>
            <button
              onClick={() => setNotice("")}
              className="text-[#3FB9FE]"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Estadísticas */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Pendientes"
            value={stats.pending}
            description="Esperando alistamiento"
            icon={<Clock3 size={21} />}
            color="amber"
          />

          <StatCard
            title="Preparando"
            value={stats.preparing}
            description="En proceso de preparación"
            icon={<Package size={21} />}
            color="blue"
          />

          <StatCard
            title="Enviados"
            value={stats.sent}
            description="En camino al cliente"
            icon={<Truck size={21} />}
            color="blue"
          />

          <StatCard
            title="Entregados"
            value={stats.delivered}
            description="Pedidos recibidos"
            icon={<PackageCheck size={21} />}
            color="green"
          />
        </div>

        {/* Resumen adicional */}
        <div className="flex flex-col gap-3 rounded-2xl border border-[#F3D8D8] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-rose-50 p-3 text-rose-500">
              <AlertCircle size={20} />
            </div>
            <div>
              <p className="font-semibold text-[#17354A]">
                Novedades de entrega
              </p>
              <p className="text-xs text-slate-400">
                Despachos que requieren atención.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold text-rose-500">
              {stats.issues}
            </span>
            <button
              onClick={() => setStatusFilter("Novedad")}
              className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-100"
            >
              Ver novedades
            </button>
          </div>
        </div>

        {/* Listado */}
        <section className="overflow-hidden rounded-2xl border border-[#E1EBF1] bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-[#EAF0F4] p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-bold text-[#17354A]">
                Listado de despachos
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Los pedidos en estado Listo aparecen aquí automáticamente.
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
                  placeholder="Buscar pedido, cliente o guía..."
                  className="w-full rounded-xl border border-[#DCE8EF] bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#3FB9FE] focus:ring-2 focus:ring-[#3FB9FE]/10 sm:w-72"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="rounded-xl border border-[#DCE8EF] bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-[#3FB9FE] sm:w-48"
              >
                <option value="Todos">Todos los estados</option>
                {SHIPMENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-400">
              <RefreshCw size={19} className="animate-spin" />
              Cargando despachos...
            </div>
          ) : filteredShipments.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8F7FF] text-[#3FB9FE]">
                <Truck size={29} />
              </div>

              <h3 className="font-semibold text-[#17354A]">
                {search || statusFilter !== "Todos"
                  ? "No encontramos despachos"
                  : "Todavía no hay despachos"}
              </h3>

              <p className="mt-1 max-w-sm text-sm text-slate-400">
                {search || statusFilter !== "Todos"
                  ? "Prueba con otro término o cambia el filtro."
                  : "Cuando un pedido esté en estado Listo, aparecerá aquí automáticamente."}
              </p>

              {(search || statusFilter !== "Todos") && (
                <button
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("Todos");
                  }}
                  className="mt-4 rounded-xl bg-[#E8F7FF] px-4 py-2.5 text-sm font-semibold text-[#3FB9FE] hover:bg-[#D9F0FC]"
                >
                  Limpiar filtros
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Tabla escritorio */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F5FAFD] text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Pedido</th>
                      <th className="px-5 py-4 font-semibold">Cliente</th>
                      <th className="px-5 py-4 font-semibold">Destino</th>
                      <th className="px-5 py-4 font-semibold">Transportadora</th>
                      <th className="px-5 py-4 font-semibold">Guía</th>
                      <th className="px-5 py-4 font-semibold">Estado</th>
                      <th className="px-5 py-4 font-semibold">Entrega estimada</th>
                      <th className="px-5 py-4 text-right font-semibold">Acciones</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#EAF0F4]">
                    {filteredShipments.map((shipment) => (
                      <tr
                        key={shipment.id}
                        className="transition hover:bg-[#F8FCFE]"
                      >
                        <td className="px-5 py-4">
                          <span className="font-bold text-[#3FB9FE]">
                            #{shipment.order?.order_number || "—"}
                          </span>
                          <p className="mt-1 text-xs text-slate-400">
                            {formatDate(shipment.order?.order_date)}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-semibold text-[#17354A]">
                            {shipment.order?.patients?.full_name ||
                              "Cliente no disponible"}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {shipment.order?.patients?.phone || "Sin teléfono"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <MapPin size={14} className="shrink-0 text-[#3FB9FE]" />
                            {shipment.city || "Sin ciudad"}
                          </div>
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {shipment.carrier || "Pendiente"}
                        </td>

                        <td className="px-5 py-4 font-medium text-slate-600">
                          {shipment.tracking_number || "—"}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={shipment.status} />
                        </td>

                        <td className="px-5 py-4 text-slate-500">
                          {formatDate(shipment.estimated_delivery_date)}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end">
                            <button
                              onClick={() => openShipment(shipment)}
                              title="Ver y gestionar despacho"
                              className="flex items-center gap-2 rounded-lg bg-[#E8F7FF] px-3 py-2 text-xs font-semibold text-[#3FB9FE] transition hover:bg-[#D9F0FC]"
                            >
                              <Eye size={15} />
                              Gestionar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Tarjetas móvil */}
              <div className="space-y-3 p-4 md:hidden">
                {filteredShipments.map((shipment) => (
                  <div
                    key={shipment.id}
                    className="rounded-xl border border-[#E1EBF1] bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-[#3FB9FE]">
                          Pedido #{shipment.order?.order_number || "—"}
                        </p>
                        <p className="mt-1 font-semibold text-[#17354A]">
                          {shipment.order?.patients?.full_name ||
                            "Cliente no disponible"}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {shipment.order?.patients?.phone || "Sin teléfono"}
                        </p>
                      </div>
                      <StatusBadge status={shipment.status} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-slate-400">Ciudad</p>
                        <p className="mt-1 font-medium text-slate-600">
                          {shipment.city || "Sin ciudad"}
                        </p>
                      </div>

                      <div>
                        <p className="text-slate-400">Transportadora</p>
                        <p className="mt-1 font-medium text-slate-600">
                          {shipment.carrier || "Pendiente"}
                        </p>
                      </div>

                      <div>
                        <p className="text-slate-400">Número de guía</p>
                        <p className="mt-1 font-medium text-slate-600">
                          {shipment.tracking_number || "Sin guía"}
                        </p>
                      </div>

                      <div>
                        <p className="text-slate-400">Entrega estimada</p>
                        <p className="mt-1 font-medium text-slate-600">
                          {formatDate(shipment.estimated_delivery_date)}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => openShipment(shipment)}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#E8F7FF] py-2.5 text-xs font-bold text-[#3FB9FE]"
                    >
                      <Eye size={15} />
                      Gestionar despacho
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="border-t border-[#EAF0F4] px-5 py-3 text-xs text-slate-400">
            Mostrando {filteredShipments.length} de {shipments.length} despachos
          </div>
        </section>
      </div>

      {/* Modal de gestión */}
      {selectedShipment && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#17354A]/50 p-3 backdrop-blur-sm md:p-6">
          <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            {/* Encabezado modal */}
            <div className="flex items-center justify-between border-b border-[#E1EBF1] bg-[#F8FCFE] px-5 py-4 md:px-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#3FB9FE]">
                  Gestión logística
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#17354A]">
                  Despacho del pedido #
                  {selectedShipment.order?.order_number || "—"}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Actualiza la información de transporte y entrega.
                </p>
              </div>

              <button
                onClick={() => setSelectedShipment(null)}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-[#E8F7FF] hover:text-[#3FB9FE]"
              >
                <X size={21} />
              </button>
            </div>

            <div className="max-h-[75vh] space-y-6 overflow-y-auto p-5 md:p-7">
              {/* Información del pedido */}
              <section className="rounded-xl border border-[#DCEEF8] bg-[#F3FAFE] p-4">
                <div className="mb-3 flex items-center gap-2">
                  <FileText size={17} className="text-[#3FB9FE]" />
                  <h3 className="font-bold text-[#17354A]">
                    Información del pedido
                  </h3>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-slate-400">Cliente</p>
                    <p className="mt-1 font-semibold text-[#17354A]">
                      {selectedShipment.order?.patients?.full_name ||
                        "No disponible"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Teléfono</p>
                    <p className="mt-1 font-semibold text-[#17354A]">
                      {selectedShipment.order?.patients?.phone ||
                        "No registrado"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Fecha del pedido</p>
                    <p className="mt-1 font-medium text-[#17354A]">
                      {formatDate(selectedShipment.order?.order_date)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Total del pedido</p>
                    <p className="mt-1 font-bold text-[#3FB9FE]">
                      {money(Number(selectedShipment.order?.total || 0))}
                    </p>
                  </div>
                </div>
              </section>

              {/* Estado */}
              <section>
                <div className="mb-4 flex items-center gap-2">
                  <RotateCw size={18} className="text-[#3FB9FE]" />
                  <h3 className="font-bold text-[#17354A]">
                    Estado del despacho
                  </h3>
                </div>

                <Field label="Estado actual">
                  <select
                    value={form.status}
                    onChange={(event) =>
                      updateForm(
                        "status",
                        event.target.value as ShipmentStatus
                      )
                    }
                    className="input-style"
                  >
                    {SHIPMENT_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </Field>

                <div className="mt-3 flex flex-wrap gap-2">
                  {SHIPMENT_STATUSES.map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => updateForm("status", status)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                        form.status === status
                          ? "border-[#3FB9FE] bg-[#E8F7FF] text-[#1179BA]"
                          : "border-[#E1EBF1] bg-white text-slate-500 hover:bg-slate-50"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </section>

              <div className="h-px bg-[#EAF0F4]" />

              {/* Transporte */}
              <section>
                <div className="mb-4 flex items-center gap-2">
                  <Truck size={18} className="text-[#3FB9FE]" />
                  <h3 className="font-bold text-[#17354A]">
                    Información de transporte
                  </h3>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Transportadora">
                    <input
                      value={form.carrier}
                      onChange={(event) =>
                        updateForm("carrier", event.target.value)
                      }
                      placeholder="Ej. Servientrega, Coordinadora..."
                      className="input-style"
                    />
                  </Field>

                  <Field label="Número de guía">
                    <input
                      value={form.tracking_number}
                      onChange={(event) =>
                        updateForm("tracking_number", event.target.value)
                      }
                      placeholder="Ingresa el número de guía"
                      className="input-style"
                    />
                  </Field>

                  <div className="sm:col-span-2">
                    <Field label="Dirección de entrega">
                      <input
                        value={form.shipping_address}
                        onChange={(event) =>
                          updateForm("shipping_address", event.target.value)
                        }
                        placeholder="Dirección completa"
                        className="input-style"
                      />
                    </Field>
                  </div>

                  <Field label="Ciudad">
                    <input
                      value={form.city}
                      onChange={(event) =>
                        updateForm("city", event.target.value)
                      }
                      placeholder="Ciudad de destino"
                      className="input-style"
                    />
                  </Field>

                  <Field label="Responsable del despacho">
                    <input
                      value={form.responsible}
                      onChange={(event) =>
                        updateForm("responsible", event.target.value)
                      }
                      placeholder="Nombre del responsable"
                      className="input-style"
                    />
                  </Field>
                </div>
              </section>

              <div className="h-px bg-[#EAF0F4]" />

              {/* Fechas */}
              <section>
                <div className="mb-4 flex items-center gap-2">
                  <CalendarDays size={18} className="text-[#3FB9FE]" />
                  <h3 className="font-bold text-[#17354A]">
                    Fechas de entrega
                  </h3>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Fecha de despacho">
                    <input
                      type="date"
                      value={form.dispatch_date}
                      onChange={(event) =>
                        updateForm("dispatch_date", event.target.value)
                      }
                      className="input-style"
                    />
                  </Field>

                  <Field label="Entrega estimada">
                    <input
                      type="date"
                      min={form.dispatch_date || undefined}
                      value={form.estimated_delivery_date}
                      onChange={(event) =>
                        updateForm(
                          "estimated_delivery_date",
                          event.target.value
                        )
                      }
                      className="input-style"
                    />
                  </Field>
                </div>

                {selectedShipment.delivered_at && (
                  <div className="mt-3 rounded-lg bg-[#E7F6EE] px-3 py-2.5 text-xs text-[#568A27]">
                    <strong>Entregado el:</strong>{" "}
                    {formatDate(selectedShipment.delivered_at)}
                  </div>
                )}
              </section>

              <div className="h-px bg-[#EAF0F4]" />

              {/* Observaciones */}
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <FileText size={18} className="text-[#3FB9FE]" />
                  <h3 className="font-bold text-[#17354A]">
                    Observaciones y novedades
                  </h3>
                </div>

                <textarea
                  rows={4}
                  value={form.notes}
                  onChange={(event) =>
                    updateForm("notes", event.target.value)
                  }
                  placeholder="Registra novedades, retrasos, intentos de entrega o indicaciones..."
                  className="input-style w-full resize-y"
                />
              </section>

              {notice && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                  {notice}
                </div>
              )}
            </div>

            {/* Acciones */}
            <div className="flex flex-col-reverse justify-end gap-3 border-t border-[#E1EBF1] bg-[#F8FCFE] p-4 sm:flex-row">
              <button
                onClick={() => setSelectedShipment(null)}
                disabled={saving}
                className="rounded-xl border border-[#DCE8EF] px-5 py-3 text-sm font-semibold text-slate-500 transition hover:bg-white"
              >
                Cancelar
              </button>

              <button
                onClick={saveShipment}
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
                    <Save size={16} />
                    Guardar cambios
                  </>
                )}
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
          transition: border-color 0.2s, box-shadow 0.2s;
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
