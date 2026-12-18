"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Campo } from "@/components/campos";
import { Aviso, Botao } from "@/components/ui";
import { recuperarSenha, type EstadoForm } from "../acoes";

export default function RecuperarSenha() {
  const [estado, acao, enviando] = useActionState<EstadoForm, FormData>(recuperarSenha, {});

  return (
    <>
      <h1 className="text-2xl font-bold">Recuperar senha</h1>
      <p className="mt-2 text-sm text-nevoa">Informe o e-mail da conta. Enviaremos um link para criar uma senha nova.</p>

      {estado.sucesso ? (
        <div className="mt-6">
          <Aviso tipo="sucesso">{estado.sucesso}</Aviso>
        </div>
      ) : (
        <form action={acao} className="mt-6 space-y-5" noValidate>
          {estado.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
          <Campo
            rotulo="E-mail"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            defaultValue={estado.valores?.email}
            erro={estado.campos?.email}
          />
          <Botao type="submit" disabled={enviando} className="w-full">
            {enviando ? "Enviando…" : "Enviar link"}
          </Botao>
        </form>
      )}

      <p className="mt-6 border-t border-aco pt-6 text-sm text-nevoa">
        Lembrou?{" "}
        <Link href="/entrar" className="font-semibold text-white underline decoration-vermelho underline-offset-4">
          Voltar para entrar
        </Link>
      </p>
    </>
  );
}
