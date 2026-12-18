import "server-only";
import { criarClienteServidor } from "@/lib/supabase/server";

export type LinhaRanking = {
  posicao: number;
  equipe_id: string;
  equipe: string;
  cidade: string | null;
  partidas: number;
  /** RANKING SCORE: média de RANKING POINTS */
  rs: number;
  /** Média de pontos sem faltas */
  media: number;
  tips: number;
  auto: number;
  melhor: number;
};

export type PartidaResumo = {
  id: string;
  fase: "qualificatoria" | "playoff" | "final";
  numero: number;
  jogada_em: string;
  fonte: "simulador" | "manual";
  corrigida_em: string | null;
  equipes: { equipe_id: string; equipe: string; alianca: string | null; pontos: number; rp: number | null }[];
};

export const NOME_FASE = { qualificatoria: "Qualificatória", playoff: "Playoff", final: "Final" } as const;

export async function rankingEstadual(uf: string): Promise<LinhaRanking[]> {
  const supabase = await criarClienteServidor();
  if (!supabase) return [];
  const { data } = await supabase.rpc("ranking_estadual", { p_uf: uf });
  return ((data ?? []) as LinhaRanking[]).map((l) => ({
    ...l,
    rs: Number(l.rs ?? 0),
    media: Number(l.media),
    tips: Number(l.tips ?? 0),
    auto: Number(l.auto ?? 0),
  }));
}

export async function partidasDoEstadual(uf: string, limite = 50): Promise<PartidaResumo[]> {
  const supabase = await criarClienteServidor();
  if (!supabase) return [];
  const { data: est } = await supabase
    .from("estaduais")
    .select("id, temporadas!inner(ativa)")
    .eq("uf", uf.toUpperCase())
    .eq("temporadas.ativa", true)
    .maybeSingle();
  if (!est) return [];
  const { data } = await supabase
    .from("partidas")
    .select("id, fase, numero, jogada_em, fonte, corrigida_em, partida_equipes(equipe_id, alianca, pontos, rp, equipes(nome))")
    .eq("estadual_id", est.id)
    .order("jogada_em", { ascending: false })
    .limit(limite);
  return converter(data);
}

export async function partidasDaEquipe(equipeId: string): Promise<PartidaResumo[]> {
  const supabase = await criarClienteServidor();
  if (!supabase) return [];
  const { data: ids } = await supabase.from("partida_equipes").select("partida_id").eq("equipe_id", equipeId);
  if (!ids?.length) return [];
  const { data } = await supabase
    .from("partidas")
    .select("id, fase, numero, jogada_em, fonte, corrigida_em, partida_equipes(equipe_id, alianca, pontos, rp, equipes(nome))")
    .in("id", ids.map((i) => i.partida_id))
    .order("jogada_em", { ascending: false });
  return converter(data);
}

function converter(data: unknown): PartidaResumo[] {
  type Linha = Omit<PartidaResumo, "equipes"> & {
    partida_equipes: { equipe_id: string; alianca: string | null; pontos: number; rp: number | null; equipes: { nome: string } | null }[];
  };
  return ((data ?? []) as Linha[]).map(({ partida_equipes, ...p }) => ({
    ...p,
    equipes: partida_equipes
      .map((e) => ({ equipe_id: e.equipe_id, equipe: e.equipes?.nome ?? "—", alianca: e.alianca, pontos: e.pontos, rp: e.rp }))
      .sort((a, b) => b.pontos - a.pontos),
  }));
}
