
import Link from "next/link";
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
  HeartPulse,
  Package,
  Plus,
  ShoppingBag,
  Sparkles,
  Truck,
  Users,
  Wallet,
} from "lucide-react";

const metrics = [
  {
    title: "Ventas del día",
    value: "$0",
    description: "Ingresos registrados",
    icon: Wallet,
    color: "text-[#8066CC]",
    background: "bg-[#F0EAFF]",
  },
  {
    title: "Pedidos nuevos",
    value: "0",
    description: "Registrados hoy",
    icon: ShoppingBag,
    color: "text-[#459B7A]",
    background: "bg-[#E6F6EF]",
  },
  {
    title: "En fabricación",
    value: "0",
    description: "Órdenes en proceso",
    icon: Factory,
    color: "text-[#D49A50]",
    background: "bg-[#FFF3E2]",
  },
  {
    title: "Por despachar",
    value: "0",
    description: "Entregas pendientes",
    icon: Truck,
    color: "text-[#5789CE]",
    background: "bg-[#EAF2FF]",
  },
];

const shortcuts = [
  {
    title: "Registrar cliente",
    description: "Añadir un nuevo paciente",
    href: "/clientes",
    icon: Users,
    color: "bg-[#F0EAFF] text-[#8066CC]",
  },
  {
    title: "Crear pedido",
    description: "Registrar una nueva venta",
    href: "/pedidos",
    icon: ShoppingBag,
    color: "bg-[#E6F6EF] text-[#459B7A]",
  },
  {
    title: "Orden de fabricación",
    description: "Gestionar una fabricación",
    href: "/fabricacion",
    icon: Factory,
    color: "bg-[#FFF3E2] text-[#D49A50]",
  },
  {
    title: "Nuevo despacho",
    description: "Registrar un envío",
    href: "/despachos",
    icon: Truck,
    color: "bg-[#EAF2FF] text-[#5789CE]",
  },
];

const statuses = [
  { name: "Fórmula recibida", color: "bg-[#75A9E8]" },
  { name: "Pendiente de fabricación", color: "bg-[#E8B76D]" },
  { name: "En fabricación", color: "bg-[#A58AE5]" },
  { name: "Listo para recoger", color: "bg-[#79C6A4]" },
  { name: "Enviado", color: "bg-[#9CA3B5]" },
];

const pendingItems = [
  { name: "Pedidos por confirmar", icon: ShoppingBag },
  { name: "Órdenes por fabricar", icon: Factory },
  { name: "Despachos pendientes", icon: Truck },
  { name: "Incidencias abiertas", icon: CircleAlert },
];

export default function DashboardPage() {
  return (
    <div className="space-y-7">

      {/* HEADER */}
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-[#9A91AD]">
            Ortopédicos y Salud / Panel general
          </p>
          <h2 className="mt-1 text-sm font-semibold text-[#51476A]">
            Dashboard
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs text-[#827B91] shadow-sm sm:flex">
            <CalendarDays size={15} />
            Resumen operativo
          </div>

          <button
            type="button"
            aria-label="Notificaciones"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#827B91] shadow-sm transition hover:bg-[#F0EAFF]"
          >
            <Bell size={19} />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#A58AE5]" />
          </button>

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8066CC] text-xs font-bold text-white shadow-md shadow-[#8066CC]/20">
            AD
          </div>
        </div>
      </header>

      {/* WELCOME */}
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#8066CC] via-[#927BD8] to-[#B09BEA] p-6 text-white shadow-lg shadow-[#8066CC]/10 md:p-8">
        <div className="relative z-10 max-w-xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white">
            <Sparkles size={14} />
            Tu espacio de trabajo
          </div>

          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            ¡Hola, equipo! 💜
          </h1>

          <p className="mt-3 max-w-md text-sm leading-6 text-white/80">
            Todo lo que necesitas para organizar tus pedidos,
            clientes y operaciones está aquí. ¡Hagamos que hoy
            sea un gran día!
          </p>

          <Link
            href="/pedidos"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#7056BC] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <Plus size={17} />
            Crear un pedido
          </Link>
        </div>

        <div className="pointer-events-none absolute -right-8 -top-16 h-64 w-64 rounded-full border-[35px] border-white/10" />
        <div className="pointer-events-none absolute -bottom-24 right-32 h-52 w-52 rounded-full bg-white/10" />

        <div className="pointer-events-none absolute bottom-7 right-10 hidden h-28 w-28 items-center justify-center rounded-[30px] bg-white/15 backdrop-blur-sm lg:flex">
          <HeartPulse size={62} strokeWidth={1.3} />
        </div>

        <div className="pointer-events-none absolute right-44 top-8 hidden text-white/50 lg:block">
          <Sparkles size={27} />
        </div>
      </section>

      {/* METRICS */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-[#413852]">
              Resumen de actividad
            </h2>
            <p className="mt-1 text-xs text-[#9A91AD]">
              Así se mueve tu operación hoy
            </p>
          </div>

          <span className="rounded-full bg-[#F0EAFF] px-3 py-1.5 text-[11px] font-semibold text-[#8066CC]">
            HOY
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => {
            const Icon = metric.icon;

            return (
              <article
                key={metric.title}
                className="group rounded-[22px] border border-[#EEEAF5] bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#8066CC]/5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-[#938BA1]">
                      {metric.title}
                    </p>
                    <h3 className="mt-3 text-3xl font-bold tracking-tight text-[#413852]">
                      {metric.value}
                    </h3>
                  </div>

                  <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${metric.background} ${metric.color}`}>
                    <Icon size={21} />
                  </div>
                </div>

                <p className="mt-4 text-[11px] text-[#A9A2B5]">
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
        <article className="rounded-[24px] border border-[#EEEAF5] bg-white p-5 md:p-6 xl:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-[#413852]">
                Estado de fabricación
              </h2>
              <p className="mt-1 text-xs text-[#9A91AD]">
                Seguimiento de las órdenes de trabajo
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0EAFF] text-[#8066CC]">
              <Factory size={19} />
            </div>
          </div>

          <div className="mt-7 space-y-5">
            {statuses.map((status) => (
              <div key={status.name}>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${status.color}`} />
                    <span className="text-xs font-medium text-[#756D83]">
                      {status.name}
                    </span>
                  </div>

                  <span className="text-xs font-bold text-[#51476A]">
                    0
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-[#F3F0F8]">
                  <div className={`h-full w-0 rounded-full ${status.color}`} />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-7 flex items-center justify-between rounded-2xl bg-[#F8F6FC] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#8066CC]">
                <Package size={19} />
              </div>
              <div>
                <p className="text-xs font-bold text-[#51476A]">
                  Aún no hay órdenes
                </p>
                <p className="mt-1 text-[10px] text-[#9A91AD]">
                  Aquí aparecerá el progreso de fabricación.
                </p>
              </div>
            </div>

            <Link
              href="/fabricacion"
              aria-label="Ir a fabricación"
              className="rounded-lg p-2 text-[#8066CC] transition hover:bg-white"
            >
              <ChevronRight size={19} />
            </Link>
          </div>
        </article>

        {/* PENDING */}
        <article className="rounded-[24px] border border-[#EEEAF5] bg-white p-5 md:p-6 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-[#413852]">
                Por resolver
              </h2>
              <p className="mt-1 text-xs text-[#9A91AD]">
                Pendientes de tu equipo
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3E2] text-[#D49A50]">
              <ClipboardList size={19} />
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {pendingItems.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-2xl bg-[#FAF9FC] p-3 transition hover:bg-[#F3EFFB]"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#8978B7]">
                      <Icon size={17} />
                    </div>

                    <span className="text-xs font-medium text-[#756D83]">
                      {item.name}
                    </span>
                  </div>

                  <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-[#8E84A2]">
                    0
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex items-center gap-2 rounded-xl bg-[#EAF7F0] p-3 text-[#4A9778]">
            <CheckCircle2 size={17} />
            <span className="text-xs font-medium">
              ¡Todo está al día!
            </span>
          </div>
        </article>
      </section>

      {/* SHORTCUTS */}
      <section className="space-y-4">
        <div>
          <h2 className="font-bold text-[#413852]">
            ¿Qué necesitas hacer?
          </h2>
          <p className="mt-1 text-xs text-[#9A91AD]">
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
                className="group flex items-center gap-3 rounded-[20px] border border-[#EEEAF5] bg-white p-4 transition-all duration-200 hover:-translate-y-1 hover:border-[#D8C9F8] hover:shadow-md hover:shadow-[#8066CC]/5"
              >
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${shortcut.color}`}>
                  <Icon size={22} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#51476A]">
                    {shortcut.title}
                  </p>
                  <p className="mt-1 text-[10px] text-[#9A91AD]">
                    {shortcut.description}
                  </p>
                </div>

                <ArrowUpRight
                  size={17}
                  className="text-[#B7AEC9] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#8066CC]"
                />
              </Link>
            );
          })}
        </div>
      </section>

      {/* RECENT ACTIVITY */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <article className="rounded-[24px] border border-[#EEEAF5] bg-white p-5 md:p-6 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-[#413852]">
                Actividad reciente
              </h2>
              <p className="mt-1 text-xs text-[#9A91AD]">
                Los últimos movimientos de tu equipo
              </p>
            </div>

            <Activity size={20} className="text-[#A58AE5]" />
          </div>

          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3EEFF] text-[#8066CC]">
              <Bell size={24} />
            </div>

            <p className="mt-4 text-sm font-semibold text-[#51476A]">
              Todavía no hay movimientos
            </p>

            <p className="mt-2 max-w-xs text-xs leading-5 text-[#A49BAF]">
              Cuando tu equipo registre pedidos, clientes o
              fabricaciones, podrás consultar sus novedades aquí.
            </p>
          </div>
        </article>

        {/* CLIENTS */}
        <article className="relative overflow-hidden rounded-[24px] bg-[#EAE3FC] p-6">
          <div className="relative z-10">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#8066CC]">
              <Users size={21} />
            </div>

            <p className="mt-6 text-xs font-medium text-[#8472B5]">
              Nuestra comunidad
            </p>

            <h2 className="mt-2 text-3xl font-bold text-[#514076]">
              0
            </h2>

            <p className="mt-1 text-xs text-[#8472B5]">
              Clientes registrados
            </p>

            <Link
              href="/clientes"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#7056BC] transition hover:shadow-md"
            >
              Ver clientes
              <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="pointer-events-none absolute -bottom-12 -right-10 h-40 w-40 rounded-full border-[24px] border-white/30" />
        </article>
      </section>

      {/* FOOTER */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEEAF5] py-5 text-[10px] text-[#AAA2B6]">
        <span>Ortopédicos y Salud SAS</span>
        <span>Panel interno de gestión · 2026</span>
      </footer>
    </div>
  );
}
