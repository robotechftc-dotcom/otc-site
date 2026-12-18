import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { criarClienteServidor } from "@/lib/supabase/server";

// Destino dos links enviados por e-mail (confirmação de cadastro e nova senha).
// Aceita os dois formatos do Supabase: ?code=… (padrão) e ?token_hash=…&type=… (modelo de e-mail próprio).
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const proximoBruto = url.searchParams.get("proximo") ?? "/area";
  const proximo = proximoBruto.startsWith("/") && !proximoBruto.startsWith("//") ? proximoBruto : "/area";

  const supabase = await criarClienteServidor();
  if (supabase) {
    const code = url.searchParams.get("code");
    const tokenHash = url.searchParams.get("token_hash");
    const tipo = url.searchParams.get("type") as EmailOtpType | null;

    const { error } = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : tokenHash && tipo
        ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo })
        : { error: new Error("link_incompleto") };

    if (!error) return NextResponse.redirect(new URL(proximo, url.origin));
  }

  const destino = new URL("/entrar", url.origin);
  destino.searchParams.set("aviso", "link_invalido");
  return NextResponse.redirect(destino);
}
