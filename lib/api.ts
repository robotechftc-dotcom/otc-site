import "server-only";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigurado } from "@/lib/env";

/** Formato único de erro da API (docs/api.md). */
export function erroApi(
  status: number,
  code: string,
  message: string,
  { retryable = false, headers = {} }: { retryable?: boolean; headers?: Record<string, string> } = {},
) {
  return NextResponse.json(
    { error: { code, message, request_id: `req_${randomUUID().slice(0, 12)}`, retryable } },
    { status, headers: { ...cabecalhosCors(), ...headers } },
  );
}

export function respostaApi(corpo: unknown, init: { status?: number; headers?: Record<string, string> } = {}) {
  return NextResponse.json(corpo, { status: init.status ?? 200, headers: { ...cabecalhosCors(), ...init.headers } });
}

/** O simulador (ex.: https://jogar.otc.com.br) pode chamar a API pelo navegador. */
export function cabecalhosCors(): Record<string, string> {
  const origem = process.env.SIMULADOR_ORIGEM;
  if (!origem) return {};
  return {
    "Access-Control-Allow-Origin": origem,
    "Access-Control-Allow-Headers": "Authorization, Content-Type, Idempotency-Key",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    Vary: "Origin",
  };
}

export function preflight() {
  return new NextResponse(null, { status: 204, headers: cabecalhosCors() });
}

/** Cliente sem cookies, para leituras públicas e para agir com o token de um usuário. */
export function clienteApi(token?: string) {
  if (!supabaseConfigurado) return null;
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  });
}

/** Cliente com a chave secreta (papel service_role). Só no servidor, nunca no navegador. */
export function clienteServico() {
  const segredo = process.env.SUPABASE_SECRET_KEY;
  if (!SUPABASE_URL || !segredo) return null;
  return createClient(SUPABASE_URL, segredo, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function tokenBearer(req: Request) {
  const h = req.headers.get("authorization") ?? "";
  return h.toLowerCase().startsWith("bearer ") ? h.slice(7).trim() : null;
}

/** Compara segredos em tempo constante. */
export function segredoConfere(recebido: string | null, esperado: string | undefined) {
  if (!recebido || !esperado) return false;
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** JSON com chaves em ordem fixa, para o mesmo corpo sempre gerar o mesmo hash. */
function canonico(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonico).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v as object)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonico((v as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  return JSON.stringify(v);
}

export const hashCorpo = (v: unknown) => createHash("sha256").update(canonico(v)).digest("hex");

/** Cursor opaco de paginação: { t: jogada_em, id }. */
export const cursor = {
  criar: (t: string, id: string) => Buffer.from(JSON.stringify({ t, id })).toString("base64url"),
  ler: (c: string | null) => {
    if (!c) return null;
    try {
      const v = JSON.parse(Buffer.from(c, "base64url").toString());
      return typeof v.t === "string" && /^[0-9a-f-]{36}$/.test(v.id) && !Number.isNaN(Date.parse(v.t))
        ? (v as { t: string; id: string })
        : null;
    } catch {
      return null;
    }
  },
};
