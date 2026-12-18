"use client";

import { useActionState } from "react";
import type { Resultado } from "@/app/area/acoes";
import { Botao } from "@/components/ui";
import { definirAlianca } from "./acoes";

const estilo = "min-h-11 w-full rounded-md border border-aco bg-pista px-2 text-sm text-white";

export function FormAlianca({
  uf,
  colocacao,
  equipes,
  atuais,
}: {
  uf: string;
  colocacao: "campea" | "finalista";
  equipes: { id: string; nome: string }[];
  atuais: string[];
}) {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(definirAlianca.bind(null, uf, colocacao), {});
  const rotulo = colocacao === "campea" ? "Aliança campeã" : "Aliança finalista";

  return (
    <form action={acao} className="space-y-2">
      <p className={`text-sm font-semibold ${colocacao === "campea" ? "text-ouro" : ""}`}>{rotulo}</p>
      {[0, 1].map((i) => (
        <select
          key={`${i}-${atuais[i] ?? ""}`}
          name={`equipe_${i + 1}`}
          defaultValue={atuais[i] ?? ""}
          aria-label={`${rotulo}, equipe ${i + 1}`}
          className={estilo}
        >
          <option value="">— vazio —</option>
          {equipes.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome}
            </option>
          ))}
        </select>
      ))}
      <div className="flex items-center gap-3">
        <Botao type="submit" variante="secundario" disabled={enviando}>
          {enviando ? "Salvando…" : "Salvar"}
        </Botao>
        {estado.erro && <span className="text-sm text-vermelho-texto">{estado.erro}</span>}
        {estado.sucesso && <span className="text-sm text-ouro">{estado.sucesso}</span>}
      </div>
    </form>
  );
}
