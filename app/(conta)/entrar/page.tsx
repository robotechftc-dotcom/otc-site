import type { Metadata } from "next";
import Link from "next/link";
import { Aviso } from "@/components/ui";
import { FormEntrar } from "./form-entrar";

export const metadata: Metadata = { title: "Entrar" };

export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  const { voltar, aviso } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-bold">Entrar</h1>
      <p className="mt-2 text-sm text-nevoa">Use o e-mail e a senha da sua conta OTC.</p>
      {aviso === "link_invalido" && (
        <div className="mt-5">
          <Aviso tipo="erro">
            Esse link expirou ou já foi usado. Entre normalmente ou peça um novo em “Esqueci minha senha”.
          </Aviso>
        </div>
      )}
      <FormEntrar voltar={typeof voltar === "string" ? voltar : "/area"} />
      <p className="mt-6 border-t border-aco pt-6 text-sm text-nevoa">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-semibold text-white underline decoration-vermelho underline-offset-4">
          Criar conta
        </Link>
      </p>
    </>
  );
}
