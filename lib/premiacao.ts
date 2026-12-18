import "server-only";
import { criarClienteServidor } from "@/lib/supabase/server";

export type Alianca = { colocacao: "campea" | "finalista"; equipes: { id: string; nome: string; cidade: string | null }[] };

/** Aliança campeã e finalista de um estadual (ou do nacional, UF "BR"). */
export async function aliancasDaEtapa(uf: string): Promise<Record<"campea" | "finalista", Alianca["equipes"]>> {
  const vazio = { campea: [], finalista: [] } as Record<"campea" | "finalista", Alianca["equipes"]>;
  const supabase = await criarClienteServidor();
  if (!supabase) return vazio;
  const { data, error } = await supabase
    .from("aliancas_premiadas")
    .select("colocacao, equipes(id, nome, cidade), estaduais!inner(uf, temporadas!inner(ativa))")
    .eq("estaduais.uf", uf.toUpperCase())
    .eq("estaduais.temporadas.ativa", true);
  if (error || !data) return vazio;

  type Linha = { colocacao: "campea" | "finalista"; equipes: { id: string; nome: string; cidade: string | null } | null };
  for (const l of data as unknown as Linha[]) if (l.equipes) vazio[l.colocacao].push(l.equipes);
  return vazio;
}

/** Equipes classificadas para o nacional, com a origem. */
export async function classificadasNacional() {
  const supabase = await criarClienteServidor();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("aliancas_premiadas")
    .select("colocacao, equipes(id, nome), estaduais!inner(uf, nome, tipo, temporadas!inner(ativa))")
    .eq("estaduais.tipo", "estadual")
    .eq("estaduais.temporadas.ativa", true);
  if (error || !data) return [];
  type Linha = { colocacao: "campea" | "finalista"; equipes: { id: string; nome: string } | null; estaduais: { uf: string; nome: string } };
  return (data as unknown as Linha[])
    .filter((l) => l.equipes)
    .map((l) => ({ equipe: l.equipes!.nome, id: l.equipes!.id, uf: l.estaduais.uf, estadual: l.estaduais.nome, colocacao: l.colocacao }))
    .sort((a, b) => a.estadual.localeCompare(b.estadual, "pt-BR") || a.colocacao.localeCompare(b.colocacao));
}
