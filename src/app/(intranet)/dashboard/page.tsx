
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  Factory,
  Package,
  Plus,
  ShoppingBag,
  Sparkles,
  Truck,
  Users,
  Wallet,
  RefreshCw,
} from "lucide-react";

import { createClient } from "../../../lib/subpbase/client";

// ============================================
// TIPOS
// ============================================

type Order = {
  id: string;
  order_number: number;
  status: string;
  payment_status: string;
  total: number | string;
  order_date: string;
  delivery_date: string | null;
};

type ManufacturingOrder = {
  id: string;
  order_number: number;
  status: string;
  total: number | string;
  created_at: string;
  delivery_date: string | null;
};

type Payment = {
  id: string;
  order_id: string;
  amount: number | string;
  payment_date: string;
};

type Formula = {
  id: string;
  status: string;
  created_at: string;
};

type Patient = {
  id: string;
  created_at: string;
};

type DashboardData = {
  orders: Order[];
  manufacturingOrders: ManufacturingOrder[];
  payments: Payment[];
  formulas: Formula[];
  patients: Patient[];
};

// ============================================
// CONFIGURACIÓN
// ============================================

const statuses = [
  {
    name: "Fórmula recibida",
    color: "bg-[#3FB9FE]",
  },
  {
    name: "Pendiente de fabricación",
    color: "bg-[#F2BD62]",
  },
  {
    name: "En fabricación",
    color: "bg-[#168FDA]",
  },
  {
    name: "Listo para recoger",
    color: "bg-[#7CDA24]",
  },
  {
    name: "Enviado",
    color: "bg-[#69B51E]",
  },
];

const pendingItems = [
  { name: "Fórmulas por revisar", icon: ClipboardList },
  { name: "Órdenes por fabricar", icon: Factory },
  { name: "Despachos pendientes", icon: Truck },
  { name: "Incidencias abiertas", icon: CircleAlert },
];

const shortcuts = [
  {
    title: "Registrar cliente",
    description: "Añadir un nuevo paciente",
    href: "/clientes",
    icon: Users,
    color: "bg-[#E8F7FF] text-[#168FDA]",
  },
  {
    title: "Crear pedido",
    description: "Registrar una nueva venta",
    href: "/pedidos",
    icon: ShoppingBag,
    color: "bg-[#F1FBE7] text-[#69B51E]",
  },
  {
    title: "Orden de fabricación",
    description: "Gestionar una fabricación",
    href: "/fabricacion",
    icon: Factory,
    color: "bg-[#E8F7FF] text-[#168FDA]",
  },
  {
    title: "Consultar órdenes",
    description: "Revisar órdenes registradas",
    href: "/ordenes",
    icon: Truck,
    color: "bg-[#F1FBE7] text-[#69B51E]",
  },
];

// ============================================
// FUNCIONES AUXILIARES
// ============================================

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

// ============================================
// DASHBOARD
// ============================================

export default function DashboardPage() {
  const supabase = useMemo(() => createClient(), []);

  const [data, setData] = useState<DashboardData>({
    orders: [],
    manufacturingOrders: [],
    payments: [],
    formulas: [],
    patients: [],
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Evita diferencias entre prerenderizado y navegador.
  const [todayRange, setTodayRange] = useState<{
    start: Date;
    end: Date;
  } | null>(null);

  useEffect(() => {
    const now = new Date();

    setTodayRange({
      start: new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      ),
      end: new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1
      ),
    });
  }, []);

  // ==========================================
  // CARGAR INFORMACIÓN
  // ==========================================

  const loadDashboard = useCallback(async () => {
    setError("");

    try {
      const [
        ordersResult,
        manufacturingResult,
        paymentsResult,
        formulasResult,
        patientsResult,
      ] = await Promise.all([
        // PEDIDOS COMERCIALES
        supabase
          .from("orders")
          .select(
            "id, order_number, status, payment_status, total, order_date, delivery_date"
          )
          .order("order_date", { ascending: false }),

        // ÓRDENES DE FABRICACIÓN
        supabase
          .from("manufacturing_orders")
          .select(
            "id, order_number, status, total, created_at, delivery_date"
          )
          .order("created_at", { ascending: false }),

        // PAGOS RECIBIDOS
        supabase
          .from("order_payments")
          .select("id, order_id, amount, payment_date")
          .order("payment_date", { ascending: false }),

        // FÓRMULAS MÉDICAS
        supabase
          .from("medical_formulas")
          .select("id, status, created_at")
          .order("created_at", { ascending: false }),

        // CLIENTES
        supabase
          .from("patients")
          .select("id, created_at"),
      ]);

      const firstError =
        ordersResult.error ||
        manufacturingResult.error ||
        paymentsResult.error ||
        formulasResult.error ||
        patientsResult.error;

      if (firstError) {
        console.error("Error cargando dashboard:", firstError);
        setError(firstError.message);
        return;
      }

      setData({
        orders: (ordersResult.data || []) as Order[],
        manufacturingOrders: (manufacturingResult.data ||
          []) as ManufacturingOrder[],
        payments: (paymentsResult.data || []) as Payment[],
        formulas: (formulasResult.data || []) as Formula[],
        patients: (patientsResult.data || []) as Patient[],
      });
    } catch (err) {
      console.error("Error cargando dashboard:", err);
      setError("Ocurrió un error al cargar la información.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // ==========================================
  // CÁLCULOS
  // ==========================================

  // Pedidos comerciales creados hoy.
  const todayOrders = todayRange
    ? data.orders.filter((order) => {
        const date = new Date(order.order_date);

        return (
          date >= todayRange.start &&
          date < todayRange.end
        );
      })
    : [];

  // Pagos realmente recibidos hoy.
  const todayPayments = todayRange
    ? data.payments.filter((payment) => {
        const date = new Date(payment.payment_date);

        return (
          date >= todayRange.start &&
          date < todayRange.end
        );
      })
    : [];

  const dailyRevenue = todayPayments.reduce(
    (total, payment) =>
      total + Number(payment.amount || 0),
    0
  );

  // Estados de fabricación.
  const countStatus = (status: string) =>
    data.manufacturingOrders.filter(
      (order) => order.status === status
    ).length;

  const formulaCount = data.formulas.filter(
    (formula) =>
      formula.status === "Pendiente de revisión"
  ).length;

  const pendingManufacturing = countStatus(
    "Pendiente de fabricación"
  );

  const manufacturingCount = countStatus(
    "En fabricación"
  );

  const readyCount = countStatus(
    "Listo para recoger"
  );

  const sentCount = countStatus("Enviado");

  const totalOrders = data.manufacturingOrders.length;

  // Indicadores.
  const metricData = [
    {
      title: "Ingresos del día",
      value: formatCurrency(dailyRevenue),
      description: `${todayPayments.length} pagos recibidos hoy`,
      icon: Wallet,
      color: "text-[#168FDA]",
      background: "bg-[#E8F7FF]",
    },
    {
      title: "Pedidos nuevos",
      value: todayOrders.length.toString(),
      description: "Ventas registradas hoy",
      icon: ShoppingBag,
      color: "text-[#69B51E]",
      background: "bg-[#F1FBE7]",
    },
    {
      title: "En fabricación",
      value: manufacturingCount.toString(),
      description: "Órdenes en proceso",
      icon: Factory,
      color: "text-[#168FDA]",
      background: "bg-[#E8F7FF]",
    },
    {
      title: "Por despachar",
      value: readyCount.toString(),
      description: "Listas para recoger",
      icon: Truck,
      color: "text-[#69B51E]",
      background: "bg-[#F1FBE7]",
    },
  ];

  const statusCounts: Record<string, number> = {
    "Fórmula recibida": data.formulas.length,
    "Pendiente de fabricación": pendingManufacturing,
    "En fabricación": manufacturingCount,
    "Listo para recoger": readyCount,
    Enviado: sentCount,
  };

  const totalTracked =
    data.formulas.length +
    data.manufacturingOrders.length;

  // ==========================================
  // ACTIVIDAD RECIENTE
  // ==========================================

  const recentActivity = [
    ...data.orders.map((order) => ({
      id: order.id,
      title: `Pedido #${order.order_number}`,
      description: `${order.status} · ${order.payment_status}`,
      date: order.order_date,
      type: "order",
    })),

    ...data.manufacturingOrders.map((order) => ({
      id: order.id,
      title: `Orden de fabricación #${order.order_number}`,
      description: order.status,
      date: order.created_at,
      type: "manufacturing",
    })),

    ...data.formulas.map((formula) => ({
      id: formula.id,
      title: "Nueva fórmula médica",
      description: formula.status,
      date: formula.created_at,
      type: "formula",
    })),
  ]
    .sort(
      (a, b) =>
        new Date(b.date).getTime() -
        new Date(a.date).getTime()
    )
    .slice(0, 5);

  // ==========================================
  // ACTUALIZAR INFORMACIÓN
  // ==========================================

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
  };

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <div className="space-y-7">

      {/* HEADER */}
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-[#82909C]">
            Ortopédicos y Salud / Panel general
          </p>

          <h2 className="mt-1 text-sm font-semibold text-[#263746]">
            Dashboard
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            aria-label="Actualizar información"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#168FDA] shadow-sm transition hover:bg-[#E8F7FF] disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
          </button>

          <div className="hidden items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs text-[#82909C] shadow-sm sm:flex">
            <CalendarDays size={15} />
            Resumen operativo
          </div>

          <button
            type="button"
            aria-label="Notificaciones"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#168FDA] shadow-sm transition hover:bg-[#E8F7FF]"
          >
            <Bell size={19} />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#7CDA24]" />
          </button>

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3FB9FE] text-xs font-bold text-white shadow-md shadow-[#3FB9FE]/20">
            AD
          </div>
        </div>
      </header>

      {/* ERROR */}
      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          <CircleAlert size={19} className="mt-0.5 shrink-0" />

          <div>
            <p className="font-semibold">
              No fue posible cargar toda la información.
            </p>

            <p className="mt-1 text-xs">{error}</p>
          </div>
        </div>
      )}

      {/* WELCOME */}
      <section className="relative min-h-[280px] overflow-hidden rounded-[28px] bg-[#168FDA] p-6 text-white shadow-lg shadow-[#3FB9FE]/10 md:p-8">
        <img
          src="https://ortopedicos.co/wp-content/uploads/2026/11/cachorro.webp"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[78%_28%]"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-[#168FDA]/90 via-[#168FDA]/35 to-transparent" />

        <div className="relative z-10 max-w-xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1.5 text-xs font-medium text-white">
            <Sparkles size={14} />
            Tu espacio de trabajo
          </div>

          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            ¡Hola, equipo! 💙
          </h1>

          <p className="mt-3 max-w-md text-sm leading-6 text-white/90">
            Todo lo que necesitas para organizar tus pedidos,
            clientes y operaciones está aquí. ¡Hagamos que hoy
            sea un gran día!
          </p>

          <Link
            href="/fabricacion"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#168FDA] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <Plus size={17} />
            Nueva orden de fabricación
          </Link>
        </div>
      </section>

      {/* METRICS */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-[#263746]">
              Resumen de actividad
            </h2>

            <p className="mt-1 text-xs text-[#82909C]">
              Así se mueve tu operación hoy
            </p>
          </div>

          <span className="rounded-full bg-[#E8F7FF] px-3 py-1.5 text-[11px] font-semibold text-[#168FDA]">
            HOY
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metricData.map((metric) => {
            const Icon = metric.icon;

            return (
              <article
                key={metric.title}
                className="group rounded-[22px] border border-[#E7EEF3] bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#3FB9FE]/10"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-[#82909C]">
                      {metric.title}
                    </p>

                    <h3 className="mt-3 text-2xl font-bold tracking-tight text-[#263746] md:text-3xl">
                      {loading ? "—" : metric.value}
                    </h3>
                  </div>

                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl ${metric.background} ${metric.color}`}
                  >
                    <Icon size={21} />
                  </div>
                </div>

                <p className="mt-4 text-[11px] text-[#9AA8B2]">
                  {metric.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* MAIN GRID */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-5">

        {/* MANUFACTURING */}
        <article className="rounded-[24px] border border-[#E7EEF3] bg-white p-5 md:p-6 xl:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-[#263746]">
                Estado de fabricación
              </h2>

              <p className="mt-1 text-xs text-[#82909C]">
                Seguimiento de las órdenes de trabajo
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F7FF] text-[#168FDA]">
              <Factory size={19} />
            </div>
          </div>

          <div className="mt-7 space-y-5">
            {statuses.map((status) => {
              const count = statusCounts[status.name] || 0;

              const percentage =
                totalTracked > 0
                  ? Math.min(
                      (count / totalTracked) * 100,
                      100
                    )
                  : 0;

              return (
                <div key={status.name}>
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${status.color}`}
                      />

                      <span className="text-xs font-medium text-[#60717F]">
                        {status.name}
                      </span>
                    </div>

                    <span className="text-xs font-bold text-[#263746]">
                      {loading ? "—" : count}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-[#EFF4F7]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${status.color}`}
                      style={{
                        width: loading
                          ? "0%"
                          : `${percentage}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-7 flex items-center justify-between rounded-2xl bg-[#F4FAFD] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#168FDA]">
                <Package size={19} />
              </div>

              <div>
                <p className="text-xs font-bold text-[#263746]">
                  {loading
                    ? "Consultando órdenes..."
                    : `${totalOrders} órdenes de fabricación`}
                </p>

                <p className="mt-1 text-[10px] text-[#82909C]">
                  Consulta el detalle de fabricación.
                </p>
              </div>
            </div>

            <Link
              href="/ordenes"
              aria-label="Ir a órdenes"
              className="rounded-lg p-2 text-[#168FDA] transition hover:bg-white"
            >
              <ChevronRight size={19} />
            </Link>
          </div>
        </article>

        {/* PENDING */}
        <article className="rounded-[24px] border border-[#E7EEF3] bg-white p-5 md:p-6 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-[#263746]">
                Por resolver
              </h2>

              <p className="mt-1 text-xs text-[#82909C]">
                Pendientes de tu equipo
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1FBE7] text-[#69B51E]">
              <ClipboardList size={19} />
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {pendingItems.map((item, index) => {
              const Icon = item.icon;

              const count = [
                formulaCount,
                pendingManufacturing,
                readyCount,
                0,
              ][index];

              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-2xl bg-[#F7FAFC] p-3 transition hover:bg-[#E8F7FF]"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#168FDA]">
                      <Icon size={17} />
                    </div>

                    <span className="text-xs font-medium text-[#60717F]">
                      {item.name}
                    </span>
                  </div>

                  <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-[#60717F]">
                    {loading ? "—" : count}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex items-center gap-2 rounded-xl bg-[#F1FBE7] p-3 text-[#568F1D]">
            <CheckCircle2 size={17} />

            <span className="text-xs font-medium">
              {loading
                ? "Consultando pendientes..."
                : formulaCount +
                    pendingManufacturing +
                    readyCount ===
                  0
                  ? "¡Todo está al día!"
                  : "Hay tareas pendientes por gestionar."}
            </span>
          </div>
        </article>
      </section>

      {/* SHORTCUTS */}
      <section className="space-y-4">
        <div>
          <h2 className="font-bold text-[#263746]">
            ¿Qué necesitas hacer?
          </h2>

          <p className="mt-1 text-xs text-[#82909C]">
            Accede rápidamente a las tareas más comunes
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {shortcuts.map((shortcut) => {
            const Icon = shortcut.icon;

            return (
              <Link
                key={shortcut.title}
                href={shortcut.href}
                className="group flex items-center gap-3 rounded-[20px] border border-[#E7EEF3] bg-white p-4 transition-all duration-200 hover:-translate-y-1 hover:border-[#B9E7FC] hover:shadow-md hover:shadow-[#3FB9FE]/10"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${shortcut.color}`}
                >
                  <Icon size={22} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#263746]">
                    {shortcut.title}
                  </p>

                  <p className="mt-1 text-[10px] text-[#82909C]">
                    {shortcut.description}
                  </p>
                </div>

                <ArrowUpRight
                  size={17}
                  className="text-[#A0ADB7] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#168FDA]"
                />
              </Link>
            );
          })}
        </div>
      </section>

      {/* RECENT ACTIVITY */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <article className="rounded-[24px] border border-[#E7EEF3] bg-white p-5 md:p-6 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-[#263746]">
                Actividad reciente
              </h2>

              <p className="mt-1 text-xs text-[#82909C]">
                Los últimos movimientos registrados
              </p>
            </div>

            <Activity size={20} className="text-[#3FB9FE]" />
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs text-[#82909C]">
              Cargando actividad...
            </div>
          ) : recentActivity.length > 0 ? (
            <div className="mt-6 space-y-3">
              {recentActivity.map((item) => (
                <div
                  key={`${item.type}-${item.id}`}
                  className="flex items-center gap-3 rounded-2xl bg-[#F7FAFC] p-3"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#168FDA]">
                    {item.type === "order" ? (
                      <ShoppingBag size={18} />
                    ) : item.type === "manufacturing" ? (
                      <Factory size={18} />
                    ) : (
                      <ClipboardList size={18} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#263746]">
                      {item.title}
                    </p>

                    <p className="mt-1 text-[10px] text-[#82909C]">
                      {item.description}
                    </p>
                  </div>

                  <span className="shrink-0 text-[10px] text-[#9AA8B2]">
                    {formatDate(item.date)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F7FF] text-[#168FDA]">
                <Bell size={24} />
              </div>

              <p className="mt-4 text-sm font-semibold text-[#263746]">
                Todavía no hay movimientos
              </p>

              <p className="mt-2 max-w-xs text-xs leading-5 text-[#82909C]">
                Cuando tu equipo registre pedidos, órdenes o
                fórmulas, podrás consultar sus novedades aquí.
              </p>
            </div>
          )}
        </article>

        {/* CLIENTS */}
        <article className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#E8F7FF] to-[#F1FBE7] p-6">
          <div className="relative z-10">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#168FDA]">
              <Users size={21} />
            </div>

            <p className="mt-6 text-xs font-medium text-[#168FDA]">
              Nuestra comunidad
            </p>

            <h2 className="mt-2 text-3xl font-bold text-[#263746]">
              {loading ? "—" : data.patients.length}
            </h2>

            <p className="mt-1 text-xs text-[#60717F]">
              Clientes registrados
            </p>

            <Link
              href="/clientes"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#168FDA] transition hover:shadow-md"
            >
              Ver clientes
              <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="pointer-events-none absolute -bottom-12 -right-10 h-40 w-40 rounded-full border-[24px] border-white/40" />
        </article>
      </section>

      {/* FOOTER */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E7EEF3] py-5 text-[10px] text-[#9AA8B2]">
        <span>Ortopédicos y Salud SAS</span>
        <span>Panel interno de gestión · 2026</span>
      </footer>
    </div>
  );
}
