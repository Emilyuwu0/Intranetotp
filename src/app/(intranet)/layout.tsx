
import Sidebar from "../../components/layout/Sidebar";

export default function IntranetLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen bg-[#F8F6FF]">

      {/* MENÚ LATERAL */}
      <Sidebar />

      {/* CONTENIDO DE CADA SECCIÓN */}
      <main className="min-w-0 flex-1 overflow-x-hidden p-5 md:p-8">
        {children}
      </main>

    </div>
  );
}
