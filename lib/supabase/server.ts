import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { COOKIE_DOMAIN, SUPABASE_KEY, SUPABASE_URL, supabaseConfigurado } from "@/lib/env";

/** Cliente Supabase para Server Components, Server Actions e Route Handlers. */
export async function criarClienteServidor() {
  if (!supabaseConfigurado) return null;
  const store = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookieOptions: COOKIE_DOMAIN ? { domain: COOKIE_DOMAIN } : undefined,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Component não grava cookie; o proxy.ts renova a sessão.
        }
      },
    },
  });
}

export type Perfil = {
  id: string;
  nome: string;
  email: string;
  papel: "membro" | "coordenacao";
  cidade: string | null;
  uf: string | null;
  escola: string | null;
};

/** Usuário logado + perfil, ou null. Sempre validado no servidor do Supabase. */
export async function usuarioAtual(): Promise<Perfil | null> {
  const supabase = await criarClienteServidor();
  if (!supabase) return null;

  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;

  const { data: perfil } = await supabase
    .from("perfis")
    .select("id, nome, papel, cidade, uf, escola")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!perfil) return null;
  return { ...perfil, email: data.user.email ?? "" } as Perfil;
}
