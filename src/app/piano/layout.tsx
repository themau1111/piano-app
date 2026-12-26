import type { Metadata } from "next";

export const metadata: Metadata = { title: "Ruta de piano" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
