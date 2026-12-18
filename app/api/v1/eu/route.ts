import { clienteApi, erroApi, preflight, respostaApi, tokenBearer } from "@/lib/api";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

// GET /api/v1/eu — quem está jogando (token do usuário logado no Supabase)
export async function GET(req: Request) {
  const token = tokenBearer(req);
  if (!token) return erroApi(401, "nao_autenticado", "Envie Authorization: Bearer <access_token>.");

  const supabase = clienteApi(token);
  if (!supabase) return erroApi(503, "erro_interno", "Portal sem banco configurado.", { retryable: true });

  const { data: auth, error } = await supabase.auth.getUser(token);
  if (error || !auth.user) return erroApi(401, "nao_autenticado", "Sessão inválida ou expirada.");

  const { data: perfil } = await supabase.from("perfis").select("id, nome").eq("id", auth.user.id).single();

  const { data: vinculo } = await supabase
    .from("membros_equipe")
    .select("papel, equipes(id, nome), temporadas!inner(ativa)")
    .eq("perfil_id", auth.user.id)
    .eq("temporadas.ativa", true)
    .maybeSingle();

  const equipe = vinculo?.equipes as unknown as { id: string; nome: string } | null;

  // A equipe pode ter duas inscrições: a do estadual e, se classificada, a do nacional
  type Insc = { estadual: string; status: string; etapa: string; estadual_status: string };
  let inscricoes: Insc[] = [];
  if (equipe) {
    const { data } = await supabase
      .from("inscricoes")
      .select("status, etapa, estaduais(uf, status)")
      .eq("equipe_id", equipe.id)
      .in("status", ["enviada", "aprovada"]);
    inscricoes = ((data ?? []) as unknown as { status: string; etapa: string | null; estaduais: { uf: string; status: string } | null }[])
      .filter((i) => i.estaduais)
      .map((i) => ({ estadual: i.estaduais!.uf, status: i.status, etapa: i.etapa ?? "estadual", estadual_status: i.estaduais!.status }));
  }
  const nacional = inscricoes.find((i) => i.etapa === "nacional" && i.status === "aprovada");
  const { data: fila } = equipe ? await supabase.rpc("minha_lista_espera", { p_equipe: equipe.id }) : { data: null };
  const estadual = inscricoes.find((i) => i.etapa === "estadual");
  // Onde a equipe joga agora: o nacional, se estiver em andamento; senão, o estadual
  const atual = nacional && nacional.estadual_status === "em_andamento" ? nacional : (estadual ?? nacional);

  return respostaApi(
    {
      membro: { id: auth.user.id, nome: perfil?.nome ?? null },
      equipe: equipe ? { id: equipe.id, nome: equipe.nome, papel: vinculo?.papel } : null,
      inscricao: atual ? { estadual: atual.estadual, status: atual.status, etapa: atual.etapa } : null,
      classificada_nacional: Boolean(nacional),
      lista_espera: fila ? { estadual: (fila as { uf: string }).uf, posicao: (fila as { posicao: number }).posicao } : null,
      pode_jogar: atual?.status === "aprovada" && atual.estadual_status === "em_andamento",
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
