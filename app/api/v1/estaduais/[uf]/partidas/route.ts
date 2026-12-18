import { clienteApi, cursor, erroApi, preflight, respostaApi } from "@/lib/api";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

// GET /api/v1/estaduais/{uf}/partidas?limit=50&cursor=… — público, mais recentes primeiro
export async function GET(req: Request, { params }: RouteContext<"/api/v1/estaduais/[uf]/partidas">) {
  const { uf } = await params;
  const url = new URL(req.url);
  const limite = Math.min(Math.max(Number(url.searchParams.get("limit")) || 50, 1), 100);
  const posicao = cursor.ler(url.searchParams.get("cursor"));
  if (url.searchParams.get("cursor") && !posicao) return erroApi(400, "corpo_invalido", "Cursor inválido.");

  const supabase = clienteApi();
  if (!supabase) return erroApi(503, "erro_interno", "Portal sem banco configurado.", { retryable: true });

  const { data: est } = await supabase
    .from("estaduais")
    .select("id, temporadas!inner(ativa)")
    .eq("uf", uf.toUpperCase())
    .eq("temporadas.ativa", true)
    .maybeSingle();
  if (!est) return erroApi(404, "estadual_inexistente", "Estadual não encontrado na temporada ativa.");

  let consulta = supabase
    .from("partidas")
    .select("id, fase, numero, jogada_em, fonte, partida_equipes(equipe_id, alianca, pontos, rp, penalidades, tips, auto, detalhes, equipes(nome))")
    .eq("estadual_id", est.id)
    .order("jogada_em", { ascending: false })
    .order("id", { ascending: false })
    .limit(limite + 1);

  if (posicao) {
    consulta = consulta.or(`jogada_em.lt."${posicao.t}",and(jogada_em.eq."${posicao.t}",id.lt.${posicao.id})`);
  }

  const { data, error } = await consulta;
  if (error) return erroApi(500, "erro_interno", "Não foi possível listar as partidas.", { retryable: true });

  type Linha = {
    id: string;
    fase: string;
    numero: number;
    jogada_em: string;
    fonte: string;
    partida_equipes: {
      equipe_id: string; alianca: string | null; pontos: number; rp: number | null; penalidades: number;
      tips: number; auto: number; detalhes: unknown; equipes: { nome: string } | null;
    }[];
  };
  const linhas = (data ?? []) as unknown as Linha[];
  const temMais = linhas.length > limite;
  const pagina = linhas.slice(0, limite);
  const ultima = pagina.at(-1);

  return respostaApi(
    {
      data: pagina.map((p) => ({
        id: p.id,
        fase: p.fase,
        numero: p.numero,
        jogada_em: p.jogada_em,
        fonte: p.fonte,
        equipes: p.partida_equipes
          .map((e) => ({
            equipe_id: e.equipe_id, equipe: e.equipes?.nome ?? null, alianca: e.alianca, pontos: e.pontos,
            rp: e.rp, penalidades: e.penalidades, tips: e.tips, auto: e.auto, detalhes: e.detalhes,
          }))
          .sort((a, b) => b.pontos - a.pontos),
      })),
      next_cursor: temMais && ultima ? cursor.criar(ultima.jogada_em, ultima.id) : null,
      has_more: temMais,
    },
    { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" } },
  );
}
