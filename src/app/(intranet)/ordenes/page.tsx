
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";

import { createClient } from "../../../lib/subpbase/client";

import {
  Search,
  RefreshCw,
  ClipboardList,
  Clock3,
  Factory,
  CheckCircle2,
  Eye,
  X,
  Package,
  UserRound,
  MapPin,
  Phone,
  CalendarDays,
  ChevronDown,
  AlertCircle,
  FilterX,
  FileImage,
  Loader2,
  ExternalLink,
} from "lucide-react";

// ==========================================
// TIPOS
// ==========================================

type OrderStatus =
  | "Pendiente de fabricación"
  | "En fabricación"
  | "Listo para recoger"
  | "Enviado";

type Order = {
  id: string;
  formula_id: string;
  order_number: number;
  status: OrderStatus;
  elaboration_date: string | null;
  delivery_date: string | null;
  shipping: number;
  responsible: string | null;
  subtotal: number;
  total: number;
  created_at: string;
};

type Formula = {
  id: string;
  patient_id: string;
  file_name: string;
  file_path: string | null;
  status: string;
};

type Patient = {
  id: string;
  full_name: string;
  phone: string;
  city: string;
};

type OrderItem = {
  id: string;
  order_id: string;
  product: string;
  material: string | null;
  size: string | null;
  instructions: string | null;
  price: number;
};

type OrderWithDetails = Order & {
  patient: Patient | null;
  formula: Formula | null;
  items: OrderItem[];
};

type PreviewType = "pdf" | "image" | null;

// ==========================================
// CONFIGURACIÓN
// ==========================================

const statuses: OrderStatus[] = [
  "Pendiente de fabricación",
  "En fabricación",
  "Listo para recoger",
  "Enviado",
];

const statusStyles: Record<OrderStatus, string> = {
  "Pendiente de fabricación": "bg-[#FFF3E2] text-[#C28A3E]",
  "En fabricación": "bg-[#E8F7FF] text-[#168FDA]",
  "Listo para recoger": "bg-[#F1FBE7] text-[#568F1D]",
  Enviado: "bg-[#EAF2FF] text-[#5789CE]",
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value || 0);

const formatDate = (value: string | null) => {
  if (!value) return "Sin definir";

  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString(
    "es-CO",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
};

const formatOrderNumber = (value: number) =>
  String(value).padStart(6, "0");

const normalizeText = (value: string | null | undefined) =>
  (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

// ==========================================
// PÁGINA PRINCIPAL
// ==========================================

export default function OrdenesPage() {
  const supabase = useMemo(() => createClient(), []);

  const [orders, setOrders] = useState<OrderWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Filtros
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Orden seleccionada
  const [selectedOrder, setSelectedOrder] =
    useState<OrderWithDetails | null>(null);

  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Visor de fórmula médica
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewName, setPreviewName] = useState("");
  const [previewType, setPreviewType] = useState<PreviewType>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");

  // ==========================================
  // CARGAR ÓRDENES
  // ==========================================

  const loadOrders = useCallback(async () => {
    setErrorMessage("");

    const { data: orderData, error: orderError } = await supabase
      .from("manufacturing_orders")
      .select(`
        id,
        formula_id,
        order_number,
        status,
        elaboration_date,
        delivery_date,
        shipping,
        responsible,
        subtotal,
        total,
        created_at
      `)
      .order("created_at", { ascending: false });

    if (orderError) {
      console.error("Error cargando órdenes:", orderError);
      setErrorMessage("No fue posible cargar las órdenes.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (!orderData || orderData.length === 0) {
      setOrders([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const formulaIds = [
      ...new Set(orderData.map((order) => order.formula_id)),
    ];

    const { data: formulaData, error: formulaError } = await supabase
      .from("medical_formulas")
      .select("id, patient_id, file_name, file_path, status")
      .in("id", formulaIds);

    if (formulaError) {
      console.error("Error cargando fórmulas:", formulaError);
      setErrorMessage("No fue posible consultar las fórmulas médicas.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const formulas = (formulaData || []) as Formula[];

    const patientIds = [
      ...new Set(
        formulas.map((formula) => formula.patient_id).filter(Boolean)
      ),
    ];

    let patients: Patient[] = [];

    if (patientIds.length > 0) {
      const { data: patientData, error: patientError } = await supabase
        .from("patients")
        .select("id, full_name, phone, city")
        .in("id", patientIds);

      if (patientError) {
        console.error("Error cargando pacientes:", patientError);
        setErrorMessage("No fue posible consultar los pacientes.");
        setLoading(false);
        setRefreshing(false);
        return;
      }

      patients = (patientData || []) as Patient[];
    }

    const orderIds = orderData.map((order) => order.id);

    const { data: itemData, error: itemError } = await supabase
      .from("manufacturing_order_items")
      .select("id, order_id, product, material, size, instructions, price")
      .in("order_id", orderIds);

    if (itemError) {
      console.error("Error cargando productos:", itemError);
      setErrorMessage("No fue posible consultar los productos de las órdenes.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const mappedOrders: OrderWithDetails[] = orderData.map((order) => {
      const formula =
        formulas.find((item) => item.id === order.formula_id) || null;

      const patient = formula
        ? patients.find((item) => item.id === formula.patient_id) || null
        : null;

      const items = (itemData || []).filter(
        (item) => item.order_id === order.id
      ) as OrderItem[];

      return {
        ...(order as Order),
        patient,
        formula,
        items,
      };
    });

    setOrders(mappedOrders);
    setLoading(false);
    setRefreshing(false);
  }, [supabase]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // ==========================================
  // ACTUALIZAR LISTADO
  // ==========================================

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
  };

  // ==========================================
  // VISUALIZAR FÓRMULA MÉDICA
  // ==========================================

  const closePreview = () => {
    setPreviewUrl("");
    setPreviewName("");
    setPreviewType(null);
    setPreviewError("");
    setPreviewLoading(false);
  };

  const handleViewFormula = async (formula: Formula) => {
    setPreviewName(formula.file_name || "Fórmula médica");
    setPreviewUrl("");
    setPreviewType(null);
    setPreviewError("");

    if (!formula.file_path) {
      setPreviewError(
        "Esta fórmula no tiene una ruta de archivo registrada."
      );
      return;
    }

    try {
      setPreviewLoading(true);

      const extension = (
        formula.file_name || formula.file_path
      )
        .split(".")
        .pop()
        ?.split("?")[0]
        .toLowerCase();

      let type: PreviewType = null;

      if (extension === "pdf") {
        type = "pdf";
      } else if (
        ["jpg", "jpeg", "png", "webp"].includes(extension || "")
      ) {
        type = "image";
      }

      if (!type) {
        throw new Error(
          "Este formato no es compatible. Puedes visualizar archivos PDF, JPG, PNG o WEBP."
        );
      }

      const { data, error } = await supabase.storage
        .from("formulas-medicas")
        .createSignedUrl(formula.file_path, 600);

      if (error) throw error;

      if (!data?.signedUrl) {
        throw new Error("No fue posible generar el enlace del archivo.");
      }

      setPreviewType(type);
      setPreviewUrl(data.signedUrl);
    } catch (error) {
      console.error("Error visualizando fórmula:", error);

      setPreviewError(
        error instanceof Error
          ? error.message
          : "No fue posible abrir la fórmula médica."
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  // ==========================================
  // LIMPIAR FILTROS
  // ==========================================

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("Todos");
    setStartDate("");
    setEndDate("");
  };

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "Todos" ||
    startDate !== "" ||
    endDate !== "";

  // ==========================================
  // ACTUALIZAR ESTADO
  // ==========================================

  const handleStatusChange = async (
    orderId: string,
    newStatus: OrderStatus
  ) => {
    try {
      setUpdatingStatus(true);
      setErrorMessage("");

      const { data, error } = await supabase
        .from("manufacturing_orders")
        .update({ status: newStatus })
        .eq("id", orderId)
        .select();

      if (error) {
        console.error("Error actualizando estado:", error);
        setErrorMessage(`No se pudo actualizar la orden: ${error.message}`);
        return;
      }

      if (!data || data.length === 0) {
        setErrorMessage(
          "No se encontró la orden o no tienes permisos para actualizarla."
        );
        return;
      }

      setOrders((current) =>
        current.map((order) =>
          order.id === orderId
            ? { ...order, status: newStatus }
            : order
        )
      );

      setSelectedOrder((current) =>
        current?.id === orderId
          ? { ...current, status: newStatus }
          : current
      );
    } catch (error) {
      console.error("Error inesperado:", error);
      setErrorMessage("Ocurrió un error inesperado al actualizar la orden.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  // ==========================================
  // BÚSQUEDA Y FILTROS
  // ==========================================

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const searchValue = normalizeText(search);

      const orderNumber = formatOrderNumber(order.order_number);
      const rawOrderNumber = String(order.order_number);

      const matchesSearch =
        !searchValue ||
        normalizeText(orderNumber).includes(searchValue) ||
        normalizeText(rawOrderNumber).includes(searchValue) ||
        normalizeText(order.patient?.full_name).includes(searchValue) ||
        normalizeText(order.patient?.phone).includes(searchValue) ||
        normalizeText(order.patient?.city).includes(searchValue);

      const matchesStatus =
        statusFilter === "Todos" || order.status === statusFilter;

      const orderDate = (
        order.elaboration_date || order.created_at
      ).slice(0, 10);

      const matchesStartDate =
        !startDate || orderDate >= startDate;

      const matchesEndDate =
        !endDate || orderDate <= endDate;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesStartDate &&
        matchesEndDate
      );
    });
  }, [orders, search, statusFilter, startDate, endDate]);

  // ==========================================
  // MÉTRICAS
  // ==========================================

  const counts = {
    total: orders.length,
    pending: orders.filter(
      (order) => order.status === "Pendiente de fabricación"
    ).length,
    production: orders.filter(
      (order) => order.status === "En fabricación"
    ).length,
    ready: orders.filter(
      (order) => order.status === "Listo para recoger"
    ).length,
    sent: orders.filter((order) => order.status === "Enviado").length,
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-7">

      {/* HEADER */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#82909C]">
            Ortopédicos y Salud / Gestión
          </p>

          <h1 className="mt-1 text-2xl font-bold text-[#263746]">
            Órdenes de fabricación
          </h1>

          <p className="mt-2 text-sm text-[#82909C]">
            Consulta y administra las órdenes de trabajo.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-xl border border-[#E7EEF3] bg-white px-4 py-3 text-sm font-semibold text-[#168FDA] shadow-sm transition hover:bg-[#E8F7FF] disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Actualizar
        </button>
      </header>

      {/* MÉTRICAS */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total de órdenes"
          value={counts.total}
          icon={ClipboardList}
          color="text-[#168FDA]"
          background="bg-[#E8F7FF]"
        />

        <MetricCard
          title="Pendientes"
          value={counts.pending}
          icon={Clock3}
          color="text-[#C28A3E]"
          background="bg-[#FFF3E2]"
        />

        <MetricCard
          title="En fabricación"
          value={counts.production}
          icon={Factory}
          color="text-[#168FDA]"
          background="bg-[#E8F7FF]"
        />

        <MetricCard
          title="Listas / enviadas"
          value={counts.ready + counts.sent}
          icon={CheckCircle2}
          color="text-[#568F1D]"
          background="bg-[#F1FBE7]"
        />
      </section>

      {/* ERROR */}
      {errorMessage && (
        <div className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
          <AlertCircle size={18} />
          {errorMessage}
        </div>
      )}

      {/* LISTADO */}
      <section className="overflow-hidden rounded-[24px] border border-[#E7EEF3] bg-white">

        {/* CABECERA */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7EEF3] p-5">
          <div>
            <h2 className="font-bold text-[#263746]">
              Registro de órdenes
            </h2>

            <p className="mt-1 text-xs text-[#82909C]">
              Mostrando {filteredOrders.length} de {orders.length} órdenes
            </p>
          </div>
        </div>

        {/* FILTROS */}
        <div className="space-y-4 border-b border-[#E7EEF3] bg-[#FCFDFE] p-5">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">

            {/* BÚSQUEDA */}
            <div className="relative lg:col-span-2">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA8B2]"
              />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar orden, paciente, teléfono o ciudad..."
                className="w-full rounded-xl border border-[#E7EEF3] bg-white py-3 pl-10 pr-3 text-xs text-[#263746] outline-none transition placeholder:text-[#9AA8B2] focus:border-[#3FB9FE] focus:ring-2 focus:ring-[#3FB9FE]/10"
              />
            </div>

            {/* ESTADO */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="w-full appearance-none rounded-xl border border-[#E7EEF3] bg-white py-3 pl-3 pr-9 text-xs text-[#526675] outline-none focus:border-[#3FB9FE]"
              >
                <option value="Todos">Todos los estados</option>

                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#82909C]"
              />
            </div>

            {/* LIMPIAR */}
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#E7EEF3] bg-white px-4 py-3 text-xs font-semibold text-[#82909C] transition hover:border-[#D5EAF5] hover:bg-[#E8F7FF] hover:text-[#168FDA] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FilterX size={15} />
              Limpiar filtros
            </button>
          </div>

          {/* FILTRO DE FECHAS */}
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex items-center gap-2 pb-2 text-xs font-semibold text-[#526675]">
              <CalendarDays size={16} className="text-[#168FDA]" />
              Fecha de elaboración
            </div>

            <div className="flex flex-1 flex-col gap-1 sm:max-w-[190px]">
              <label
                htmlFor="start-date"
                className="text-[10px] font-medium text-[#82909C]"
              >
                Desde
              </label>

              <input
                id="start-date"
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(event) => setStartDate(event.target.value)}
                className="w-full rounded-xl border border-[#E7EEF3] bg-white px-3 py-2.5 text-xs text-[#526675] outline-none focus:border-[#3FB9FE]"
              />
            </div>

            <div className="flex flex-1 flex-col gap-1 sm:max-w-[190px]">
              <label
                htmlFor="end-date"
                className="text-[10px] font-medium text-[#82909C]"
              >
                Hasta
              </label>

              <input
                id="end-date"
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => setEndDate(event.target.value)}
                className="w-full rounded-xl border border-[#E7EEF3] bg-white px-3 py-2.5 text-xs text-[#526675] outline-none focus:border-[#3FB9FE]"
              />
            </div>

            <p className="pb-2 text-[10px] text-[#9AA8B2]">
              Si no hay fecha de elaboración, se utiliza la fecha de creación.
            </p>
          </div>
        </div>

        {/* TABLA */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <RefreshCw
              size={25}
              className="animate-spin text-[#3FB9FE]"
            />

            <p className="mt-4 text-sm text-[#82909C]">
              Cargando órdenes...
            </p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#E8F7FF] text-[#168FDA]">
              <ClipboardList size={29} />
            </div>

            <h3 className="mt-5 font-bold text-[#263746]">
              {orders.length === 0
                ? "Todavía no hay órdenes"
                : "No encontramos resultados"}
            </h3>

            <p className="mt-2 max-w-sm text-xs leading-5 text-[#82909C]">
              {orders.length === 0
                ? "Cuando generes una orden desde el módulo de fabricación, aparecerá aquí."
                : "Prueba cambiando la búsqueda o los filtros seleccionados."}
            </p>

            {orders.length > 0 && hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-xl bg-[#E8F7FF] px-4 py-2.5 text-xs font-semibold text-[#168FDA] transition hover:bg-[#DDF2FC]"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b border-[#E7EEF3] bg-[#F7FAFC]">
                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#82909C]">
                    Orden
                  </th>

                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#82909C]">
                    Paciente
                  </th>

                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#82909C]">
                    Fecha
                  </th>

                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#82909C]">
                    Responsable
                  </th>

                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#82909C]">
                    Total
                  </th>

                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#82909C]">
                    Estado
                  </th>

                  <th className="px-5 py-4 text-right text-[10px] font-bold uppercase tracking-wider text-[#82909C]">
                    Detalle
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-[#F1F5F8] transition hover:bg-[#F7FAFC]"
                  >
                    <td className="px-5 py-4">
                      <span className="text-sm font-bold text-[#168FDA]">
                        #{formatOrderNumber(order.order_number)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-xs font-semibold text-[#354B5B]">
                        {order.patient?.full_name || "Paciente no disponible"}
                      </p>

                      <p className="mt-1 text-[10px] text-[#82909C]">
                        {order.patient?.city || "Sin ciudad"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-xs text-[#526675]">
                        {formatDate(
                          order.elaboration_date || order.created_at
                        )}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-xs text-[#526675]">
                        {order.responsible || "Sin asignar"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-xs font-bold text-[#354B5B]">
                        {formatCurrency(order.total)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1.5 text-[10px] font-semibold ${
                          statusStyles[order.status] ||
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E8F7FF] px-3 py-2 text-[10px] font-semibold text-[#168FDA] transition hover:bg-[#DDF2FC]"
                      >
                        <Eye size={14} />
                        Ver
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ====================================== */}
      {/* MODAL DE DETALLE */}
      {/* ====================================== */}

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17354A]/40 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedOrder(null);
            }
          }}
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[26px] bg-white shadow-2xl">

            {/* ENCABEZADO */}
            <div className="flex items-center justify-between border-b border-[#E7EEF3] p-5 md:p-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#82909C]">
                  Detalle de fabricación
                </p>

                <h2 className="mt-1 text-xl font-bold text-[#263746]">
                  Orden #{formatOrderNumber(selectedOrder.order_number)}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F7FF] text-[#168FDA] transition hover:bg-[#DDF2FC]"
              >
                <X size={18} />
              </button>
            </div>

            {/* CUERPO */}
            <div className="space-y-6 overflow-y-auto p-5 md:p-6">

              {/* PACIENTE */}
              <section className="rounded-2xl border border-[#DDF2FC] bg-[#E8F7FF] p-4">
                <div className="mb-4 flex items-center gap-2">
                  <UserRound size={17} className="text-[#168FDA]" />

                  <h3 className="text-xs font-bold text-[#354B5B]">
                    Información del paciente
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <InfoItem
                    label="Nombre"
                    value={selectedOrder.patient?.full_name || "No disponible"}
                  />

                  <InfoItem
                    label="Teléfono"
                    value={selectedOrder.patient?.phone || "No disponible"}
                    icon={<Phone size={12} />}
                  />

                  <InfoItem
                    label="Ciudad"
                    value={selectedOrder.patient?.city || "No disponible"}
                    icon={<MapPin size={12} />}
                  />
                </div>
              </section>

              {/* DATOS DE ORDEN */}
              <section>
                <h3 className="mb-4 text-xs font-bold text-[#354B5B]">
                  Información de la orden
                </h3>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <InfoItem
                    label="Fecha de elaboración"
                    value={formatDate(
                      selectedOrder.elaboration_date || selectedOrder.created_at
                    )}
                    icon={<CalendarDays size={12} />}
                  />

                  <InfoItem
                    label="Entrega estimada"
                    value={formatDate(selectedOrder.delivery_date)}
                    icon={<CalendarDays size={12} />}
                  />

                  <InfoItem
                    label="Responsable"
                    value={selectedOrder.responsible || "Sin asignar"}
                  />
                </div>
              </section>

              {/* PROGRESO DE FABRICACIÓN */}
              <ManufacturingProgress status={selectedOrder.status} />

              {/* FÓRMULA MÉDICA */}
              <section className="rounded-2xl border border-[#E7EEF3] p-4">
                <div className="mb-3 flex items-center gap-2">
                  <ClipboardList size={17} className="text-[#168FDA]" />

                  <h3 className="text-xs font-bold text-[#354B5B]">
                    Fórmula médica asociada
                  </h3>
                </div>

                {selectedOrder.formula ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F7FAFC] p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F7FF] text-[#168FDA]">
                        <FileImage size={19} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#354B5B]">
                          {selectedOrder.formula.file_name || "Archivo médico"}
                        </p>

                        <p className="mt-1 text-[10px] text-[#82909C]">
                          Estado: {selectedOrder.formula.status || "Sin estado"}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleViewFormula(selectedOrder.formula!)
                      }
                      disabled={previewLoading}
                      className="flex shrink-0 items-center gap-2 rounded-xl bg-[#E8F7FF] px-4 py-2.5 text-xs font-semibold text-[#168FDA] transition hover:bg-[#DDF2FC] disabled:opacity-50"
                    >
                      {previewLoading ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Eye size={15} />
                      )}
                      Visualizar
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[#82909C]">
                    No hay una fórmula médica asociada disponible.
                  </p>
                )}
              </section>

              {/* PRODUCTOS */}
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#354B5B]">
                    Productos solicitados
                  </h3>

                  <span className="rounded-full bg-[#E8F7FF] px-3 py-1 text-[10px] font-semibold text-[#168FDA]">
                    {selectedOrder.items.length} productos
                  </span>
                </div>

                <div className="space-y-3">
                  {selectedOrder.items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-[#E7EEF3] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F7FF] text-[#168FDA]">
                            <Package size={19} />
                          </div>

                          <div>
                            <p className="text-sm font-bold text-[#354B5B]">
                              {item.product}
                            </p>

                            <p className="mt-1 text-[11px] text-[#82909C]">
                              Material: {item.material || "No especificado"}
                            </p>

                            <p className="mt-1 text-[11px] text-[#82909C]">
                              Talla: {item.size || "No especificada"}
                            </p>
                          </div>
                        </div>

                        <p className="shrink-0 text-xs font-bold text-[#354B5B]">
                          {formatCurrency(item.price)}
                        </p>
                      </div>

                      {item.instructions && (
                        <div className="mt-3 rounded-xl bg-[#F7FAFC] p-3">
                          <p className="text-[10px] font-bold text-[#82909C]">
                            Indicaciones
                          </p>

                          <p className="mt-1 text-xs leading-5 text-[#526675]">
                            {item.instructions}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}

                  {selectedOrder.items.length === 0 && (
                    <p className="rounded-xl bg-[#F7FAFC] p-4 text-center text-xs text-[#82909C]">
                      No hay productos registrados en esta orden.
                    </p>
                  )}
                </div>
              </section>

              {/* TOTALES */}
              <section className="rounded-2xl border border-[#DDECCF] bg-[#F1FBE7] p-4">
                <div className="space-y-3">
                  <div className="flex justify-between text-xs text-[#66804F]">
                    <span>Subtotal</span>
                    <span>{formatCurrency(selectedOrder.subtotal)}</span>
                  </div>

                  <div className="flex justify-between text-xs text-[#66804F]">
                    <span>Envío</span>
                    <span>{formatCurrency(selectedOrder.shipping)}</span>
                  </div>

                  <div className="flex justify-between border-t border-[#DDECCF] pt-3">
                    <span className="text-sm font-bold text-[#354B5B]">
                      Total
                    </span>

                    <span className="text-lg font-bold text-[#568F1D]">
                      {formatCurrency(selectedOrder.total)}
                    </span>
                  </div>
                </div>
              </section>

              {/* ESTADO */}
              <section>
                <label className="mb-2 block text-xs font-bold text-[#354B5B]">
                  Actualizar estado de fabricación
                </label>

                <div className="relative">
                  <select
                    value={selectedOrder.status}
                    disabled={updatingStatus}
                    onChange={(event) =>
                      handleStatusChange(
                        selectedOrder.id,
                        event.target.value as OrderStatus
                      )
                    }
                    className="w-full appearance-none rounded-xl border border-[#E7EEF3] bg-white px-4 py-3 pr-10 text-xs font-medium text-[#526675] outline-none focus:border-[#3FB9FE] disabled:opacity-50"
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={15}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#82909C]"
                  />
                </div>

                {updatingStatus && (
                  <p className="mt-2 text-[10px] text-[#168FDA]">
                    Actualizando estado...
                  </p>
                )}
              </section>
            </div>

            {/* PIE */}
            <div className="flex justify-end border-t border-[#E7EEF3] p-5">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-xl bg-[#3FB9FE] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#168FDA]"
              >
                Cerrar detalle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================== */}
      {/* VISOR DE FÓRMULA MÉDICA */}
      {/* ====================================== */}

      {(previewUrl || previewError) && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#17354A]/60 p-3 backdrop-blur-sm md:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closePreview();
            }
          }}
        >
          <div className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-[24px] bg-white shadow-2xl">

            {/* CABECERA DEL VISOR */}
            <div className="flex items-center justify-between gap-3 border-b border-[#E7EEF3] p-4 md:p-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F7FF] text-[#168FDA]">
                  <FileImage size={19} />
                </div>

                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold text-[#263746]">
                    {previewName}
                  </h3>

                  <p className="text-[10px] text-[#82909C]">
                    Vista previa de fórmula médica
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {previewUrl && (
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-9 items-center gap-2 rounded-xl bg-[#E8F7FF] px-3 text-xs font-semibold text-[#168FDA] transition hover:bg-[#DDF2FC]"
                  >
                    <ExternalLink size={14} />
                    <span className="hidden sm:inline">Abrir aparte</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={closePreview}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F1F5F8] text-[#526675] transition hover:bg-[#E7EEF3]"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* CONTENIDO DEL VISOR */}
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[#F1F5F8] p-3 md:p-5">
              {previewError ? (
                <div className="max-w-md text-center">
                  <AlertCircle
                    size={35}
                    className="mx-auto text-red-400"
                  />

                  <p className="mt-3 text-sm font-semibold text-[#354B5B]">
                    No se pudo visualizar el archivo
                  </p>

                  <p className="mt-2 text-xs leading-5 text-[#82909C]">
                    {previewError}
                  </p>
                </div>
              ) : previewType === "pdf" ? (
                <iframe
                  src={previewUrl}
                  title="Fórmula médica"
                  className="h-full min-h-[500px] w-full rounded-xl border border-[#E7EEF3] bg-white"
                />
              ) : previewType === "image" ? (
                <img
                  src={previewUrl}
                  alt="Fórmula médica"
                  className="max-h-full max-w-full rounded-xl object-contain shadow-sm"
                />
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// COMPONENTE DE MÉTRICA
// ==========================================

function MetricCard({
  title,
  value,
  icon: Icon,
  color,
  background,
}: {
  title: string;
  value: number;
  icon: ComponentType<{ size?: number }>;
  color: string;
  background: string;
}) {
  return (
    <article className="rounded-[22px] border border-[#E7EEF3] bg-white p-5 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-[#3FB9FE]/5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-[#82909C]">
            {title}
          </p>

          <h3 className="mt-3 text-3xl font-bold text-[#263746]">
            {value}
          </h3>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-2xl ${background} ${color}`}
        >
          <Icon size={21} />
        </div>
      </div>
    </article>
  );
}

// ==========================================
// COMPONENTE DE INFORMACIÓN
// ==========================================

function InfoItem({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
}) {
  return (
    <div>
      <p className="text-[10px] font-medium text-[#82909C]">
        {label}
      </p>

      <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#354B5B]">
        {icon}
        <span>{value}</span>
      </div>
    </div>
  );
}

// ==========================================
// COMPONENTE DE PROGRESO DE FABRICACIÓN
// ==========================================

function ManufacturingProgress({
  status,
}: {
  status: OrderStatus;
}) {
  const steps = [
    {
      label: "Pendiente de fabricación",
      shortLabel: "Pendiente",
    },
    {
      label: "En fabricación",
      shortLabel: "Fabricación",
    },
    {
      label: "Listo para recoger",
      shortLabel: "Listo",
    },
    {
      label: "Enviado",
      shortLabel: "Enviado",
    },
  ];

  const currentStep = Math.max(
    0,
    steps.findIndex((step) => step.label === status)
  );

  return (
    <section className="rounded-2xl border border-[#E7EEF3] bg-white p-4">
      {/* ENCABEZADO */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-bold text-[#354B5B]">
            Progreso de fabricación
          </h3>

          <p className="mt-1 text-[10px] text-[#82909C]">
            Seguimiento de las etapas de producción
          </p>
        </div>

        <span className="shrink-0 rounded-full bg-[#E8F7FF] px-3 py-1.5 text-[10px] font-semibold text-[#168FDA]">
          {currentStep + 1} de {steps.length}
        </span>
      </div>

      {/* LÍNEA DE PROGRESO */}
      <div className="flex items-start">
        {steps.map((step, index) => {
          const completed = index < currentStep;
          const active = index === currentStep;

          return (
            <div
              key={step.label}
              className="flex min-w-0 flex-1 items-start"
            >
              {/* ETAPA */}
              <div className="flex min-w-0 flex-col items-center">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-300 ${
                    completed
                      ? "border-[#69A132] bg-[#69A132] text-white"
                      : active
                        ? "border-[#168FDA] bg-[#E8F7FF] text-[#168FDA]"
                        : "border-[#E7EEF3] bg-[#F7FAFC] text-[#AAB6BF]"
                  }`}
                >
                  {completed ? (
                    <CheckCircle2 size={19} />
                  ) : (
                    <span className="text-xs font-bold">
                      {index + 1}
                    </span>
                  )}
                </div>

                <p
                  className={`mt-2 text-center text-[9px] font-semibold leading-4 sm:text-[10px] ${
                    active
                      ? "text-[#168FDA]"
                      : completed
                        ? "text-[#568F1D]"
                        : "text-[#9AA8B2]"
                  }`}
                >
                  <span className="sm:hidden">
                    {step.shortLabel}
                  </span>

                  <span className="hidden sm:inline">
                    {step.label}
                  </span>
                </p>
              </div>

              {/* CONECTOR */}
              {index < steps.length - 1 && (
                <div
                  className={`mt-[17px] h-[3px] min-w-2 flex-1 rounded-full transition-colors duration-300 ${
                    index < currentStep
                      ? "bg-[#69A132]"
                      : "bg-[#E7EEF3]"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* ESTADO ACTUAL */}
      <div className="mt-5 rounded-xl bg-[#F7FAFC] p-3">
        <p className="text-[10px] text-[#82909C]">
          Estado actual
        </p>

        <div className="mt-1 flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              currentStep === 0
                ? "bg-[#C28A3E]"
                : currentStep === 1
                  ? "bg-[#168FDA]"
                  : "bg-[#69A132]"
            }`}
          />

          <p className="text-xs font-bold text-[#354B5B]">
            {status}
          </p>
        </div>
      </div>
    </section>
  );
}
