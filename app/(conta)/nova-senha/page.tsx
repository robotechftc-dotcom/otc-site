"use client";

import { useActionState } from "react";
import { CampoSenha } from "@/components/campos";
import { Aviso, Botao } from "@/components/ui";
import { definirNovaSenha, type EstadoForm } from "../acoes";

export default function NovaSenha() {
  const [estado, acao, enviando] = useActionState<EstadoForm, FormData>(definirNovaSenha, {});

  return (
    <>
      <h1 className="text-2xl font-bold">Criar nova senha</h1>
      <p className="mt-2 text-sm text-nevoa">Escolha uma senha que você não usa em outros sites.</p>
      <form action={acao} className="mt-6 space-y-5" noValidate>
        {estado.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
        <CampoSenha
          rotulo="Nova senha"
          name="senha"
          autoComplete="new-password"
          required
          erro={estado.campos?.senha}
          dica="Mínimo de 8 caracteres, com letras e números."
        />
        <CampoSenha
          rotulo="Repita a nova senha"
          name="confirmacao"
          autoComplete="new-password"
          required
          erro={estado.campos?.confirmacao}
        />
        <Botao type="submit" disabled={enviando} className="w-full">
          {enviando ? "Salvando…" : "Salvar nova senha"}
        </Botao>
      </form>
    </>
  );
}
