
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingBag,
  Factory,
  ClipboardList,
  Settings,
  LogOut,
  HeartPulse,
  Store,
  Warehouse,
  Calculator,
  ReceiptText,
  Truck,
  AlertTriangle,
  Workflow,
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
      { name: "Punto de venta", href: "/punto-venta", icon: Store },
      { name: "Productos y kits", href: "/productos", icon: Package },
      { name: "Inventario", href: "/inventario", icon: Warehouse },
      { name: "Contabilidad", href: "/contabilidad", icon: ReceiptText },
      { name: "Calculadora V20", href: "/calculadora-v20", icon: Calculator },
    ],
  },
  {
    title: "OPERACIONES",
    items: [
      { name: "Seguimiento operativo", href: "/seguimiento", icon: Workflow },
      { name: "Pedidos", href: "/pedidos", icon: ShoppingBag },
      { name: "Clientes", href: "/clientes", icon: Users },
      { name: "Fabricación", href: "/fabricacion", icon: Factory },
      { name: "Órdenes", href: "/ordenes", icon: ClipboardList },
      { name: "Despachos", href: "/despachos", icon: Truck },
      { name: "Incidencias", href: "/incidencias", icon: AlertTriangle },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <aside className="flex h-screen w-[230px] shrink-0 flex-col border-r border-[#E7EEF3] bg-white px-3 py-5">

      {/* MARCA */}
      <div className="mb-9 flex items-center gap-3 px-2">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center">
          <img
            src="https://ortopedicos.co/wp-content/uploads/2026/11/Branding-Ortopedicos-y-Salud.png"
            alt="Logo Ortopédicos y Salud"
            className="h-full w-full object-contain"
          />
        </div>

        <div>
          <h1 className="text-sm font-bold tracking-tight text-[#3FB9FE]">
            Ortopédicos
          </h1>
          <p className="text-xs font-medium text-[#7CDA24]">
            y Salud
          </p>
        </div>
      </div>

      {/* ESPACIO DE TRABAJO */}
      <div className="mb-7 rounded-2xl border border-[#DDF2FC] bg-[#F1FAFF] p-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#168FDA] shadow-sm">
            <HeartPulse size={18} />
          </div>

          <div>
            <p className="text-xs font-bold text-[#263746]">
              Espacio de trabajo
            </p>
            <p className="text-[10px] text-[#82909C]">
              Panel administrativo
            </p>
          </div>
        </div>
      </div>

      {/* NAVEGACIÓN */}
      <nav className="flex-1 space-y-6 overflow-y-auto pb-4">
        {menuItems.map((section) => (
          <div key={section.title}>
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.15em] text-[#A0ADB7]">
              {section.title}
            </p>

            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;

                const active =
                  mounted &&
                  (pathname === item.href ||
                    pathname.startsWith(`${item.href}/`));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group relative flex items-center justify-between rounded-xl px-3 py-3 text-[12px] transition-all duration-200 ${
                      active
                        ? "bg-[#E8F7FF] font-semibold text-[#168FDA]"
                        : "text-[#60717F] hover:bg-[#F1FAFF] hover:text-[#168FDA]"
                    }`}
                  >
                    <span
                      className={`absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full transition ${
                        active ? "bg-[#7CDA24]" : "bg-transparent"
                      }`}
                    />

                    <span className="flex items-center gap-3">
                      <Icon
                        size={18}
                        strokeWidth={1.9}
                        className={
                          active
                            ? "text-[#168FDA]"
                            : "text-[#82909C] group-hover:text-[#168FDA]"
                        }
                      />
                      {item.name}
                    </span>

                    {active && (
                      <ChevronRight
                        size={15}
                        className="text-[#168FDA]"
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* MENSAJE DE AYUDA */}
      <div className="mb-4 rounded-2xl border border-[#E4F4D6] bg-[#F5FBEF] p-3">
        <div className="mb-2 flex items-center gap-2 text-[#69B51E]">
          <HeartPulse size={17} />
          <span className="text-xs font-bold">
            ¡Todo en orden!
          </span>
        </div>

        <p className="text-[10px] leading-relaxed text-[#718B5B]">
          Mantén tus pedidos y actividades organizados desde un solo lugar.
        </p>
      </div>

      {/* CONFIGURACIÓN */}
      <div className="border-t border-[#E7EEF3] pt-3">
        <Link
          href="/configuracion"
          className="flex items-center gap-3 rounded-xl px-3 py-3 text-xs text-[#60717F] transition hover:bg-[#E8F7FF] hover:text-[#168FDA]"
        >
          <Settings size={18} />
          Configuración
        </Link>

        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-xs text-[#82909C] transition hover:bg-red-50 hover:text-red-500"
        >
          <LogOut size={18} />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
