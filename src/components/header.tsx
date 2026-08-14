import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { SignOutButton } from "@/app/dashboard/sign-out-button";
import { NavLinks } from "@/app/dashboard/nav-links";

export async function Header() {
  const session = await getServerSession(authOptions);
  const isAdmin = session?.user?.role === "ADMIN";

  return (
    <>
      <header className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#7B241C]">El Refugio</h1>
          <p className="text-sm text-gray-500">
            Hola, {session?.user?.name} ({isAdmin ? "admin" : "empleado"})
          </p>
        </div>
        <SignOutButton />
      </header>
      <NavLinks />
    </>
  );
}
