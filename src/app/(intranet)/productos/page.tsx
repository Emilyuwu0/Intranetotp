
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "../../../lib/subpbase/client";
import {
  Search,
  Plus,
  Package,
  Boxes,
  Tags,
  Edit3,
  Power,
  X,
  Loader2,
  DollarSign,
  AlertCircle,
  RefreshCw,
  Layers3,
  Trash2,
  Save,
  Calculator,
  PackagePlus,
  Truck,
  Users,
  Building2,
  FileSpreadsheet,
  CheckCircle2,
  MapPin,
  Phone,
  Mail,
  User,
  Hash,
  ArrowUpRight,
} from "lucide-react";

type Category = {
  id: string;
  name: string;
  slug: string | null;
  is_active: boolean;
};

type Supplier = {
  id: string;
  name: string;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  document_number: string | null;
  address: string | null;
  city: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
};

type Product = {
  id: string;
  sku: string | null;
  barcode: string | null;
  name: string;
  description: string | null;
  category_id: string | null;
  supplier_id: string | null;
  product_type: "product" | "kit";
  unit: string;
  cost_price: number;
  sale_price: number;
  tax_rate: number;
  track_inventory: boolean;
  is_active: boolean;
  created_at: string;
};

type KitItem = {
  id?: string;
  kit_id: string;
  product_id: string;
  quantity: number;
};

type KitComponent = {
  product_id: string;
  quantity: number;
};

type Tab =
  | "all"
  | "products"
  | "kits"
  | "categories"
  | "suppliers";

const emptyForm = {
  name: "",
  sku: "",
  barcode: "",
  description: "",
  category_id: "",
  supplier_id: "",
  product_type: "product" as "product" | "kit",
  unit: "unidad",
  cost_price: "0",
  sale_price: "0",
  tax_rate: "0",
  track_inventory: true,
  is_active: true,
};

const emptySupplierForm = {
  name: "",
  contact_name: "",
  phone: "",
  email: "",
  document_number: "",
  address: "",
  city: "",
  notes: "",
  is_active: true,
};

const money = (value: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value || 0);

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-100";

export default function ProductosPage() {
  const supabase = useMemo(() => createClient(), []);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [categoryModal, setCategoryModal] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const [supplierModal, setSupplierModal] = useState(false);
  const [editingSupplierId, setEditingSupplierId] = useState<string | null>(null);
  const [supplierSaving, setSupplierSaving] = useState(false);
  const [supplierSearch, setSupplierSearch] = useState("");
  const [supplierForm, setSupplierForm] = useState(emptySupplierForm);

  // Administrador de composición de kits
  const [kitModalOpen, setKitModalOpen] = useState(false);
  const [selectedKit, setSelectedKit] = useState<Product | null>(null);
  const [kitComponents, setKitComponents] = useState<KitComponent[]>([]);
  const [kitSearch, setKitSearch] = useState("");
  const [kitLoading, setKitLoading] = useState(false);
  const [kitSaving, setKitSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    const [productsResult, categoriesResult, suppliersResult] =
      await Promise.all([
        supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("product_categories")
          .select("*")
          .order("name"),

        supabase
          .from("suppliers")
          .select("*")
          .order("name"),
      ]);

    if (productsResult.error) {
      setError(
        `No se pudieron cargar los productos: ${productsResult.error.message}`
      );
    } else {
      setProducts((productsResult.data || []) as Product[]);
    }

    if (categoriesResult.error) {
      setError((previous) =>
        previous
          ? `${previous} | Categorías: ${categoriesResult.error.message}`
          : `No se pudieron cargar las categorías: ${categoriesResult.error.message}`
      );
    } else {
      setCategories((categoriesResult.data || []) as Category[]);
    }

    if (suppliersResult.error) {
      setError((previous) =>
        previous
          ? `${previous} | Proveedores: ${suppliersResult.error.message}`
          : `No se pudieron cargar los proveedores: ${suppliersResult.error.message}`
      );
    } else {
      setSuppliers((suppliersResult.data || []) as Supplier[]);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ---------------------------------------------------------
  // FILTROS Y ESTADÍSTICAS
  // ---------------------------------------------------------

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const term = search.toLowerCase().trim();

      const matchesSearch =
        !term ||
        product.name.toLowerCase().includes(term) ||
        (product.sku || "").toLowerCase().includes(term) ||
        (product.barcode || "").toLowerCase().includes(term);

      const matchesCategory =
        categoryFilter === "all" ||
        product.category_id === categoryFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active"
          ? product.is_active
          : !product.is_active);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, search, categoryFilter, statusFilter]);

  const visibleProducts = useMemo(() => {
    if (activeTab === "products") {
      return filteredProducts.filter(
        (product) => product.product_type === "product"
      );
    }

    if (activeTab === "kits") {
      return filteredProducts.filter(
        (product) => product.product_type === "kit"
      );
    }

    return filteredProducts;
  }, [filteredProducts, activeTab]);

  const filteredSuppliers = useMemo(() => {
    const term = supplierSearch.toLowerCase().trim();

    return suppliers.filter((supplier) => {
      return (
        !term ||
        supplier.name.toLowerCase().includes(term) ||
        (supplier.contact_name || "").toLowerCase().includes(term) ||
        (supplier.document_number || "").toLowerCase().includes(term) ||
        (supplier.phone || "").toLowerCase().includes(term) ||
        (supplier.email || "").toLowerCase().includes(term)
      );
    });
  }, [suppliers, supplierSearch]);

  const stats = useMemo(
    () => ({
      total: products.filter((p) => p.product_type === "product").length,
      active: products.filter(
        (p) => p.product_type === "product" && p.is_active
      ).length,
      kits: products.filter((p) => p.product_type === "kit").length,
      categories: categories.filter((c) => c.is_active).length,
      suppliers: suppliers.filter((s) => s.is_active).length,
    }),
    [products, categories, suppliers]
  );

  // ---------------------------------------------------------
  // CÁLCULOS DE KITS
  // ---------------------------------------------------------

  const kitCost = useMemo(() => {
    return kitComponents.reduce((total, item) => {
      const product = products.find((p) => p.id === item.product_id);
      return (
        total +
        (Number(product?.cost_price) || 0) * item.quantity
      );
    }, 0);
  }, [kitComponents, products]);

  const kitSalePrice = Number(selectedKit?.sale_price) || 0;
  const kitProfit = kitSalePrice - kitCost;
  const kitMargin =
    kitSalePrice > 0 ? (kitProfit / kitSalePrice) * 100 : 0;

  const availableComponents = useMemo(() => {
    const term = kitSearch.toLowerCase().trim();

    return products.filter((product) => {
      if (product.product_type !== "product" || !product.is_active) {
        return false;
      }

      if (selectedKit?.id === product.id) return false;

      if (
        kitComponents.some(
          (item) => item.product_id === product.id
        )
      ) {
        return false;
      }

      return (
        !term ||
        product.name.toLowerCase().includes(term) ||
        (product.sku || "").toLowerCase().includes(term) ||
        (product.barcode || "").toLowerCase().includes(term)
      );
    });
  }, [products, kitSearch, kitComponents, selectedKit]);

  // ---------------------------------------------------------
  // PRODUCTOS
  // ---------------------------------------------------------

  function openNew(productType: "product" | "kit" = "product") {
    setEditingId(null);
    setForm({
      ...emptyForm,
      product_type: productType,
      unit: productType === "kit" ? "kit" : "unidad",
      track_inventory: productType !== "kit",
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function openEdit(product: Product) {
    setEditingId(product.id);

    setForm({
      name: product.name,
      sku: product.sku || "",
      barcode: product.barcode || "",
      description: product.description || "",
      category_id: product.category_id || "",
      supplier_id: product.supplier_id || "",
      product_type: product.product_type,
      unit: product.unit,
      cost_price: String(product.cost_price),
      sale_price: String(product.sale_price),
      tax_rate: String(product.tax_rate),
      track_inventory:
        product.product_type === "kit"
          ? false
          : product.track_inventory,
      is_active: product.is_active,
    });

    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  async function saveProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!form.name.trim()) {
      setError("El nombre del producto es obligatorio.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim() || null,
      barcode: form.barcode.trim() || null,
      description: form.description.trim() || null,
      category_id: form.category_id || null,
      supplier_id: form.supplier_id || null,
      product_type: form.product_type,
      unit: form.unit,
      cost_price: Number(form.cost_price) || 0,
      sale_price: Number(form.sale_price) || 0,
      tax_rate: Number(form.tax_rate) || 0,
      track_inventory:
        form.product_type === "kit" ? false : form.track_inventory,
      is_active: form.is_active,
    };

    const result = editingId
      ? await supabase
          .from("products")
          .update(payload)
          .eq("id", editingId)
      : await supabase.from("products").insert(payload);

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    const wasKit = form.product_type === "kit";

    setModalOpen(false);
    setForm(emptyForm);
    setEditingId(null);
    setSaving(false);

    setSuccess(
      wasKit
        ? "Kit guardado. Ahora puedes configurar sus componentes."
        : editingId
          ? "Producto actualizado correctamente."
          : "Producto creado correctamente."
    );

    await loadData();
  }

  async function toggleStatus(product: Product) {
    const nextStatus = !product.is_active;

    const { error } = await supabase
      .from("products")
      .update({ is_active: nextStatus })
      .eq("id", product.id);

    if (error) {
      setError(error.message);
      return;
    }

    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id
          ? { ...p, is_active: nextStatus }
          : p
      )
    );

    setSuccess(
      nextStatus ? "Producto activado." : "Producto desactivado."
    );
  }

  function updateForm<K extends keyof typeof emptyForm>(
    key: K,
    value: (typeof emptyForm)[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  // ---------------------------------------------------------
  // CATEGORÍAS
  // ---------------------------------------------------------

  async function createCategory(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!categoryName.trim()) return;

    setSaving(true);
    setError("");

    const slug = categoryName
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const { data, error } = await supabase
      .from("product_categories")
      .insert({
        name: categoryName.trim(),
        slug,
      })
      .select()
      .single();

    if (error) {
      setError(error.message);
    } else {
      setCategories((prev) =>
        [...prev, data as Category].sort((a, b) =>
          a.name.localeCompare(b.name)
        )
      );

      setCategoryName("");
      setCategoryModal(false);
      setSuccess("Clasificación creada correctamente.");
    }

    setSaving(false);
  }

  async function toggleCategoryStatus(category: Category) {
    const nextStatus = !category.is_active;

    const { error } = await supabase
      .from("product_categories")
      .update({ is_active: nextStatus })
      .eq("id", category.id);

    if (error) {
      setError(`No se pudo actualizar la clasificación: ${error.message}`);
      return;
    }

    setCategories((prev) =>
      prev.map((item) =>
        item.id === category.id
          ? { ...item, is_active: nextStatus }
          : item
      )
    );

    setSuccess(
      nextStatus
        ? "Clasificación activada."
        : "Clasificación desactivada."
    );
  }

  // ---------------------------------------------------------
  // PROVEEDORES
  // ---------------------------------------------------------

  function openNewSupplier() {
    setEditingSupplierId(null);
    setSupplierForm(emptySupplierForm);
    setError("");
    setSupplierModal(true);
  }

  function openEditSupplier(supplier: Supplier) {
    setEditingSupplierId(supplier.id);

    setSupplierForm({
      name: supplier.name,
      contact_name: supplier.contact_name || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      document_number: supplier.document_number || "",
      address: supplier.address || "",
      city: supplier.city || "",
      notes: supplier.notes || "",
      is_active: supplier.is_active,
    });

    setError("");
    setSupplierModal(true);
  }

  async function saveSupplier(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!supplierForm.name.trim()) {
      setError("El nombre del proveedor es obligatorio.");
      return;
    }

    setSupplierSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      name: supplierForm.name.trim(),
      contact_name: supplierForm.contact_name.trim() || null,
      phone: supplierForm.phone.trim() || null,
      email: supplierForm.email.trim() || null,
      document_number:
        supplierForm.document_number.trim() || null,
      address: supplierForm.address.trim() || null,
      city: supplierForm.city.trim() || null,
      notes: supplierForm.notes.trim() || null,
      is_active: supplierForm.is_active,
    };

    const result = editingSupplierId
      ? await supabase
          .from("suppliers")
          .update(payload)
          .eq("id", editingSupplierId)
      : await supabase.from("suppliers").insert(payload);

    if (result.error) {
      setError(
        `No se pudo guardar el proveedor: ${result.error.message}`
      );
      setSupplierSaving(false);
      return;
    }

    setSupplierModal(false);
    setEditingSupplierId(null);
    setSupplierForm(emptySupplierForm);
    setSupplierSaving(false);

    setSuccess(
      editingSupplierId
        ? "Proveedor actualizado correctamente."
        : "Proveedor creado correctamente."
    );

    await loadData();
  }

  async function toggleSupplierStatus(supplier: Supplier) {
    const nextStatus = !supplier.is_active;

    const { error } = await supabase
      .from("suppliers")
      .update({ is_active: nextStatus })
      .eq("id", supplier.id);

    if (error) {
      setError(
        `No se pudo actualizar el proveedor: ${error.message}`
      );
      return;
    }

    setSuppliers((prev) =>
      prev.map((item) =>
        item.id === supplier.id
          ? { ...item, is_active: nextStatus }
          : item
      )
    );

    setSuccess(
      nextStatus ? "Proveedor activado." : "Proveedor desactivado."
    );
  }

  // ---------------------------------------------------------
  // COMPOSICIÓN DE KITS
  // ---------------------------------------------------------

  async function openKitManager(kit: Product) {
    setSelectedKit(kit);
    setKitComponents([]);
    setKitSearch("");
    setKitModalOpen(true);
    setKitLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("product_kit_items")
      .select("id, kit_id, product_id, quantity")
      .eq("kit_id", kit.id);

    if (error) {
      setError(
        `No se pudo cargar la composición del kit: ${error.message}`
      );
      setKitComponents([]);
    } else {
      const rows = (data || []) as KitItem[];

      setKitComponents(
        rows.map((row) => ({
          product_id: row.product_id,
          quantity: Number(row.quantity) || 1,
        }))
      );
    }

    setKitLoading(false);
  }

  function addKitComponent(product: Product) {
    setKitComponents((prev) => [
      ...prev,
      { product_id: product.id, quantity: 1 },
    ]);
    setKitSearch("");
  }

  function updateComponentQuantity(
    productId: string,
    quantity: number
  ) {
    if (!Number.isFinite(quantity) || quantity <= 0) return;

    setKitComponents((prev) =>
      prev.map((item) =>
        item.product_id === productId
          ? { ...item, quantity }
          : item
      )
    );
  }

  function removeKitComponent(productId: string) {
    setKitComponents((prev) =>
      prev.filter((item) => item.product_id !== productId)
    );
  }

  async function saveKitComposition() {
    if (!selectedKit) return;

    if (kitComponents.length === 0) {
      setError(
        "Agrega al menos un producto para guardar la composición del kit."
      );
      return;
    }

    if (
      kitComponents.some(
        (item) =>
          !Number.isFinite(item.quantity) || item.quantity <= 0
      )
    ) {
      setError("Todas las cantidades deben ser mayores que cero.");
      return;
    }

    setKitSaving(true);
    setError("");
    setSuccess("");

    const rows = kitComponents.map((item) => ({
      kit_id: selectedKit.id,
      product_id: item.product_id,
      quantity: item.quantity,
    }));

    const { error: upsertError } = await supabase
      .from("product_kit_items")
      .upsert(rows, { onConflict: "kit_id,product_id" });

    if (upsertError) {
      setError(
        `No se pudo guardar la composición: ${upsertError.message}`
      );
      setKitSaving(false);
      return;
    }

    const keepIds = kitComponents.map(
      (item) => item.product_id
    );

    const { data: currentRows, error: readError } = await supabase
      .from("product_kit_items")
      .select("product_id")
      .eq("kit_id", selectedKit.id);

    if (readError) {
      setError(
        `La composición se guardó, pero no se pudo verificar la lista: ${readError.message}`
      );
      setKitSaving(false);
      await loadData();
      return;
    }

    const obsoleteIds = (currentRows || [])
      .map((row) => row.product_id as string)
      .filter((id) => !keepIds.includes(id));

    if (obsoleteIds.length > 0) {
      const { error: deleteError } = await supabase
        .from("product_kit_items")
        .delete()
        .eq("kit_id", selectedKit.id)
        .in("product_id", obsoleteIds);

      if (deleteError) {
        setError(
          `No se pudieron quitar algunos componentes anteriores: ${deleteError.message}`
        );
        setKitSaving(false);
        await loadData();
        return;
      }
    }

    const { error: costError } = await supabase
      .from("products")
      .update({
        cost_price: kitCost,
        sale_price: Number(selectedKit.sale_price) || 0,
        track_inventory: false,
      })
      .eq("id", selectedKit.id);

    if (costError) {
      setError(
        `La composición se guardó, pero no se pudo actualizar el costo: ${costError.message}`
      );
      setKitSaving(false);
      await loadData();
      return;
    }

    setKitSaving(false);
    setKitModalOpen(false);
    setSelectedKit(null);
    setSuccess(
      "Composición del kit guardada y costo actualizado correctamente."
    );

    await loadData();
  }

  // ---------------------------------------------------------
  // UTILIDADES DE VISTA
  // ---------------------------------------------------------

  const tabs: {
    id: Tab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }[] = [
    {
      id: "all",
      label: "Todo el catálogo",
      icon: <Package size={16} />,
      count: products.length,
    },
    {
      id: "products",
      label: "Productos",
      icon: <Package size={16} />,
      count: stats.total,
    },
    {
      id: "kits",
      label: "Kits",
      icon: <Boxes size={16} />,
      count: stats.kits,
    },
    {
      id: "categories",
      label: "Clasificaciones",
      icon: <Tags size={16} />,
      count: categories.length,
    },
    {
      id: "suppliers",
      label: "Proveedores",
      icon: <Truck size={16} />,
      count: suppliers.length,
    },
  ];

  const pageTitle =
    activeTab === "categories"
      ? "Clasificaciones"
      : activeTab === "suppliers"
        ? "Proveedores"
        : activeTab === "products"
          ? "Productos"
          : activeTab === "kits"
            ? "Kits"
            : "Productos y kits";

  const pageDescription =
    activeTab === "categories"
      ? "Organiza las referencias de tu catálogo por clasificación."
      : activeTab === "suppliers"
        ? "Administra los proveedores y sus datos de contacto."
        : "Consulta costos, precios por volumen y referencias de tu catálogo.";

  return (
    <main className="min-h-screen bg-[#f7f9fc] p-4 md:p-7 lg:p-9">
      <div className="mx-auto max-w-[1500px] space-y-6">

        {/* ENCABEZADO */}
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-400">
              <span>Gestión</span>
              <span>/</span>
              <span className="text-sky-600">Productos y kits</span>
              <span className="ml-2 rounded-full bg-white px-3 py-1 font-medium text-slate-400 shadow-sm">
                Espacio privado
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[#17354a]">
              {pageTitle}
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              {pageDescription}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {activeTab === "categories" ? (
              <button
                onClick={() => setCategoryModal(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#168fda] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-200 transition hover:bg-[#087ec5]"
              >
                <Plus size={18} />
                Nueva clasificación
              </button>
            ) : activeTab === "suppliers" ? (
              <button
                onClick={openNewSupplier}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#168fda] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-200 transition hover:bg-[#087ec5]"
              >
                <Plus size={18} />
                Nuevo proveedor
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled
                  title="La importación desde Excel se habilitará en el siguiente paso."
                  className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-400 opacity-70"
                >
                  <FileSpreadsheet size={17} />
                  Importar Excel
                </button>

                <button
                  onClick={() =>
                    openNew(activeTab === "kits" ? "kit" : "product")
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#168fda] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-200 transition hover:bg-[#087ec5]"
                >
                  <Plus size={18} />
                  {activeTab === "kits" ? "Crear kit" : "Nuevo producto"}
                </button>
              </>
            )}
          </div>
        </header>

        {/* MENSAJES */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span className="flex-1">{error}</span>
            <button onClick={() => setError("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={17} />
              {success}
            </div>
            <button onClick={() => setSuccess("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {/* PESTAÑAS */}
        <div className="overflow-x-auto border-b border-slate-200">
          <div className="flex min-w-max gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSearch("");
                  setSupplierSearch("");
                  setError("");
                }}
                className={`relative inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold transition ${
                  activeTab === tab.id
                    ? "text-[#168fda]"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {tab.icon}
                {tab.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] ${
                    activeTab === tab.id
                      ? "bg-sky-100 text-sky-700"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {tab.count}
                </span>
                {activeTab === tab.id && (
                  <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[#168fda]" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* VISTA DE PRODUCTOS Y KITS */}
        {(activeTab === "all" ||
          activeTab === "products" ||
          activeTab === "kits") && (
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-bold text-[#17354a]">
                  {activeTab === "kits"
                    ? "Catálogo de kits"
                    : activeTab === "products"
                      ? "Catálogo de productos"
                      : "Catálogo de productos"}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {visibleProducts.length} referencias encontradas
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <div className="relative min-w-[220px] flex-1">
                  <Search
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    size={17}
                  />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar por nombre, SKU o código..."
                    className={`${fieldClass} pl-10`}
                  />
                </div>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className={`${fieldClass} sm:w-auto`}
                >
                  <option value="all">Todas las clasificaciones</option>
                  {categories
                    .filter((category) => category.is_active)
                    .map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={`${fieldClass} sm:w-auto`}
                >
                  <option value="all">Todos los estados</option>
                  <option value="active">Activos</option>
                  <option value="inactive">Inactivos</option>
                </select>

                <button
                  onClick={loadData}
                  title="Actualizar"
                  className="flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2.5 text-slate-500 transition hover:bg-slate-50"
                >
                  <RefreshCw
                    size={17}
                    className={loading ? "animate-spin" : ""}
                  />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left">
                <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-4">Producto</th>
                    <th className="px-5 py-4">Clasificación</th>
                    <th className="px-5 py-4">Proveedor</th>
                    <th className="px-5 py-4">Tipo</th>
                    <th className="px-5 py-4 text-right">Costo</th>
                    <th className="px-5 py-4 text-right">Precio venta</th>
                    <th className="px-5 py-4">Estado</th>
                    <th className="px-5 py-4 text-right">Acciones</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-16 text-center text-sm text-slate-400"
                      >
                        <Loader2
                          className="mx-auto mb-3 animate-spin"
                          size={25}
                        />
                        Cargando catálogo...
                      </td>
                    </tr>
                  ) : visibleProducts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-16 text-center">
                        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-500">
                          {activeTab === "kits" ? (
                            <Boxes size={25} />
                          ) : (
                            <Package size={25} />
                          )}
                        </div>

                        <p className="font-semibold text-slate-600">
                          {products.length === 0
                            ? "Tu catálogo está listo para empezar"
                            : "No encontramos referencias"}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {products.length === 0
                            ? "Crea un producto o importa las referencias desde Excel."
                            : "Prueba con otro filtro o registra una nueva referencia."}
                        </p>

                        {products.length === 0 && (
                          <button
                            onClick={() => openNew("product")}
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#168fda] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#087ec5]"
                          >
                            <Plus size={16} />
                            Crear producto
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    visibleProducts.map((product) => {
                      const category = categories.find(
                        (c) => c.id === product.category_id
                      );

                      const supplier = suppliers.find(
                        (s) => s.id === product.supplier_id
                      );

                      const isKit = product.product_type === "kit";

                      return (
                        <tr
                          key={product.id}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                  isKit
                                    ? "bg-violet-50 text-violet-600"
                                    : "bg-sky-50 text-sky-600"
                                }`}
                              >
                                {isKit ? (
                                  <Boxes size={19} />
                                ) : (
                                  <Package size={19} />
                                )}
                              </div>

                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-700">
                                  {product.name}
                                </p>
                                <p className="mt-1 text-xs text-slate-400">
                                  {product.sku || "Sin SKU"}
                                  {product.barcode
                                    ? ` · ${product.barcode}`
                                    : ""}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-500">
                            {category?.name || "Sin clasificación"}
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-500">
                            {supplier?.name || "Sin proveedor"}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                                isKit
                                  ? "bg-violet-50 text-violet-600"
                                  : "bg-sky-50 text-sky-700"
                              }`}
                            >
                              {isKit ? "Kit" : "Individual"}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-right text-sm text-slate-500">
                            {money(Number(product.cost_price))}
                          </td>

                          <td className="px-5 py-4 text-right text-sm font-semibold text-[#17354a]">
                            {money(Number(product.sale_price))}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                                product.is_active
                                  ? "text-emerald-600"
                                  : "text-slate-400"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  product.is_active
                                    ? "bg-emerald-500"
                                    : "bg-slate-300"
                                }`}
                              />
                              {product.is_active ? "Activo" : "Inactivo"}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-1">
                              {isKit && (
                                <button
                                  onClick={() => openKitManager(product)}
                                  title="Administrar componentes"
                                  className="rounded-lg p-2 text-violet-500 transition hover:bg-violet-50 hover:text-violet-700"
                                >
                                  <Layers3 size={16} />
                                </button>
                              )}

                              <button
                                onClick={() => openEdit(product)}
                                title="Editar"
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-sky-50 hover:text-sky-600"
                              >
                                <Edit3 size={16} />
                              </button>

                              <button
                                onClick={() => toggleStatus(product)}
                                title={
                                  product.is_active
                                    ? "Desactivar"
                                    : "Activar"
                                }
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                              >
                                <Power size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
              Mostrando {visibleProducts.length} de {products.length} referencias
            </div>
          </section>
        )}

        {/* VISTA DE CLASIFICACIONES */}
        {activeTab === "categories" && (
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-bold text-[#17354a]">
                  Clasificaciones del catálogo
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {categories.length} clasificaciones registradas
                </p>
              </div>

              <button
                onClick={() => setCategoryModal(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#168fda] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#087ec5]"
              >
                <Plus size={17} />
                Nueva clasificación
              </button>
            </div>

            {loading ? (
              <div className="py-16 text-center text-sm text-slate-400">
                <Loader2 className="mx-auto mb-3 animate-spin" size={24} />
                Cargando clasificaciones...
              </div>
            ) : categories.length === 0 ? (
              <div className="py-16 text-center">
                <Tags className="mx-auto mb-3 text-slate-300" size={30} />
                <p className="font-semibold text-slate-600">
                  Aún no tienes clasificaciones
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Crea una para comenzar a organizar tu catálogo.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
                {categories.map((category) => {
                  const quantity = products.filter(
                    (product) => product.category_id === category.id
                  ).length;

                  return (
                    <div
                      key={category.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 p-4 transition hover:border-sky-100 hover:bg-sky-50/30"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                          <Tags size={19} />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#17354a]">
                            {category.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {quantity} referencias
                          </p>
                          <span
                            className={`mt-1 inline-flex text-[10px] font-semibold ${
                              category.is_active
                                ? "text-emerald-600"
                                : "text-slate-400"
                            }`}
                          >
                            {category.is_active ? "Activa" : "Inactiva"}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() =>
                          toggleCategoryStatus(category)
                        }
                        title={
                          category.is_active ? "Desactivar" : "Activar"
                        }
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-white hover:text-sky-600"
                      >
                        <Power size={17} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* VISTA DE PROVEEDORES */}
        {activeTab === "suppliers" && (
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-bold text-[#17354a]">
                  Directorio de proveedores
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {filteredSuppliers.length} proveedores encontrados
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative min-w-[230px]">
                  <Search
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    size={17}
                  />
                  <input
                    value={supplierSearch}
                    onChange={(e) => setSupplierSearch(e.target.value)}
                    placeholder="Buscar proveedor..."
                    className={`${fieldClass} pl-10`}
                  />
                </div>

                <button
                  onClick={loadData}
                  title="Actualizar"
                  className="flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2.5 text-slate-500 hover:bg-slate-50"
                >
                  <RefreshCw size={17} />
                </button>
              </div>
            </div>

            {loading ? (
              <div className="py-16 text-center text-sm text-slate-400">
                <Loader2 className="mx-auto mb-3 animate-spin" size={24} />
                Cargando proveedores...
              </div>
            ) : filteredSuppliers.length === 0 ? (
              <div className="py-16 text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-500">
                  <Truck size={25} />
                </div>
                <p className="font-semibold text-slate-600">
                  {suppliers.length === 0
                    ? "Aún no tienes proveedores registrados"
                    : "No encontramos proveedores"}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Registra tus proveedores para asignarlos a los productos.
                </p>
                {suppliers.length === 0 && (
                  <button
                    onClick={openNewSupplier}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#168fda] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#087ec5]"
                  >
                    <Plus size={16} />
                    Registrar proveedor
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
                {filteredSuppliers.map((supplier) => {
                  const linkedProducts = products.filter(
                    (product) => product.supplier_id === supplier.id
                  ).length;

                  return (
                    <article
                      key={supplier.id}
                      className="rounded-2xl border border-slate-100 p-5 transition hover:border-sky-100 hover:shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                            <Building2 size={20} />
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold text-[#17354a]">
                              {supplier.name}
                            </h3>
                            <p className="mt-1 text-xs text-slate-400">
                              {supplier.document_number || "Sin NIT / documento"}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                            supplier.is_active
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {supplier.is_active ? "Activo" : "Inactivo"}
                        </span>
                      </div>

                      <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
                        {supplier.contact_name && (
                          <p className="flex items-center gap-2 text-xs text-slate-500">
                            <User size={14} className="shrink-0 text-slate-400" />
                            {supplier.contact_name}
                          </p>
                        )}

                        {supplier.phone && (
                          <p className="flex items-center gap-2 text-xs text-slate-500">
                            <Phone size={14} className="shrink-0 text-slate-400" />
                            {supplier.phone}
                          </p>
                        )}

                        {supplier.email && (
                          <p className="flex items-center gap-2 break-all text-xs text-slate-500">
                            <Mail size={14} className="shrink-0 text-slate-400" />
                            {supplier.email}
                          </p>
                        )}

                        {(supplier.city || supplier.address) && (
                          <p className="flex items-center gap-2 text-xs text-slate-500">
                            <MapPin size={14} className="shrink-0 text-slate-400" />
                            {[supplier.address, supplier.city]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                        )}
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                        <span className="text-xs text-slate-400">
                          {linkedProducts} productos asociados
                        </span>

                        <div className="flex gap-1">
                          <button
                            onClick={() => openEditSupplier(supplier)}
                            title="Editar proveedor"
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-sky-50 hover:text-sky-600"
                          >
                            <Edit3 size={16} />
                          </button>

                          <button
                            onClick={() =>
                              toggleSupplierStatus(supplier)
                            }
                            title={
                              supplier.is_active
                                ? "Desactivar proveedor"
                                : "Activar proveedor"
                            }
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                          >
                            <Power size={16} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {/* --------------------------------------------------- */}
      {/* MODAL PRODUCTO */}
      {/* --------------------------------------------------- */}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[#17354a]">
                  {editingId
                    ? "Editar referencia"
                    : form.product_type === "kit"
                      ? "Crear kit"
                      : "Nuevo producto"}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Completa la información del catálogo.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={saveProduct}
              className="max-h-[75vh] space-y-5 overflow-y-auto p-6"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nombre del producto *" className="sm:col-span-2">
                  <input
                    required
                    value={form.name}
                    onChange={(e) =>
                      updateForm("name", e.target.value)
                    }
                    placeholder="Ej. Bota Walker corta"
                    className={fieldClass}
                  />
                </Field>

                <Field label="SKU / Referencia">
                  <input
                    value={form.sku}
                    onChange={(e) =>
                      updateForm("sku", e.target.value)
                    }
                    placeholder="Ej. BW-001"
                    className={fieldClass}
                  />
                </Field>

                <Field label="Código de barras">
                  <input
                    value={form.barcode}
                    onChange={(e) =>
                      updateForm("barcode", e.target.value)
                    }
                    placeholder="Código EAN / interno"
                    className={fieldClass}
                  />
                </Field>

                <Field label="Clasificación">
                  <div className="flex gap-2">
                    <select
                      value={form.category_id}
                      onChange={(e) =>
                        updateForm("category_id", e.target.value)
                      }
                      className={fieldClass}
                    >
                      <option value="">Sin clasificación</option>
                      {categories
                        .filter((c) => c.is_active)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setCategoryModal(true)}
                      title="Crear clasificación"
                      className="shrink-0 rounded-xl border border-slate-200 px-3 text-sky-600 hover:bg-sky-50"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </Field>

                <Field label="Proveedor">
                  <select
                    value={form.supplier_id}
                    onChange={(e) =>
                      updateForm("supplier_id", e.target.value)
                    }
                    className={fieldClass}
                  >
                    <option value="">Sin proveedor asignado</option>
                    {suppliers
                      .filter((supplier) => supplier.is_active)
                      .map((supplier) => (
                        <option key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </option>
                      ))}
                  </select>
                </Field>

                <Field label="Tipo de registro">
                  <select
                    value={form.product_type}
                    onChange={(e) => {
                      const type = e.target.value as "product" | "kit";
                      updateForm("product_type", type);

                      if (type === "kit") {
                        updateForm("track_inventory", false);
                        updateForm("unit", "kit");
                      } else {
                        updateForm("track_inventory", true);
                        updateForm("unit", "unidad");
                      }
                    }}
                    className={fieldClass}
                    disabled={!!editingId}
                  >
                    <option value="product">Producto individual</option>
                    <option value="kit">Kit</option>
                  </select>
                </Field>

                <Field label="Unidad de medida">
                  <select
                    value={form.unit}
                    onChange={(e) =>
                      updateForm("unit", e.target.value)
                    }
                    className={fieldClass}
                  >
                    <option value="unidad">Unidad</option>
                    <option value="par">Par</option>
                    <option value="caja">Caja</option>
                    <option value="paquete">Paquete</option>
                    <option value="metro">Metro</option>
                    <option value="rollo">Rollo</option>
                    <option value="kit">Kit</option>
                  </select>
                </Field>

                <Field
                  label={
                    form.product_type === "kit"
                      ? "Costo de componentes (automático)"
                      : "Precio de costo"
                  }
                >
                  <div className="relative">
                    <DollarSign
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.cost_price}
                      disabled={form.product_type === "kit"}
                      onChange={(e) =>
                        updateForm("cost_price", e.target.value)
                      }
                      className={`${fieldClass} pl-9 disabled:bg-slate-100 disabled:text-slate-500`}
                    />
                  </div>
                </Field>

                <Field label="Precio de venta">
                  <div className="relative">
                    <DollarSign
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.sale_price}
                      onChange={(e) =>
                        updateForm("sale_price", e.target.value)
                      }
                      className={`${fieldClass} pl-9`}
                    />
                  </div>
                </Field>

                <Field label="Impuesto (%)">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={form.tax_rate}
                    onChange={(e) =>
                      updateForm("tax_rate", e.target.value)
                    }
                    className={fieldClass}
                  />
                </Field>

                <Field label="Descripción" className="sm:col-span-2">
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      updateForm("description", e.target.value)
                    }
                    placeholder="Descripción o características..."
                    className={`${fieldClass} resize-none`}
                  />
                </Field>
              </div>

              <div className="space-y-3 rounded-xl bg-slate-50 p-4">
                {form.product_type === "kit" ? (
                  <div className="flex items-start gap-3">
                    <Boxes
                      className="mt-0.5 text-violet-500"
                      size={19}
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-700">
                        Kit compuesto por productos
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        El kit no tendrá inventario independiente.
                        Guarda el kit y luego configura sus componentes
                        desde el catálogo.
                      </p>
                    </div>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center justify-between gap-4">
                    <span>
                      <span className="block text-sm font-semibold text-slate-700">
                        Controlar inventario
                      </span>
                      <span className="mt-1 block text-xs text-slate-400">
                        Este producto manejará existencias.
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={form.track_inventory}
                      onChange={(e) =>
                        updateForm("track_inventory", e.target.checked)
                      }
                      className="h-4 w-4 accent-sky-600"
                    />
                  </label>
                )}

                <div className="h-px bg-slate-200" />

                <label className="flex cursor-pointer items-center justify-between gap-4">
                  <span>
                    <span className="block text-sm font-semibold text-slate-700">
                      Producto activo
                    </span>
                    <span className="mt-1 block text-xs text-slate-400">
                      Disponible para los procesos comerciales.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) =>
                      updateForm("is_active", e.target.checked)
                    }
                    className="h-4 w-4 accent-sky-600"
                  />
                </label>
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#168fda] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-sky-100 hover:bg-[#087ec5] disabled:opacity-60"
                >
                  {saving && (
                    <Loader2 size={16} className="animate-spin" />
                  )}
                  {editingId ? "Guardar cambios" : "Crear producto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --------------------------------------------------- */}
      {/* MODAL KIT */}
      {/* --------------------------------------------------- */}

      {kitModalOpen && selectedKit && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5">
          <div className="my-auto flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 px-5 py-5 sm:px-7">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                  <Boxes size={23} />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-violet-500">
                    Composición del kit
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-[#17354a]">
                    {selectedKit.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Agrega productos y define cuántas unidades incluye.
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setKitModalOpen(false);
                  setSelectedKit(null);
                }}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[1.15fr_0.85fr]">
              <div className="space-y-5 p-5 sm:p-7">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-700">
                      Agregar productos
                    </h3>
                    <span className="text-xs text-slate-400">
                      {availableComponents.length} disponibles
                    </span>
                  </div>

                  <div className="relative">
                    <Search
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      size={17}
                    />
                    <input
                      value={kitSearch}
                      onChange={(e) => setKitSearch(e.target.value)}
                      placeholder="Buscar producto por nombre o referencia..."
                      className={`${fieldClass} pl-10`}
                    />
                  </div>

                  {kitSearch.trim() && (
                    <div className="mt-2 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                      {availableComponents.length === 0 ? (
                        <p className="p-4 text-sm text-slate-400">
                          No hay productos disponibles con esa búsqueda.
                        </p>
                      ) : (
                        availableComponents.slice(0, 8).map((product) => (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => addKitComponent(product)}
                            className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-sky-50"
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-slate-700">
                                {product.name}
                              </span>
                              <span className="mt-0.5 block text-xs text-slate-400">
                                {product.sku || "Sin SKU"} · Costo{" "}
                                {money(Number(product.cost_price))}
                              </span>
                            </span>
                            <Plus
                              size={17}
                              className="shrink-0 text-sky-600"
                            />
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-700">
                      Productos incluidos
                    </h3>
                    <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-600">
                      {kitComponents.length} componentes
                    </span>
                  </div>

                  {kitLoading ? (
                    <div className="rounded-2xl border border-slate-100 py-12 text-center text-sm text-slate-400">
                      <Loader2
                        className="mx-auto mb-2 animate-spin"
                        size={22}
                      />
                      Cargando composición...
                    </div>
                  ) : kitComponents.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center">
                      <PackagePlus
                        className="mx-auto mb-3 text-slate-300"
                        size={30}
                      />
                      <p className="text-sm font-semibold text-slate-600">
                        Este kit aún no tiene componentes
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Busca un producto arriba para comenzar a armarlo.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {kitComponents.map((item) => {
                        const product = products.find(
                          (p) => p.id === item.product_id
                        );

                        if (!product) return null;

                        return (
                          <div
                            key={item.product_id}
                            className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 p-3 sm:flex-nowrap"
                          >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                              <Package size={18} />
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-slate-700">
                                {product.name}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                Costo unitario:{" "}
                                {money(Number(product.cost_price))}
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <label className="text-[11px] font-semibold text-slate-400">
                                Cantidad
                              </label>
                              <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={item.quantity}
                                onChange={(e) =>
                                  updateComponentQuantity(
                                    item.product_id,
                                    Number(e.target.value)
                                  )
                                }
                                className="w-20 rounded-lg border border-slate-200 px-2 py-2 text-center text-sm outline-none focus:border-sky-400"
                              />
                            </div>

                            <div className="w-28 text-right">
                              <p className="text-sm font-bold text-[#17354a]">
                                {money(
                                  Number(product.cost_price) *
                                    item.quantity
                                )}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                Subtotal
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                removeKitComponent(item.product_id)
                              }
                              title="Quitar componente"
                              className="rounded-lg p-2 text-slate-300 transition hover:bg-red-50 hover:text-red-500"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <aside className="space-y-4 border-t border-slate-100 bg-[#f8fbfe] p-5 sm:p-7 lg:border-l lg:border-t-0">
                <div>
                  <h3 className="text-sm font-bold text-[#17354a]">
                    Resumen del kit
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    El costo se calcula con los componentes agregados.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">
                      Costo total
                    </span>
                    <Calculator size={17} className="text-sky-500" />
                  </div>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-[#17354a]">
                    {money(kitCost)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Suma del costo por cantidad de cada componente.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white p-4">
                  <label className="text-xs font-semibold text-slate-500">
                    Precio de venta del kit
                  </label>
                  <div className="relative mt-2">
                    <DollarSign
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={selectedKit.sale_price}
                      onChange={(e) =>
                        setSelectedKit((prev) =>
                          prev
                            ? {
                                ...prev,
                                sale_price: Number(e.target.value),
                              }
                            : prev
                        )
                      }
                      className={`${fieldClass} pl-9 text-lg font-bold`}
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400">
                    Este precio es independiente del precio de sus componentes.
                  </p>
                </div>

                <div className="rounded-2xl border border-violet-100 bg-violet-50/70 p-4">
                  <p className="text-xs font-semibold text-violet-700">
                    Rentabilidad estimada
                  </p>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-violet-500">
                        Ganancia por kit
                      </p>
                      <p
                        className={`mt-1 text-xl font-bold ${
                          kitProfit >= 0
                            ? "text-emerald-600"
                            : "text-red-600"
                        }`}
                      >
                        {money(kitProfit)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-violet-500">
                        Margen
                      </p>
                      <p
                        className={`mt-1 text-xl font-bold ${
                          kitMargin >= 0
                            ? "text-emerald-600"
                            : "text-red-600"
                        }`}
                      >
                        {kitSalePrice > 0
                          ? `${kitMargin.toFixed(1)}%`
                          : "—"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-sky-100 bg-sky-50 p-3">
                  <div className="flex gap-2">
                    <AlertCircle
                      size={16}
                      className="mt-0.5 shrink-0 text-sky-600"
                    />
                    <p className="text-[11px] leading-relaxed text-sky-800">
                      El kit no tendrá existencias propias. La composición
                      quedará registrada para que el proceso de venta pueda
                      descontar cada componente del inventario.
                    </p>
                  </div>
                </div>
              </aside>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
              <button
                type="button"
                onClick={() => {
                  setKitModalOpen(false);
                  setSelectedKit(null);
                }}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cerrar
              </button>

              <button
                type="button"
                onClick={saveKitComposition}
                disabled={kitSaving || kitLoading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#168fda] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-sky-100 transition hover:bg-[#087ec5] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {kitSaving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                {kitSaving ? "Guardando..." : "Guardar composición"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------- */}
      {/* MODAL CLASIFICACIÓN */}
      {/* --------------------------------------------------- */}

      {categoryModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <form
            onSubmit={createCategory}
            className="w-full max-w-md space-y-5 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#17354a]">
                  Nueva clasificación
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Organiza mejor tu catálogo.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setCategoryModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <Field label="Nombre de la clasificación">
              <input
                autoFocus
                required
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="Ej. Movilidad"
                className={fieldClass}
              />
            </Field>

            {error && (
              <p className="text-sm text-red-600">{error}</p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCategoryModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-600"
              >
                Cancelar
              </button>

              <button
                disabled={saving}
                className="rounded-xl bg-[#168fda] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {saving ? "Guardando..." : "Crear clasificación"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --------------------------------------------------- */}
      {/* MODAL PROVEEDOR */}
      {/* --------------------------------------------------- */}

      {supplierModal && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[#17354a]">
                  {editingSupplierId
                    ? "Editar proveedor"
                    : "Nuevo proveedor"}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Registra la información comercial y de contacto.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSupplierModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={saveSupplier}
              className="max-h-[75vh] space-y-5 overflow-y-auto p-6"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nombre del proveedor *" className="sm:col-span-2">
                  <input
                    required
                    value={supplierForm.name}
                    onChange={(e) =>
                      setSupplierForm((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }))
                    }
                    placeholder="Nombre de la empresa o proveedor"
                    className={fieldClass}
                  />
                </Field>

                <Field label="NIT / Documento">
                  <input
                    value={supplierForm.document_number}
                    onChange={(e) =>
                      setSupplierForm((prev) => ({
                        ...prev,
                        document_number: e.target.value,
                      }))
                    }
                    placeholder="Número de identificación"
                    className={fieldClass}
                  />
                </Field>

                <Field label="Persona de contacto">
                  <input
                    value={supplierForm.contact_name}
                    onChange={(e) =>
                      setSupplierForm((prev) => ({
                        ...prev,
                        contact_name: e.target.value,
                      }))
                    }
                    placeholder="Nombre del contacto"
                    className={fieldClass}
                  />
                </Field>

                <Field label="Teléfono">
                  <input
                    value={supplierForm.phone}
                    onChange={(e) =>
                      setSupplierForm((prev) => ({
                        ...prev,
                        phone: e.target.value,
                      }))
                    }
                    placeholder="Teléfono de contacto"
                    className={fieldClass}
                  />
                </Field>

                <Field label="Correo electrónico">
                  <input
                    type="email"
                    value={supplierForm.email}
                    onChange={(e) =>
                      setSupplierForm((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    placeholder="correo@proveedor.com"
                    className={fieldClass}
                  />
                </Field>

                <Field label="Ciudad">
                  <input
                    value={supplierForm.city}
                    onChange={(e) =>
                      setSupplierForm((prev) => ({
                        ...prev,
                        city: e.target.value,
                      }))
                    }
                    placeholder="Ciudad"
                    className={fieldClass}
                  />
                </Field>

                <Field label="Dirección">
                  <input
                    value={supplierForm.address}
                    onChange={(e) =>
                      setSupplierForm((prev) => ({
                        ...prev,
                        address: e.target.value,
                      }))
                    }
                    placeholder="Dirección del proveedor"
                    className={fieldClass}
                  />
                </Field>

                <Field label="Notas" className="sm:col-span-2">
                  <textarea
                    rows={3}
                    value={supplierForm.notes}
                    onChange={(e) =>
                      setSupplierForm((prev) => ({
                        ...prev,
                        notes: e.target.value,
                      }))
                    }
                    placeholder="Observaciones internas..."
                    className={`${fieldClass} resize-none`}
                  />
                </Field>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <label className="flex cursor-pointer items-center justify-between gap-4">
                  <span>
                    <span className="block text-sm font-semibold text-slate-700">
                      Proveedor activo
                    </span>
                    <span className="mt-1 block text-xs text-slate-400">
                      Los proveedores inactivos no aparecerán al asignarlos
                      a nuevos productos.
                    </span>
                  </span>

                  <input
                    type="checkbox"
                    checked={supplierForm.is_active}
                    onChange={(e) =>
                      setSupplierForm((prev) => ({
                        ...prev,
                        is_active: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-sky-600"
                  />
                </label>
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setSupplierModal(false)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={supplierSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#168fda] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-sky-100 hover:bg-[#087ec5] disabled:opacity-60"
                >
                  {supplierSaving && (
                    <Loader2 size={16} className="animate-spin" />
                  )}
                  {supplierSaving
                    ? "Guardando..."
                    : editingSupplierId
                      ? "Guardar cambios"
                      : "Crear proveedor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

// ---------------------------------------------------------
// COMPONENTES AUXILIARES
// ---------------------------------------------------------

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block space-y-2 ${className}`}>
      <span className="block text-xs font-semibold text-slate-600">
        {label}
      </span>
      {children}
    </label>
  );
}
