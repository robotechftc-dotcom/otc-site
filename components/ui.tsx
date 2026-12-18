import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variante = "primario" | "secundario" | "fantasma";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60";

const variantes: Record<Variante, string> = {
  primario: "bg-vermelho text-white hover:bg-[#d4000f] active:bg-vinho",
  secundario: "border border-aco bg-grafite text-white hover:border-nevoa",
  fantasma: "text-nevoa hover:text-white",
};

export function Botao({
  variante = "primario",
  className = "",
  ...props
}: ComponentProps<"button"> & { variante?: Variante }) {
  return <button className={`${base} ${variantes[variante]} ${className}`} {...props} />;
}

export function BotaoLink({
  variante = "primario",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variante?: Variante }) {
  return <Link className={`${base} ${variantes[variante]} ${className}`} {...props} />;
}

/** Rótulo pequeno de seção, em vermelho legível sobre fundo escuro. */
export function Sobretitulo({ children }: { children: ReactNode }) {
  return (
    <p className="font-marca text-xs font-bold uppercase tracking-[0.22em] text-vermelho-texto">{children}</p>
  );
}

export function Cartao({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`rounded-xl border border-aco bg-grafite ${className}`} {...props} />;
}

export function Aviso({
  tipo = "info",
  children,
}: {
  tipo?: "info" | "erro" | "sucesso";
  children: ReactNode;
}) {
  const estilos = {
    info: "border-escudo/60 bg-meia-noite/60 text-azul-texto",
    erro: "border-vermelho/60 bg-bordo/70 text-[#ffb3b6]",
    sucesso: "border-ouro/50 bg-[#2a2000] text-ouro",
  }[tipo];
  return (
    <div role={tipo === "erro" ? "alert" : "status"} className={`rounded-md border px-4 py-3 text-sm ${estilos}`}>
      {children}
    </div>
  );
}
