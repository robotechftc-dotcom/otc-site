import { NOME_FASE, type LinhaRanking, type PartidaResumo } from "@/lib/resultados";
import { dataHora } from "@/lib/equipe";

export function TabelaRanking({ linhas, destaque }: { linhas: LinhaRanking[]; destaque?: string }) {
  if (linhas.length === 0)
    return <p className="text-nevoa">Nenhuma equipe aprovada neste estadual ainda.</p>;
  return (
    <div className="overflow-x-auto rounded-xl border border-aco bg-grafite">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Classificação do estadual</caption>
        <thead className="text-xs uppercase tracking-wider text-nevoa">
          <tr className="border-b border-aco">
            <th scope="col" className="p-3 font-semibold">#</th>
            <th scope="col" className="p-3 font-semibold">Equipe</th>
            <th scope="col" className="p-3 text-right font-semibold">Partidas</th>
            <th scope="col" className="p-3 text-right font-semibold">
              <abbr title="Ranking Score: média de Ranking Points">RS</abbr>
            </th>
            <th scope="col" className="hidden p-3 text-right font-semibold sm:table-cell">
              <abbr title="Média de pontos da aliança sem faltas">Média</abbr>
            </th>
            <th scope="col" className="hidden p-3 text-right font-semibold md:table-cell">
              <abbr title="Média de HIVE TIPS">TIPS</abbr>
            </th>
            <th scope="col" className="hidden p-3 text-right font-semibold md:table-cell">
              <abbr title="Média de pontos no AUTO">Auto</abbr>
            </th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => {
            const minha = l.equipe_id === destaque;
            return (
              <tr
                key={l.equipe_id}
                className={`border-b border-aco/60 last:border-0 ${minha ? "bg-vermelho/10" : ""}`}
                aria-current={minha ? "true" : undefined}
              >
                <td className="p-3 font-mono font-bold tabular">
                  {l.posicao === 1 && l.partidas > 0 ? <span className="text-ouro">1</span> : l.posicao}
                </td>
                <td className="p-3">
                  <span className="font-semibold">{l.equipe}</span>
                  {minha && <span className="ml-2 text-xs text-vermelho-texto">sua equipe</span>}
                  {l.cidade && <span className="block text-xs text-nevoa">{l.cidade}</span>}
                </td>
                <td className="p-3 text-right font-mono tabular">{l.partidas}</td>
                <td className="p-3 text-right font-mono font-bold tabular">{l.rs.toFixed(2)}</td>
                <td className="hidden p-3 text-right font-mono tabular sm:table-cell">{l.media.toFixed(1)}</td>
                <td className="hidden p-3 text-right font-mono tabular md:table-cell">{l.tips.toFixed(2)}</td>
                <td className="hidden p-3 text-right font-mono tabular md:table-cell">{l.auto.toFixed(1)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function ListaPartidas({ partidas, destaque }: { partidas: PartidaResumo[]; destaque?: string }) {
  if (partidas.length === 0) return <p className="text-nevoa">Nenhuma partida registrada ainda.</p>;
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {partidas.map((p) => (
        <li key={p.id} className="rounded-xl border border-aco bg-grafite p-4">
          <div className="flex items-center justify-between font-mono text-xs text-nevoa">
            <span>
              {NOME_FASE[p.fase]} {p.numero}
            </span>
            <span>
              {dataHora(p.jogada_em)}
              {p.corrigida_em && p.fonte === "simulador" && <span className="ml-2 text-ouro">corrigida</span>}
            </span>
          </div>
          <ol className="mt-3 space-y-1.5">
            {p.equipes.map((e, i) => (
              <li
                key={e.equipe_id}
                className={`flex items-center justify-between gap-3 rounded-md px-2 py-1.5 ${e.equipe_id === destaque ? "bg-vermelho/10" : ""}`}
              >
                <span className="flex items-center gap-2">
                  {e.alianca && (
                    <span
                      className={`h-2.5 w-2.5 rounded-sm ${e.alianca === "vermelha" ? "bg-vermelho-brilho" : "bg-eletrico"}`}
                      title={`Aliança ${e.alianca}`}
                      aria-label={`Aliança ${e.alianca}`}
                    />
                  )}
                  <span className={i === 0 ? "font-semibold" : ""}>{e.equipe}</span>
                </span>
                <span className="font-mono tabular">
                  <span className="font-bold">{e.pontos}</span>
                  {p.fase === "qualificatoria" && e.rp !== null && <span className="ml-2 text-xs text-nevoa">{e.rp} RP</span>}
                </span>
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ul>
  );
}
