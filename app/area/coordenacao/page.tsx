import type { Metadata } from "next";
import { Cartao } from "@/components/ui";
import { listarEtapas } from "@/lib/dados-publicos";
import { dataHora } from "@/lib/equipe";
import { criarClienteServidor } from "@/lib/supabase/server";
import { DecisaoInscricao, EditarEstadual } from "./formularios";

export const metadata: Metadata = { title: "Coordenação" };

type LinhaInscricao = {
  id: string;
  status: "enviada" | "aprovada" | "recusada" | "cancelada";
  motivo: string | null;
  enviada_em: string;
  decidida_em: string | null;
  equipe_id: string;
  via_lista_espera?: boolean;
  equipes: { nome: string; cidade: string | null; uf: string | null; escola: string | null } | null;
  estaduais: { uf: string; nome: string } | null;
};

export default async function Coordenacao() {
  const supabase = (await criarClienteServidor())!;

  const [{ data: inscricoes }, estaduais, { data: membros }] = await Promise.all([
    supabase
      .from("inscricoes")
      .select("id, status, motivo, enviada_em, decidida_em, equipe_id, via_lista_espera, equipes(nome, cidade, uf, escola), estaduais(uf, nome)")
      .order("enviada_em", { ascending: false })
      .limit(200),
    listarEtapas(),
    supabase.from("membros_equipe").select("equipe_id, perfis(nome)"),
  ]);

  const { data: filas } = await supabase.rpc("contagem_lista_espera");
  const naFila = new Map(((filas ?? []) as { uf: string; total: number }[]).map((f) => [f.uf, f.total]));
  const lista = (inscricoes ?? []) as unknown as LinhaInscricao[];
  const pendentes = lista.filter((i) => i.status === "enviada");
  const decididas = lista.filter((i) => i.status !== "enviada").slice(0, 20);

  const nomesPorEquipe = new Map<string, string[]>();
  for (const m of (membros ?? []) as unknown as { equipe_id: string; perfis: { nome: string } | null }[]) {
    nomesPorEquipe.set(m.equipe_id, [...(nomesPorEquipe.get(m.equipe_id) ?? []), m.perfis?.nome ?? "?"]);
  }
  const ativasPorUf = new Map<string, number>();
  for (const i of lista) {
    if ((i.status === "enviada" || i.status === "aprovada") && i.estaduais)
      ativasPorUf.set(i.estaduais.uf, (ativasPorUf.get(i.estaduais.uf) ?? 0) + 1);
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby="pendentes">
        <h2 id="pendentes" className="text-xl font-semibold">
          Inscrições para analisar{" "}
          <span className="ml-1 rounded-full bg-vermelho px-2.5 py-0.5 font-mono text-sm tabular">{pendentes.length}</span>
        </h2>
        {pendentes.length === 0 ? (
          <p className="mt-3 text-nevoa">Nenhuma inscrição esperando análise.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {pendentes.map((i) => {
              const nomes = nomesPorEquipe.get(i.equipe_id) ?? [];
              return (
                <li key={i.id}>
                  <Cartao className="grid gap-5 p-5 lg:grid-cols-[1fr_auto]">
                    <div>
                      <p className="font-mono text-xs text-azul-texto">
                        {i.estaduais?.uf} · {i.estaduais?.nome} · enviada em {dataHora(i.enviada_em)}
                        {i.via_lista_espera && <span className="ml-2 text-ouro">· via lista de espera</span>}
                      </p>
                      <h3 className="mt-1 text-lg font-bold">{i.equipes?.nome}</h3>
                      <p className="text-sm text-nevoa">
                        {[i.equipes?.cidade, i.equipes?.uf, i.equipes?.escola].filter(Boolean).join(" · ")}
                      </p>
                      <p className="mt-2 text-sm">
                        <span className="text-nevoa">{nomes.length}/4 membros:</span> {nomes.join(", ")}
                      </p>
                    </div>
                    <div className="lg:w-80">
                      <DecisaoInscricao id={i.id} equipe={i.equipes?.nome ?? ""} />
                    </div>
                  </Cartao>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="estaduais-coord">
        <h2 id="estaduais-coord" className="text-xl font-semibold">
          Estaduais
        </h2>
        <p className="mt-1 text-sm text-nevoa">
          Abra as inscrições quando o estado estiver pronto. A data aparece com ano no site. Ao abrir um estado, as equipes da
          lista de espera dele são inscritas sozinhas, na ordem de chegada, e aparecem acima para você aprovar.
        </p>
        <Cartao className="mt-4 divide-y divide-aco px-5">
          {estaduais
            .slice()
            .sort((a, b) => Number(b.tipo === "nacional") - Number(a.tipo === "nacional") || a.nome.localeCompare(b.nome, "pt-BR"))
            .map((e) => (
              <EditarEstadual
                key={e.uf}
                uf={e.uf}
                nome={e.nome}
                status={e.status}
                data={e.data_prevista}
                inscritas={ativasPorUf.get(e.uf) ?? 0}
                naFila={naFila.get(e.uf) ?? 0}
              />
            ))}
        </Cartao>
      </section>

      {decididas.length > 0 && (
        <section aria-labelledby="decididas">
          <h2 id="decididas" className="text-xl font-semibold">
            Últimas decisões
          </h2>
          <Cartao className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-nevoa">
                <tr className="border-b border-aco">
                  <th className="p-3 font-semibold">Equipe</th>
                  <th className="p-3 font-semibold">Estadual</th>
                  <th className="p-3 font-semibold">Situação</th>
                  <th className="p-3 font-semibold">Quando</th>
                </tr>
              </thead>
              <tbody>
                {decididas.map((i) => (
                  <tr key={i.id} className="border-b border-aco/60 last:border-0">
                    <td className="p-3 font-semibold">{i.equipes?.nome}</td>
                    <td className="p-3">{i.estaduais?.uf}</td>
                    <td className="p-3">
                      {i.status === "aprovada" ? (
                        <span className="font-semibold text-azul-texto">✓ Aprovada</span>
                      ) : (
                        <span className="text-nevoa">
                          {i.status === "recusada" ? `Recusada: ${i.motivo}` : "Cancelada pela equipe"}
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-mono text-xs text-nevoa">{i.decidida_em ? dataHora(i.decidida_em) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Cartao>
        </section>
      )}
    </div>
  );
}
