"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "Inicio" },
  { href: "/proveedores", label: "Proveedores" },
  { href: "/remitos", label: "Remitos" },
  { href: "/devoluciones", label: "Devoluciones" },
  { href: "/pedidos", label: "Pedidos" },
];

export function NavLinks() {
  const pathname = usePathname();

  return (
    <nav className="mb-6 flex flex-wrap gap-2 border-b border-gray-200 pb-3 text-sm">
      {LINKS.map((link) => {
        const active =
          link.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={
              active
                ? "rounded-full bg-[#7B241C] px-3 py-1.5 font-medium text-white"
                : "rounded-full px-3 py-1.5 text-gray-600 hover:bg-white"
            }
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
