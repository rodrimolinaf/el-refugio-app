"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SetupForm() {
  const router = useRouter();
  const [nombre, setNombre] = useState("Rodrigo");
  const [email, setEmail] = useState("rodri.molinaf@gmail.com");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<string[] | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("La contraseña tiene que tener al menos 8 caracteres.");
      return;
    }
    if (password !== password2) {
      setError("Las dos contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre, email, password }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Algo salió mal.");
      return;
    }

    setDone(data.proveedores ?? []);
  }

  if (done) {
    return (
      <div>
        <p className="mb-3 text-sm text-gray-700">
          Listo — tu usuario admin quedó creado, y se cargaron estos proveedores:
        </p>
        <ul className="mb-4 space-y-1 text-sm text-gray-600">
          {done.map((d) => (
            <li key={d}>· {d}</li>
          ))}
        </ul>
        <button
          onClick={() => router.push("/login")}
          className="w-full rounded-lg bg-[#7B241C] py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Ir a iniciar sesión
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <label className="mb-1 block text-sm font-medium text-gray-700">Tu nombre</label>
      <input
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        required
        className="mb-4 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
      />

      <label className="mb-1 block text-sm font-medium text-gray-700">Email</label>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        className="mb-4 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
      />

      <label className="mb-1 block text-sm font-medium text-gray-700">Contraseña</label>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        minLength={8}
        className="mb-4 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
      />

      <label className="mb-1 block text-sm font-medium text-gray-700">Repetir contraseña</label>
      <input
        type="password"
        value={password2}
        onChange={(e) => setPassword2(e.target.value)}
        required
        minLength={8}
        className="mb-6 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
      />

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-[#7B241C] py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
      >
        {loading ? "Creando..." : "Crear usuario admin"}
      </button>
    </form>
  );
}
