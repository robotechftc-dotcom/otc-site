"use client";

import { useState } from "react";
import { BotaoAcao } from "@/components/botao-acao";
import { Botao } from "@/components/ui";
import type { EntradaPortfolio, OpcaoPartida } from "@/lib/portfolio";
import { apagarEntrada } from "./acoes";
import { FormEntrada } from "./form-entrada";

export function AcoesRegistro({
  equipeId,
  entrada,
  partidas,
}: {
  equipeId: string;
  entrada: EntradaPortfolio;
  partidas: OpcaoPartida[];
}) {
  const [editando, setEditando] = useState(false);

  if (editando)
    return (
      <div className="rounded-xl border border-aco bg-grafite p-4">
        <FormEntrada
          equipeId={equipeId}
          entradaId={entrada.id}
          partidas={partidas}
          valores={{ ...entrada, partida_id: entrada.partida?.id }}
          aoSalvar={() => setEditando(false)}
        />
        <Botao type="button" variante="fantasma" onClick={() => setEditando(false)} className="mt-2">
          Cancelar edição
        </Botao>
      </div>
    );

  return (
    <div className="flex flex-wrap gap-1">
      <Botao type="button" variante="fantasma" onClick={() => setEditando(true)}>
        Editar
      </Botao>
      <BotaoAcao
        acao={apagarEntrada.bind(null, entrada.id)}
        rotulo="Apagar"
        variante="fantasma"
        confirmar="Apagar este registro do Portfólio?"
        mostrarSucesso={false}
      />
    </div>
  );
}
