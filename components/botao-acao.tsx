"use client";

import { useState, useTransition } from "react";
import type { Resultado } from "@/app/area/acoes";
import { Aviso, Botao } from "./ui";

type Props = {
  acao: () => Promise<Resultado | void>;
  rotulo: string;
  rotuloEnviando?: string;
  /** Pede confirmação em dois cliques, sem janela do navegador */
  confirmar?: string;
  variante?: "primario" | "secundario" | "fantasma";
  className?: string;
  mostrarSucesso?: boolean;
};

export function BotaoAcao({
  acao,
  rotulo,
  rotuloEnviando = "Aguarde…",
  confirmar,
  variante = "secundario",
  className = "",
  mostrarSucesso = true,
}: Props) {
  const [pendente, iniciar] = useTransition();
  const [confirmando, setConfirmando] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);

  const executar = () =>
    iniciar(async () => {
      setConfirmando(false);
      const r = await acao();
      setResultado(r ?? null);
    });

  return (
    <div className={className}>
      {confirmando ? (
        <div className="rounded-lg border border-aco bg-pista p-3">
          <p className="text-sm">{confirmar}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Botao type="button" onClick={executar} disabled={pendente}>
              Confirmar
            </Botao>
            <Botao type="button" variante="fantasma" onClick={() => setConfirmando(false)}>
              Voltar
            </Botao>
          </div>
        </div>
      ) : (
        <Botao
          type="button"
          variante={variante}
          disabled={pendente}
          onClick={() => (confirmar ? setConfirmando(true) : executar())}
          className="w-full sm:w-auto"
        >
          {pendente ? rotuloEnviando : rotulo}
        </Botao>
      )}
      {resultado?.erro && (
        <div className="mt-3">
          <Aviso tipo="erro">{resultado.erro}</Aviso>
        </div>
      )}
      {mostrarSucesso && resultado?.sucesso && (
        <div className="mt-3">
          <Aviso tipo="sucesso">{resultado.sucesso}</Aviso>
        </div>
      )}
    </div>
  );
}
