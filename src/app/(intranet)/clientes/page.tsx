
"use client";

import {
  useState,
  useEffect,
  useCallback,
  type FormEvent,
} from "react";

import { createClient } from "../../../lib/subpbase/client";

import {
  Users,
  UserRound,
  Search,
  Plus,
  X,
  Phone,
  MapPin,
  Mail,
  FileText,
  ClipboardList,
  Eye,
  Pencil,
  Trash2,
  RefreshCw,
  CalendarDays,
  Hash,
  ArrowUpRight,
  Loader2,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  FileDown,
} from "lucide-react";

// ==========================================
// TIPOS
// ==========================================

type Patient = {
  id: string;
  full_name: string;
  phone: string;
  city: string;
  document_number: string | null;
  address: string | null;
  email: string | null;
  created_at: string;
};

type Formula = {
  id: string;
  patient_id: string;
  file_path: string;
  file_name: string;
  notes: string | null;
  status: string;
  reviewed_at: string | null;
  created_at: string;
};

type Order = {
  id: string;
  formula_id: string;
  order_number: number;
  status: string;
  elaboration_date: string;
  delivery_date: string | null;
  shipping: number;
  responsible: string | null;
  subtotal: number;
  total: number;
  created_at: string;
};

type OrderItem = {
  id: string;
  order_id: string;
  product: string;
  material: string;
  size: string;
  instructions: string;
  price: number;
};

type PatientForm = {
  full_name: string;
  phone: string;
  city: string;
  document_number: string;
  address: string;
  email: string;
};

const emptyForm: PatientForm = {
  full_name: "",
  phone: "",
  city: "",
  document_number: "",
  address: "",
  email: "",
};

// ==========================================
// UTILIDADES
// ==========================================

function formatDate(value?: string | null) {
  if (!value) return "Sin fecha";

  const date = new Date(`${value.substring(0, 10)}T12:00:00`);

  return date.toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatCurrency(value?: number | null) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function getErrorMessage(error: unknown) {
  const supabaseError = error as {
    message?: string;
    details?: string;
    hint?: string;
    code?: string;
  };

  return [
    supabaseError.message,
    supabaseError.details,
    supabaseError.hint,
    supabaseError.code ? `Código: ${supabaseError.code}` : null,
  ]
    .filter(Boolean)
    .join(" | ");
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export default function ClientesPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingPatient, setEditingPatient] =
    useState<Patient | null>(null);

  const [form, setForm] = useState<PatientForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [selectedPatient, setSelectedPatient] =
    useState<Patient | null>(null);

  const [formulas, setFormulas] = useState<Formula[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);

  const [loadingHistory, setLoadingHistory] = useState(false);
  const [openingFile, setOpeningFile] = useState<string | null>(null);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // ==========================================
  // CARGAR PACIENTES
  // ==========================================

  const loadPatients = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("patients")
        .select(
          "id, full_name, phone, city, document_number, address, email, created_at"
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      setPatients((data || []) as Patient[]);
    } catch (error) {
      console.error("ERROR CARGANDO PACIENTES:", error);
      setErrorMessage(
        getErrorMessage(error) || "No fue posible cargar los pacientes."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPatients();
  }, [loadPatients]);

  // ==========================================
  // ESTADÍSTICAS
  // ==========================================

  const totalPatients = patients.length;

  const currentMonthPatients = patients.filter((patient) => {
    const date = new Date(patient.created_at);
    const now = new Date();

    return (
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear()
    );
  }).length;

  const patientsWithEmail = patients.filter(
    (patient) => patient.email?.trim()
  ).length;

  // ==========================================
  // BÚSQUEDA
  // ==========================================

  const filteredPatients = patients.filter((patient) => {
    const term = search.toLowerCase().trim();

    if (!term) return true;

    return (
      patient.full_name.toLowerCase().includes(term) ||
      patient.phone.toLowerCase().includes(term) ||
      (patient.document_number || "").toLowerCase().includes(term) ||
      patient.city.toLowerCase().includes(term)
    );
  });

  // ==========================================
  // ABRIR FORMULARIO
  // ==========================================

  function openNewPatient() {
    setEditingPatient(null);
    setForm(emptyForm);
    setErrorMessage("");
    setSuccessMessage("");
    setShowForm(true);
  }

  function openEditPatient(patient: Patient) {
    setEditingPatient(patient);

    setForm({
      full_name: patient.full_name || "",
      phone: patient.phone || "",
      city: patient.city || "",
      document_number: patient.document_number || "",
      address: patient.address || "",
      email: patient.email || "",
    });

    setErrorMessage("");
    setSuccessMessage("");
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingPatient(null);
    setForm(emptyForm);
  }

  // ==========================================
  // ACTUALIZAR CAMPOS
  // ==========================================

  function updateField(
    field: keyof PatientForm,
    value: string
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  // ==========================================
  // GUARDAR PACIENTE
  // ==========================================

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    const fullName = form.full_name.trim();
    const phone = form.phone.trim();
    const city = form.city.trim();
    const documentNumber = form.document_number.trim();

    if (!fullName || !phone || !city) {
      setErrorMessage(
        "Completa el nombre, teléfono y ciudad del paciente."
      );
      return;
    }

    if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      setErrorMessage("Ingresa un correo electrónico válido.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      // Comprobar teléfono duplicado.
      const { data: phoneMatch, error: phoneError } = await supabase
        .from("patients")
        .select("id")
        .eq("phone", phone)
        .limit(1)
        .maybeSingle();

      if (phoneError) throw phoneError;

      if (
        phoneMatch &&
        phoneMatch.id !== editingPatient?.id
      ) {
        throw new Error(
          "Ya existe un paciente registrado con ese teléfono."
        );
      }

      // Comprobar documento duplicado si se proporcionó.
      if (documentNumber) {
        const { data: documentMatch, error: documentError } =
          await supabase
            .from("patients")
            .select("id")
            .eq("document_number", documentNumber)
            .limit(1)
            .maybeSingle();

        if (documentError) throw documentError;

        if (
          documentMatch &&
          documentMatch.id !== editingPatient?.id
        ) {
          throw new Error(
            "Ya existe un paciente registrado con ese documento."
          );
        }
      }

      const patientData = {
        full_name: fullName,
        phone,
        city,
        document_number: documentNumber || null,
        address: form.address.trim() || null,
        email: form.email.trim() || null,
      };

      if (editingPatient) {
        const { error } = await supabase
          .from("patients")
          .update(patientData)
          .eq("id", editingPatient.id);

        if (error) throw error;

        setSuccessMessage("Paciente actualizado correctamente.");
      } else {
        const { error } = await supabase
          .from("patients")
          .insert(patientData);

        if (error) throw error;

        setSuccessMessage("Paciente registrado correctamente.");
      }

      await loadPatients();

      // Actualizar también el perfil abierto.
      if (editingPatient && selectedPatient?.id === editingPatient.id) {
        setSelectedPatient({
          ...selectedPatient,
          ...patientData,
        });
      }

      setShowForm(false);
      setEditingPatient(null);
      setForm(emptyForm);
    } catch (error) {
      console.error("ERROR GUARDANDO PACIENTE:", error);

      setErrorMessage(
        getErrorMessage(error) ||
          "No fue posible guardar la información del paciente."
      );
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // CARGAR HISTORIAL DEL PACIENTE
  // ==========================================

  async function openPatientProfile(patient: Patient) {
    setSelectedPatient(patient);

    setFormulas([]);
    setOrders([]);
    setOrderItems([]);

    setLoadingHistory(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      // 1. Obtener fórmulas del paciente.
      const { data: formulaData, error: formulaError } =
        await supabase
          .from("medical_formulas")
          .select(
            "id, patient_id, file_path, file_name, notes, status, reviewed_at, created_at"
          )
          .eq("patient_id", patient.id)
          .order("created_at", { ascending: false });

      if (formulaError) throw formulaError;

      const patientFormulas = (formulaData || []) as Formula[];

      setFormulas(patientFormulas);

      if (patientFormulas.length === 0) {
        return;
      }

      // 2. Obtener órdenes relacionadas con esas fórmulas.
      const formulaIds = patientFormulas.map((formula) => formula.id);

      const { data: orderData, error: orderError } = await supabase
        .from("manufacturing_orders")
        .select(
          "id, formula_id, order_number, status, elaboration_date, delivery_date, shipping, responsible, subtotal, total, created_at"
        )
        .in("formula_id", formulaIds)
        .order("created_at", { ascending: false });

      if (orderError) throw orderError;

      const patientOrders = (orderData || []) as Order[];

      setOrders(patientOrders);

      if (patientOrders.length === 0) {
        return;
      }

      // 3. Obtener productos de las órdenes.
      const orderIds = patientOrders.map((order) => order.id);

      const { data: itemData, error: itemError } = await supabase
        .from("manufacturing_order_items")
        .select(
          "id, order_id, product, material, size, instructions, price"
        )
        .in("order_id", orderIds);

      if (itemError) throw itemError;

      setOrderItems((itemData || []) as OrderItem[]);
    } catch (error) {
      console.error("ERROR CARGANDO HISTORIAL:", error);

      setErrorMessage(
        getErrorMessage(error) ||
          "No fue posible cargar el historial del paciente."
      );
    } finally {
      setLoadingHistory(false);
    }
  }

  // ==========================================
  // ABRIR ARCHIVO MÉDICO
  // ==========================================

async function openFormulaFile(formula: Formula) {
  setOpeningFile(formula.id);

  const newWindow = window.open("about:blank", "_blank");

  try {
    const supabase = createClient();

    // 1. Validar la ruta del archivo
    const filePath = formula.file_path?.trim();

    if (!filePath) {
      throw new Error("La fórmula no tiene una ruta de archivo registrada.");
    }

    console.log("BUCKET:", "formulas-medicas");
    console.log("RUTA DEL ARCHIVO:", filePath);

    // 2. Comprobar que el archivo existe en Storage
    const { data: fileData, error: fileError } = await supabase.storage
      .from("formulas-medicas")
      .download(filePath);

    if (fileError) {
      console.error("ERROR DESCARGANDO ARCHIVO:", fileError);
      throw fileError;
    }

    if (!fileData) {
      throw new Error("El archivo no existe o no pudo recuperarse.");
    }

    // 3. Generar enlace temporal
    const { data, error } = await supabase.storage
      .from("formulas-medicas")
      .createSignedUrl(filePath, 60 * 5);

    if (error) throw error;

    if (!data?.signedUrl) {
      throw new Error("No fue posible generar el enlace del documento.");
    }

    // 4. Abrir documento
    if (newWindow && !newWindow.closed) {
      newWindow.location.href = data.signedUrl;
    } else {
      window.location.href = data.signedUrl;
    }
  } catch (error) {
    newWindow?.close();

    console.error("ERROR ABRIENDO FÓRMULA:", error);

    setErrorMessage(
      getErrorMessage(error) ||
        "No fue posible abrir el documento médico."
    );
  } finally {
    setOpeningFile(null);
  }
}

  // ==========================================
  // CERRAR PERFIL
  // ==========================================

  function closeProfile() {
    setSelectedPatient(null);
    setFormulas([]);
    setOrders([]);
    setOrderItems([]);
  }

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <div className="space-y-8">

      {/* ENCABEZADO */}

      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#3FB9FE]">
            <Users size={17} />
            Gestión de pacientes
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#352D4D]">
            Clientes
          </h1>

          <p className="mt-2 text-sm text-[#928AA3]">
            Administra la información y el historial de tus pacientes.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewPatient}
          className="flex items-center justify-center gap-2 rounded-2xl bg-[#3FB9FE] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#3FB9FE]/20 transition hover:-translate-y-0.5 hover:bg-[#168FDA]"
        >
          <Plus size={19} />
          Nuevo paciente
        </button>
      </section>

      {/* MENSAJES */}

      {errorMessage && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <strong>Atención:</strong> {errorMessage}
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage("")}
            className="shrink-0"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={18} />
          {successMessage}
          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            className="ml-auto"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* ESTADÍSTICAS */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard
          title="Pacientes registrados"
          value={totalPatients}
          description="Total en la base de datos"
          icon={<Users size={21} />}
          color="blue"
        />

        <SummaryCard
          title="Nuevos este mes"
          value={currentMonthPatients}
          description="Pacientes registrados este mes"
          icon={<UserPlus size={21} />}
          color="green"
        />

        <SummaryCard
          title="Con correo electrónico"
          value={patientsWithEmail}
          description="Pacientes con email registrado"
          icon={<Mail size={21} />}
          color="purple"
        />
      </section>

      {/* DIRECTORIO */}

      <section className="overflow-hidden rounded-3xl border border-[#EEEAF5] bg-white shadow-sm">

        <div className="border-b border-[#F0ECF6] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-lg font-bold text-[#352D4D]">
                Directorio de pacientes
              </h2>

              <p className="mt-1 text-sm text-[#9891A7]">
                Consulta y administra los pacientes registrados.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A49BB6]"
                />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Nombre, teléfono o documento..."
                  className="w-full rounded-xl border border-[#EEEAF5] bg-[#FCFBFE] py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#3FB9FE] sm:w-72"
                />
              </div>

              <button
                type="button"
                onClick={() => void loadPatients()}
                disabled={loading}
                title="Actualizar listado"
                className="flex items-center justify-center gap-2 rounded-xl border border-[#EEEAF5] px-4 py-2.5 text-sm font-medium text-[#706780] transition hover:bg-[#F9F7FC] disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />
                Actualizar
              </button>
            </div>
          </div>
        </div>

        {/* CONTADOR */}

        <div className="flex items-center justify-between bg-[#FCFBFE] px-5 py-3 sm:px-6">
          <p className="text-xs text-[#928AA3]">
            Mostrando{" "}
            <strong className="text-[#51476B]">
              {filteredPatients.length}
            </strong>{" "}
            de {patients.length} pacientes
          </p>

          <span className="flex items-center gap-1.5 text-xs font-medium text-[#69A132]">
            <span className="h-2 w-2 rounded-full bg-[#9ED168]" />
            Datos sincronizados
          </span>
        </div>

        {/* LISTADO */}

        {loading ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-[#928AA3]">
            <Loader2 size={28} className="mb-3 animate-spin text-[#3FB9FE]" />
            <p className="text-sm">Cargando pacientes...</p>
          </div>
        ) : filteredPatients.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#E8F7FF] text-[#3FB9FE]">
              <Users size={28} />
            </div>

            <h3 className="font-semibold text-[#51476B]">
              {search
                ? "No encontramos pacientes"
                : "Todavía no hay pacientes"}
            </h3>

            <p className="mt-2 max-w-sm text-sm text-[#9A93A8]">
              {search
                ? "Prueba con otro nombre, teléfono o documento."
                : "Los pacientes registrados desde Clientes o Fabricación aparecerán aquí."}
            </p>

            {!search && (
              <button
                type="button"
                onClick={openNewPatient}
                className="mt-5 flex items-center gap-2 rounded-xl bg-[#E8F7FF] px-4 py-2.5 text-sm font-semibold text-[#168FDA] transition hover:bg-[#DDF2FF]"
              >
                <Plus size={17} />
                Registrar primer paciente
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#F3F0F7]">
            {filteredPatients.map((patient) => (
              <div
                key={patient.id}
                className="flex flex-col justify-between gap-4 p-5 transition hover:bg-[#FCFBFE] sm:flex-row sm:items-center sm:px-6"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F0EBFF] text-sm font-bold text-[#8B75D7]">
                    {getInitials(patient.full_name)}
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-[#443A5B]">
                      {patient.full_name}
                    </h3>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#9991A8]">
                      <span className="flex items-center gap-1">
                        <Phone size={13} />
                        {patient.phone}
                      </span>

                      <span className="flex items-center gap-1">
                        <MapPin size={13} />
                        {patient.city}
                      </span>

                      {patient.document_number && (
                        <span className="flex items-center gap-1">
                          <Hash size={13} />
                          {patient.document_number}
                        </span>
                      )}
                    </div>

                    {patient.email && (
                      <p className="mt-2 flex items-center gap-1.5 truncate text-xs text-[#8D83A3]">
                        <Mail size={13} />
                        {patient.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <button
                    type="button"
                    onClick={() => openEditPatient(patient)}
                    className="flex items-center gap-2 rounded-xl border border-[#EEEAF5] px-3 py-2 text-xs font-semibold text-[#81788F] transition hover:bg-[#F5F1FA]"
                  >
                    <Pencil size={14} />
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => void openPatientProfile(patient)}
                    className="flex items-center gap-2 rounded-xl bg-[#E8F7FF] px-3 py-2 text-xs font-semibold text-[#168FDA] transition hover:bg-[#DDF2FF]"
                  >
                    <Eye size={15} />
                    Ver perfil
                    <ArrowUpRight size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ======================================
          PANEL DE REGISTRO / EDICIÓN
      ====================================== */}

      {showForm && (
        <div className="fixed inset-0 z-[60] flex justify-end">
          <button
            type="button"
            aria-label="Cerrar formulario"
            onClick={closeForm}
            className="absolute inset-0 bg-[#29213B]/35 backdrop-blur-[2px]"
          />

          <aside className="relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#F0ECF6] px-6 py-5">
              <div>
                <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-[#3FB9FE]">
                  <UserRound size={15} />
                  DIRECTORIO DE PACIENTES
                </div>

                <h2 className="text-xl font-bold text-[#352D4D]">
                  {editingPatient ? "Editar paciente" : "Nuevo paciente"}
                </h2>

                <p className="mt-1 text-xs text-[#9891A7]">
                  {editingPatient
                    ? "Actualiza la información del paciente."
                    : "Registra la información del paciente."}
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={closeForm}
                className="rounded-xl p-2 text-[#9189A2] transition hover:bg-[#F5F1FA] disabled:opacity-50"
              >
                <X size={21} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-1 flex-col overflow-y-auto"
            >
              <div className="flex-1 space-y-6 p-6">

                {/* DATOS BÁSICOS */}

                <div>
                  <div className="mb-4 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E8F7FF] text-[#3FB9FE]">
                      <UserRound size={16} />
                    </div>

                    <h3 className="font-semibold text-[#51476B]">
                      Información básica
                    </h3>
                  </div>

                  <div className="space-y-4">
                    <FormField label="Nombre completo" required>
                      <input
                        required
                        value={form.full_name}
                        onChange={(event) =>
                          updateField("full_name", event.target.value)
                        }
                        placeholder="Nombre y apellidos"
                        className="form-input"
                      />
                    </FormField>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField label="Teléfono" required>
                        <input
                          required
                          value={form.phone}
                          onChange={(event) =>
                            updateField("phone", event.target.value)
                          }
                          placeholder="300 000 0000"
                          className="form-input"
                        />
                      </FormField>

                      <FormField label="Documento de identidad">
                        <input
                          value={form.document_number}
                          onChange={(event) =>
                            updateField("document_number", event.target.value)
                          }
                          placeholder="Número de documento"
                          className="form-input"
                        />
                      </FormField>
                    </div>

                    <FormField label="Ciudad" required>
                      <input
                        required
                        value={form.city}
                        onChange={(event) =>
                          updateField("city", event.target.value)
                        }
                        placeholder="Bogotá"
                        className="form-input"
                      />
                    </FormField>
                  </div>
                </div>

                {/* CONTACTO */}

                <div className="border-t border-[#F0ECF6] pt-6">
                  <div className="mb-4 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F0EBFF] text-[#8B75D7]">
                      <Mail size={16} />
                    </div>

                    <h3 className="font-semibold text-[#51476B]">
                      Información de contacto
                    </h3>
                  </div>

                  <div className="space-y-4">
                    <FormField label="Correo electrónico">
                      <input
                        type="email"
                        value={form.email}
                        onChange={(event) =>
                          updateField("email", event.target.value)
                        }
                        placeholder="correo@ejemplo.com"
                        className="form-input"
                      />
                    </FormField>

                    <FormField label="Dirección">
                      <input
                        value={form.address}
                        onChange={(event) =>
                          updateField("address", event.target.value)
                        }
                        placeholder="Dirección de residencia"
                        className="form-input"
                      />
                    </FormField>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F1FCFF] p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#5B718A]">
                    <CheckCircle2 size={16} />
                    Registro compartido
                  </div>

                  <p className="mt-1 text-xs leading-relaxed text-[#5B718A]">
                    Este paciente también estará disponible en Fabricación.
                    No necesitas registrarlo nuevamente.
                  </p>
                </div>

                {errorMessage && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {errorMessage}
                  </div>
                )}
              </div>

              {/* BOTONES */}

              <div className="flex gap-3 border-t border-[#F0ECF6] p-5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeForm}
                  className="flex-1 rounded-xl border border-[#EAE5F1] px-4 py-3 text-sm font-semibold text-[#81788F] transition hover:bg-[#F9F7FC] disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#3FB9FE] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#3FB9FE]/20 transition hover:bg-[#168FDA] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={17} />
                      {editingPatient ? "Guardar cambios" : "Registrar paciente"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {/* ======================================
          PERFIL DEL PACIENTE
      ====================================== */}

      {selectedPatient && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Cerrar perfil"
            onClick={closeProfile}
            className="absolute inset-0 bg-[#29213B]/35 backdrop-blur-[2px]"
          />

          <aside className="relative flex h-full w-full max-w-2xl flex-col overflow-hidden bg-[#FCFBFE] shadow-2xl">

            {/* CABECERA DEL PERFIL */}

            <div className="relative shrink-0 bg-gradient-to-br from-[#EAF8FF] via-[#F4F0FF] to-[#F8F4FF] px-6 pb-6 pt-6">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#8B75D7]">
                  Perfil del paciente
                </span>

                <button
                  type="button"
                  onClick={closeProfile}
                  className="rounded-xl bg-white/80 p-2 text-[#81788F] transition hover:bg-white"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-white text-xl font-bold text-[#8B75D7] shadow-sm">
                  {getInitials(selectedPatient.full_name)}
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="text-2xl font-bold text-[#352D4D]">
                    {selectedPatient.full_name}
                  </h2>

                  <p className="mt-1 text-sm text-[#81788F]">
                    Paciente desde {formatDate(selectedPatient.created_at)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openEditPatient(selectedPatient)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#81788F] shadow-sm transition hover:bg-[#F9F7FC]"
                >
                  <Pencil size={15} />
                  Editar perfil
                </button>
              </div>
            </div>

            {/* CONTENIDO DEL PERFIL */}

            <div className="flex-1 space-y-6 overflow-y-auto p-6">

              {/* INFORMACIÓN PERSONAL */}

              <section className="rounded-3xl border border-[#EEEAF5] bg-white p-5 shadow-sm">
                <h3 className="mb-4 font-bold text-[#51476B]">
                  Información personal
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <InfoItem
                    icon={<Phone size={16} />}
                    label="Teléfono"
                    value={selectedPatient.phone}
                  />

                  <InfoItem
                    icon={<Hash size={16} />}
                    label="Documento"
                    value={selectedPatient.document_number}
                  />

                  <InfoItem
                    icon={<MapPin size={16} />}
                    label="Ciudad"
                    value={selectedPatient.city}
                  />

                  <InfoItem
                    icon={<Mail size={16} />}
                    label="Correo electrónico"
                    value={selectedPatient.email}
                  />

                  <div className="sm:col-span-2">
                    <InfoItem
                      icon={<MapPin size={16} />}
                      label="Dirección"
                      value={selectedPatient.address}
                    />
                  </div>
                </div>
              </section>

              {/* RESUMEN DEL HISTORIAL */}

              <section className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-[#EEEAF5] bg-white p-4">
                  <div className="flex items-center gap-2 text-[#3FB9FE]">
                    <FileText size={18} />
                    <span className="text-xs font-medium text-[#928AA3]">
                      Fórmulas
                    </span>
                  </div>

                  <p className="mt-3 text-2xl font-bold text-[#352D4D]">
                    {formulas.length}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#EEEAF5] bg-white p-4">
                  <div className="flex items-center gap-2 text-[#8B75D7]">
                    <ClipboardList size={18} />
                    <span className="text-xs font-medium text-[#928AA3]">
                      Órdenes
                    </span>
                  </div>

                  <p className="mt-3 text-2xl font-bold text-[#352D4D]">
                    {orders.length}
                  </p>
                </div>
              </section>

              {loadingHistory ? (
                <div className="flex flex-col items-center py-10 text-[#928AA3]">
                  <Loader2 size={27} className="mb-3 animate-spin text-[#3FB9FE]" />
                  <p className="text-sm">Cargando historial...</p>
                </div>
              ) : (
                <>
                  {/* HISTORIAL DE FÓRMULAS */}

                  <section className="rounded-3xl border border-[#EEEAF5] bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-[#51476B]">
                          Fórmulas médicas
                        </h3>
                        <p className="mt-1 text-xs text-[#A49BB6]">
                          Documentos asociados al paciente
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#E8F7FF] p-2 text-[#3FB9FE]">
                        <FileText size={18} />
                      </div>
                    </div>

                    {formulas.length === 0 ? (
                      <EmptyHistory
                        icon={<FileText size={21} />}
                        text="Este paciente todavía no tiene fórmulas médicas."
                      />
                    ) : (
                      <div className="space-y-3">
                        {formulas.map((formula) => (
                          <div
                            key={formula.id}
                            className="rounded-2xl border border-[#F0ECF6] p-4"
                          >
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                              <div className="flex min-w-0 items-start gap-3">
                                <div className="rounded-xl bg-[#E8F7FF] p-2.5 text-[#3FB9FE]">
                                  <FileText size={18} />
                                </div>

                                <div className="min-w-0">
                                  <p className="break-all text-sm font-semibold text-[#51476B]">
                                    {formula.file_name || "Fórmula médica"}
                                  </p>

                                  <p className="mt-1 text-xs text-[#A49BB6]">
                                    {formatDate(formula.created_at)}
                                  </p>

                                  {formula.notes && (
                                    <p className="mt-2 text-xs leading-relaxed text-[#81788F]">
                                      {formula.notes}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <span
                                className={`w-fit shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                                  formula.status === "Orden creada"
                                    ? "bg-[#E8EDFF] text-[#2e95cf]"
                                    : formula.status === "Revisada"
                                      ? "bg-[#E7F6EE] text-[#398565]"
                                      : "bg-[#FFF3E7] text-[#BB8248]"
                                }`}
                              >
                                {formula.status}
                              </span>
                            </div>

                            <button
                              type="button"
                              disabled={openingFile === formula.id}
                              onClick={() => void openFormulaFile(formula)}
                              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1FAFF] px-3 py-2.5 text-xs font-semibold text-[#168FDA] transition hover:bg-[#E2F4FF] disabled:opacity-50"
                            >
                              {openingFile === formula.id ? (
                                <Loader2 size={15} className="animate-spin" />
                              ) : (
                                <Eye size={15} />
                              )}
                              {openingFile === formula.id
                                ? "Abriendo documento..."
                                : "Ver documento médico"}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* HISTORIAL DE ÓRDENES */}

                  <section className="rounded-3xl border border-[#EEEAF5] bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-[#51476B]">
                          Órdenes de fabricación
                        </h3>
                        <p className="mt-1 text-xs text-[#A49BB6]">
                          Historial de órdenes del paciente
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#F0EBFF] p-2 text-[#8B75D7]">
                        <ClipboardList size={18} />
                      </div>
                    </div>

                    {orders.length === 0 ? (
                      <EmptyHistory
                        icon={<ClipboardList size={21} />}
                        text="Este paciente todavía no tiene órdenes de fabricación."
                      />
                    ) : (
                      <div className="space-y-4">
                        {orders.map((order) => {
                          const items = orderItems.filter(
                            (item) => item.order_id === order.id
                          );

                          return (
                            <div
                              key={order.id}
                              className="rounded-2xl border border-[#F0ECF6] p-4"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <p className="font-bold text-[#51476B]">
                                    Orden #{String(order.order_number).padStart(6, "0")}
                                  </p>

                                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#A49BB6]">
                                    <CalendarDays size={13} />
                                    {formatDate(order.elaboration_date)}
                                  </p>
                                </div>

                                <span className="rounded-full bg-[#F0EBFF] px-3 py-1.5 text-xs font-semibold text-[#8B75D7]">
                                  {order.status || "Registrada"}
                                </span>
                              </div>

                              <div className="mt-4 space-y-2">
                                {items.length === 0 ? (
                                  <p className="text-xs text-[#A49BB6]">
                                    Sin productos registrados.
                                  </p>
                                ) : (
                                  items.map((item) => (
                                    <div
                                      key={item.id}
                                      className="rounded-xl bg-[#FCFBFE] p-3"
                                    >
                                      <div className="flex justify-between gap-3">
                                        <p className="text-xs font-semibold text-[#625477]">
                                          {item.product}
                                        </p>

                                        <p className="shrink-0 text-xs font-semibold text-[#51476B]">
                                          {formatCurrency(item.price)}
                                        </p>
                                      </div>

                                      <p className="mt-1 text-xs text-[#A49BB6]">
                                        {item.material || "Sin material"}
                                        {item.size ? ` · ${item.size}` : ""}
                                      </p>

                                      {item.instructions && (
                                        <p className="mt-2 text-xs text-[#81788F]">
                                          {item.instructions}
                                        </p>
                                      )}
                                    </div>
                                  ))
                                )}
                              </div>

                              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#F0ECF6] pt-3">
                                <div>
                                  <p className="text-[11px] text-[#A49BB6]">
                                    Responsable
                                  </p>
                                  <p className="mt-1 text-xs font-semibold text-[#625477]">
                                    {order.responsible || "Sin asignar"}
                                  </p>
                                </div>

                                <div>
                                  <p className="text-[11px] text-[#A49BB6]">
                                    Entrega estimada
                                  </p>
                                  <p className="mt-1 text-xs font-semibold text-[#625477]">
                                    {formatDate(order.delivery_date)}
                                  </p>
                                </div>
                              </div>

                              <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F5F2FC] px-3 py-3">
                                <span className="text-xs font-medium text-[#81788F]">
                                  Total de la orden
                                </span>

                                <span className="text-sm font-bold text-[#51476B]">
                                  {formatCurrency(order.total)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </>
              )}
            </div>

            {/* PIE DEL PERFIL */}

            <div className="shrink-0 border-t border-[#EEEAF5] bg-white p-4">
              <button
                type="button"
                onClick={closeProfile}
                className="w-full rounded-xl border border-[#EAE5F1] px-4 py-3 text-sm font-semibold text-[#81788F] transition hover:bg-[#F9F7FC]"
              >
                Cerrar perfil
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

// ==========================================
// TARJETAS DE RESUMEN
// ==========================================

function SummaryCard({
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
  color: "blue" | "green" | "purple";
}) {
  const styles = {
    blue: "bg-[#E8F7FF] text-[#168FDA]",
    green: "bg-[#F1FBE7] text-[#69B51E]",
    purple: "bg-[#F0EBFF] text-[#8B75D7]",
  };

  return (
    <div className="rounded-3xl border border-[#EEEAF5] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-[#928AA3]">
          {title}
        </p>

        <div className={`rounded-xl p-2.5 ${styles[color]}`}>
          {icon}
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold tracking-tight text-[#352D4D]">
        {value.toString().padStart(2, "0")}
      </p>

      <p className="mt-1 text-xs text-[#A49BB6]">
        {description}
      </p>
    </div>
  );
}

// ==========================================
// CAMPOS DEL FORMULARIO
// ==========================================

function FormField({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-xs font-semibold text-[#706780]">
        {label}{" "}
        {required && <span className="text-[#D47791]">*</span>}
      </span>

      {children}
    </label>
  );
}

// ==========================================
// INFORMACIÓN DEL PERFIL
// ==========================================

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string | null;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="rounded-xl bg-[#F5F2FC] p-2 text-[#8B75D7]">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-[11px] font-medium text-[#A49BB6]">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-medium text-[#51476B]">
          {value || "No registrado"}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// ESTADO VACÍO DEL HISTORIAL
// ==========================================

function EmptyHistory({
  icon,
  text,
}: {
  icon: React.ReactNode;
  text: string;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-[#FCFBFE] px-5 py-8 text-center">
      <div className="mb-3 rounded-2xl bg-[#F0EBFF] p-3 text-[#8B75D7]">
        {icon}
      </div>

      <p className="max-w-xs text-xs leading-relaxed text-[#9891A7]">
        {text}
      </p>
    </div>
  );
}
