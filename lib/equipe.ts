import "server-only";
import { criarClienteServidor, usuarioAtual, type Perfil } from "@/lib/supabase/server";

export const LIMITE_MEMBROS = 4;

export type StatusInscricao = "enviada" | "aprovada" | "recusada" | "cancelada";

export type Membro = { id: string; nome: string; papel: "capitao" | "membro"; entrou_em: string };

export type Inscricao = {
  id: string;
  status: StatusInscricao;
  motivo: string | null;
  enviada_em: string;
  decidida_em: string | null;
  uf: string;
  estadual: string;
  via_lista_espera?: boolean;
};

export type ListaEspera = { uf: string; estadual: string; posicao: number; total: number };

export type Convite = { id: string; token: string; expira_em: string; usos: number; max_usos: number };

export type MinhaEquipe = {
  id: string;
  nome: string;
  cidade: string | null;
  uf: string | null;
  escola: string | null;
  criada_em: string;
  meuPapel: "capitao" | "membro";
  membros: Membro[];
  /** Inscrição estadual mais recente (qualquer status) — a única fonte do status mostrado no site */
  inscricao: Inscricao | null;
  /** Vaga no nacional (campeã ou finalista de um estadual) */
  nacional: { motivo: string | null } | null;
  /** Fila de um estadual que ainda não abriu (inscrição automática quando abrir) */
  listaEspera: ListaEspera | null;
  convites: Convite[];
};

export type ContextoArea = { usuario: Perfil; equipe: MinhaEquipe | null };

/** Usuário + equipe da temporada ativa. Null se não estiver logado. */
export async function contextoArea(): Promise<ContextoArea | null> {
  const usuario = await usuarioAtual();
  if (!usuario) return null;
  const supabase = (await criarClienteServidor())!;

  const { data: vinculo } = await supabase
    .from("membros_equipe")
    .select("equipe_id, papel, temporadas!inner(ativa)")
    .eq("perfil_id", usuario.id)
    .eq("temporadas.ativa", true)
    .maybeSingle();

  if (!vinculo) return { usuario, equipe: null };

  const [equipeR, membrosR, inscricaoR, convitesR, nacionalR, listaR] = await Promise.all([
    supabase.from("equipes").select("id, nome, cidade, uf, escola, criada_em").eq("id", vinculo.equipe_id).single(),
    supabase
      .from("membros_equipe")
      .select("perfil_id, papel, entrou_em, perfis(nome)")
      .eq("equipe_id", vinculo.equipe_id)
      .order("entrou_em"),
    supabase
      .from("inscricoes")
      .select("id, status, motivo, enviada_em, decidida_em, via_lista_espera, estaduais(uf, nome)")
      .eq("equipe_id", vinculo.equipe_id)
      .neq("etapa", "nacional")
      .order("enviada_em", { ascending: false })
      .limit(1)
      .maybeSingle(),
    vinculo.papel === "capitao"
      ? supabase
          .from("convites")
          .select("id, token, expira_em, usos, max_usos")
          .eq("equipe_id", vinculo.equipe_id)
          .eq("revogado", false)
          .gt("expira_em", new Date().toISOString())
          .order("criado_em", { ascending: false })
      : Promise.resolve({ data: [] as Convite[] }),
    supabase
      .from("inscricoes")
      .select("motivo")
      .eq("equipe_id", vinculo.equipe_id)
      .eq("etapa", "nacional")
      .eq("status", "aprovada")
      .maybeSingle(),
    supabase.rpc("minha_lista_espera", { p_equipe: vinculo.equipe_id }),
  ]);

  if (!equipeR.data) return { usuario, equipe: null };

  type LinhaMembro = { perfil_id: string; papel: "capitao" | "membro"; entrou_em: string; perfis: { nome: string } | null };
  const membros = ((membrosR.data ?? []) as unknown as LinhaMembro[]).map((m) => ({
    id: m.perfil_id,
    nome: m.perfis?.nome ?? "Membro",
    papel: m.papel,
    entrou_em: m.entrou_em,
  }));

  type LinhaInscricao = Omit<Inscricao, "uf" | "estadual"> & { estaduais: { uf: string; nome: string } | null };
  const i = inscricaoR.data as unknown as LinhaInscricao | null;
  const inscricao: Inscricao | null = i
    ? { ...i, uf: i.estaduais?.uf ?? "", estadual: i.estaduais?.nome ?? "" }
    : null;

  return {
    usuario,
    equipe: {
      ...equipeR.data,
      meuPapel: vinculo.papel as "capitao" | "membro",
      membros,
      inscricao,
      convites: ((convitesR.data ?? []) as Convite[]).filter((c) => c.usos < c.max_usos),
      nacional: nacionalR.error || !nacionalR.data ? null : { motivo: nacionalR.data.motivo },
      listaEspera: listaR.error || !listaR.data ? null : (listaR.data as ListaEspera),
    },
  };
}

/** Inscrição que ainda vale (enviada ou aprovada). */
export function inscricaoAtiva(e: MinhaEquipe | null) {
  const i = e?.inscricao;
  return i && (i.status === "enviada" || i.status === "aprovada") ? i : null;
}

/** Formata data e hora no fuso de Brasília: 07/12/2026, 10:14 */
export function dataHora(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}
