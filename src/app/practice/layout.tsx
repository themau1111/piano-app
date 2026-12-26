import type { Metadata } from "next";

export const metadata: Metadata = { title: "Ejercicios" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
