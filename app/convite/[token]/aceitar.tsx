"use client";

import { useActionState } from "react";
import { aceitarConvite, type Resultado } from "@/app/area/acoes";
import { Aviso, Botao } from "@/components/ui";

export function AceitarConvite({ token }: { token: string }) {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(aceitarConvite, {});
  return (
    <form action={acao} className="space-y-4">
      {estado.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
      <input type="hidden" name="convite" value={token} />
      <Botao type="submit" disabled={enviando} className="w-full">
        {enviando ? "Entrando…" : "Entrar na equipe"}
      </Botao>
    </form>
  );
}
