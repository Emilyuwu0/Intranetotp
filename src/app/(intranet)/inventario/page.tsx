
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "../../../lib/subpbase/client";
import {
  Search,
  RefreshCw,
  Package,
  Boxes,
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
  Warehouse,
  AlertTriangle,
  Plus,
  X,
  Loader2,
  TrendingUp,
  SlidersHorizontal,
  ChevronDown,
  CalendarDays,
  ClipboardList,
} from "lucide-react";

type Product = {
  id: string;
  sku: string | null;
  name: string;
  product_type: "product" | "kit";
  unit: string;
  cost_price: number;
  sale_price: number;
  track_inventory: boolean;
  is_active: boolean;
  category_id: string | null;
};

type Location = {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
};

type Movement = {
  id: string;
  product_id: string;
  location_id: string;
  movement_type: string;
  quantity: number;
  notes: string | null;
  created_at: string;
  product?: { name: string; sku: string | null } | null;
  location?: { name: string } | null;
};

const MOVEMENT_LABELS: Record<string, string> = {
  purchase: "Compra",
  sale: "Venta",
  order: "Pedido",
  manufacturing_consumption: "Consumo fabricación",
  manufacturing_production: "Producción",
  return: "Devolución",
  adjustment: "Ajuste",
};

const MOVEMENT_COLORS: Record<string, string> = {
  purchase: "bg-emerald-50 text-emerald-700",
  return: "bg-blue-50 text-blue-700",
  manufacturing_production: "bg-violet-50 text-violet-700",
  sale: "bg-rose-50 text-rose-700",
  order: "bg-orange-50 text-orange-700",
  manufacturing_consumption: "bg-amber-50 text-amber-700",
  adjustment: "bg-slate-100 text-slate-700",
};

export default function InventarioPage() {
  const supabase = createClient();

  const [products, setProducts] = useState<Product[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"stock" | "movements">("stock");
  const [selectedLocation, setSelectedLocation] = useState("all");

  const loadData = useCallback(async () => {
    setRefreshing(true);
    setError("");

    try {
      const [productsResult, locationsResult, movementsResult] =
        await Promise.all([
          supabase
            .from("products")
            .select(
              "id, sku, name, product_type, unit, cost_price, sale_price, track_inventory, is_active, category_id"
            )
            .eq("is_active", true)
            .order("name"),

          supabase
            .from("inventory_locations")
            .select("id, name, description, is_active")
            .eq("is_active", true)
            .order("name"),

          supabase
            .from("inventory_movements")
            .select(
              "id, product_id, location_id, movement_type, quantity, notes, created_at, product:products(name, sku), location:inventory_locations(name)"
            )
            .order("created_at", { ascending: false })
            .limit(500),
        ]);

      if (productsResult.error) throw productsResult.error;
      if (locationsResult.error) throw locationsResult.error;
      if (movementsResult.error) throw movementsResult.error;

      setProducts((productsResult.data || []) as Product[]);
      setLocations((locationsResult.data || []) as Location[]);
      setMovements((movementsResult.data || []) as Movement[]);
    } catch (err: unknown) {
      console.error("Error cargando inventario:", err);
      setError(
        err instanceof Error
          ? err.message
          : "No fue posible cargar el inventario."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stockRows = useMemo(() => {
    const inventoryProducts = products.filter(
      (product) => product.product_type === "product" && product.track_inventory
    );

    return inventoryProducts.map((product) => {
      const productMovements = movements.filter(
        (movement) => movement.product_id === product.id
      );

      const locationStocks = locations.map((location) => {
        const locationMovements = productMovements.filter(
          (movement) => movement.location_id === location.id
        );

        const quantity = locationMovements.reduce((total, movement) => {
          const incoming = [
            "purchase",
            "return",
            "manufacturing_production",
          ].includes(movement.movement_type);

          const outgoing = [
            "sale",
            "order",
            "manufacturing_consumption",
          ].includes(movement.movement_type);

          if (incoming) return total + Number(movement.quantity);
          if (outgoing) return total - Number(movement.quantity);

          // Los ajustes requieren conocer su intención.
          return total;
        }, 0);

        return {
          locationId: location.id,
          locationName: location.name,
          quantity,
        };
      });

      return {
        ...product,
        locationStocks,
        totalStock: locationStocks.reduce(
          (total, location) => total + location.quantity,
          0
        ),
      };
    });
  }, [products, movements, locations]);

  const filteredStock = useMemo(() => {
    const term = search.toLowerCase().trim();

    return stockRows.filter((product) => {
      const matchesSearch =
        !term ||
        product.name.toLowerCase().includes(term) ||
        (product.sku || "").toLowerCase().includes(term);

      const matchesLocation =
        selectedLocation === "all" ||
        product.locationStocks.some(
          (location) =>
            location.locationId === selectedLocation &&
            location.quantity !== 0
        );

      return matchesSearch && matchesLocation;
    });
  }, [stockRows, search, selectedLocation]);

  const totalUnits = stockRows.reduce(
    (total, product) => total + product.totalStock,
    0
  );

  const inventoryValue = stockRows.reduce(
    (total, product) => total + product.totalStock * product.cost_price,
    0
  );

  const productsWithoutStock = stockRows.filter(
    (product) => product.totalStock <= 0
  ).length;

  const recentMovements = movements.slice(0, 8);

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0,
    }).format(value);

  const formatDate = (value: string) =>
    new Date(value).toLocaleString("es-CO", {
      dateStyle: "medium",
      timeStyle: "short",
    });

  return (
    <div className="flex h-full min-h-0 flex-col gap-6 overflow-y-auto bg-[#F7FAFC] p-5 md:p-8">
      {/* Encabezado */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#168FDA]">
            <Warehouse size={16} />
            Gestión de inventario
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17354A] md:text-3xl">
            Inventario
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Controla existencias, ubicaciones y movimientos de tus productos.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#DCEAF2] bg-white px-4 py-2.5 text-sm font-semibold text-[#17354A] shadow-sm transition hover:bg-[#F1F9FD] disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Actualizar
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">No se pudo cargar el inventario</p>
            <p className="mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Indicadores */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#E7EFF4] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Unidades disponibles</span>
            <div className="rounded-xl bg-blue-50 p-2.5 text-[#168FDA]">
              <Boxes size={19} />
            </div>
          </div>
          <p className="mt-4 text-2xl font-bold text-[#17354A]">
            {loading ? "—" : totalUnits.toLocaleString("es-CO")}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Según movimientos registrados
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7EFF4] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Valor del inventario</span>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
              <TrendingUp size={19} />
            </div>
          </div>
          <p className="mt-4 text-2xl font-bold text-[#17354A]">
            {loading ? "—" : formatCurrency(inventoryValue)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Calculado al costo de compra
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7EFF4] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Productos controlados</span>
            <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
              <Package size={19} />
            </div>
          </div>
          <p className="mt-4 text-2xl font-bold text-[#17354A]">
            {loading ? "—" : stockRows.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Productos con seguimiento de stock
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7EFF4] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Sin existencias</span>
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
              <AlertTriangle size={19} />
            </div>
          </div>
          <p className="mt-4 text-2xl font-bold text-[#17354A]">
            {loading ? "—" : productsWithoutStock}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Productos en cero o negativo
          </p>
        </div>
      </div>

      {/* Pestañas */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EDF2]">
        <div className="flex gap-6">
          <button
            onClick={() => setActiveTab("stock")}
            className={`border-b-2 px-1 pb-3 text-sm font-semibold transition ${
              activeTab === "stock"
                ? "border-[#168FDA] text-[#168FDA]"
                : "border-transparent text-slate-400 hover:text-slate-700"
            }`}
          >
            <span className="flex items-center gap-2">
              <Boxes size={17} />
              Existencias
            </span>
          </button>

          <button
            onClick={() => setActiveTab("movements")}
            className={`border-b-2 px-1 pb-3 text-sm font-semibold transition ${
              activeTab === "movements"
                ? "border-[#168FDA] text-[#168FDA]"
                : "border-transparent text-slate-400 hover:text-slate-700"
            }`}
          >
            <span className="flex items-center gap-2">
              <History size={17} />
              Movimientos
            </span>
          </button>
        </div>

        <div className="pb-2 text-xs text-slate-400">
          {locations.length} ubicación(es) activa(s)
        </div>
      </div>

      {activeTab === "stock" ? (
        <section className="overflow-hidden rounded-2xl border border-[#E7EFF4] bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-[#EDF2F6] p-5 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-bold text-[#17354A]">
                Existencias por producto
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Consulta las unidades disponibles en cada ubicación.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar producto o código..."
                  className="w-full rounded-xl border border-[#E2EAF0] bg-[#FBFDFF] py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#3FB9FE] sm:w-64"
                />
              </div>

              <div className="relative">
                <SlidersHorizontal
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <select
                  value={selectedLocation}
                  onChange={(event) => setSelectedLocation(event.target.value)}
                  className="w-full appearance-none rounded-xl border border-[#E2EAF0] bg-[#FBFDFF] py-2.5 pl-9 pr-9 text-sm outline-none focus:border-[#3FB9FE] sm:w-48"
                >
                  <option value="all">Todas las ubicaciones</option>
                  {locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-sm text-slate-400">
              <Loader2 size={19} className="animate-spin" />
              Cargando existencias...
            </div>
          ) : filteredStock.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-4 rounded-2xl bg-[#F0F8FD] p-4 text-[#168FDA]">
                <Package size={30} />
              </div>
              <h3 className="font-bold text-[#17354A]">
                {products.length === 0
                  ? "Todavía no hay productos"
                  : "No encontramos productos"}
              </h3>
              <p className="mt-2 max-w-md text-sm text-slate-400">
                {products.length === 0
                  ? "Primero registra productos en el módulo Productos y Kits. Después podrás controlar sus existencias aquí."
                  : "Prueba con otro nombre, código o ubicación."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-[#F8FBFD] text-xs uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Producto</th>
                    <th className="px-5 py-4 font-semibold">Código</th>
                    <th className="px-5 py-4 font-semibold">Ubicaciones</th>
                    <th className="px-5 py-4 text-right font-semibold">Total</th>
                    <th className="px-5 py-4 text-right font-semibold">Costo unitario</th>
                    <th className="px-5 py-4 text-right font-semibold">Valor total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2F6]">
                  {filteredStock.map((product) => (
                    <tr
                      key={product.id}
                      className="transition hover:bg-[#F8FCFE]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#17354A]">
                          {product.name}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {product.unit || "Unidad"}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {product.sku || "—"}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          {product.locationStocks.map((location) => (
                            <span
                              key={location.locationId}
                              className="rounded-lg bg-[#F0F7FB] px-2.5 py-1.5 text-xs text-[#35627E]"
                            >
                              {location.locationName}:{" "}
                              <strong>{location.quantity}</strong>
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span
                          className={`font-bold ${
                            product.totalStock <= 0
                              ? "text-rose-600"
                              : "text-[#17354A]"
                          }`}
                        >
                          {product.totalStock}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right text-slate-500">
                        {formatCurrency(product.cost_price)}
                      </td>
                      <td className="px-5 py-4 text-right font-semibold text-[#17354A]">
                        {formatCurrency(
                          product.totalStock * product.cost_price
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-[#EDF2F6] px-5 py-3 text-xs text-slate-400">
            Mostrando {filteredStock.length} de {stockRows.length} productos.
          </div>
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-[#E7EFF4] bg-white shadow-sm">
          <div className="border-b border-[#EDF2F6] p-5">
            <h2 className="font-bold text-[#17354A]">Historial de movimientos</h2>
            <p className="mt-1 text-xs text-slate-400">
              Últimos movimientos registrados en el inventario.
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-sm text-slate-400">
              <Loader2 size={19} className="animate-spin" />
              Cargando movimientos...
            </div>
          ) : recentMovements.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-4 rounded-2xl bg-[#F0F8FD] p-4 text-[#168FDA]">
                <History size={30} />
              </div>
              <h3 className="font-bold text-[#17354A]">
                Todavía no hay movimientos
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                Cuando registres compras, ventas o movimientos de fabricación,
                aparecerán aquí.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[#F8FBFD] text-xs uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Fecha</th>
                    <th className="px-5 py-4 font-semibold">Producto</th>
                    <th className="px-5 py-4 font-semibold">Movimiento</th>
                    <th className="px-5 py-4 font-semibold">Ubicación</th>
                    <th className="px-5 py-4 text-right font-semibold">Cantidad</th>
                    <th className="px-5 py-4 font-semibold">Notas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2F6]">
                  {recentMovements.map((movement) => (
                    <tr
                      key={movement.id}
                      className="transition hover:bg-[#F8FCFE]"
                    >
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                        {formatDate(movement.created_at)}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#17354A]">
                          {movement.product?.name || "Producto"}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {movement.product?.sku || "Sin código"}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                            MOVEMENT_COLORS[movement.movement_type] ||
                            "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {MOVEMENT_LABELS[movement.movement_type] ||
                            movement.movement_type}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {movement.location?.name || "—"}
                      </td>
                      <td className="px-5 py-4 text-right font-bold text-[#17354A]">
                        {movement.quantity}
                      </td>
                      <td className="max-w-[220px] truncate px-5 py-4 text-xs text-slate-400">
                        {movement.notes || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Información de ubicaciones */}
      <section className="rounded-2xl border border-[#DCECF7] bg-gradient-to-r from-[#F0F9FF] to-white p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-white p-2.5 text-[#168FDA] shadow-sm">
            <Warehouse size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-[#17354A]">Ubicaciones de inventario</h3>
            <p className="mt-1 text-sm text-slate-500">
              Las existencias se calculan a partir de los movimientos registrados
              por ubicación. Los kits no manejan stock independiente.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {locations.map((location) => (
                <span
                  key={location.id}
                  className="rounded-lg border border-[#DCECF7] bg-white px-3 py-2 text-xs font-semibold text-[#35627E]"
                >
                  <Warehouse size={13} className="mr-1 inline" />
                  {location.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
