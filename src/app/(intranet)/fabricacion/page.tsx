
"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type FormEvent,
  type ReactNode,
} from "react";

import OrderForm from "./components/OrdenForm";
import { createClient } from "../../../lib/subpbase/client";

import {
  Search,
  Plus,
  FileText,
  Clock3,
  CheckCircle2,
  Users,
  X,
  UploadCloud,
  MapPin,
  Phone,
  Eye,
  ClipboardList,
} from "lucide-react";

type FormulaStatus =
  | "Pendiente de revisión"
  | "Revisada"
  | "Orden creada";

type Formula = {
  id: number;
  dbId: string;
  patient: string;
  phone: string;
  city: string;
  fileName: string;
  notes: string;
  status: FormulaStatus;
  date: string;
};

export default function FabricacionPage() {
  const [formulas, setFormulas] = useState<Formula[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Todas");
  const [showForm, setShowForm] = useState(false);

  const [patient, setPatient] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");

  const [selectedFormula, setSelectedFormula] =
    useState<Formula | null>(null);

  const [nextOrderNumber, setNextOrderNumber] = useState(1);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ==========================================
  // FORMATEAR ERRORES
  // ==========================================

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
      supabaseError.code
        ? `Código: ${supabaseError.code}`
        : null,
    ]
      .filter(Boolean)
      .join(" | ");
  }

  // ==========================================
  // VERIFICAR SESIÓN
  // ==========================================

  async function verifySession() {
    const supabase = createClient();

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    console.log("VERIFICACIÓN DE SESIÓN:", {
      hasSession: !!session,
      userId: session?.user?.id ?? null,
      sessionError: sessionError?.message ?? null,
    });

    if (sessionError) {
      throw sessionError;
    }

    if (!session) {
      throw new Error(
        "No hay una sesión activa. Cierra sesión e inicia sesión nuevamente."
      );
    }

    // Validar que el usuario siga autenticado en Supabase.
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    console.log("VERIFICACIÓN DE USUARIO:", {
      authenticated: !!user,
      userId: user?.id ?? null,
      userError: userError?.message ?? null,
    });

    if (userError || !user) {
      throw new Error(
        "No fue posible validar tu usuario. Inicia sesión nuevamente."
      );
    }

    return supabase;
  }

  // ==========================================
  // CARGAR FÓRMULAS DESDE SUPABASE
  // ==========================================

  const loadFormulas = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const { data: formulaData, error: formulaError } =
        await supabase
          .from("medical_formulas")
          .select(
            "id, patient_id, file_name, notes, status, created_at"
          )
          .order("created_at", { ascending: false });

      if (formulaError) throw formulaError;

      if (!formulaData || formulaData.length === 0) {
        setFormulas([]);
        return;
      }

      const patientIds = [
        ...new Set(formulaData.map((item) => item.patient_id)),
      ];

      const { data: patientData, error: patientError } =
        await supabase
          .from("patients")
          .select("id, full_name, phone, city")
          .in("id", patientIds);

      if (patientError) throw patientError;

      const patientsMap = new Map(
        (patientData || []).map((item) => [item.id, item])
      );

      const formattedFormulas: Formula[] = formulaData.map(
        (item, index) => {
          const patientInfo = patientsMap.get(item.patient_id);

          return {
            id: index + 1,
            dbId: item.id,
            patient: patientInfo?.full_name || "Paciente sin nombre",
            phone: patientInfo?.phone || "",
            city: patientInfo?.city || "",
            fileName: item.file_name || "",
            notes: item.notes || "",
            status: item.status as FormulaStatus,
            date: new Date(item.created_at).toLocaleDateString("es-CO"),
          };
        }
      );

      setFormulas(formattedFormulas);
    } catch (error: unknown) {
      console.error("ERROR CARGANDO FÓRMULAS:", error);

      setErrorMessage(
        getErrorMessage(error) ||
          "No fue posible cargar las fórmulas."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFormulas();
  }, [loadFormulas]);

  // ==========================================
  // INDICADORES
  // ==========================================

  const pending = formulas.filter(
    (formula) => formula.status === "Pendiente de revisión"
  ).length;

  const reviewed = formulas.filter(
    (formula) => formula.status === "Revisada"
  ).length;

  const ordersCreated = formulas.filter(
    (formula) => formula.status === "Orden creada"
  ).length;

  // ==========================================
  // BÚSQUEDA Y FILTROS
  // ==========================================

  const filteredFormulas = formulas.filter((formula) => {
    const matchesSearch =
      formula.patient.toLowerCase().includes(search.toLowerCase()) ||
      formula.phone.includes(search);

    const matchesFilter =
      filter === "Todas" || formula.status === filter;

    return matchesSearch && matchesFilter;
  });

  // ==========================================
  // LIMPIAR FORMULARIO
  // ==========================================

  function resetForm() {
    setPatient("");
    setPhone("");
    setCity("");
    setFile(null);
    setNotes("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // ==========================================
  // REGISTRAR FÓRMULA EN SUPABASE
  // ==========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (!patient.trim() || !phone.trim() || !city.trim()) {
      setErrorMessage(
        "Completa el nombre, teléfono y ciudad del paciente."
      );
      return;
    }

    if (!file) {
      setErrorMessage("Debes adjuntar la fórmula médica.");
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setErrorMessage(
        "El archivo debe ser PDF, JPG, PNG o WEBP."
      );
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage("El archivo no puede superar los 10 MB.");
      return;
    }

    setSaving(true);

    let uploadedPath = "";
    let supabase: ReturnType<typeof createClient> | null = null;

    try {
      // 1. VERIFICAR SESIÓN AUTENTICADA

      supabase = await verifySession();

      // 2. BUSCAR PACIENTE EXISTENTE

      const { data: existingPatient, error: searchError } =
        await supabase
          .from("patients")
          .select("id")
          .eq("phone", phone.trim())
          .limit(1)
          .maybeSingle();

      if (searchError) throw searchError;

      let patientId: string;

      // 3. ACTUALIZAR O REGISTRAR PACIENTE

      if (existingPatient) {
        patientId = existingPatient.id;

        const { error: updateError } = await supabase
          .from("patients")
          .update({
            full_name: patient.trim(),
            city: city.trim(),
          })
          .eq("id", patientId);

        if (updateError) throw updateError;
      } else {
        const { data: newPatient, error: insertPatientError } =
          await supabase
            .from("patients")
            .insert({
              full_name: patient.trim(),
              phone: phone.trim(),
              city: city.trim(),
            })
            .select("id")
            .single();

        if (insertPatientError) throw insertPatientError;

        if (!newPatient?.id) {
          throw new Error(
            "Supabase no devolvió el ID del paciente creado."
          );
        }

        patientId = newPatient.id;
      }

      // 4. SUBIR ARCHIVO A STORAGE

      const safeFileName = file.name.replace(
        /[^a-zA-Z0-9._-]/g,
        "_"
      );

      uploadedPath = `formulas/${patientId}/${crypto.randomUUID()}-${safeFileName}`;

      const { error: uploadError } = await supabase.storage
        .from("formulas-medicas")
        .upload(uploadedPath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // 5. REGISTRAR FÓRMULA MÉDICA

      const { error: formulaError } = await supabase
        .from("medical_formulas")
        .insert({
          patient_id: patientId,
          file_path: uploadedPath,
          file_name: file.name,
          notes: notes.trim(),
          status: "Pendiente de revisión",
        });

      if (formulaError) {
        const { error: removeError } = await supabase.storage
          .from("formulas-medicas")
          .remove([uploadedPath]);

        if (removeError) {
          console.error(
            "NO SE PUDO ELIMINAR EL ARCHIVO:",
            removeError
          );
        }

        throw formulaError;
      }

      // 6. RECARGAR REGISTROS

      await loadFormulas();

      resetForm();
      setShowForm(false);

      setSuccessMessage(
        "La fórmula médica se guardó correctamente."
      );
    } catch (error: unknown) {
      console.error("ERROR COMPLETO DE SUPABASE:", error);

      setErrorMessage(
        getErrorMessage(error) ||
          "Ocurrió un error al guardar la fórmula."
      );
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // MARCAR COMO REVISADA
  // ==========================================

  async function markAsReviewed(formula: Formula) {
    setErrorMessage("");
    setSuccessMessage("");
    setReviewingId(formula.dbId);

    try {
      const supabase = await verifySession();

      const { error } = await supabase
        .from("medical_formulas")
        .update({
          status: "Revisada",
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", formula.dbId);

      if (error) throw error;

      setFormulas((current) =>
        current.map((item) =>
          item.dbId === formula.dbId
            ? { ...item, status: "Revisada" }
            : item
        )
      );

      setSuccessMessage("Fórmula marcada como revisada.");
    } catch (error: unknown) {
      console.error("ERROR ACTUALIZANDO FÓRMULA:", error);

      setErrorMessage(
        getErrorMessage(error) ||
          "No fue posible actualizar la fórmula."
      );
    } finally {
      setReviewingId(null);
    }
  }

  // ==========================================
  // CREAR ORDEN
  // ==========================================

  function handleOrderCreated() {
    if (!selectedFormula) return;

    setFormulas((current) =>
      current.map((formula) =>
        formula.dbId === selectedFormula.dbId
          ? { ...formula, status: "Orden creada" }
          : formula
      )
    );

    setNextOrderNumber((current) => current + 1);
    setSelectedFormula(null);
  }

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <div className="space-y-8">

      {/* ENCABEZADO */}

      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#8066CC]">
            <ClipboardList size={17} />
            Gestión de plantillas
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#352D4D]">
            Fabricación
          </h1>

          <p className="mt-2 text-sm text-[#928AA3]">
            Gestiona las fórmulas médicas y las órdenes de fabricación.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setErrorMessage("");
            setSuccessMessage("");
            setShowForm(true);
          }}
          className="flex items-center justify-center gap-2 rounded-2xl bg-[#8066CC] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#8066CC]/20 transition hover:-translate-y-0.5 hover:bg-[#7055BC]"
        >
          <Plus size={19} />
          Nueva fórmula
        </button>
      </section>

      {/* MENSAJES */}

      {errorMessage && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <strong>Error:</strong> {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {successMessage}
        </div>
      )}

      {/* INDICADORES */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Fórmulas recibidas"
          value={formulas.length}
          description="Registros en el sistema"
          icon={<FileText size={21} />}
          color="purple"
        />

        <SummaryCard
          title="Pendientes de revisión"
          value={pending}
          description="Necesitan validación"
          icon={<Clock3 size={21} />}
          color="orange"
        />

        <SummaryCard
          title="Revisadas"
          value={reviewed}
          description="Listas para crear una orden"
          icon={<CheckCircle2 size={21} />}
          color="green"
        />

        <SummaryCard
          title="Órdenes creadas"
          value={ordersCreated}
          description="Órdenes generadas"
          icon={<ClipboardList size={21} />}
          color="purple"
        />
      </section>

      {/* LISTA DE FÓRMULAS */}

      <section className="overflow-hidden rounded-3xl border border-[#EEEAF5] bg-white shadow-sm">
        <div className="border-b border-[#F0ECF6] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-lg font-bold text-[#352D4D]">
                Fórmulas médicas
              </h2>

              <p className="mt-1 text-sm text-[#9891A7]">
                Consulta y revisa las solicitudes recibidas.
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
                  placeholder="Buscar paciente..."
                  className="w-full rounded-xl border border-[#EEEAF5] bg-[#FCFBFE] py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#A48BE8] sm:w-64"
                />
              </div>

              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                className="rounded-xl border border-[#EEEAF5] bg-[#FCFBFE] px-3 py-2.5 text-sm text-[#625A75] outline-none focus:border-[#A48BE8]"
              >
                <option value="Todas">Todos los estados</option>
                <option value="Pendiente de revisión">Pendientes</option>
                <option value="Revisada">Revisadas</option>
                <option value="Orden creada">Con orden creada</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-[#928AA3]">
            Cargando fórmulas médicas...
          </div>
        ) : filteredFormulas.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#F2EDFF] text-[#8066CC]">
              <FileText size={28} />
            </div>

            <h3 className="font-semibold text-[#51476B]">
              {search || filter !== "Todas"
                ? "No encontramos resultados"
                : "Todavía no hay fórmulas"}
            </h3>

            <p className="mt-2 max-w-sm text-sm text-[#9A93A8]">
              {search || filter !== "Todas"
                ? "Prueba con otro nombre o cambia el filtro."
                : "Cuando registres una fórmula médica, aparecerá aquí para su revisión."}
            </p>

            {!search && filter === "Todas" && (
              <button
                onClick={() => setShowForm(true)}
                className="mt-5 flex items-center gap-2 rounded-xl bg-[#F1ECFF] px-4 py-2.5 text-sm font-semibold text-[#765CBD] transition hover:bg-[#E9E0FF]"
              >
                <Plus size={17} />
                Registrar primera fórmula
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#F3F0F7]">
            {filteredFormulas.map((formula) => (
              <div
                key={formula.dbId}
                className="flex flex-col justify-between gap-4 p-5 transition hover:bg-[#FCFBFE] sm:flex-row sm:items-center sm:px-6"
              >
                <div className="flex min-w-0 items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F1ECFF] text-[#8066CC]">
                    <Users size={21} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-[#443A5B]">
                      {formula.patient}
                    </h3>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#9991A8]">
                      <span className="flex items-center gap-1">
                        <Phone size={13} />
                        {formula.phone}
                      </span>

                      <span className="flex items-center gap-1">
                        <MapPin size={13} />
                        {formula.city}
                      </span>

                      <span>{formula.date}</span>
                    </div>

                    <p className="mt-2 flex items-center gap-1.5 truncate text-xs text-[#8066CC]">
                      <FileText size={13} />
                      {formula.fileName || "Sin documento adjunto"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      formula.status === "Orden creada"
                        ? "bg-[#EEE8FF] text-[#8066CC]"
                        : formula.status === "Revisada"
                          ? "bg-[#E7F6EE] text-[#398565]"
                          : "bg-[#FFF3E7] text-[#BB8248]"
                    }`}
                  >
                    {formula.status}
                  </span>

                  {formula.status === "Pendiente de revisión" ? (
                    <button
                      disabled={reviewingId === formula.dbId}
                      onClick={() => markAsReviewed(formula)}
                      className="flex items-center gap-2 rounded-xl bg-[#F1ECFF] px-3 py-2 text-xs font-semibold text-[#765CBD] transition hover:bg-[#E7DEFF] disabled:opacity-50"
                    >
                      <Eye size={15} />
                      {reviewingId === formula.dbId
                        ? "Actualizando..."
                        : "Marcar revisada"}
                    </button>
                  ) : formula.status === "Revisada" ? (
                    <button
                      onClick={() => setSelectedFormula(formula)}
                      className="flex items-center gap-2 rounded-xl bg-[#EAF6F0] px-3 py-2 text-xs font-semibold text-[#398565] transition hover:bg-[#DDF1E6]"
                    >
                      <Plus size={15} />
                      Crear orden
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#8066CC]">
                      Orden generada
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* PANEL DE NUEVA FÓRMULA */}

      {showForm && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Cerrar panel"
            onClick={() => setShowForm(false)}
            className="absolute inset-0 bg-[#29213B]/35 backdrop-blur-[2px]"
          />

          <aside className="relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#F0ECF6] px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-[#352D4D]">
                  Nueva fórmula médica
                </h2>

                <p className="mt-1 text-xs text-[#9891A7]">
                  Registra los datos del paciente y su documento.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl p-2 text-[#9189A2] transition hover:bg-[#F5F1FA]"
              >
                <X size={21} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-1 flex-col overflow-y-auto"
            >
              <div className="flex-1 space-y-6 p-6">
                {/* PACIENTE */}

                <div>
                  <div className="mb-4 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F1ECFF] text-[#8066CC]">
                      <Users size={16} />
                    </div>

                    <h3 className="font-semibold text-[#51476B]">
                      Información del paciente
                    </h3>
                  </div>

                  <div className="space-y-4">
                    <FormField label="Nombre completo" required>
                      <input
                        required
                        value={patient}
                        onChange={(e) => setPatient(e.target.value)}
                        placeholder="Nombre y apellidos"
                        className="form-input"
                      />
                    </FormField>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField label="Teléfono" required>
                        <input
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="300 000 0000"
                          className="form-input"
                        />
                      </FormField>

                      <FormField label="Ciudad" required>
                        <input
                          required
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Bogotá"
                          className="form-input"
                        />
                      </FormField>
                    </div>
                  </div>
                </div>

                {/* DOCUMENTO MÉDICO */}

                <div className="border-t border-[#F0ECF6] pt-6">
                  <div className="mb-4 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF6F0] text-[#549878]">
                      <FileText size={16} />
                    </div>

                    <h3 className="font-semibold text-[#51476B]">
                      Fórmula médica
                    </h3>
                  </div>

                  <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-[#DCD3EF] bg-[#FBFAFE] px-5 py-8 text-center transition hover:border-[#A48BE8] hover:bg-[#F8F5FF]">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0EAFF] text-[#8066CC]">
                      <UploadCloud size={23} />
                    </div>

                    <span className="text-sm font-semibold text-[#625477]">
                      {file?.name || "Adjuntar fórmula médica"}
                    </span>

                    <span className="mt-1 text-xs text-[#A49BB6]">
                      PDF, JPG, PNG o WEBP · Máximo 10 MB
                    </span>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) =>
                        setFile(e.target.files?.[0] || null)
                      }
                    />
                  </label>

                  <p className="mt-2 text-xs leading-relaxed text-[#A49BB6]">
                    El documento se guardará en el almacenamiento privado
                    de Supabase.
                  </p>
                </div>

                {/* OBSERVACIONES */}

                <div>
                  <FormField label="Observaciones">
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                      placeholder="Indicaciones adicionales o notas de recepción..."
                      className="form-input resize-none"
                    />
                  </FormField>
                </div>

                <div className="rounded-2xl bg-[#F5F1FF] p-4">
                  <p className="text-sm font-semibold text-[#66528F]">
                    ¿Qué sigue?
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-[#8E80AC]">
                    Al guardar, la fórmula quedará pendiente de revisión.
                    Cuando sea validada, podrás continuar con la creación
                    de la orden de fabricación.
                  </p>
                </div>
              </div>

              {/* BOTONES */}

              <div className="flex gap-3 border-t border-[#F0ECF6] p-5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowForm(false)}
                  className="flex-1 rounded-xl border border-[#EAE5F1] px-4 py-3 text-sm font-semibold text-[#81788F] transition hover:bg-[#F9F7FC] disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-[#8066CC] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#8066CC]/20 transition hover:bg-[#7055BC] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Guardando..." : "Guardar fórmula"}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {/* PANEL DE CREACIÓN DE ORDEN */}

      {selectedFormula && (
        <OrderForm
          formula={selectedFormula}
          orderNumber={String(nextOrderNumber).padStart(6, "0")}
          onClose={() => setSelectedFormula(null)}
          onCreated={handleOrderCreated}
        />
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
  icon: ReactNode;
  color: "purple" | "orange" | "green";
}) {
  const styles = {
    purple: "bg-[#F1ECFF] text-[#8066CC]",
    orange: "bg-[#FFF3E7] text-[#C28A4E]",
    green: "bg-[#EAF6F0] text-[#549878]",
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
// CAMPOS DE FORMULARIO
// ==========================================

function FormField({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-xs font-semibold text-[#706780]">
        {label}{" "}
        {required && (
          <span className="text-[#D47791]">*</span>
        )}
      </span>

      {children}
    </label>
  );
}
