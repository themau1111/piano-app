import type { Metadata } from "next";

export const metadata: Metadata = { title: "Toca el ritmo" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
