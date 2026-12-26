import type { Metadata } from "next";
import "./globals.css";
import AuthGate from "./components/AuthGate";
import Providers from "./Providers";
import Navbar from "./components/NavBar";
import { ChatFab } from "./chat/ChatFab";
import { TypingProvider } from "@/context/TypingContext";

export const metadata: Metadata = {
  title: { default: "MusicAula", template: "%s · MusicAula" },
  description: "Aprende a leer, escuchar y tocar música a tu ritmo. Solfeo, ritmo y rutas de voz, piano y guitarra.",
  icons: { icon: "/icon.svg", shortcut: "/icon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html className="dark" lang="es-MX">
      <body className="antialiased bg-background text-foreground">
        <Providers>
          <TypingProvider>
            <Navbar />
            <AuthGate>{children}</AuthGate>
            <ChatFab />
          </TypingProvider>
        </Providers>
      </body>
    </html>
  );
}
