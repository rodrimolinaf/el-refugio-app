import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "El Refugio — Proveedores",
  description: "Gestión de cuentas corrientes, remitos y pedidos de proveedores.",
  manifest: "/manifest.json",
};

export const viewport = {
  themeColor: "#7B241C",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#FBF6EE] text-gray-900">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
