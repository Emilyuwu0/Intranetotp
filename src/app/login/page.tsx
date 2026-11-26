
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/subpbase/client";
import { LockKeyhole, Mail, LoaderCircle } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    const supabase = createClient();

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError("Correo o contraseña incorrectos.");
      setLoading(false);
      return;
    }

    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8F6FF] p-5">
      <div className="w-full max-w-md rounded-3xl border border-[#EEEAF5] bg-white p-8 shadow-xl shadow-[#8066CC]/10">

        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F1ECFF] text-[#8066CC]">
            <LockKeyhole size={30} />
          </div>

          <h1 className="text-2xl font-bold text-[#352D4D]">
            Bienvenido
          </h1>

          <p className="mt-2 text-sm text-[#928AA3]">
            Ingresa a la intranet de Ortopédicos y Salud.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#625A75]">
              Correo electrónico
            </label>

            <div className="relative">
              <Mail
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A49BB6]"
              />

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="empleado@ortopedicos.co"
                className="w-full rounded-xl border border-[#EEEAF5] bg-[#FCFBFE] py-3 pl-10 pr-4 text-sm text-[#51476B] outline-none transition focus:border-[#A48BE8]"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#625A75]">
              Contraseña
            </label>

            <div className="relative">
              <LockKeyhole
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A49BB6]"
              />

              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingresa tu contraseña"
                className="w-full rounded-xl border border-[#EEEAF5] bg-[#FCFBFE] py-3 pl-10 pr-4 text-sm text-[#51476B] outline-none transition focus:border-[#A48BE8]"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#8066CC] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#8066CC]/20 transition hover:bg-[#7055BC] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />
                Ingresando...
              </>
            ) : (
              "Iniciar sesión"
            )}
          </button>

        </form>

        <p className="mt-8 text-center text-xs text-[#A49BB6]">
          Sistema interno · Ortopédicos y Salud SAS
        </p>
      </div>
    </main>
  );
}
