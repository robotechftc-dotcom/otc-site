"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { traduzir, type Resultado } from "@/app/area/acoes";
import { UFS } from "@/lib/estados";
import { criarClienteServidor } from "@/lib/supabase/server";

async function clienteCoordenacao() {
  const supabase = await criarClienteServidor();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: perfil } = await supabase.from("perfis").select("papel").eq("id", data.user.id).single();
  return perfil?.papel === "coordenacao" ? supabase : null;
}

function atualizar() {
  revalidatePath("/area", "layout");
  revalidatePath("/");
}

export async function decidirInscricao(_: Resultado, form: FormData): Promise<Resultado> {
  const supabase = await clienteCoordenacao();
  if (!supabase) return { erro: "Só a coordenação pode fazer isso." };

  const id = String(form.get("id") ?? "");
  const status = form.get("decisao") === "aprovada" ? "aprovada" : "recusada";
  const motivo = String(form.get("motivo") ?? "").trim();
  if (status === "recusada" && motivo.length < 5) {
    return { campos: { motivo: "Explique o motivo para a equipe saber o que ajustar." } };
  }

  const { error } = await supabase.rpc("decidir_inscricao", { p_inscricao: id, p_status: status, p_motivo: motivo });
  if (error) return { erro: await traduzir(error.message) };
  atualizar();
  return { sucesso: status === "aprovada" ? "Inscrição aprovada." : "Inscrição recusada." };
}

const estadualSchema = z.object({
  uf: z.enum(UFS),
  status: z.enum(["em_preparacao", "inscricoes_abertas", "inscricoes_fechadas", "em_andamento", "encerrado"]),
  data_prevista: z.union([z.iso.date(), z.literal("")]),
});

export async function atualizarEstadual(_: Resultado, form: FormData): Promise<Resultado> {
  const supabase = await clienteCoordenacao();
  if (!supabase) return { erro: "Só a coordenação pode fazer isso." };

  const dados = estadualSchema.safeParse(Object.fromEntries(form.entries()));
  if (!dados.success) return { erro: "Confira o status e a data." };

  const { data: temporada } = await supabase.from("temporadas").select("id").eq("ativa", true).single();
  const { error } = await supabase
    .from("estaduais")
    .update({ status: dados.data.status, data_prevista: dados.data.data_prevista || null })
    .eq("uf", dados.data.uf)
    .eq("temporada_id", temporada?.id ?? "");
  if (error) return { erro: await traduzir(error.message) };
  atualizar();
  return { sucesso: "Salvo." };
}
