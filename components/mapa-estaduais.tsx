"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import { StatusEstadualSelo } from "@/components/status-estadual";
import { ROTULO_STATUS, formatarData, type StatusEstadual } from "@/lib/estados";
import { FORMAS_ESTADOS } from "@/lib/mapa-brasil";

export type EstadualMapa = { uf: string; nome: string; status: StatusEstadual; data_prevista: string | null };

// Cores por status. Selecionado e "mouse em cima" têm aparências diferentes.
const PREENCHIMENTO: Record<StatusEstadual, string> = {
  inscricoes_abertas: "#3d74ff",
  em_andamento: "#be0000",
  inscricoes_fechadas: "#2a2d3a",
  em_preparacao: "#1a1d28",
  encerrado: "#7a5600",
};

// Estados pequenos ganham uma etiqueta grande fora do contorno, fácil de clicar e tocar
const CHAMADAS: Record<string, { x: number; y: number }> = {
  RN: { x: 650, y: 150 },
  PB: { x: 650, y: 182 },
  PE: { x: 650, y: 214 },
  AL: { x: 650, y: 246 },
  SE: { x: 650, y: 278 },
  ES: { x: 600, y: 398 },
  RJ: { x: 560, y: 470 },
  DF: { x: 452, y: 318 },
};
const DESLOCAR_SIGLA: Record<string, { x: number; y: number }> = { GO: { x: -8, y: 26 } };

type Props = {
  estaduais: EstadualMapa[];
  inicial?: string;
  /** Conteúdo de ação da ficha (botão de inscrição etc.), recebe o estado selecionado */
  acao: (e: EstadualMapa) => ReactNode;
  titulo?: string;
};

export function MapaEstaduais({ estaduais, inicial, acao, titulo = "Mapa dos estaduais" }: Props) {
  const porUf = new Map(estaduais.map((e) => [e.uf, e]));
  const primeiroAberto = estaduais.find((e) => e.status === "inscricoes_abertas")?.uf;
  const [uf, setUf] = useState(inicial ?? primeiroAberto ?? "SE");
  const [sobre, setSobre] = useState<string | null>(null);
  const atual = porUf.get(uf);
  const abertos = estaduais.filter((e) => e.status === "inscricoes_abertas");

  const teclas = (sigla: string) => (ev: KeyboardEvent) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      setUf(sigla);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
      <div className="rounded-2xl border border-aco bg-meia-noite/40 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-mono text-xs uppercase tracking-widest text-nevoa">{titulo}</h3>
          {abertos.length > 0 && (
            <div className="flex flex-wrap gap-2" aria-label="Estados com inscrições abertas">
              {abertos.map((e) => (
                <button
                  key={e.uf}
                  type="button"
                  onClick={() => setUf(e.uf)}
                  aria-pressed={uf === e.uf}
                  className="min-h-9 rounded-full border border-eletrico/60 bg-meia-noite px-3 text-xs font-semibold text-azul-texto hover:border-eletrico aria-pressed:bg-eletrico aria-pressed:text-white"
                >
                  {e.nome} · aberto
                </button>
              ))}
            </div>
          )}
        </div>

        <svg
          viewBox="0 0 700 639"
          className="mt-4 h-auto w-full"
          role="group"
          aria-label="Mapa do Brasil. Escolha um estado para ver o estadual."
        >
          <defs>
            <filter id="brilho-selecao" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <pattern id="hachura" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="#2a2d3a" strokeWidth="2" />
            </pattern>
          </defs>

          {FORMAS_ESTADOS.map((f) => {
            const e = porUf.get(f.uf);
            const status = e?.status ?? "em_preparacao";
            const selecionado = f.uf === uf;
            const emCima = sobre === f.uf && !selecionado;
            return (
              <g key={f.uf}>
                <path
                  d={f.d}
                  fill={status === "em_preparacao" ? "url(#hachura)" : PREENCHIMENTO[status]}
                  fillOpacity={status === "inscricoes_abertas" ? (selecionado ? 1 : 0.8) : 1}
                  stroke={selecionado ? "#ffffff" : emCima ? "#9aa0b4" : "#3a3f55"}
                  strokeWidth={selecionado ? 2.5 : emCima ? 1.6 : 0.8}
                  filter={selecionado ? "url(#brilho-selecao)" : undefined}
                  role="button"
                  tabIndex={0}
                  aria-label={`${e?.nome ?? f.uf}: ${ROTULO_STATUS[status]}`}
                  aria-pressed={selecionado}
                  onClick={() => setUf(f.uf)}
                  onKeyDown={teclas(f.uf)}
                  onMouseEnter={() => setSobre(f.uf)}
                  onMouseLeave={() => setSobre(null)}
                  className="cursor-pointer outline-none transition-[stroke,fill-opacity] focus-visible:stroke-eletrico"
                />
                {status === "em_preparacao" && (
                  <path d={f.d} fill="#1a1d28" fillOpacity={0.55} pointerEvents="none" />
                )}
              </g>
            );
          })}

          {/* Siglas dentro dos estados grandes */}
          {FORMAS_ESTADOS.filter((f) => !CHAMADAS[f.uf]).map((f) => {
            const d = DESLOCAR_SIGLA[f.uf] ?? { x: 0, y: 0 };
            const e = porUf.get(f.uf);
            const aberto = e?.status === "inscricoes_abertas";
            return (
              <text
                key={`t-${f.uf}`}
                x={f.cx + d.x}
                y={f.cy + d.y}
                textAnchor="middle"
                dominantBaseline="middle"
                pointerEvents="none"
                className="font-mono"
                fontSize={13}
                fontWeight={700}
                fill={aberto || f.uf === uf ? "#ffffff" : "#9aa0b4"}
              >
                {f.uf}
              </text>
            );
          })}

          {/* Etiquetas externas dos estados pequenos */}
          {FORMAS_ESTADOS.filter((f) => CHAMADAS[f.uf]).map((f) => {
            const c = CHAMADAS[f.uf];
            const e = porUf.get(f.uf);
            const status = e?.status ?? "em_preparacao";
            const selecionado = f.uf === uf;
            const aberto = status === "inscricoes_abertas";
            return (
              <g
                key={`c-${f.uf}`}
                role="button"
                tabIndex={0}
                aria-label={`${e?.nome ?? f.uf}: ${ROTULO_STATUS[status]}`}
                aria-pressed={selecionado}
                onClick={() => setUf(f.uf)}
                onKeyDown={teclas(f.uf)}
                onMouseEnter={() => setSobre(f.uf)}
                onMouseLeave={() => setSobre(null)}
                className="cursor-pointer outline-none [&:focus-visible_rect]:stroke-eletrico"
              >
                <line
                  x1={f.cx}
                  y1={f.cy}
                  x2={c.x - 24}
                  y2={c.y}
                  stroke={selecionado ? "#ffffff" : "#4a5068"}
                  strokeWidth={1}
                />
                <circle cx={f.cx} cy={f.cy} r={2.5} fill={selecionado ? "#ffffff" : "#9aa0b4"} />
                <rect
                  x={c.x - 24}
                  y={c.y - 14}
                  width={48}
                  height={28}
                  rx={14}
                  fill={selecionado ? "#ffffff" : aberto ? "#3d74ff" : "#12131a"}
                  stroke={selecionado ? "#ffffff" : sobre === f.uf ? "#9aa0b4" : aberto ? "#3d74ff" : "#3a3f55"}
                  strokeWidth={1.5}
                />
                <text
                  x={c.x}
                  y={c.y + 1}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="font-mono"
                  fontSize={13}
                  fontWeight={700}
                  fill={selecionado ? "#050507" : aberto ? "#ffffff" : "#9aa0b4"}
                >
                  {f.uf}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Legenda com forma + texto (não depende só da cor) */}
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-nevoa">
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-eletrico" aria-hidden /> Inscrições abertas
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-vermelho" aria-hidden /> Em andamento
          </li>
          <li className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-sm border border-aco bg-[repeating-linear-gradient(45deg,#2a2d3a_0_2px,#12131a_2px_5px)]"
              aria-hidden
            />{" "}
            Em preparação
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-[#7a5600]" aria-hidden /> Encerrado
          </li>
        </ul>

        <label className="mt-5 flex flex-wrap items-center gap-3 text-sm">
          <span className="font-semibold">Ou escolha na lista</span>
          <select
            value={uf}
            onChange={(ev) => setUf(ev.target.value)}
            className="min-h-11 flex-1 rounded-md border border-aco bg-pista px-3 text-white"
          >
            {[...estaduais]
              .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
              .map((e) => (
                <option key={e.uf} value={e.uf}>
                  {e.nome} — {ROTULO_STATUS[e.status]}
                </option>
              ))}
          </select>
        </label>
      </div>

      {/* Ficha do estadual selecionado */}
      {atual && (
        <section
          aria-live="polite"
          aria-label={`Estadual ${atual.nome}`}
          className="flex flex-col rounded-2xl border border-aco bg-grafite p-6 lg:sticky lg:top-24 lg:self-start"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-sm text-azul-texto">{atual.uf} · Estadual OTC</p>
              <h3 className="mt-1 text-3xl font-bold">{atual.nome}</h3>
            </div>
            <StatusEstadualSelo status={atual.status} />
          </div>
          <dl className="mt-6 grid gap-4 border-t border-aco pt-5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-nevoa">Data prevista</dt>
              <dd className="font-mono tabular">{formatarData(atual.data_prevista)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-nevoa">Organização</dt>
              <dd>Coordenação OTC</dd>
            </div>
          </dl>
          <div className="mt-6">{acao(atual)}</div>
        </section>
      )}
    </div>
  );
}
