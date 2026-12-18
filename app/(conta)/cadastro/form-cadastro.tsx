"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Campo, CampoSenha, Selecao } from "@/components/campos";
import { Aviso, Botao } from "@/components/ui";
import { ESTADOS } from "@/lib/estados";
import { useCidades } from "@/components/use-cidades";
import { cadastrar, type EstadoForm } from "../acoes";

export function FormCadastro({ voltar }: { voltar?: string }) {
  const [estado, acao, enviando] = useActionState<EstadoForm, FormData>(cadastrar, {});
  const v = estado.valores ?? {};
  const e = estado.campos ?? {};
  const [uf, setUf] = useState(v.uf ?? "");
  const cidades = useCidades(uf);
  const formRef = useRef<HTMLFormElement>(null);

  // Depois de um erro, leva o foco ao primeiro campo com problema
  useEffect(() => {
    if (!estado.erro) return;
    const invalido = formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    (invalido ?? formRef.current)?.focus();
  }, [estado]);

  return (
    <form ref={formRef} action={acao} className="mt-6 space-y-5" noValidate tabIndex={-1}>
      {estado.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
      {voltar && <input type="hidden" name="voltar" value={voltar} />}

      <Campo rotulo="Nome completo" name="nome" autoComplete="name" required defaultValue={v.nome} erro={e.nome} />
      <Campo
        rotulo="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={v.email}
        erro={e.email}
      />
      <CampoSenha
        rotulo="Senha"
        name="senha"
        autoComplete="new-password"
        required
        erro={e.senha}
        dica="Mínimo de 8 caracteres, com letras e números."
      />
      <Campo
        rotulo="Data de nascimento"
        name="data_nascimento"
        type="date"
        required
        defaultValue={v.data_nascimento}
        erro={e.data_nascimento}
        dica="Usada só para organizar categorias e contato com responsáveis."
      />

      <div className="grid gap-5 sm:grid-cols-[8rem_1fr]">
        <Selecao
          rotulo="Estado"
          name="uf"
          required
          value={uf}
          onChange={(ev) => setUf(ev.target.value)}
          erro={e.uf}
          autoComplete="address-level1"
        >
          <option value="">UF</option>
          {ESTADOS.map(([sigla, nome]) => (
            <option key={sigla} value={sigla} title={nome}>
              {sigla}
            </option>
          ))}
        </Selecao>
        <Campo
          rotulo="Cidade"
          name="cidade"
          required
          list="lista-cidades"
          autoComplete="address-level2"
          placeholder={uf ? "Comece a digitar" : "Escolha o estado primeiro"}
          defaultValue={v.cidade}
          erro={e.cidade}
        />
        <datalist id="lista-cidades">
          {cidades.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>

      <Campo
        rotulo="Escola ou instituição"
        name="escola"
        opcional
        autoComplete="organization"
        defaultValue={v.escola}
        erro={e.escola}
      />

      <div className="rounded-lg border border-aco bg-pista p-4">
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="aceitou_termos"
            required
            className="mt-0.5 h-5 w-5 shrink-0 accent-vermelho"
            aria-invalid={e.aceitou_termos ? true : undefined}
          />
          <span>
            Li e concordo com o{" "}
            <Link href="/privacidade" target="_blank" className="font-semibold text-azul-texto underline underline-offset-4">
              uso dos meus dados
            </Link>
            . Se eu tiver menos de 18 anos, meu responsável está ciente da minha participação.
          </span>
        </label>
        {e.aceitou_termos && <p className="mt-2 text-sm text-vermelho-texto">{e.aceitou_termos}</p>}
      </div>

      <Botao type="submit" disabled={enviando} className="w-full">
        {enviando ? "Criando conta…" : "Criar conta"}
      </Botao>
    </form>
  );
}
