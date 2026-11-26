
"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import OrderForm from "./OrdenForm";
import { createClient } from "../../../../lib/subpbase/client";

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
  const [fileName, setFileName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [selectedFormula, setSelectedFormula] =
    useState<Formula | null>(null);

  const [nextOrderNumber, setNextOrderNumber] = useState(1);

  // INDICADORES

  const pending = formulas.filter(
    (formula) => formula.status === "Pendiente de revisión"
  ).length;

  const reviewed = formulas.filter(
    (formula) => formula.status === "Revisada"
  ).length;

  const ordersCreated = formulas.filter(
    (formula) => formula.status === "Orden creada"
  ).length;

  // BÚSQUEDA Y FILTROS

  const filteredFormulas = formulas.filter((formula) => {
    const matchesSearch =
      formula.patient.toLowerCase().includes(search.toLowerCase()) ||
      formula.phone.includes(search);

    const matchesFilter =
      filter === "Todas" || formula.status === filter;

    return matchesSearch && matchesFilter;
  });

  // REGISTRAR FÓRMULA EN SUPABASE

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaveError("");

    if (!file) {
      setSaveError("Debes adjuntar la fórmula médica.");
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setSaveError("Solo puedes adjuntar PDF, JPG, PNG o WebP.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setSaveError("El archivo no puede superar los 10 MB.");
      return;
    }

    setSaving(true);

    const supabase = createClient();
    let uploadedPath = "";

    try {
      // 1. BUSCAR PACIENTE POR TELÉFONO

      const { data: existingPatient, error: searchError } =
        await supabase
          .from("patients")
          .select("id")
          .eq("phone", phone.trim())
          .limit(1)
          .maybeSingle();

      if (searchError) throw searchError;

      let patientId: string;

      // 2. ACTUALIZAR O REGISTRAR PACIENTE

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

        patientId = newPatient.id;
      }

      // 3. SUBIR ARCHIVO AL STORAGE PRIVADO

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

      // 4. REGISTRAR FÓRMULA EN LA BASE DE DATOS

      const { data: savedFormula, error: formulaError } =
        await supabase
          .from("medical_formulas")
          .insert({
            patient_id: patientId,
            file_path: uploadedPath,
            file_name: file.name,
            notes: notes.trim(),
            status: "Pendiente de revisión",
          })
          .select("id, created_at")
          .single();

      if (formulaError) {
        // Intentar eliminar el archivo si falla el registro.
        await supabase.storage
          .from("formulas-medicas")
          .remove([uploadedPath]);

        throw formulaError;
      }

      // 5. ACTUALIZAR INTERFAZ

      const newFormula: Formula = {
        id: Date.now(),
        dbId: savedFormula.id,
        patient: patient.trim(),
        phone: phone.trim(),
        city: city.trim(),
        fileName: file.name,
        notes: notes.trim(),
        status: "Pendiente de revisión",
        date: new Date(savedFormula.created_at).toLocaleDateString(
          "es-CO"
        ),
      };

      setFormulas((current) => [newFormula, ...current]);

      // 6. LIMPIAR FORMULARIO

      setPatient("");
      setPhone("");
      setCity("");
      setFileName("");
      setFile(null);
      setNotes("");
      setSaveError("");
      setShowForm(false);

    } catch (error) {
      console.error("Error al guardar fórmula:", error);

      setSaveError(
        error instanceof Error
          ? error.message
          : "No fue posible guardar la fórmula."
      );
    } finally {
      setSaving(false);
    }
  }

  // REVISAR FÓRMULA

  async function markAsReviewed(id: number) {
    const formula = formulas.find((item) => item.id === id);

    if (!formula) return;

    const supabase = createClient();

    const { error } = await supabase
      .from("medical_formulas")
      .update({
        status: "Revisada",
      })
      .eq("id", formula.dbId);

    if (error) {
      console.error("Error al actualizar fórmula:", error);
      alert("No se pudo actualizar el estado de la fórmula.");
      return;
    }

    setFormulas((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, status: "Revisada" }
          : item
      )
    );
  }

  // CREAR ORDEN Y ACTUALIZAR ESTADO LOCAL
  // La persistencia de la orden se implementará en OrderForm.

  function handleOrderCreated() {
    if (!selectedFormula) return;

    setFormulas((current) =>
      current.map((formula) =>
        formula.id === selectedFormula.id
          ? { ...formula, status: "Orden creada" }
          : formula
      )
    );

    setNextOrderNumber((current) => current + 1);
    setSelectedFormula(null);
  }

  // CERRAR PANEL Y LIMPIAR CAMPOS

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setPatient("");
    setPhone("");
    setCity("");
    setFileName("");
    setFile(null);
    setNotes("");
    setSaveError("");
  }

  return (
    <div className="space-y-8">

      {/* ENCABEZADO */}

      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#3FB9FE]">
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
          onClick={() => setShowForm(true)}
          className="flex items-center justify-center gap-2 rounded-2xl bg-[#3FB9FE] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#3FB9FE]/20 transition hover:-translate-y-0.5 hover:bg-[#168FDA]"
        >
          <Plus size={19} />
          Nueva fórmula
        </button>
      </section>

      {/* INDICADORES */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Fórmulas recibidas"
          value={formulas.length}
          description="Registros en el sistema"
          icon={<FileText size={21} />}
          color="blue"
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
          color="blue"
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

              {/* BUSCADOR */}

              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A49BB6]"
                />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar paciente..."
                  className="w-full rounded-xl border border-[#EEEAF5] bg-[#FCFBFE] py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#3FB9FE] sm:w-64"
                />
              </div>

              {/* FILTROS */}

              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                className="rounded-xl border border-[#EEEAF5] bg-[#FCFBFE] px-3 py-2.5 text-sm text-[#625A75] outline-none focus:border-[#3FB9FE]"
              >
                <option value="Todas">Todos los estados</option>
                <option value="Pendiente de revisión">
                  Pendientes
                </option>
                <option value="Revisada">Revisadas</option>
                <option value="Orden creada">Con orden creada</option>
              </select>

            </div>
          </div>
        </div>

        {/* CONTENIDO DE LA LISTA */}

        {filteredFormulas.length === 0 ? (

          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#E8F7FF] text-[#3FB9FE]">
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
                className="mt-5 flex items-center gap-2 rounded-xl bg-[#E8F7FF] px-4 py-2.5 text-sm font-semibold text-[#168FDA] transition hover:bg-[#E8F7FF]"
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
                key={formula.id}
                className="flex flex-col justify-between gap-4 p-5 transition hover:bg-[#FCFBFE] sm:flex-row sm:items-center sm:px-6"
              >

                {/* DATOS DEL PACIENTE */}

                <div className="flex min-w-0 items-start gap-4">

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E8F7FF] text-[#3FB9FE]">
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

                    <p className="mt-2 flex items-center gap-1.5 truncate text-xs text-[#3FB9FE]">
                      <FileText size={13} />
                      {formula.fileName || "Sin documento adjunto"}
                    </p>
                  </div>
                </div>

                {/* ESTADO Y ACCIONES */}

                <div className="flex flex-wrap items-center gap-3 sm:justify-end">

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      formula.status === "Orden creada"
                        ? "bg-[#E8EDFF] text-[#2e95cf]"
                        : formula.status === "Revisada"
                          ? "bg-[#E7F6EE] text-[#398565]"
                          : "bg-[#FFF3E7] text-[#BB8248]"
                    }`}
                  >
                    {formula.status}
                  </span>

                  {formula.status === "Pendiente de revisión" ? (

                    <button
                      onClick={() => markAsReviewed(formula.id)}
                      className="flex items-center gap-2 rounded-xl bg-[#E8F7FF] px-3 py-2 text-xs font-semibold text-[#168FDA] transition hover:bg-[#E8F7FF]"
                    >
                      <Eye size={15} />
                      Marcar revisada
                    </button>

                  ) : formula.status === "Revisada" ? (

                    <button
                      onClick={() => setSelectedFormula(formula)}
                      className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#EAF6F0] px-3 py-2 text-xs font-semibold text-[#398565] transition hover:bg-[#DDF1E6]"
                    >
                      <Plus size={15} />
                      Crear orden
                    </button>

                  ) : (

                    <span className="text-xs font-semibold text-[#2e95cf]">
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
            onClick={closeForm}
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
                disabled={saving}
                onClick={closeForm}
                className="rounded-xl p-2 text-[#9189A2] transition hover:bg-[#F5F1FA] disabled:opacity-40"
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
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E8F7FF] text-[#3FB9FE]">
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

                <div className="border-t border-[#ECF2F6] pt-6">

                  <div className="mb-4 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF6F0] text-[#549878]">
                      <FileText size={16} />
                    </div>

                    <h3 className="font-semibold text-[#51476B]">
                      Fórmula médica
                    </h3>
                  </div>

                  <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-[#D3E1EF] bg-[#FAFDFE] px-5 py-8 text-center transition hover:border-[#3FB9FE] hover:bg-[#F8F5FF]">

                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAFDFE] text-[#3FB9FE]">
                      <UploadCloud size={23} />
                    </div>

                    <span className="text-sm font-semibold text-[#546677]">
                      {fileName || "Adjuntar fórmula médica"}
                    </span>

                    <span className="mt-1 text-xs text-[#A49BB6]">
                      Selecciona una imagen o documento
                    </span>

                    <input
                      type="file"
                      accept=".pdf,image/jpeg,image/png,image/webp"
                      required
                      className="hidden"
                      onChange={(e) => {
                        const selectedFile =
                          e.target.files?.[0] || null;

                        setFile(selectedFile);
                        setFileName(selectedFile?.name || "");
                        setSaveError("");
                      }}
                    />

                  </label>

                  <p className="mt-2 text-xs leading-relaxed text-[#A49BB6]">
                    Formatos permitidos: PDF, JPG, PNG y WebP.
                    Tamaño máximo: 10 MB.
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

                {/* INFORMACIÓN */}

                <div className="rounded-2xl bg-[#F5F1FF] p-4">
                  <p className="text-sm font-semibold text-[#66528F]">
                    ¿Qué sigue?
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-[#8E80AC]">
                    Al guardar, los datos del paciente y la fórmula
                    quedarán registrados en Supabase. La fórmula
                    quedará pendiente de revisión.
                  </p>
                </div>

              </div>

              {/* ERRORES */}

              {saveError && (
                <div className="mx-6 mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                  {saveError}
                </div>
              )}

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
                  className="flex-1 rounded-xl bg-[#3FB9FE] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#3FB9FE]/20 transition hover:bg-[#168FDA] disabled:cursor-not-allowed disabled:opacity-60"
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
          formulaId={selectedFormula.id}
          orderNumber={String(nextOrderNumber).padStart(6, "0")}
          onClose={() => setSelectedFormula(null)}
          onCreated={handleOrderCreated}
        />
      )}

    </div>
  );
}

// TARJETAS DE RESUMEN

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
  color: "blue" | "orange" | "green";
}) {
  const styles = {
    blue: "bg-[#E8F7FF] text-[#168FDA]",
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

// CAMPOS DE FORMULARIO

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
