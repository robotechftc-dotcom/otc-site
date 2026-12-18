"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Resultado } from "@/app/area/acoes";
import { extrairIdYoutube } from "@/lib/cursos";
import { criarClienteServidor } from "@/lib/supabase/server";

async function coord() {
  const supabase = await criarClienteServidor();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: p } = await supabase.from("perfis").select("papel").eq("id", data.user.id).single();
  return p?.papel === "coordenacao" ? supabase : null;
}

function atualizar() {
  revalidatePath("/area", "layout");
}

const SEM_PERMISSAO: Resultado = { erro: "Só a coordenação pode fazer isso." };

export async function criarCurso(_: Resultado, form: FormData): Promise<Resultado> {
  const supabase = await coord();
  if (!supabase) return SEM_PERMISSAO;
  const dados = z
    .object({
      titulo: z.string().trim().min(3, "Dê um título ao curso.").max(120),
      descricao: z.string().trim().max(600).optional(),
      ordem: z.coerce.number().int().min(0).max(999).default(0),
    })
    .safeParse(Object.fromEntries(form.entries()));
  if (!dados.success) return { campos: { titulo: dados.error.issues[0].message } };

  const { error } = await supabase.from("cursos").insert({ ...dados.data, descricao: dados.data.descricao || null });
  if (error) return { erro: "Não foi possível criar o curso." };
  atualizar();
  return { sucesso: "Curso criado como rascunho. Adicione aulas e publique." };
}

export async function adicionarAula(cursoId: string, _: Resultado, form: FormData): Promise<Resultado> {
  const supabase = await coord();
  if (!supabase) return SEM_PERMISSAO;

  const titulo = String(form.get("titulo") ?? "").trim();
  const youtube = extrairIdYoutube(String(form.get("youtube") ?? ""));
  const duracao = Number(form.get("duracao_min") || 0) || null;
  const ordem = Number(form.get("ordem") || 0);
  const campos: Record<string, string> = {};
  if (titulo.length < 3) campos.titulo = "Dê um título à aula.";
  if (!youtube) campos.youtube = "Cole o link do vídeo no YouTube (pode ser não listado).";
  if (Object.keys(campos).length) return { campos };

  const { error } = await supabase
    .from("aulas")
    .insert({ curso_id: cursoId, titulo, youtube_id: youtube, duracao_min: duracao, ordem, publicada: true });
  if (error) return { erro: "Não foi possível adicionar a aula." };
  atualizar();
  return { sucesso: "Aula adicionada." };
}

export async function publicarCurso(id: string, publicado: boolean): Promise<Resultado> {
  const supabase = await coord();
  if (!supabase) return SEM_PERMISSAO;
  const { error } = await supabase.from("cursos").update({ publicado }).eq("id", id);
  if (error) return { erro: "Não foi possível salvar." };
  atualizar();
  return {};
}

export async function publicarAula(id: string, publicada: boolean): Promise<Resultado> {
  const supabase = await coord();
  if (!supabase) return SEM_PERMISSAO;
  const { error } = await supabase.from("aulas").update({ publicada }).eq("id", id);
  if (error) return { erro: "Não foi possível salvar." };
  atualizar();
  return {};
}

export async function apagarCurso(id: string): Promise<Resultado> {
  const supabase = await coord();
  if (!supabase) return SEM_PERMISSAO;
  const { error } = await supabase.from("cursos").delete().eq("id", id);
  if (error) return { erro: "Não foi possível apagar." };
  atualizar();
  return {};
}

export async function apagarAula(id: string): Promise<Resultado> {
  const supabase = await coord();
  if (!supabase) return SEM_PERMISSAO;
  const { error } = await supabase.from("aulas").delete().eq("id", id);
  if (error) return { erro: "Não foi possível apagar." };
  atualizar();
  return {};
}
