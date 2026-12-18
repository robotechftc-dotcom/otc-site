"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { traduzir, type Resultado } from "@/app/area/acoes";
import { SITE_URL } from "@/lib/env";
import { UFS } from "@/lib/estados";
import { criarClienteServidor } from "@/lib/supabase/server";

const localSchema = {
  uf: z.enum(UFS, "Escolha o estado."),
  cidade: z.string().trim().min(2, "Informe a cidade.").max(120),
  escola: z.string().trim().max(160).optional(),
};

function errosCampos(erro: z.ZodError) {
  const campos: Record<string, string> = {};
  erro.issues.forEach((i) => (campos[String(i.path[0])] ??= i.message));
  return campos;
}

async function cliente() {
  const supabase = await criarClienteServidor();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user ? { supabase, user: data.user } : null;
}

export async function salvarPerfil(_: Resultado, form: FormData): Promise<Resultado> {
  const c = await cliente();
  if (!c) return { erro: "Sua sessão expirou. Entre de novo." };
  const dados = z
    .object({ nome: z.string().trim().min(2, "Escreva seu nome.").max(120), ...localSchema })
    .safeParse(Object.fromEntries(form.entries()));
  if (!dados.success) return { erro: "Confira os campos destacados.", campos: errosCampos(dados.error) };

  const { error } = await c.supabase
    .from("perfis")
    .update({ ...dados.data, escola: dados.data.escola || null })
    .eq("id", c.user.id);
  if (error) return { erro: "Não foi possível salvar." };
  revalidatePath("/", "layout");
  return { sucesso: "Perfil atualizado." };
}

export async function trocarEmail(_: Resultado, form: FormData): Promise<Resultado> {
  const c = await cliente();
  if (!c) return { erro: "Sua sessão expirou. Entre de novo." };
  const email = z.email().safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return { campos: { email: "E-mail inválido." } };
  if (email.data === c.user.email) return { campos: { email: "Esse já é o seu e-mail." } };

  const { error } = await c.supabase.auth.updateUser(
    { email: email.data },
    { emailRedirectTo: `${SITE_URL}/auth/confirmar?proximo=/area/perfil` },
  );
  if (error) return { erro: error.message.toLowerCase().includes("already") ? "Esse e-mail já está em uso." : "Não foi possível trocar agora." };
  return { sucesso: `Enviamos um link de confirmação para ${email.data}. A troca vale depois que você abrir o link.` };
}

export async function salvarEquipe(equipeId: string, _: Resultado, form: FormData): Promise<Resultado> {
  const c = await cliente();
  if (!c) return { erro: "Sua sessão expirou. Entre de novo." };
  const dados = z
    .object({ nome: z.string().trim().min(2, "Escreva o nome da equipe.").max(80), ...localSchema })
    .safeParse(Object.fromEntries(form.entries()));
  if (!dados.success) return { erro: "Confira os campos destacados.", campos: errosCampos(dados.error) };

  const { error, count } = await c.supabase
    .from("equipes")
    .update({ ...dados.data, escola: dados.data.escola || null }, { count: "exact" })
    .eq("id", equipeId);
  if (error) return { erro: await traduzir(error.message) };
  if (!count) return { erro: "Só o capitão pode editar os dados da equipe." };
  revalidatePath("/", "layout");
  return { sucesso: "Dados da equipe atualizados." };
}
