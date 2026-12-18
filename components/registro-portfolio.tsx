import type { ReactNode } from "react";
import type { EntradaPortfolio } from "@/lib/portfolio";

const dataCurta = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "America/Sao_Paulo" }).format(new Date(iso));

/** Um registro do Portfólio em formato de linha do tempo. */
export function RegistroPortfolio({ e, acoes }: { e: EntradaPortfolio; acoes?: ReactNode }) {
  const blocos = [
    ["Estratégia", e.estrategia],
    ["Resultado", e.resultado],
    ["O que mudou", e.ajuste],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <article className="relative border-l-2 border-aco pb-8 pl-6 last:pb-0">
      <span className="absolute -left-[7px] top-1.5 h-3 w-3 rotate-45 bg-vermelho" aria-hidden />
      <p className="font-mono text-xs text-nevoa">
        {dataCurta(e.criada_em)} · {e.autor}
        {e.partida && <span className="ml-2 text-azul-texto">· {e.partida.rotulo}</span>}
      </p>
      <h3 className="mt-1 text-lg font-semibold">{e.meta}</h3>
      {blocos.length > 0 && (
        <dl className="mt-3 grid gap-3 md:grid-cols-3">
          {blocos.map(([rotulo, texto]) => (
            <div key={rotulo} className="rounded-lg border border-aco bg-pista p-3">
              <dt className="text-xs font-semibold uppercase tracking-wider text-nevoa">{rotulo}</dt>
              <dd className="mt-1 whitespace-pre-line text-sm">{texto}</dd>
            </div>
          ))}
        </dl>
      )}
      {e.evidencia_url && (
        <a
          href={e.evidencia_url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="mt-3 inline-block text-sm text-azul-texto underline underline-offset-4"
        >
          Ver evidência
        </a>
      )}
      {acoes && <div className="mt-3">{acoes}</div>}
    </article>
  );
}
