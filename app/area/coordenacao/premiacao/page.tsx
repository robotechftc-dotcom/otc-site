import type { Metadata } from "next";
import { StatusEstadualSelo } from "@/components/status-estadual";
import { Cartao } from "@/components/ui";
import { listarEtapas } from "@/lib/dados-publicos";
import { aliancasDaEtapa, classificadasNacional } from "@/lib/premiacao";
import { criarClienteServidor } from "@/lib/supabase/server";
import { FormAlianca } from "./form-alianca";

export const metadata: Metadata = { title: "Premiação · Coordenação" };

export default async function Premiacao() {
  const supabase = (await criarClienteServidor())!;
  const [etapas, { data: aprovadas }, classificadas] = await Promise.all([
    listarEtapas(),
    supabase.from("inscricoes").select("equipes(id, nome), estaduais!inner(uf)").eq("status", "aprovada"),
    classificadasNacional(),
  ]);

  // Equipes aprovadas por etapa
  const porUf = new Map<string, { id: string; nome: string }[]>();
  for (const l of (aprovadas ?? []) as unknown as { equipes: { id: string; nome: string }; estaduais: { uf: string } }[]) {
    porUf.set(l.estaduais.uf, [...(porUf.get(l.estaduais.uf) ?? []), l.equipes]);
  }
  const comEquipes = etapas.filter((e) => (porUf.get(e.uf)?.length ?? 0) > 0);
  const aliancas = await Promise.all(comEquipes.map((e) => aliancasDaEtapa(e.uf)));

  return (
    <div className="space-y-8">
      <p className="max-w-3xl text-sm text-nevoa">
        Defina a aliança campeã e a finalista (2 equipes cada) quando os playoffs terminarem. As 4 equipes de cada estadual
        entram sozinhas no Nacional. Se você trocar uma equipe depois, a vaga dela no Nacional é cancelada, desde que ela
        ainda não tenha jogado lá.
      </p>

      <Cartao className="p-6">
        <h2 className="text-lg font-semibold">Classificadas para o Nacional ({classificadas.length})</h2>
        {classificadas.length === 0 ? (
          <p className="mt-2 text-sm text-nevoa">Nenhuma ainda.</p>
        ) : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {classificadas.map((c) => (
              <li key={`${c.uf}-${c.id}`} className="flex justify-between gap-3 rounded-md bg-pista px-3 py-2 text-sm">
                <span className="font-semibold">{c.equipe}</span>
                <span className="text-nevoa">
                  {c.colocacao === "campea" ? "Campeã" : "Finalista"} · {c.uf}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Cartao>

      {comEquipes.length === 0 ? (
        <p className="text-nevoa">Nenhuma etapa tem equipes aprovadas ainda.</p>
      ) : (
        comEquipes.map((e, i) => (
          <Cartao key={e.uf} className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="text-xl font-semibold">
                <span className="mr-2 font-mono text-sm text-azul-texto">{e.uf}</span>
                {e.nome}
              </h2>
              <StatusEstadualSelo status={e.status} />
            </div>
            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <FormAlianca uf={e.uf} colocacao="campea" equipes={porUf.get(e.uf) ?? []} atuais={aliancas[i].campea.map((q) => q.id)} />
              <FormAlianca uf={e.uf} colocacao="finalista" equipes={porUf.get(e.uf) ?? []} atuais={aliancas[i].finalista.map((q) => q.id)} />
            </div>
          </Cartao>
        ))
      )}
    </div>
  );
}
