"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";

const estiloCampo =
  "mt-1.5 block min-h-11 w-full rounded-md border bg-pista px-3 text-base text-white placeholder:text-nevoa/60 focus:border-eletrico focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-eletrico/40 aria-invalid:border-vermelho-texto";

type Base = { rotulo: string; erro?: string; dica?: ReactNode; opcional?: boolean };

function Moldura({ id, rotulo, erro, dica, opcional, children }: Base & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">
        {rotulo}
        {opcional && <span className="ml-1 font-normal text-nevoa">(opcional)</span>}
      </label>
      {children}
      {erro ? (
        <p id={`${id}-erro`} className="mt-1.5 text-sm text-vermelho-texto">
          {erro}
        </p>
      ) : dica ? (
        <p id={`${id}-dica`} className="mt-1.5 text-sm text-nevoa">
          {dica}
        </p>
      ) : null}
    </div>
  );
}

export function Campo({ rotulo, erro, dica, opcional, className = "", ...props }: Base & ComponentProps<"input">) {
  const id = useId();
  return (
    <Moldura id={id} rotulo={rotulo} erro={erro} dica={dica} opcional={opcional}>
      <input
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : dica ? `${id}-dica` : undefined}
        className={`${estiloCampo} border-aco ${className}`}
        {...props}
      />
    </Moldura>
  );
}

export function CampoSenha({ rotulo, erro, dica, ...props }: Base & ComponentProps<"input">) {
  const id = useId();
  const [visivel, setVisivel] = useState(false);
  return (
    <Moldura id={id} rotulo={rotulo} erro={erro} dica={dica}>
      <div className="relative">
        <input
          id={id}
          type={visivel ? "text" : "password"}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : dica ? `${id}-dica` : undefined}
          className={`${estiloCampo} border-aco pr-20`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisivel((v) => !v)}
          aria-pressed={visivel}
          aria-controls={id}
          className="absolute inset-y-0 right-1 my-1.5 rounded px-3 text-xs font-semibold text-nevoa hover:text-white"
        >
          {visivel ? "Ocultar" : "Mostrar"}
        </button>
      </div>
    </Moldura>
  );
}

export function Selecao({ rotulo, erro, dica, children, ...props }: Base & ComponentProps<"select">) {
  const id = useId();
  return (
    <Moldura id={id} rotulo={rotulo} erro={erro} dica={dica}>
      <select
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : undefined}
        className={`${estiloCampo} border-aco`}
        {...props}
      >
        {children}
      </select>
    </Moldura>
  );
}
