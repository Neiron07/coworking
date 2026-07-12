import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Coworking TEAM — бронирование залов и мест",
  description: "Онлайн-бронирование конференц-залов и опенспейса",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
