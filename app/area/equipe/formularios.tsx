"use client";

import { useActionState, useState } from "react";
import { Campo, Selecao } from "@/components/campos";
import { Aviso, Botao } from "@/components/ui";
import { useCidades } from "@/components/use-cidades";
import { ESTADOS } from "@/lib/estados";
import { aceitarConvite, criarEquipe, type Resultado } from "../acoes";

export function FormCriarEquipe({ ufPadrao, cidadePadrao }: { ufPadrao?: string; cidadePadrao?: string }) {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(criarEquipe, {});
  const [uf, setUf] = useState(ufPadrao ?? "");
  const cidades = useCidades(uf);
  const e = estado.campos ?? {};

  return (
    <form action={acao} className="space-y-5" noValidate>
      {estado.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
      <Campo rotulo="Nome da equipe" name="nome" required maxLength={80} erro={e.nome} dica="Aparece nos resultados públicos." />
      <div className="grid gap-5 sm:grid-cols-[8rem_1fr]">
        <Selecao rotulo="Estado" name="uf" value={uf} onChange={(ev) => setUf(ev.target.value)} erro={e.uf}>
          <option value="">UF</option>
          {ESTADOS.map(([sigla, nome]) => (
            <option key={sigla} value={sigla} title={nome}>
              {sigla}
            </option>
          ))}
        </Selecao>
        <Campo rotulo="Cidade" name="cidade" list="cidades-equipe" defaultValue={cidadePadrao} erro={e.cidade} />
        <datalist id="cidades-equipe">
          {cidades.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>
      <Campo rotulo="Escola ou instituição" name="escola" opcional erro={e.escola} />
      <Botao type="submit" disabled={enviando} className="w-full sm:w-auto">
        {enviando ? "Criando…" : "Criar equipe"}
      </Botao>
    </form>
  );
}

export function FormEntrarComConvite() {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(aceitarConvite, {});
  return (
    <form action={acao} className="space-y-5" noValidate>
      {estado.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
      <Campo
        rotulo="Link de convite"
        name="convite"
        placeholder="https://…/convite/…"
        erro={estado.campos?.convite}
        dica="O capitão gera o link na página Equipe."
      />
      <Botao type="submit" variante="secundario" disabled={enviando} className="w-full sm:w-auto">
        {enviando ? "Entrando…" : "Entrar na equipe"}
      </Botao>
    </form>
  );
}

export function CopiarLink({ url }: { url: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <input
        readOnly
        value={url}
        aria-label="Link de convite"
        onFocus={(ev) => ev.currentTarget.select()}
        className="min-h-11 flex-1 rounded-md border border-aco bg-pista px-3 font-mono text-sm text-azul-texto"
      />
      <Botao
        type="button"
        variante="secundario"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopiado(true);
          setTimeout(() => setCopiado(false), 2500);
        }}
      >
        <span aria-live="polite">{copiado ? "Copiado!" : "Copiar link"}</span>
      </Botao>
    </div>
  );
}
