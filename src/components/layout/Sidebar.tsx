
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ShoppingBag,
  Factory,
  Truck,
  AlertCircle,
  Settings,
  LogOut,
  Package,
  HeartPulse,
  Sparkles,
  ChevronRight,
} from "lucide-react";

const menuItems = [
  {
    title: "GENERAL",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "GESTIÓN",
    items: [
      { name: "Clientes", href: "/clientes", icon: Users },
      { name: "Pedidos", href: "/pedidos", icon: ShoppingBag },
      { name: "Fabricación", href: "/fabricacion", icon: Factory },
      { name: "Despachos", href: "/despachos", icon: Truck },
      { name: "Incidencias", href: "/incidencias", icon: AlertCircle },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-[#EEE8F8] bg-white px-4 py-5">

      {/* Marca */}
      <div className="mb-9 flex items-center gap-3 px-2">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8066CC] text-white shadow-lg shadow-[#8066CC]/20">
          <HeartPulse size={25} strokeWidth={2} />
        </div>

        <div>
          <h1 className="text-sm font-bold tracking-tight text-[#352D4D]">
            Ortopédicos
          </h1>
          <p className="text-xs font-medium text-[#958BAA]">
            y Salud
          </p>
        </div>
      </div>

      {/* Perfil */}
      <div className="mb-8 rounded-2xl bg-[#F5F1FF] p-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#8066CC]">
            <Sparkles size={18} />
          </div>
          <div>
            <p className="text-xs font-bold text-[#51436F]">
              Espacio de trabajo
            </p>
            <p className="text-[10px] text-[#9A8DB8]">
              Panel administrativo
            </p>
          </div>
        </div>
      </div>

      {/* Navegación */}
      <nav className="flex-1 space-y-7 overflow-y-auto">
        {menuItems.map((section) => (
          <div key={section.title}>
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.16em] text-[#B1A8C3]">
              {section.title}
            </p>

            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group flex items-center justify-between rounded-xl px-3 py-3 text-sm transition-all duration-200 ${
                      active
                        ? "bg-[#8066CC] font-semibold text-white shadow-md shadow-[#8066CC]/20"
                        : "text-[#827B91] hover:bg-[#F5F1FF] hover:text-[#7056BC]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon size={19} strokeWidth={1.9} />
                      {item.name}
                    </span>

                    {active && <ChevronRight size={16} />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Ayuda */}
      <div className="mb-4 rounded-2xl bg-[#EAF7F1] p-3">
        <div className="mb-2 flex items-center gap-2 text-[#438C70]">
          <HeartPulse size={18} />
          <span className="text-xs font-bold">¡Todo en orden!</span>
        </div>
        <p className="text-[11px] leading-relaxed text-[#709B89]">
          Mantén tus pedidos y actividades organizados desde un solo lugar.
        </p>
      </div>

      {/* Configuración */}
      <div className="border-t border-[#F0ECF6] pt-4">
        <Link
          href="/configuracion"
          className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-[#827B91] transition hover:bg-[#F5F1FF] hover:text-[#7056BC]"
        >
          <Settings size={19} />
          Configuración
        </Link>

        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-[#A39BAD] transition hover:bg-red-50 hover:text-red-500"
        >
          <LogOut size={19} />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
