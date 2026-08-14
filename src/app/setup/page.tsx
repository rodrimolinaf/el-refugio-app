import { db } from "@/db";
import { SetupForm } from "./setup-form";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const existing = await db.query.users.findFirst();

  if (existing) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FBF6EE] px-4">
        <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-md">
          <h1 className="mb-2 text-lg font-semibold text-[#7B241C]">Ya está configurado</h1>
          <p className="text-sm text-gray-600">
            Esta app ya tiene un usuario admin creado. Andá a{" "}
            <a href="/login" className="underline">
              /login
            </a>{" "}
            para entrar.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FBF6EE] px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-md">
        <h1 className="mb-1 text-xl font-semibold text-[#7B241C]">Configuración inicial</h1>
        <p className="mb-6 text-sm text-gray-500">
          Creá tu usuario admin. Esta pantalla solo funciona una vez.
        </p>
        <SetupForm />
      </div>
    </main>
  );
}
