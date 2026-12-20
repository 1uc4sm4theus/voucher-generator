import "./globals.css";

export const metadata = { title: "Vouchers LavaiLavem", description: "Reservas e vouchers", robots: { index: false, follow: false } };
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#0b4a9e" };

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
