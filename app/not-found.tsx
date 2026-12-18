import type { Metadata } from "next";
import { BotaoLink } from "@/components/ui";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NaoEncontrada() {
  return (
    <section className="fundo-colmeia relative overflow-x-clip">
      <div className="brilhos absolute inset-0" aria-hidden />
      <div className="relative mx-auto flex max-w-6xl flex-col items-start gap-8 px-5 py-24 md:flex-row md:items-center md:justify-between md:py-32">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-vermelho-texto">Erro 404 · fora da arena</p>
          <h1 className="mt-4 font-impacto text-6xl uppercase leading-[1.05] sm:text-7xl">
            Essa página
            <span className="block text-vermelho-texto">saiu da pista.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg text-nevoa">
            O link pode estar errado ou a página mudou de lugar. Volte para a arena por um destes caminhos.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <BotaoLink href="/">Página inicial</BotaoLink>
            <BotaoLink href="/#estaduais" variante="secundario">
              Ver estaduais
            </BotaoLink>
            <BotaoLink href="/area" variante="fantasma">
              Minha área
            </BotaoLink>
          </div>
        </div>

        {/* Hexágono com o código do erro, no estilo HUD da equipe */}
        <svg viewBox="0 0 200 230" className="w-48 shrink-0 sm:w-64" aria-hidden>
          <defs>
            <linearGradient id="borda-404" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff2330" />
              <stop offset="1" stopColor="#3d74ff" />
            </linearGradient>
          </defs>
          <path d="M100 6 192 59v112l-92 53-92-53V59z" fill="#12131a" stroke="url(#borda-404)" strokeWidth="4" />
          <path d="M100 30 171 71v88l-71 41-71-41V71z" fill="none" stroke="#2a2d3a" strokeWidth="1.5" />
          <text x="100" y="128" textAnchor="middle" className="font-mono" fontSize="54" fontWeight="700" fill="#ffffff">
            404
          </text>
        </svg>
      </div>
    </section>
  );
}
