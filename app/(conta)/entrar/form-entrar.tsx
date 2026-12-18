"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Campo, CampoSenha } from "@/components/campos";
import { Aviso, Botao } from "@/components/ui";
import { entrar, type EstadoForm } from "../acoes";

export function FormEntrar({ voltar }: { voltar: string }) {
  const [estado, acao, enviando] = useActionState<EstadoForm, FormData>(entrar, {});

  return (
    <form action={acao} className="mt-6 space-y-5" noValidate>
      {estado.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
      <input type="hidden" name="voltar" value={voltar} />
      <Campo
        rotulo="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={estado.valores?.email}
      />
      <div>
        <CampoSenha rotulo="Senha" name="senha" autoComplete="current-password" required />
        <Link href="/recuperar-senha" className="mt-2 inline-block text-sm text-azul-texto hover:underline">
          Esqueci minha senha
        </Link>
      </div>
      <Botao type="submit" disabled={enviando} className="w-full">
        {enviando ? "Entrando…" : "Entrar"}
      </Botao>
    </form>
  );
}
