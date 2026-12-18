import type { Metadata } from "next";
import localFont from "next/font/local";
import { Cabecalho } from "@/components/cabecalho";
import { Rodape } from "@/components/rodape";
import { SITE_URL } from "@/lib/env";
import "./globals.css";

// Fontes embutidas no projeto (sem depender do Google Fonts). Licenças em app/fonts/LICENCAS-fontes.txt
const inter = localFont({ src: "./fonts/Inter.woff2", weight: "100 900", variable: "--font-inter", display: "swap" });
const montserrat = localFont({
  src: [
    { path: "./fonts/Montserrat-600.woff2", weight: "600" },
    { path: "./fonts/Montserrat-700.woff2", weight: "700" },
    { path: "./fonts/Montserrat-900.woff2", weight: "900" },
  ],
  variable: "--font-montserrat",
  display: "swap",
});
const anton = localFont({ src: "./fonts/Anton.woff2", weight: "400", variable: "--font-anton", display: "swap" });
const jetbrains = localFont({ src: "./fonts/JetBrainsMono.woff2", weight: "100 800", variable: "--font-jetbrains", display: "swap" });
const robotechGp = localFont({ src: "./fonts/RobotechGP.ttf", variable: "--font-robotech-gp", display: "swap" });

// O cabeçalho muda conforme o login, então nenhuma página é gerada de antemão.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "OTC — Online Tech Challenge", template: "%s · OTC" },
  description:
    "Circuito nacional de robótica jogado no simulador. Monte sua equipe, dispute o estadual e chegue ao nacional, sem precisar comprar um robô.",
  openGraph: { locale: "pt_BR", type: "website", siteName: "OTC — Online Tech Challenge" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${montserrat.variable} ${anton.variable} ${jetbrains.variable} ${robotechGp.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-pista"
        >
          Pular para o conteúdo
        </a>
        <Cabecalho />
        <main id="conteudo" className="flex-1">
          {children}
        </main>
        <Rodape />
      </body>
    </html>
  );
}
