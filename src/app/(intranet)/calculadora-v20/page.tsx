
"use client";

export default function CalculadoraV20Page() {
  return (
    <div className="-m-5 min-h-[calc(100vh-0px)] md:-m-8">
      <iframe
        src="/calculadora-v20/index.html"
        title="Calculadora de precios V20"
        className="block h-screen w-full border-0"
        allow="clipboard-write"
      />
    </div>
  );
}
