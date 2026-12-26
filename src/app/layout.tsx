import type { Metadata } from "next";
import "@/frontend/styles/globals.css";

export const metadata: Metadata = {
  title: "DropZenta | Compra · Disfruta · Repite",
  description:
    "Tienda interactiva 3D en Venezuela. Explora productos en 3D, paga con Pago Móvil o Binance y recibe con ubicación GPS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased selection:bg-[#39ff14] selection:text-black">
        {children}
      </body>
    </html>
  );
}
