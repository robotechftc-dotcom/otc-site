import type { Metadata } from "next";
import Link from "next/link";
import { BotaoAcao } from "@/components/botao-acao";
import { Cartao } from "@/components/ui";
import { listarEtapas } from "@/lib/dados-publicos";
import { dataHora } from "@/lib/equipe";
import { NOME_FASE, partidasDoEstadual } from "@/lib/resultados";
import { criarClienteServidor } from "@/lib/supabase/server";
import { apagarPartida } from "./acoes";
import { CorrigirPontos, FormLancarPartida } from "./formularios";

export const metadata: Metadata = { title: "Partidas · Coordenação" };

export default async function PartidasCoordenacao({ searchParams }: PageProps<"/area/coordenacao/partidas">) {
  const { uf: ufParam } = await searchParams;
  const estaduais = await listarEtapas();
  const comEquipes = estaduais.filter((e) => e.status !== "em_preparacao");
  const uf = (typeof ufParam === "string" ? ufParam.toUpperCase() : comEquipes[0]?.uf) ?? "SE";
  const estadual = estaduais.find((e) => e.uf === uf);

  const supabase = (await criarClienteServidor())!;
  const [{ data: aprovadas }, partidas] = await Promise.all([
    supabase
      .from("inscricoes")
      .select("equipes(id, nome), estaduais!inner(uf)")
      .eq("status", "aprovada")
      .eq("estaduais.uf", uf),
    partidasDoEstadual(uf, 100),
  ]);
  const equipes = ((aprovadas ?? []) as unknown as { equipes: { id: string; nome: string } }[])
    .map((a) => a.equipes)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const proximo = Math.max(0, ...partidas.filter((p) => p.fase === "qualificatoria").map((p) => p.numero)) + 1;

  return (
    <div className="space-y-8">
      <form className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-semibold">
          Estadual
          <select
            name="uf"
            defaultValue={uf}
            className="mt-1 block min-h-11 rounded-md border border-aco bg-pista px-3 text-sm font-normal text-white"
          >
            {estaduais
              .slice()
              .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
              .map((e) => (
                <option key={e.uf} value={e.uf}>
                  {e.nome}
                </option>
              ))}
          </select>
        </label>
        <button type="submit" className="min-h-11 rounded-md border border-aco px-4 text-sm font-semibold hover:border-nevoa">
          Ver
        </button>
        <Link href={`/resultados/${uf.toLowerCase()}`} className="min-h-11 px-2 py-3 text-sm text-azul-texto hover:underline">
          Página pública
        </Link>
      </form>

      <Cartao className="p-6">
        <h2 className="text-lg font-semibold">Lançar partida manualmente · {estadual?.nome}</h2>
        <p className="mb-5 mt-1 text-sm text-nevoa">
          Use enquanto o simulador não envia sozinho, ou para partidas jogadas fora dele. Só aparecem equipes com inscrição
          aprovada.
        </p>
        {equipes.length === 0 ? (
          <p className="text-sm text-nevoa">Nenhuma equipe aprovada neste estadual.</p>
        ) : (
          <FormLancarPartida uf={uf} equipes={equipes} proximoNumero={proximo} />
        )}
      </Cartao>

      <section aria-labelledby="lista-partidas">
        <h2 id="lista-partidas" className="text-xl font-semibold">
          Partidas registradas ({partidas.length})
        </h2>
        {partidas.length === 0 ? (
          <p className="mt-3 text-nevoa">Nenhuma partida ainda.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {partidas.map((p) => (
              <li key={p.id}>
                <Cartao className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">
                      {NOME_FASE[p.fase]} {p.numero}
                      <span className="ml-2 font-mono text-xs font-normal text-nevoa">
                        {dataHora(p.jogada_em)} · {p.fonte === "simulador" ? "simulador" : "manual"}
                        {p.corrigida_em && p.fonte === "simulador" ? " · corrigida" : ""}
                      </span>
                    </p>
                    <BotaoAcao
                      acao={apagarPartida.bind(null, p.id)}
                      rotulo="Apagar"
                      variante="fantasma"
                      confirmar={`Apagar ${NOME_FASE[p.fase]} ${p.numero}? Os pontos saem do ranking.`}
                      mostrarSucesso={false}
                    />
                  </div>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {p.equipes.map((e) => (
                      <li key={e.equipe_id} className="flex items-center justify-between gap-3 rounded-md bg-pista px-3 py-1">
                        <span className="text-sm">
                          {e.alianca && (
                            <span
                              className={`mr-2 inline-block h-2.5 w-2.5 rounded-sm ${e.alianca === "vermelha" ? "bg-vermelho-brilho" : "bg-eletrico"}`}
                              aria-label={`Aliança ${e.alianca}`}
                            />
                          )}
                          {e.equipe}
                        </span>
                        <CorrigirPontos partidaId={p.id} equipeId={e.equipe_id} pontos={e.pontos} rp={e.rp} equipe={e.equipe} />
                      </li>
                    ))}
                  </ul>
                </Cartao>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
