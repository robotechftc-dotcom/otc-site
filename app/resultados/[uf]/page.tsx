import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListaPartidas, TabelaRanking } from "@/components/resultados";
import { StatusEstadualSelo } from "@/components/status-estadual";
import { Sobretitulo } from "@/components/ui";
import { Podio } from "@/components/podio";
import { listarEtapas } from "@/lib/dados-publicos";
import { aliancasDaEtapa, classificadasNacional } from "@/lib/premiacao";
import { formatarData } from "@/lib/estados";
import { partidasDoEstadual, rankingEstadual } from "@/lib/resultados";

export async function generateMetadata({ params }: PageProps<"/resultados/[uf]">): Promise<Metadata> {
  const { uf } = await params;
  return { title: `Resultados ${uf.toUpperCase()}` };
}

export default async function ResultadosEstadual({ params }: PageProps<"/resultados/[uf]">) {
  const { uf } = await params;
  const estadual = (await listarEtapas()).find((e) => e.uf === uf.toUpperCase());
  if (!estadual) notFound();
  const nacional = estadual.tipo === "nacional";
  const [ranking, partidas, aliancas, classificadas] = await Promise.all([
    rankingEstadual(estadual.uf),
    partidasDoEstadual(estadual.uf, 40),
    aliancasDaEtapa(estadual.uf),
    nacional ? classificadasNacional() : Promise.resolve([]),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-16">
      <Link href="/resultados" className="text-sm text-nevoa hover:text-white">
        ← Todos os estaduais
      </Link>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Sobretitulo>{nacional ? "Etapa nacional" : `Estadual ${estadual.uf}`}</Sobretitulo>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{estadual.nome}</h1>
          <p className="mt-2 font-mono text-sm text-nevoa">{formatarData(estadual.data_prevista)}</p>
        </div>
        <StatusEstadualSelo status={estadual.status} />
      </div>

      <div className="mt-10">
        <Podio campea={aliancas.campea} finalista={aliancas.finalista} />
      </div>

      {nacional && (
        <section aria-labelledby="classificadas" className="mt-10">
          <h2 id="classificadas" className="text-xl font-semibold">
            Classificadas ({classificadas.length})
          </h2>
          <p className="mb-4 mt-1 text-sm text-nevoa">Alianças campeã e finalista de cada estadual.</p>
          {classificadas.length === 0 ? (
            <p className="text-nevoa">As vagas aparecem conforme os estaduais terminam.</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {classificadas.map((c) => (
                <li key={`${c.uf}-${c.id}`} className="flex justify-between gap-3 rounded-lg border border-aco bg-grafite px-4 py-3">
                  <span className="font-semibold">{c.equipe}</span>
                  <span className={`text-sm ${c.colocacao === "campea" ? "text-ouro" : "text-nevoa"}`}>
                    {c.colocacao === "campea" ? "Campeã" : "Finalista"} {c.uf}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section aria-labelledby="classificacao" className="mt-10">
        <h2 id="classificacao" className="text-xl font-semibold">
          Classificação
        </h2>
        <p className="mb-4 mt-1 text-sm text-nevoa">
          Critério oficial da FTC (manual BIOBUZZ, 13.6.3): Ranking Score (média de Ranking Points), depois média de pontos
          sem faltas, média de TIPS e média de pontos no AUTO. Só contam as qualificatórias.
        </p>
        <TabelaRanking linhas={ranking} />
      </section>

      <section aria-labelledby="partidas" className="mt-12">
        <h2 id="partidas" className="mb-4 text-xl font-semibold">
          Partidas recentes
        </h2>
        <ListaPartidas partidas={partidas} />
      </section>
    </div>
  );
}
