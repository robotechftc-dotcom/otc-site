import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { COOKIE_DOMAIN, SUPABASE_KEY, SUPABASE_URL, supabaseConfigurado } from "@/lib/env";

const AREAS_PROTEGIDAS = ["/area", "/nova-senha"];

// Renova a sessão em toda navegação e manda quem não entrou para /entrar.
// Isto é só uma checagem rápida: cada página e ação confere o login de novo.
export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });
  if (!supabaseConfigurado) return resposta;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookieOptions: COOKIE_DOMAIN ? { domain: COOKIE_DOMAIN } : undefined,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista, headers) => {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        resposta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => resposta.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const logado = Boolean(data?.claims?.sub);
  const caminho = request.nextUrl.pathname;

  if (!logado && AREAS_PROTEGIDAS.some((p) => caminho === p || caminho.startsWith(`${p}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    url.search = `?voltar=${encodeURIComponent(caminho)}`;
    return NextResponse.redirect(url);
  }

  if (logado && (caminho === "/entrar" || caminho === "/cadastro")) {
    const voltar = request.nextUrl.searchParams.get("voltar") ?? "";
    const destino = voltar.startsWith("/") && !voltar.startsWith("//") ? voltar : "/area";
    return NextResponse.redirect(new URL(destino, request.url));
  }

  return resposta;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.png|marca/|fonts/|api/v1/).*)"],
};
