"use server";

import { revalidatePath } from "next/cache";
import type { Resultado } from "@/app/area/acoes";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function alternarConclusao(aulaId: string, concluir: boolean): Promise<Resultado> {
  const supabase = await criarClienteServidor();
  if (!supabase) return { erro: "Banco não configurado." };
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { erro: "Sua sessão expirou. Entre de novo." };

  const { error } = concluir
    ? await supabase.from("progresso_aulas").upsert({ perfil_id: data.user.id, aula_id: aulaId })
    : await supabase.from("progresso_aulas").delete().eq("perfil_id", data.user.id).eq("aula_id", aulaId);

  if (error) return { erro: "Não foi possível salvar o progresso." };
  revalidatePath("/area/cursos", "layout");
  return {};
}
