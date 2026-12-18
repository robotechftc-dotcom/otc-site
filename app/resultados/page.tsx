import type { Metadata } from "next";
import Link from "next/link";
import { StatusEstadualSelo } from "@/components/status-estadual";
import { Cartao, Sobretitulo } from "@/components/ui";
import { listarEtapas } from "@/lib/dados-publicos";
import { formatarData } from "@/lib/estados";

export const metadata: Metadata = { title: "Resultados" };

export default async function Resultados() {
  const etapas = await listarEtapas();
  const nacional = etapas.find((e) => e.tipo === "nacional");
  const estaduais = etapas.filter((e) => e.tipo !== "nacional");
  const comJogo = estaduais.filter((e) => e.status === "em_andamento" || e.status === "encerrado");
  const proximos = estaduais.filter((e) => e.status === "inscricoes_abertas" || e.status === "inscricoes_fechadas");

  return (
    <div className="mx-auto max-w-6xl px-5 py-16">
      <Sobretitulo>Resultados oficiais</Sobretitulo>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Partidas e classificação</h1>
      <p className="mt-3 max-w-2xl text-nevoa">
        Os placares chegam direto do simulador. A coordenação confere e corrige quando necessário.
      </p>

      {nacional && nacional.status !== "em_preparacao" && (
        <Link href="/resultados/br" className="group mt-10 block">
          <div className="fundo-colmeia relative overflow-hidden rounded-2xl border border-ouro/50 p-6">
            <div className="brilhos absolute inset-0" aria-hidden />
            <div className="relative flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-ouro">Etapa nacional</p>
                <h2 className="mt-1 font-impacto text-4xl uppercase">Nacional OTC</h2>
                <p className="mt-1 text-sm text-nevoa">Campeãs e finalistas de cada estadual.</p>
              </div>
              <StatusEstadualSelo status={nacional.status} />
            </div>
          </div>
        </Link>
      )}

      {comJogo.length === 0 ? (
        <Cartao className="mt-10 p-6">
          <p className="font-semibold">A temporada ainda não começou.</p>
          <p className="mt-1 text-nevoa">
            Os resultados aparecem aqui quando o primeiro estadual entrar em andamento.
            {proximos.length > 0 && ` Próximo: ${proximos.map((e) => `${e.nome} (${formatarData(e.data_prevista)})`).join(", ")}.`}
          </p>
        </Cartao>
      ) : (
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {comJogo.map((e) => (
            <li key={e.uf}>
              <Link href={`/resultados/${e.uf.toLowerCase()}`} className="group block">
                <Cartao className="p-5 transition-colors group-hover:border-nevoa">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-sm text-azul-texto">{e.uf}</p>
                      <h2 className="text-xl font-bold">{e.nome}</h2>
                    </div>
                    <StatusEstadualSelo status={e.status} />
                  </div>
                  <p className="mt-4 text-sm text-nevoa">Ver classificação e partidas →</p>
                </Cartao>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
