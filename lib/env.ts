// Variáveis públicas do Supabase. Sem elas o site abre em "modo vitrine":
// páginas públicas funcionam, login e dados ficam desligados.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

// Domínio compartilhado com o simulador (ex.: ".otc.com.br").
// Com ele, quem entra no portal já está logado em jogar.otc.com.br.
export const COOKIE_DOMAIN = process.env.NEXT_PUBLIC_COOKIE_DOMAIN || undefined;

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const supabaseConfigurado = Boolean(SUPABASE_URL && SUPABASE_KEY);
