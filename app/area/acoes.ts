"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { UFS } from "@/lib/estados";
import { criarClienteServidor } from "@/lib/supabase/server";

export type Resultado = { erro?: string; sucesso?: string; campos?: Record<string, string> };

// Mensagens das regras do banco em português
const MENSAGENS: Record<string, string> = {
  nao_autenticado: "Sua sessão expirou. Entre de novo.",
  ja_tem_equipe: "Você já faz parte de uma equipe nesta temporada.",
  equipe_cheia: "Essa equipe já tem 4 pessoas, o máximo permitido.",
  convite_invalido: "Esse convite expirou, foi cancelado ou já foi usado. Peça um novo link ao capitão.",
  somente_capitao: "Só o capitão da equipe pode fazer isso.",
  somente_coordenacao: "Só a coordenação pode fazer isso.",
  estadual_inexistente: "Esse estadual não existe nesta temporada.",
  inscricoes_fechadas: "As inscrições desse estadual não estão abertas.",
  inscricoes_uma_ativa: "Sua equipe já tem uma inscrição ativa. Cada equipe disputa um estadual por temporada.",
  equipes_nome_unico: "Já existe uma equipe com esse nome nesta temporada. Escolha outro.",
  transfira_capitania: "Passe a capitania para outro membro antes de sair da equipe.",
  inscricao_aprovada: "A equipe tem inscrição aprovada e não pode ser apagada. Fale com a coordenação.",
  inscricao_nao_pendente: "Essa inscrição já foi analisada ou cancelada.",
  membro_inexistente: "Essa pessoa não é membro da equipe.",
  nao_e_membro: "Você não faz parte dessa equipe.",
  motivo_obrigatorio: "Escreva o motivo da recusa para a equipe entender o que ajustar.",
  ja_aberto: "As inscrições desse estadual já estão abertas. Envie a inscrição direto.",
  lista_fechada: "A lista de espera só vale para estaduais em preparação.",
};

export async function traduzir(mensagem?: string) {
  if (!mensagem) return "Não foi possível concluir agora. Tente de novo.";
  const chave = Object.keys(MENSAGENS).find((k) => mensagem.includes(k));
  return chave ? MENSAGENS[chave] : "Não foi possível concluir agora. Tente de novo.";
}

async function cliente() {
  const supabase = await criarClienteServidor();
  if (!supabase) throw new Error("Supabase não configurado");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/entrar?voltar=/area");
  return { supabase, userId: data.user.id };
}

function atualizar() {
  revalidatePath("/area", "layout");
}

// ------------------------------------------------------------- Equipe
const equipeSchema = z.object({
  nome: z.string().trim().min(2, "Escreva o nome da equipe.").max(80, "Use no máximo 80 caracteres."),
  uf: z.enum(UFS, "Escolha o estado."),
  cidade: z.string().trim().min(2, "Informe a cidade.").max(120),
  escola: z.string().trim().max(160).optional(),
});

export async function criarEquipe(_: Resultado, form: FormData): Promise<Resultado> {
  const dados = equipeSchema.safeParse(Object.fromEntries(form.entries()));
  if (!dados.success) {
    const campos: Record<string, string> = {};
    dados.error.issues.forEach((i) => (campos[String(i.path[0])] ??= i.message));
    return { erro: "Confira os campos destacados.", campos };
  }
  const { supabase } = await cliente();
  const { error } = await supabase.rpc("criar_equipe", {
    p_nome: dados.data.nome,
    p_cidade: dados.data.cidade,
    p_uf: dados.data.uf,
    p_escola: dados.data.escola || "",
  });
  if (error) return { erro: await traduzir(error.message) };
  atualizar();
  redirect("/area/equipe?criada=1");
}

function extrairToken(valor: string) {
  const texto = valor.trim();
  const m = texto.match(/convite\/([a-f0-9]{32})/i) ?? texto.match(/^([a-f0-9]{32})$/i);
  return m?.[1]?.toLowerCase() ?? null;
}

export async function aceitarConvite(_: Resultado, form: FormData): Promise<Resultado> {
  const token = extrairToken(String(form.get("convite") ?? ""));
  if (!token) return { campos: { convite: "Cole o link completo que o capitão enviou." } };
  const { supabase } = await cliente();
  const { error } = await supabase.rpc("aceitar_convite", { p_token: token });
  if (error) return { erro: await traduzir(error.message) };
  atualizar();
  redirect("/area/equipe?entrou=1");
}

export async function gerarConvite(): Promise<Resultado> {
  const { supabase, userId } = await cliente();
  const { data: vinculo } = await supabase
    .from("membros_equipe")
    .select("equipe_id")
    .eq("perfil_id", userId)
    .eq("papel", "capitao")
    .maybeSingle();
  if (!vinculo) return { erro: MENSAGENS.somente_capitao };

  const { error } = await supabase.from("convites").insert({ equipe_id: vinculo.equipe_id, criado_por: userId });
  if (error) return { erro: await traduzir(error.message) };
  atualizar();
  return { sucesso: "Link criado. Ele vale por 7 dias." };
}

export async function revogarConvite(id: string): Promise<Resultado> {
  const { supabase } = await cliente();
  const { error } = await supabase.from("convites").update({ revogado: true }).eq("id", id);
  if (error) return { erro: await traduzir(error.message) };
  atualizar();
  return { sucesso: "Link cancelado." };
}

export async function removerMembro(equipeId: string, perfilId: string): Promise<Resultado> {
  const { supabase } = await cliente();
  const { error, count } = await supabase
    .from("membros_equipe")
    .delete({ count: "exact" })
    .eq("equipe_id", equipeId)
    .eq("perfil_id", perfilId);
  if (error || !count) return { erro: error ? await traduzir(error.message) : MENSAGENS.somente_capitao };
  atualizar();
  return { sucesso: "Membro removido." };
}

export async function transferirCapitania(equipeId: string, novoId: string): Promise<Resultado> {
  const { supabase } = await cliente();
  const { error } = await supabase.rpc("transferir_capitania", { p_equipe: equipeId, p_novo: novoId });
  if (error) return { erro: await traduzir(error.message) };
  atualizar();
  return { sucesso: "Capitania transferida." };
}

export async function sairDaEquipe(equipeId: string): Promise<Resultado> {
  const { supabase } = await cliente();
  const { error } = await supabase.rpc("sair_da_equipe", { p_equipe: equipeId });
  if (error) return { erro: await traduzir(error.message) };
  atualizar();
  redirect("/area");
}

// ------------------------------------------------------------- Inscrição
export async function enviarInscricao(equipeId: string, uf: string): Promise<Resultado> {
  if (!UFS.includes(uf as (typeof UFS)[number])) return { erro: MENSAGENS.estadual_inexistente };
  const { supabase } = await cliente();
  const { error } = await supabase.rpc("enviar_inscricao", { p_equipe: equipeId, p_uf: uf });
  if (error) return { erro: await traduzir(error.message) };
  atualizar();
  revalidatePath("/");
  return { sucesso: "Inscrição enviada. A coordenação vai analisar e o status aparece aqui." };
}

export async function entrarListaEspera(equipeId: string, uf: string): Promise<Resultado> {
  if (!UFS.includes(uf as (typeof UFS)[number])) return { erro: MENSAGENS.estadual_inexistente };
  const { supabase } = await cliente();
  const { error } = await supabase.rpc("entrar_lista_espera", { p_equipe: equipeId, p_uf: uf });
  if (error) return { erro: await traduzir(error.message) };
  atualizar();
  return { sucesso: "Equipe na lista de espera. Quando as inscrições abrirem, a inscrição é enviada sozinha." };
}

export async function sairListaEspera(equipeId: string): Promise<Resultado> {
  const { supabase } = await cliente();
  const { error } = await supabase.rpc("sair_lista_espera", { p_equipe: equipeId });
  if (error) return { erro: await traduzir(error.message) };
  atualizar();
  return { sucesso: "Equipe saiu da lista de espera." };
}

export async function cancelarInscricao(inscricaoId: string): Promise<Resultado> {
  const { supabase } = await cliente();
  const { error } = await supabase.rpc("cancelar_inscricao", { p_inscricao: inscricaoId });
  if (error) return { erro: await traduzir(error.message) };
  atualizar();
  revalidatePath("/");
  return { sucesso: "Inscrição cancelada." };
}
