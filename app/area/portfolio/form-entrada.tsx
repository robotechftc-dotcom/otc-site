"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import type { Resultado } from "@/app/area/acoes";
import { Campo, Selecao } from "@/components/campos";
import { Aviso, Botao } from "@/components/ui";
import type { OpcaoPartida } from "@/lib/portfolio";
import { salvarEntrada } from "./acoes";

type Valores = {
  meta?: string;
  estrategia?: string | null;
  resultado?: string | null;
  ajuste?: string | null;
  partida_id?: string | null;
  evidencia_url?: string | null;
};

function AreaTexto({ rotulo, name, valor, dica, erro }: { rotulo: string; name: string; valor?: string | null; dica?: string; erro?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">
        {rotulo}
      </label>
      <textarea
        id={id}
        name={name}
        rows={3}
        maxLength={4000}
        defaultValue={valor ?? ""}
        aria-describedby={dica ? `${id}-d` : undefined}
        className="mt-1.5 w-full rounded-md border border-aco bg-pista p-3 text-sm focus:border-eletrico focus:outline-none"
      />
      {erro ? <p className="mt-1 text-sm text-vermelho-texto">{erro}</p> : dica && <p id={`${id}-d`} className="mt-1 text-xs text-nevoa">{dica}</p>}
    </div>
  );
}

export function FormEntrada({
  equipeId,
  entradaId = null,
  valores = {},
  partidas,
  aoSalvar,
}: {
  equipeId: string;
  entradaId?: string | null;
  valores?: Valores;
  partidas: OpcaoPartida[];
  aoSalvar?: () => void;
}) {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(salvarEntrada.bind(null, equipeId, entradaId), {});
  const formRef = useRef<HTMLFormElement>(null);
  const e = estado.campos ?? {};

  useEffect(() => {
    if (estado.sucesso) aoSalvar?.();
  }, [estado, aoSalvar]);

  return (
    <form ref={formRef} action={acao} className="space-y-4" noValidate>
      {estado.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
      {estado.sucesso && !entradaId && <Aviso tipo="sucesso">{estado.sucesso}</Aviso>}
      <Campo rotulo="Qual era a meta?" name="meta" required maxLength={500} defaultValue={valores.meta} erro={e.meta} placeholder="Ex.: pontuar 3 peças no autônomo" />
      <div className="grid gap-4 md:grid-cols-2">
        <AreaTexto rotulo="Estratégia ou ideia" name="estrategia" valor={valores.estrategia} dica="O que vocês tentaram e por quê." />
        <AreaTexto rotulo="Resultado observado" name="resultado" valor={valores.resultado} dica="Números ajudam: pontos, tempo, acertos." />
      </div>
      <AreaTexto rotulo="O que mudou ou vai mudar" name="ajuste" valor={valores.ajuste} />
      <div className="grid gap-4 md:grid-cols-2">
        <Selecao rotulo="Partida relacionada (opcional)" name="partida_id" defaultValue={valores.partida_id ?? ""}>
          <option value="">Nenhuma</option>
          {partidas.map((p) => (
            <option key={p.id} value={p.id}>
              {p.rotulo}
            </option>
          ))}
        </Selecao>
        <Campo
          rotulo="Link da evidência"
          name="evidencia_url"
          type="url"
          opcional
          placeholder="https://"
          defaultValue={valores.evidencia_url ?? ""}
          erro={e.evidencia_url}
          dica="Vídeo, foto, planilha ou documento."
        />
      </div>
      <Botao type="submit" disabled={enviando}>
        {enviando ? "Salvando…" : entradaId ? "Salvar alterações" : "Salvar no Portfólio"}
      </Botao>
    </form>
  );
}
