"use client";

import { useActionState } from "react";
import type { Resultado } from "@/app/area/acoes";
import { Campo } from "@/components/campos";
import { Aviso, Botao } from "@/components/ui";
import { adicionarAula, criarCurso } from "./acoes";

export function FormNovoCurso({ proximaOrdem }: { proximaOrdem: number }) {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(criarCurso, {});
  return (
    <form action={acao} className="grid gap-4 sm:grid-cols-[1fr_6rem]">
      <div className="sm:col-span-2">{estado.sucesso && <Aviso tipo="sucesso">{estado.sucesso}</Aviso>}</div>
      <Campo rotulo="Título do curso" name="titulo" required erro={estado.campos?.titulo} />
      <Campo rotulo="Ordem" name="ordem" type="number" min={0} defaultValue={proximaOrdem} />
      <div className="sm:col-span-2">
        <label className="text-sm font-semibold" htmlFor="descricao-curso">
          Descrição <span className="font-normal text-nevoa">(opcional)</span>
        </label>
        <textarea
          id="descricao-curso"
          name="descricao"
          rows={2}
          maxLength={600}
          className="mt-1.5 w-full rounded-md border border-aco bg-pista p-3 text-sm"
        />
      </div>
      <Botao type="submit" disabled={enviando} className="sm:w-fit">
        {enviando ? "Criando…" : "Criar curso"}
      </Botao>
    </form>
  );
}

export function FormNovaAula({ cursoId, proximaOrdem }: { cursoId: string; proximaOrdem: number }) {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(adicionarAula.bind(null, cursoId), {});
  return (
    <form action={acao} className="grid gap-3 rounded-lg border border-dashed border-aco p-4 lg:grid-cols-[1fr_1fr_6rem_5rem_auto] lg:items-end">
      <Campo rotulo="Título da aula" name="titulo" erro={estado.campos?.titulo} />
      <Campo rotulo="Link do YouTube" name="youtube" placeholder="https://youtu.be/…" erro={estado.campos?.youtube} />
      <Campo rotulo="Minutos" name="duracao_min" type="number" min={1} />
      <Campo rotulo="Ordem" name="ordem" type="number" min={0} defaultValue={proximaOrdem} />
      <Botao type="submit" variante="secundario" disabled={enviando}>
        {enviando ? "…" : "Adicionar aula"}
      </Botao>
      {estado.erro && (
        <div className="lg:col-span-5">
          <Aviso tipo="erro">{estado.erro}</Aviso>
        </div>
      )}
    </form>
  );
}
