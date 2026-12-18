import { clienteApi, erroApi, preflight, respostaApi } from "@/lib/api";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

// GET /api/v1/estaduais/{uf}/ranking — público
export async function GET(_: Request, { params }: RouteContext<"/api/v1/estaduais/[uf]/ranking">) {
  const { uf } = await params;
  if (!/^[A-Za-z]{2}$/.test(uf)) return erroApi(404, "estadual_inexistente", "UF inválida.");

  const supabase = clienteApi();
  if (!supabase) return erroApi(503, "erro_interno", "Portal sem banco configurado.", { retryable: true });

  const { data, error } = await supabase.rpc("ranking_estadual", { p_uf: uf });
  if (error) return erroApi(500, "erro_interno", "Não foi possível calcular o ranking.", { retryable: true });

  type Linha = {
    posicao: number; equipe_id: string; equipe: string; cidade: string | null; partidas: number;
    rs: number; media: number; tips: number; auto: number; melhor: number;
  };
  return respostaApi(
    {
      estadual: uf.toUpperCase(),
      atualizado_em: new Date().toISOString(),
      criterio: "FTC 13.6.3: rs, media (pontos sem faltas), tips, auto",
      data: ((data ?? []) as Linha[]).map((l) => ({
        posicao: l.posicao,
        equipe: { id: l.equipe_id, nome: l.equipe, cidade: l.cidade },
        partidas: l.partidas,
        rs: Number(l.rs),
        media: Number(l.media),
        tips: Number(l.tips),
        auto: Number(l.auto),
        melhor: l.melhor,
      })),
    },
    { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } },
  );
}
