import "server-only";
import { criarClienteServidor } from "@/lib/supabase/server";

export type EntradaPortfolio = {
  id: string;
  meta: string;
  estrategia: string | null;
  resultado: string | null;
  ajuste: string | null;
  evidencia_url: string | null;
  criada_em: string;
  atualizada_em: string;
  autor: string;
  partida: { id: string; rotulo: string } | null;
};

export type OpcaoPartida = { id: string; rotulo: string };

const FASE: Record<string, string> = { qualificatoria: "Qualificatória", playoff: "Playoff", final: "Final" };

export function rotuloPartida(p: { fase: string; numero: number; uf?: string | null }) {
  return `${p.uf ? `${p.uf} · ` : ""}${FASE[p.fase] ?? p.fase} ${p.numero}`;
}

export async function listarEntradas(equipeId: string): Promise<EntradaPortfolio[]> {
  const supabase = await criarClienteServidor();
  if (!supabase) return [];
  const { data } = await supabase
    .from("portfolio_entradas")
    .select(
      "id, meta, estrategia, resultado, ajuste, evidencia_url, criada_em, atualizada_em, perfis(nome), partidas(id, fase, numero, estaduais(uf))",
    )
    .eq("equipe_id", equipeId)
    .order("criada_em", { ascending: false });

  type Linha = Omit<EntradaPortfolio, "autor" | "partida"> & {
    perfis: { nome: string } | null;
    partidas: { id: string; fase: string; numero: number; estaduais: { uf: string } | null } | null;
  };
  return ((data ?? []) as unknown as Linha[]).map(({ perfis, partidas, ...e }) => ({
    ...e,
    autor: perfis?.nome ?? "Ex-membro",
    partida: partidas ? { id: partidas.id, rotulo: rotuloPartida({ ...partidas, uf: partidas.estaduais?.uf }) } : null,
  }));
}

/** Partidas da equipe, para ligar uma decisão a um jogo. */
export async function partidasDaEquipe(equipeId: string): Promise<OpcaoPartida[]> {
  const supabase = await criarClienteServidor();
  if (!supabase) return [];
  const { data } = await supabase
    .from("partida_equipes")
    .select("pontos, partidas(id, fase, numero, jogada_em, estaduais(uf))")
    .eq("equipe_id", equipeId);
  type Linha = {
    pontos: number;
    partidas: { id: string; fase: string; numero: number; jogada_em: string; estaduais: { uf: string } | null } | null;
  };
  return ((data ?? []) as unknown as Linha[])
    .filter((l) => l.partidas)
    .sort((a, b) => b.partidas!.jogada_em.localeCompare(a.partidas!.jogada_em))
    .map((l) => ({
      id: l.partidas!.id,
      rotulo: `${rotuloPartida({ ...l.partidas!, uf: l.partidas!.estaduais?.uf })} · ${l.pontos} pts`,
    }));
}
