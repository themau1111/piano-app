import Link from "next/link";

/** Loading, empty or error state of a whole page, always with a way out. */
export function PageMessage({ children, back }: { children: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 text-white/75">
      <p role="status">{children}</p>
      {back && <Link href={back.href} className="mt-3 inline-flex min-h-6 items-center text-sm text-cyan-200 underline underline-offset-4 hover:text-cyan-100">{back.label}</Link>}
    </main>
  );
}
