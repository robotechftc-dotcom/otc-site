"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { SITE_URL } from "@/lib/env";
import { UFS } from "@/lib/estados";
import { criarClienteServidor } from "@/lib/supabase/server";

export type EstadoForm = {
  erro?: string;
  sucesso?: string;
  campos?: Partial<Record<string, string>>;
  valores?: Record<string, string>;
};

const SEM_BANCO: EstadoForm = {
  erro: "O banco de dados ainda não foi configurado. Siga o passo 2 do README (arquivo .env.local).",
};

// Traduz as mensagens do Supabase Auth para português claro
function traduzirErro(codigo?: string, mensagem?: string) {
  const m = `${codigo ?? ""} ${mensagem ?? ""}`.toLowerCase();
  if (m.includes("invalid_credentials") || m.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (m.includes("email_not_confirmed") || m.includes("not confirmed"))
    return "Você ainda não confirmou o e-mail. Abra o link que enviamos (veja também o spam).";
  if (m.includes("already") && m.includes("registered")) return "Já existe uma conta com esse e-mail. Tente entrar.";
  if (m.includes("rate") || m.includes("too many") || m.includes("security purposes"))
    return "Muitas tentativas seguidas. Espere um minuto e tente de novo.";
  if (m.includes("weak") || m.includes("password should")) return "Senha fraca. Use pelo menos 8 caracteres com letras e números.";
  if (m.includes("same_password") || m.includes("different from the old"))
    return "A nova senha precisa ser diferente da anterior.";
  return "Não foi possível concluir agora. Tente de novo em instantes.";
}

function destinoSeguro(valor: FormDataEntryValue | null) {
  const v = typeof valor === "string" ? valor : "";
  return v.startsWith("/") && !v.startsWith("//") ? v : "/area";
}

const senhaSchema = z
  .string()
  .min(8, "Use pelo menos 8 caracteres.")
  .max(72, "Use no máximo 72 caracteres.")
  .regex(/[A-Za-z]/, "Inclua pelo menos uma letra.")
  .regex(/[0-9]/, "Inclua pelo menos um número.");

function errosDeCampo(erro: z.ZodError) {
  const campos: Record<string, string> = {};
  for (const issue of erro.issues) {
    const chave = String(issue.path[0]);
    campos[chave] ??= issue.message;
  }
  return campos;
}

// ---------------------------------------------------------------- Entrar
export async function entrar(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const supabase = await criarClienteServidor();
  if (!supabase) return SEM_BANCO;

  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const senha = String(form.get("senha") ?? "");
  if (!email || !senha) return { erro: "Preencha e-mail e senha.", valores: { email } };

  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) return { erro: traduzirErro(error.code, error.message), valores: { email } };

  redirect(destinoSeguro(form.get("voltar")));
}

// ---------------------------------------------------------------- Cadastro
const hoje = new Date();
const cadastroSchema = z.object({
  nome: z.string().trim().min(2, "Escreva seu nome.").max(120),
  email: z.email("E-mail inválido.").trim().toLowerCase(),
  senha: senhaSchema,
  data_nascimento: z.iso
    .date("Informe a data de nascimento.")
    .refine((d) => {
      const idade = hoje.getFullYear() - Number(d.slice(0, 4));
      return idade >= 8 && idade <= 100;
    }, "Confira a data de nascimento."),
  uf: z.enum(UFS, "Escolha o estado."),
  cidade: z.string().trim().min(2, "Informe a cidade.").max(120),
  escola: z.string().trim().max(160).optional(),
  aceitou_termos: z.literal("on", "Você precisa ler e aceitar o uso dos dados para continuar."),
});

export async function cadastrar(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const { voltar, ...bruto } = Object.fromEntries(form.entries()) as Record<string, string>;
  const destino = destinoSeguro(voltar ?? null);
  const { senha: _senha, ...valores } = bruto;
  void _senha;

  const dados = cadastroSchema.safeParse(bruto);
  if (!dados.success) {
    return { erro: "Confira os campos destacados.", campos: errosDeCampo(dados.error), valores };
  }

  const supabase = await criarClienteServidor();
  if (!supabase) return { ...SEM_BANCO, valores };

  const { email, senha, aceitou_termos, ...perfil } = dados.data;
  void aceitou_termos;
  const { data, error } = await supabase.auth.signUp({
    email,
    password: senha,
    options: {
      emailRedirectTo: `${SITE_URL}/auth/confirmar?proximo=${encodeURIComponent(destino)}`,
      data: { ...perfil, escola: perfil.escola || null, aceitou_termos: true },
    },
  });

  if (error) return { erro: traduzirErro(error.code, error.message), valores };

  // Supabase devolve usuário sem identidades quando o e-mail já existe (proteção contra enumeração)
  if (data.user && data.user.identities?.length === 0) {
    return { erro: "Já existe uma conta com esse e-mail. Tente entrar ou recuperar a senha.", valores };
  }

  if (!data.session) redirect(`/cadastro/confirme?email=${encodeURIComponent(email)}`);
  redirect(destino);
}

// ---------------------------------------------------------------- Recuperar senha
export async function recuperarSenha(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const supabase = await criarClienteServidor();
  if (!supabase) return SEM_BANCO;

  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!z.email().safeParse(email).success) return { campos: { email: "E-mail inválido." }, valores: { email } };

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${SITE_URL}/auth/confirmar?proximo=/nova-senha`,
  });
  if (error && !error.message.toLowerCase().includes("not found")) {
    return { erro: traduzirErro(error.code, error.message), valores: { email } };
  }
  // Mesma resposta exista ou não a conta, para não revelar quem está cadastrado
  return { sucesso: `Se houver uma conta com ${email}, enviamos um link para criar uma nova senha. Confira também o spam.` };
}

// ---------------------------------------------------------------- Nova senha
export async function definirNovaSenha(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const supabase = await criarClienteServidor();
  if (!supabase) return SEM_BANCO;

  const senha = senhaSchema.safeParse(form.get("senha"));
  if (!senha.success) return { campos: { senha: senha.error.issues[0].message } };
  if (form.get("senha") !== form.get("confirmacao")) return { campos: { confirmacao: "As senhas não são iguais." } };

  const { error } = await supabase.auth.updateUser({ password: senha.data });
  if (error) return { erro: traduzirErro(error.code, error.message) };

  redirect("/area?senha=alterada");
}

// ---------------------------------------------------------------- Sair
export async function sair() {
  const supabase = await criarClienteServidor();
  await supabase?.auth.signOut();
  redirect("/");
}
