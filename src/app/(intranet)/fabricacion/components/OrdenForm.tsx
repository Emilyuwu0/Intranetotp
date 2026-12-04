
"use client";
import logoImg from "./logo-ortopedicos.webp";
import { useState, type FormEvent, type ReactNode } from "react";
import { jsPDF } from "jspdf";
import { X, Plus, Trash2, FileDown } from "lucide-react";
import { createClient } from "../../../../lib/subpbase/client";

type FormulaData = {
  patient: string;
  phone: string;
  city: string;
};

type Pair = {
  product: string;
  material: string;
  size: string;
  instructions: string;
  price: string;
};

type Props = {
  formula: FormulaData;
  formulaId?: string | number;
  orderNumber?: string;
  onClose: () => void;
  onCreated: (orderNumber: string) => void;
};

const emptyPair: Pair = {
  product: "Plantillas ortopédicas",
  material: "",
  size: "",
  instructions: "",
  price: "",
};

const money = (value: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);

const today = () => {
  const date = new Date();
  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );
  return local.toISOString().slice(0, 10);
};

// Calcula una fecha futura usando días calendario.
const addDays = (dateString: string, days: number) => {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  date.setDate(date.getDate() + days);

  const resultYear = date.getFullYear();
  const resultMonth = String(date.getMonth() + 1).padStart(2, "0");
  const resultDay = String(date.getDate()).padStart(2, "0");

  return `${resultYear}-${resultMonth}-${resultDay}`;
};

// Convierte el logo WEBP a PNG para utilizarlo en jsPDF.
async function loadImageAsPngDataUrl(
  url: string
): Promise<{ data: string; width: number; height: number }> {
  const response = await fetch(url, { cache: "force-cache" });
  if (!response.ok) {
    throw new Error(`No se pudo cargar el logo (${response.status}).`);
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);

  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();

    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;

    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo preparar el logo.");

    context.drawImage(image, 0, 0);

    return {
      data: canvas.toDataURL("image/png"),
      width: image.naturalWidth,
      height: image.naturalHeight,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function OrderForm({
  formula,
  formulaId,
  onClose,
  onCreated,
}: Props) {
  const [documentNumber, setDocumentNumber] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");

  const [elaborationDate] = useState(today());
  const [deliveryDays, setDeliveryDays] = useState("6");

  const deliveryDate = addDays(
    elaborationDate,
    Number(deliveryDays)
  );

  const [shipping, setShipping] = useState("0");
  const [responsible, setResponsible] = useState("");
  const [pairs, setPairs] = useState<Pair[]>([{ ...emptyPair }]);

  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const subtotal = pairs.reduce(
    (sum, pair) => sum + (Number(pair.price) || 0),
    0
  );

  const total = subtotal + (Number(shipping) || 0);

  function updatePair(
    index: number,
    field: keyof Pair,
    value: string
  ) {
    setPairs((current) =>
      current.map((pair, i) =>
        i === index ? { ...pair, [field]: value } : pair
      )
    );
  }

  function addPair() {
    if (pairs.length < 2) {
      setPairs((current) => [...current, { ...emptyPair }]);
    }
  }

  function removePair(index: number) {
    setPairs((current) => current.filter((_, i) => i !== index));
  }

  // ==========================================
  // GENERAR PDF
  // ==========================================

  async function generatePDF(orderNumber: string) {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 16;
    let y = 18;

    const addLine = () => {
      doc.setDrawColor(220, 235, 244);
      doc.line(margin, y, pageWidth - margin, y);
      y += 8;
    };

       // ==========================================
    // ENCABEZADO DE LA EMPRESA
    // ==========================================

   const logoUrl = logoImg.src;// archivo en /public

    try {
      const logo = await loadImageAsPngDataUrl(logoUrl);

      // Ajusta el logo a un máximo de 52 x 24 mm sin deformarlo.
      const maxW = 52;
      const maxH = 24;
      const ratio = Math.min(maxW / logo.width, maxH / logo.height);
      const w = logo.width * ratio;
      const h = logo.height * ratio;

      doc.addImage(logo.data, "PNG", margin, 10, w, h);
    } catch (error) {
      console.warn("No se pudo cargar el logo:", error);
    }

    // Información de la empresa a la derecha.
    const companyTextX = 76;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(22, 143, 218);
    doc.text("ORTOPEDICOS Y SALUD SAS", companyTextX, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 115, 125);

    y += 6;
    doc.text("NIT 901633467-0", companyTextX, y);

    y += 5;
    doc.text("Calle 72A # 62 - 14, Bogota", companyTextX, y);

    y += 5;
    doc.text("Telefono: 300-8123278", companyTextX, y);

    y += 5;
    doc.text("ortopedicosysalud@gmail.com", companyTextX, y);

    y += 5;
    doc.textWithLink("www.ortopedicos.co", companyTextX, y, {
  url: "https://www.ortopedicos.co",
});

    y += 10;
    addLine();

    // ==========================================
    // TÍTULO DE LA ORDEN
    // ==========================================

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(22, 143, 218);
    doc.text("ORDEN DE FABRICACION", margin, y);

    doc.setFontSize(11);
    doc.text(`ORDEN ${orderNumber}`, pageWidth - margin, y, {
      align: "right",
    });

    y += 12;
    addLine();

    // ==========================================
    // DATOS DEL CLIENTE
    // ==========================================

    doc.setFontSize(10);
    doc.setTextColor(38, 55, 70);
    doc.setFont("helvetica", "bold");
    doc.text("DATOS DEL CLIENTE", margin, y);

    y += 7;

    doc.setFont("helvetica", "normal");

    const leftX = margin;
    const rightX = 108;

    doc.text(`Cliente: ${formula.patient}`, leftX, y);
    doc.text(`Telefono: ${formula.phone}`, rightX, y);

    y += 7;

    doc.text(
      `Cedula / NIT: ${documentNumber || "No registrado"}`,
      leftX,
      y
    );

    doc.text(`Ciudad: ${formula.city}`, rightX, y);

    y += 7;

    doc.text(
      `Direccion: ${address || "No registrada"}`,
      leftX,
      y
    );

    y += 7;

    doc.text(
      `Correo: ${email || "No registrado"}`,
      leftX,
      y
    );

    y += 7;

    doc.text(
      `Fecha elaboracion: ${elaborationDate}`,
      leftX,
      y
    );

    doc.text(
      `Fecha de entrega: ${deliveryDate}`,
      rightX,
      y
    );

    y += 12;
    addLine();

    // ==========================================
    // PRODUCTOS
    // ==========================================

    doc.setFont("helvetica", "bold");
    doc.text("CANT.", margin, y);
    doc.text("PRODUCTO / ESPECIFICACIONES", 34, y);

    doc.text("PRECIO", pageWidth - margin, y, {
      align: "right",
    });

    y += 7;

    doc.setFont("helvetica", "normal");

    pairs.forEach((pair) => {
      if (y > 245) {
        doc.addPage();
        y = 20;
      }

      const description = [
        pair.product,
        pair.material ? `Material: ${pair.material}` : "",
        pair.size ? `Talla: ${pair.size}` : "",
        pair.instructions
          ? `Indicaciones: ${pair.instructions}`
          : "",
      ].filter(Boolean);

      doc.text("1 par", margin, y);
      doc.text(description[0], 34, y);

      doc.text(
        money(Number(pair.price) || 0),
        pageWidth - margin,
        y,
        { align: "right" }
      );

      y += 5;

      doc.setFontSize(8);
      doc.setTextColor(100, 115, 125);

      description.slice(1).forEach((line) => {
        const wrapped = doc.splitTextToSize(line, 115);
        doc.text(wrapped, 34, y);
        y += wrapped.length * 4;
      });

      doc.setFontSize(10);
      doc.setTextColor(38, 55, 70);

      y += 5;
    });

    y += 3;
    addLine();

    // ==========================================
    // TOTALES
    // ==========================================

    doc.setFont("helvetica", "normal");

    doc.text("Subtotal:", 125, y);

    doc.text(
      money(subtotal),
      pageWidth - margin,
      y,
      { align: "right" }
    );

    y += 7;

    doc.text("Envio:", 125, y);

    doc.text(
      money(Number(shipping) || 0),
      pageWidth - margin,
      y,
      { align: "right" }
    );

    y += 8;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(86, 143, 29);

    doc.text("TOTAL:", 125, y);

    doc.text(
      money(total),
      pageWidth - margin,
      y,
      { align: "right" }
    );

    y += 15;

    if (y > 245) {
      doc.addPage();
      y = 20;
    }

    // ==========================================
    // RESPONSABLE
    // ==========================================

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(38, 55, 70);
    doc.text("RESPONSABLE", margin, y);

    y += 6;

    doc.setFont("helvetica", "normal");
    doc.text(responsible || "Por asignar", margin, y);

    y += 12;

    // ==========================================
    // TIEMPO ESTIMADO
    // ==========================================

    if (y > 255) {
      doc.addPage();
      y = 20;
    }

    doc.setFont("helvetica", "bold");
    doc.text("TIEMPO ESTIMADO DE ELABORACION", margin, y);

    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);

    const note =
      `La fecha estimada de entrega es de ${deliveryDays} dias calendario a partir de la fecha de elaboracion. Fecha estimada: ${deliveryDate}. Cada par es elaborado cuidadosamente segun las especificaciones solicitadas, con el objetivo de garantizar un producto bien terminado y adecuado para su uso.`;

    const noteLines = doc.splitTextToSize(
      note,
      pageWidth - margin * 2
    );

    doc.text(noteLines, margin, y);

    // ==========================================
    // NOMBRE DEL ARCHIVO
    // ==========================================

    const safeName = formula.patient
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    doc.save(`ORDEN-${orderNumber}-${safeName}.pdf`);
  }

  // ==========================================
  // GUARDAR ORDEN Y GENERAR PDF
  // ==========================================

  async function generatePDFHandler(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setErrorMessage("");

    if (!formulaId) {
      setErrorMessage(
        "No se encontró el identificador de la fórmula médica."
      );
      return;
    }

    if (pairs.length === 0) {
      setErrorMessage("Agrega al menos un producto.");
      return;
    }

    setSaving(true);

    let savedOrderNumber = "";

    try {
      const supabase = createClient();

      // Verificar sesión.
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error(
          "Tu sesión no está activa. Inicia sesión nuevamente."
        );
      }

      // Guardar la orden en Supabase.
      const { data, error } = await supabase.rpc(
        "create_manufacturing_order",
        {
          p_formula_id: formulaId,
          p_delivery_date: deliveryDate || null,
          p_shipping: Number(shipping) || 0,
          p_responsible: responsible.trim() || null,
          p_subtotal: subtotal,
          p_total: total,
          p_items: pairs.map((pair) => ({
            product: pair.product.trim(),
            material: pair.material.trim(),
            size: pair.size.trim(),
            instructions: pair.instructions.trim(),
            price: Number(pair.price) || 0,
          })),
        }
      );

      if (error) throw error;

      const result = Array.isArray(data) ? data[0] : data;

      if (!result?.created_order_number) {
        throw new Error(
          "La orden se guardó, pero Supabase no devolvió el consecutivo."
        );
      }

      savedOrderNumber = String(result.created_order_number);

      // Generar PDF con el consecutivo real.
      await generatePDF(savedOrderNumber);

      // Avisar al componente padre.
      onCreated(savedOrderNumber);
    } catch (error: unknown) {
      console.error("ERROR CREANDO ORDEN:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Ocurrió un error inesperado.";

      if (savedOrderNumber) {
        // La orden ya existe en Supabase.
        onCreated(savedOrderNumber);

        setErrorMessage(
          `La orden ${savedOrderNumber} se guardó, pero ocurrió un error al generar el PDF: ${message}`
        );
      } else {
        setErrorMessage(message);
      }
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <button
        type="button"
        aria-label="Cerrar formulario"
        onClick={onClose}
        className="absolute inset-0 bg-[#17354A]/40 backdrop-blur-sm"
      />

      <aside className="relative flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        {/* ENCABEZADO */}
        <header className="flex items-center justify-between border-b border-[#E7EEF3] px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#168FDA]">
              Nueva orden
            </p>

            <h2 className="mt-1 text-xl font-bold text-[#263746]">
              Orden de fabricación
            </h2>

            <p className="mt-1 text-xs text-[#82909C]">
              El consecutivo se asignará al guardar.
            </p>

            <p className="mt-1 text-xs text-[#82909C]">
              Paciente: {formula.patient}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl p-2 text-[#82909C] transition hover:bg-[#E8F7FF] hover:text-[#168FDA] disabled:opacity-40"
          >
            <X size={21} />
          </button>
        </header>

        <form
          onSubmit={generatePDFHandler}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-6 overflow-y-auto p-6">
            {errorMessage && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {errorMessage}
              </div>
            )}

            {/* DATOS DEL CLIENTE */}
            <section className="space-y-4">
              <h3 className="font-semibold text-[#263746]">
                Datos del cliente
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nombre">
                  <input
                    value={formula.patient}
                    readOnly
                    className="order-input bg-[#F7FAFC]"
                  />
                </Field>

                <Field label="Teléfono">
                  <input
                    value={formula.phone}
                    readOnly
                    className="order-input bg-[#F7FAFC]"
                  />
                </Field>

                <Field label="Cédula / NIT">
                  <input
                    value={documentNumber}
                    onChange={(e) => setDocumentNumber(e.target.value)}
                    className="order-input"
                    placeholder="Documento del paciente"
                  />
                </Field>

                <Field label="Ciudad">
                  <input
                    value={formula.city}
                    readOnly
                    className="order-input bg-[#F7FAFC]"
                  />
                </Field>

                <Field label="Dirección">
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="order-input"
                    placeholder="Dirección de entrega"
                  />
                </Field>

                <Field label="Correo">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="order-input"
                    placeholder="correo@ejemplo.com"
                  />
                </Field>

                <Field label="Fecha de elaboración">
                  <input
                    type="date"
                    value={elaborationDate}
                    readOnly
                    className="order-input bg-[#F7FAFC]"
                  />
                </Field>

                <Field label="Tiempo de entrega">
                  <select
                    required
                    value={deliveryDays}
                    onChange={(e) => setDeliveryDays(e.target.value)}
                    className="order-input"
                  >
                    <option value="6">6 días calendario</option>
                    <option value="8">8 días calendario</option>
                  </select>
                </Field>

                <Field label="Fecha de entrega estimada">
                  <input
                    type="date"
                    value={deliveryDate}
                    readOnly
                    className="order-input bg-[#F7FAFC]"
                  />
                </Field>
              </div>
            </section>

            {/* PRODUCTOS */}
            <section className="space-y-4 border-t border-[#E7EEF3] pt-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-[#263746]">
                    Productos de fabricación
                  </h3>

                  <p className="mt-1 text-xs text-[#82909C]">
                    Cada par tendrá sus propias especificaciones.
                  </p>
                </div>

                {pairs.length < 2 && (
                  <button
                    type="button"
                    onClick={addPair}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#E8F7FF] px-3 py-2 text-xs font-semibold text-[#168FDA] transition hover:bg-[#DDF2FC]"
                  >
                    <Plus size={15} />
                    Agregar par
                  </button>
                )}
              </div>

              {pairs.map((pair, index) => (
                <div
                  key={index}
                  className="space-y-4 rounded-2xl border border-[#E7EEF3] bg-[#F7FAFC] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#168FDA]">
                      Par {index + 1}
                    </span>

                    {pairs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePair(index)}
                        className="rounded-lg p-2 text-[#C17B89] transition hover:bg-red-50"
                        aria-label={`Eliminar par ${index + 1}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Producto">
                      <input
                        required
                        value={pair.product}
                        onChange={(e) =>
                          updatePair(index, "product", e.target.value)
                        }
                        className="order-input"
                      />
                    </Field>

                    <Field label="Material">
                      <select
                        required
                        value={pair.material}
                        onChange={(e) =>
                          updatePair(index, "material", e.target.value)
                        }
                        className="order-input"
                      >
                        <option value="">Selecciona un material</option>
                        <option value="Silicona">Silicona</option>
                        <option value="Plastazote">Plastazote</option>
                        <option value="EVA">EVA</option>
                        <option value="Semirrigido">Semirrigido</option>
                      </select>
                    </Field>

                    <Field label="Talla">
                      <input
                        required
                        value={pair.size}
                        onChange={(e) =>
                          updatePair(index, "size", e.target.value)
                        }
                        placeholder="Ej. 38"
                        className="order-input"
                      />
                    </Field>

                    <Field label="Precio del par">
                      <input
                        required
                        type="number"
                        min="0"
                        value={pair.price}
                        onChange={(e) =>
                          updatePair(index, "price", e.target.value)
                        }
                        placeholder="35000"
                        className="order-input"
                      />
                    </Field>
                  </div>

                  <Field label="Indicaciones de fabricación">
                    <textarea
                      rows={2}
                      value={pair.instructions}
                      onChange={(e) =>
                        updatePair(index, "instructions", e.target.value)
                      }
                      placeholder="Describe las características de este par..."
                      className="order-input resize-none"
                    />
                  </Field>
                </div>
              ))}
            </section>

            {/* ENVÍO Y RESPONSABLE */}
            <section className="grid gap-3 sm:grid-cols-2">
              <Field label="Valor del envío">
                <input
                  type="number"
                  min="0"
                  value={shipping}
                  onChange={(e) => setShipping(e.target.value)}
                  className="order-input"
                />
              </Field>

              <Field label="Responsable">
                <select
                  required
                  value={responsible}
                  onChange={(e) => setResponsible(e.target.value)}
                  className="order-input"
                >
                  <option value="">Selecciona un responsable</option>
                  <option value="Paola">Paola</option>
                  <option value="Sthepanie">Sthepanie</option>
                  <option value="Carlos">Carlos</option>
                  <option value="Emily">Emily</option>
                </select>
              </Field>
            </section>

            {/* RESUMEN */}
            <section className="rounded-2xl border border-[#DDF2FC] bg-[#E8F7FF] p-4">
              <div className="flex justify-between text-sm text-[#52758A]">
                <span>
                  Subtotal ({pairs.length} par
                  {pairs.length > 1 ? "es" : ""})
                </span>
                <span>{money(subtotal)}</span>
              </div>

              <div className="mt-2 flex justify-between text-sm text-[#52758A]">
                <span>Envío</span>
                <span>{money(Number(shipping) || 0)}</span>
              </div>

              <div className="my-3 border-t border-[#C5E6F7]" />

              <div className="flex justify-between font-bold text-[#568F1D]">
                <span>Total de la orden</span>
                <span>{money(total)}</span>
              </div>
            </section>
          </div>

          {/* ACCIONES */}
          <footer className="flex gap-3 border-t border-[#E7EEF3] bg-white p-5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 rounded-xl border border-[#E7EEF3] px-4 py-3 text-sm font-semibold text-[#82909C] transition hover:bg-[#F7FAFC] disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#3FB9FE] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#3FB9FE]/20 transition hover:bg-[#168FDA] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FileDown size={17} />
              {saving ? "Guardando orden..." : "Guardar y generar PDF"}
            </button>
          </footer>
        </form>
      </aside>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-xs font-semibold text-[#526675]">
        {label}
      </span>
      {children}
    </label>
  );
}
