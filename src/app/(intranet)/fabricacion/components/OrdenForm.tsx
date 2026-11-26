
"use client";

import { useState, type FormEvent } from "react";
import { jsPDF } from "jspdf";
import { X, Plus, Trash2, FileDown } from "lucide-react";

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
  orderNumber: string;
  onClose: () => void;
  onCreated: () => void;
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

export default function OrderForm({
  formula,
  orderNumber,
  onClose,
  onCreated,
}: Props) {
  const [documentNumber, setDocumentNumber] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [elaborationDate] = useState(today());
  const [deliveryDate, setDeliveryDate] = useState("");
  const [shipping, setShipping] = useState("0");
  const [responsible, setResponsible] = useState("");
  const [pairs, setPairs] = useState<Pair[]>([{ ...emptyPair }]);

  const subtotal = pairs.reduce(
    (sum, pair) => sum + (Number(pair.price) || 0),
    0
  );

  const total = subtotal + (Number(shipping) || 0);

  function updatePair(index: number, field: keyof Pair, value: string) {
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

  function generatePDF(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 16;
    let y = 18;

    const addLine = () => {
      doc.setDrawColor(225, 220, 237);
      doc.line(margin, y, pageWidth - margin, y);
      y += 8;
    };

    // Encabezado de la empresa
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(75, 59, 112);
    doc.text("ORTOPEDICOS Y SALUD SAS", margin, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(90, 85, 100);
    y += 6;
    doc.text("NIT 901633467-0", margin, y);
    y += 5;
    doc.text("Calle 72A # 62 - 14, Bogota", margin, y);
    y += 5;
    doc.text("Telefono: 300-8123278", margin, y);
    y += 5;
    doc.text("ortopedicosysalud@gmail.com", margin, y);
    y += 5;
    doc.text("www.ortopedicos.co", margin, y);

    y += 10;
    addLine();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(75, 59, 112);
    doc.text("ORDEN DE FABRICACION", margin, y);

    doc.setFontSize(11);
    doc.text(`ORDEN ${orderNumber}`, pageWidth - margin, y, {
      align: "right",
    });

    y += 12;
    addLine();

    // Datos del cliente
    doc.setFontSize(10);
    doc.setTextColor(50, 45, 65);
    doc.setFont("helvetica", "bold");
    doc.text("DATOS DEL CLIENTE", margin, y);
    y += 7;

    doc.setFont("helvetica", "normal");
    const leftX = margin;
    const rightX = 108;

    doc.text(`Cliente: ${formula.patient}`, leftX, y);
    doc.text(`Telefono: ${formula.phone}`, rightX, y);
    y += 7;
    doc.text(`Cedula / NIT: ${documentNumber || "No registrado"}`, leftX, y);
    doc.text(`Ciudad: ${formula.city}`, rightX, y);
    y += 7;
    doc.text(`Direccion: ${address || "No registrada"}`, leftX, y);
    y += 7;
    doc.text(`Correo: ${email || "No registrado"}`, leftX, y);
    y += 7;
    doc.text(
      `Fecha elaboracion: ${elaborationDate}`,
      leftX,
      y
    );
    doc.text(
      `Fecha de entrega: ${deliveryDate || "Por definir"}`,
      rightX,
      y
    );

    y += 12;
    addLine();

    // Tabla de productos
    doc.setFont("helvetica", "bold");
    doc.text("CANT.", margin, y);
    doc.text("PRODUCTO / ESPECIFICACIONES", 34, y);
    doc.text("PRECIO", pageWidth - margin, y, { align: "right" });
    y += 7;

    doc.setFont("helvetica", "normal");

    pairs.forEach((pair, index) => {
      if (y > 245) {
        doc.addPage();
        y = 20;
      }

      const description = [
        pair.product,
        pair.material ? `Material: ${pair.material}` : "",
        pair.size ? `Talla: ${pair.size}` : "",
        pair.instructions ? `Indicaciones: ${pair.instructions}` : "",
      ].filter(Boolean);

      doc.text("1 par", margin, y);
      doc.text(description[0], 34, y);
      doc.text(money(Number(pair.price) || 0), pageWidth - margin, y, {
        align: "right",
      });

      y += 5;
      doc.setFontSize(8);
      doc.setTextColor(110, 104, 120);

      description.slice(1).forEach((line) => {
        const wrapped = doc.splitTextToSize(line, 115);
        doc.text(wrapped, 34, y);
        y += wrapped.length * 4;
      });

      doc.setFontSize(10);
      doc.setTextColor(50, 45, 65);
      y += 5;
    });

    y += 3;
    addLine();

    // Totales
    doc.setFont("helvetica", "normal");
    doc.text("Subtotal:", 125, y);
    doc.text(money(subtotal), pageWidth - margin, y, {
      align: "right",
    });
    y += 7;

    doc.text("Envio:", 125, y);
    doc.text(money(Number(shipping) || 0), pageWidth - margin, y, {
      align: "right",
    });
    y += 8;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(75, 59, 112);
    doc.text("TOTAL:", 125, y);
    doc.text(money(total), pageWidth - margin, y, {
      align: "right",
    });

    y += 15;

    if (y > 245) {
      doc.addPage();
      y = 20;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(50, 45, 65);
    doc.text("RESPONSABLE", margin, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.text(responsible || "Por asignar", margin, y);
    y += 12;

    doc.setFont("helvetica", "bold");
    doc.text("TIEMPO ESTIMADO DE ELABORACION", margin, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const note =
      "La fabricacion de las plantillas ortopedicas tiene un tiempo aproximado de 10 a 12 dias habiles. Cada par es elaborado cuidadosamente segun las especificaciones solicitadas, con el objetivo de garantizar un producto bien terminado y adecuado para su uso.";

    const noteLines = doc.splitTextToSize(note, pageWidth - margin * 2);
    doc.text(noteLines, margin, y);

    const safeName = formula.patient
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    doc.save(`ORDEN-${orderNumber}-${safeName}.pdf`);

    onCreated();
  }

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <button
        type="button"
        aria-label="Cerrar formulario"
        onClick={onClose}
        className="absolute inset-0 bg-[#29213B]/40 backdrop-blur-sm"
      />

      <aside className="relative flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-[#F0ECF6] px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8066CC]">
              Nueva orden
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#352D4D]">
              Orden {orderNumber}
            </h2>
            <p className="mt-1 text-xs text-[#9891A7]">
              Paciente: {formula.patient}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-[#9189A2] hover:bg-[#F5F1FA]"
          >
            <X size={21} />
          </button>
        </header>

        <form
          onSubmit={generatePDF}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-6 overflow-y-auto p-6">
            <section className="space-y-4">
              <h3 className="font-semibold text-[#51476B]">
                Datos del cliente
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nombre">
                  <input
                    value={formula.patient}
                    readOnly
                    className="order-input bg-[#F8F6FC]"
                  />
                </Field>

                <Field label="Teléfono">
                  <input
                    value={formula.phone}
                    readOnly
                    className="order-input bg-[#F8F6FC]"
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
                    className="order-input bg-[#F8F6FC]"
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
                    className="order-input bg-[#F8F6FC]"
                  />
                </Field>

                <Field label="Fecha de entrega">
                  <input
                    type="date"
                    required
                    min={elaborationDate}
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="order-input"
                  />
                </Field>
              </div>
            </section>

            <section className="space-y-4 border-t border-[#F0ECF6] pt-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-[#51476B]">
                    Productos de fabricación
                  </h3>
                  <p className="mt-1 text-xs text-[#9891A7]">
                    Cada par tendrá sus propias especificaciones.
                  </p>
                </div>

                {pairs.length < 2 && (
                  <button
                    type="button"
                    onClick={addPair}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#F1ECFF] px-3 py-2 text-xs font-semibold text-[#765CBD] hover:bg-[#E7DEFF]"
                  >
                    <Plus size={15} />
                    Agregar par
                  </button>
                )}
              </div>

              {pairs.map((pair, index) => (
                <div
                  key={index}
                  className="space-y-4 rounded-2xl border border-[#EEEAF5] bg-[#FCFBFE] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#8066CC]">
                      Par {index + 1}
                    </span>

                    {pairs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePair(index)}
                        className="rounded-lg p-2 text-[#C17B89] hover:bg-red-50"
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
                      <input
                        required
                        value={pair.material}
                        onChange={(e) =>
                          updatePair(index, "material", e.target.value)
                        }
                        placeholder="Ej. Plastazote, EVA..."
                        className="order-input"
                      />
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
                <input
                  value={responsible}
                  onChange={(e) => setResponsible(e.target.value)}
                  placeholder="Nombre del responsable"
                  className="order-input"
                />
              </Field>
            </section>

            <section className="rounded-2xl bg-[#F5F1FF] p-4">
              <div className="flex justify-between text-sm text-[#766B8E]">
                <span>Subtotal ({pairs.length} par{pairs.length > 1 ? "es" : ""})</span>
                <span>{money(subtotal)}</span>
              </div>
              <div className="mt-2 flex justify-between text-sm text-[#766B8E]">
                <span>Envío</span>
                <span>{money(Number(shipping) || 0)}</span>
              </div>
              <div className="my-3 border-t border-[#DED5F0]" />
              <div className="flex justify-between font-bold text-[#51436F]">
                <span>Total de la orden</span>
                <span>{money(total)}</span>
              </div>
            </section>
          </div>

          <footer className="flex gap-3 border-t border-[#F0ECF6] p-5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-[#EAE5F1] px-4 py-3 text-sm font-semibold text-[#81788F] hover:bg-[#F9F7FC]"
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#8066CC] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#8066CC]/20 hover:bg-[#7055BC]"
            >
              <FileDown size={17} />
              Generar PDF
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
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-xs font-semibold text-[#706780]">
        {label}
      </span>
      {children}
    </label>
  );
}
