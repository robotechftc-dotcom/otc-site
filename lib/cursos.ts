import "server-only";
import { criarClienteServidor } from "@/lib/supabase/server";

export type Aula = {
  id: string;
  curso_id: string;
  titulo: string;
  youtube_id: string;
  duracao_min: number | null;
  ordem: number;
  publicada: boolean;
};

export type Curso = {
  id: string;
  titulo: string;
  descricao: string | null;
  ordem: number;
  publicado: boolean;
  aulas: Aula[];
};

export type CursoComProgresso = Curso & { concluidas: Set<string> };

/** Cursos visíveis para quem está logado (a coordenação vê também os rascunhos). */
export async function listarCursos(): Promise<CursoComProgresso[]> {
  const supabase = await criarClienteServidor();
  if (!supabase) return [];
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];

  const [{ data: cursos }, { data: progresso }] = await Promise.all([
    supabase
      .from("cursos")
      .select("id, titulo, descricao, ordem, publicado, aulas(id, curso_id, titulo, youtube_id, duracao_min, ordem, publicada)")
      .order("ordem")
      .order("criado_em"),
    supabase.from("progresso_aulas").select("aula_id").eq("perfil_id", auth.user.id),
  ]);

  const feitas = new Set((progresso ?? []).map((p) => p.aula_id as string));
  return ((cursos ?? []) as Curso[]).map((c) => {
    const aulas = [...c.aulas].sort((a, b) => a.ordem - b.ordem || a.titulo.localeCompare(b.titulo));
    return { ...c, aulas, concluidas: new Set(aulas.filter((a) => feitas.has(a.id)).map((a) => a.id)) };
  });
}

export async function contarCursosPublicados() {
  const supabase = await criarClienteServidor();
  if (!supabase) return 0;
  const { count } = await supabase.from("cursos").select("id", { count: "exact", head: true }).eq("publicado", true);
  return count ?? 0;
}

/** Aceita link do YouTube em qualquer formato (watch, youtu.be, shorts, embed) ou o próprio ID. */
export function extrairIdYoutube(valor: string) {
  const texto = valor.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(texto)) return texto;
  const m = texto.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
  return m?.[1] ?? null;
}
