import type { Metadata } from "next";
import Link from "next/link";
import { FormCadastro } from "./form-cadastro";

export const metadata: Metadata = { title: "Criar conta" };

export default async function Cadastro({ searchParams }: PageProps<"/cadastro">) {
  const { voltar } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-bold">Criar conta</h1>
      <p className="mt-2 text-sm text-nevoa">
        Primeiro a sua conta. Depois você cria a equipe ou entra numa pelo link de convite.
      </p>
      <FormCadastro voltar={typeof voltar === "string" ? voltar : undefined} />
      <p className="mt-6 border-t border-aco pt-6 text-sm text-nevoa">
        Já tem conta?{" "}
        <Link href={typeof voltar === "string" ? `/entrar?voltar=${encodeURIComponent(voltar)}` : "/entrar"} className="font-semibold text-white underline decoration-vermelho underline-offset-4">
          Entrar
        </Link>
      </p>
    </>
  );
}
