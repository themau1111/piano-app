import type { Metadata } from "next";

export const metadata: Metadata = { title: "Ruta de guitarra" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
