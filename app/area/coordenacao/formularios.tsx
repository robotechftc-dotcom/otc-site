"use client";

import { useActionState, useState } from "react";
import type { Resultado } from "@/app/area/acoes";
import { Aviso, Botao } from "@/components/ui";
import { ROTULO_STATUS, type StatusEstadual } from "@/lib/estados";
import { atualizarEstadual, decidirInscricao } from "./acoes";

export function DecisaoInscricao({ id, equipe }: { id: string; equipe: string }) {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(decidirInscricao, {});
  const [recusando, setRecusando] = useState(false);

  if (estado.sucesso) return <Aviso tipo="sucesso">{estado.sucesso}</Aviso>;

  return (
    <form action={acao} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      {estado.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
      {recusando ? (
        <>
          <label className="block text-sm font-semibold" htmlFor={`motivo-${id}`}>
            Motivo da recusa (a equipe {equipe} vai ver)
          </label>
          <textarea
            id={`motivo-${id}`}
            name="motivo"
            rows={3}
            required
            className="w-full rounded-md border border-aco bg-pista p-3 text-sm"
            aria-invalid={estado.campos?.motivo ? true : undefined}
          />
          {estado.campos?.motivo && <p className="text-sm text-vermelho-texto">{estado.campos.motivo}</p>}
          <div className="flex flex-wrap gap-2">
            <Botao type="submit" name="decisao" value="recusada" disabled={enviando}>
              Confirmar recusa
            </Botao>
            <Botao type="button" variante="fantasma" onClick={() => setRecusando(false)}>
              Voltar
            </Botao>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Botao type="submit" name="decisao" value="aprovada" disabled={enviando} className="!bg-escudo hover:!bg-eletrico">
            {enviando ? "Salvando…" : "Aprovar"}
          </Botao>
          <Botao type="button" variante="secundario" onClick={() => setRecusando(true)}>
            Recusar
          </Botao>
        </div>
      )}
    </form>
  );
}

const STATUS: StatusEstadual[] = ["em_preparacao", "inscricoes_abertas", "inscricoes_fechadas", "em_andamento", "encerrado"];

export function EditarEstadual({
  uf,
  nome,
  status,
  data,
  inscritas,
  naFila = 0,
}: {
  uf: string;
  nome: string;
  status: StatusEstadual;
  data: string | null;
  inscritas: number;
  naFila?: number;
}) {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(atualizarEstadual, {});
  return (
    <form action={acao} className="grid items-end gap-3 py-4 sm:grid-cols-[1fr_12rem_10rem_auto]">
      <input type="hidden" name="uf" value={uf} />
      <div>
        <p className="font-semibold">
          <span className="mr-2 font-mono text-sm text-nevoa">{uf}</span>
          {nome}
        </p>
        <p className="text-xs text-nevoa">
          {inscritas} {inscritas === 1 ? "equipe ativa" : "equipes ativas"}
          {naFila > 0 && (
            <span className="ml-2 text-ouro">
              · {naFila} na lista de espera{status === "em_preparacao" ? " (inscritas sozinhas ao abrir)" : ""}
            </span>
          )}
          {estado.sucesso && <span className="ml-2 text-ouro">· {estado.sucesso}</span>}
          {estado.erro && <span className="ml-2 text-vermelho-texto">· {estado.erro}</span>}
        </p>
      </div>
      <label className="text-xs text-nevoa">
        Status
        <select
          name="status"
          defaultValue={status}
          className="mt-1 block min-h-11 w-full rounded-md border border-aco bg-pista px-2 text-sm text-white"
        >
          {STATUS.map((s) => (
            <option key={s} value={s}>
              {ROTULO_STATUS[s]}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs text-nevoa">
        Data prevista
        <input
          type="date"
          name="data_prevista"
          defaultValue={data ?? ""}
          className="mt-1 block min-h-11 w-full rounded-md border border-aco bg-pista px-2 text-sm text-white"
        />
      </label>
      <Botao type="submit" variante="secundario" disabled={enviando}>
        {enviando ? "…" : "Salvar"}
      </Botao>
    </form>
  );
}
