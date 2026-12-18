"use client";

import { useActionState, useState } from "react";
import type { Resultado } from "@/app/area/acoes";
import { salvarEquipe, salvarPerfil, trocarEmail } from "@/app/area/perfil/acoes";
import { ESTADOS } from "@/lib/estados";
import { Campo, Selecao } from "./campos";
import { Aviso, Botao } from "./ui";
import { useCidades } from "./use-cidades";

type Valores = { nome: string; uf: string | null; cidade: string | null; escola: string | null };

/** Formulário de nome + local + escola, usado no perfil e na equipe. */
export function FormDados({ tipo, valores, equipeId }: { tipo: "perfil" | "equipe"; valores: Valores; equipeId?: string }) {
  const acaoBase = tipo === "perfil" ? salvarPerfil : salvarEquipe.bind(null, equipeId!);
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(acaoBase, {});
  const [uf, setUf] = useState(valores.uf ?? "");
  const cidades = useCidades(uf);
  const e = estado.campos ?? {};
  const lista = `cidades-${tipo}`;

  return (
    <form action={acao} className="space-y-5" noValidate>
      {estado.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
      {estado.sucesso && <Aviso tipo="sucesso">{estado.sucesso}</Aviso>}
      <Campo
        rotulo={tipo === "perfil" ? "Nome completo" : "Nome da equipe"}
        name="nome"
        defaultValue={valores.nome}
        maxLength={tipo === "perfil" ? 120 : 80}
        erro={e.nome}
        dica={tipo === "equipe" ? "Aparece nos resultados públicos." : undefined}
      />
      <div className="grid gap-5 sm:grid-cols-[8rem_1fr]">
        <Selecao rotulo="Estado" name="uf" value={uf} onChange={(ev) => setUf(ev.target.value)} erro={e.uf}>
          <option value="">UF</option>
          {ESTADOS.map(([sigla, nome]) => (
            <option key={sigla} value={sigla} title={nome}>
              {sigla}
            </option>
          ))}
        </Selecao>
        <Campo rotulo="Cidade" name="cidade" list={lista} defaultValue={valores.cidade ?? ""} erro={e.cidade} />
        <datalist id={lista}>
          {cidades.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>
      <Campo rotulo="Escola ou instituição" name="escola" opcional defaultValue={valores.escola ?? ""} erro={e.escola} />
      <Botao type="submit" disabled={enviando}>
        {enviando ? "Salvando…" : "Salvar"}
      </Botao>
    </form>
  );
}

export function FormTrocarEmail({ atual }: { atual: string }) {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(trocarEmail, {});
  return (
    <form action={acao} className="space-y-4" noValidate>
      {estado.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
      {estado.sucesso && <Aviso tipo="sucesso">{estado.sucesso}</Aviso>}
      <Campo rotulo="Novo e-mail" name="email" type="email" autoComplete="email" placeholder={atual} erro={estado.campos?.email} />
      <Botao type="submit" variante="secundario" disabled={enviando}>
        {enviando ? "Enviando…" : "Trocar e-mail"}
      </Botao>
    </form>
  );
}
