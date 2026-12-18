import Link from "next/link";
import { MapaPublico } from "@/components/mapas";
import { BotaoLink, Cartao, Sobretitulo } from "@/components/ui";
import { listarEstaduais, obterEstatisticas } from "@/lib/dados-publicos";
import { formatarData } from "@/lib/estados";
import { usuarioAtual } from "@/lib/supabase/server";

// Números só aparecem quando já impressionam; antes disso, a seção some.
const MINIMO_PARA_MOSTRAR_NUMEROS = 10;

const PASSOS = [
  { titulo: "Crie sua conta", texto: "Leva um minuto. A mesma conta vale no portal e no simulador." },
  { titulo: "Monte a equipe", texto: "Crie a equipe e convide colegas por link. Dá para começar sozinho." },
  { titulo: "Inscreva no estadual", texto: "Escolha um estado com inscrições abertas. A coordenação confirma." },
  { titulo: "Treine e jogue", texto: "Cursos e Portfólio na área da equipe. O placar do simulador entra sozinho." },
];

const PREMIOS = [
  { titulo: "Aliança Vencedora", texto: "Equipes da aliança campeã dos playoffs." },
  { titulo: "Aliança Finalista", texto: "Equipes da aliança finalista dos playoffs." },
  { titulo: "Melhor Autônomo", texto: "Maior destaque no período autônomo das partidas." },
  { titulo: "Portfólio", texto: "Estratégia, criatividade e evolução documentadas ao longo da temporada." },
  { titulo: "Comunidade", texto: "Parcerias entre equipes e trazer gente nova para a robótica." },
];

const PERGUNTAS = [
  {
    p: "Preciso ter um robô ou comprar um kit?",
    r: "Não. As partidas acontecem no simulador. A OTC existe para que ninguém precise investir dinheiro para começar na robótica de competição.",
  },
  {
    p: "Posso participar sozinho?",
    r: "Pode. Uma equipe pode ter só você. Se quiser, convide colegas depois pelo link da equipe.",
  },
  {
    p: "Preciso fazer parte de uma equipe FTC?",
    r: "Não. Qualquer pessoa pode criar uma equipe. Equipes FTC também são bem-vindas.",
  },
  {
    p: "Preciso criar outra conta para jogar no simulador?",
    r: "Não. O simulador usa a mesma conta deste portal: mesmo e-mail e mesma senha.",
  },
  {
    p: "Meu estado ainda não abriu. O que eu faço?",
    r: "Crie a conta, monte a equipe e entre na lista de espera do seu estado. Quando o estadual abrir, a inscrição da equipe é enviada sozinha, na ordem de chegada.",
  },
  {
    p: "Onde estão as regras e os critérios dos prêmios?",
    r: "O regulamento da temporada será publicado aqui antes do primeiro estadual. Até lá, os prêmios acima mostram o que será reconhecido.",
  },
];

export default async function Inicio() {
  const [estaduais, numeros, usuario] = await Promise.all([listarEstaduais(), obterEstatisticas(), usuarioAtual()]);
  const abertos = estaduais.filter((e) => e.status === "inscricoes_abertas");
  const ctaArea = usuario ? "/area" : "/cadastro";
  const mostrarNumeros = numeros && numeros.equipes >= MINIMO_PARA_MOSTRAR_NUMEROS;

  return (
    <>
      {/* HERO */}
      <section className="fundo-colmeia relative overflow-hidden border-b border-aco">
        <div className="brilhos absolute inset-0" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-[1.3fr_1fr] md:py-28">
          <div>
            <Sobretitulo>Temporada 2026–27 · Circuito nacional</Sobretitulo>
            <h1 className="mt-5 font-impacto text-5xl uppercase leading-[1.08] sm:text-6xl lg:text-7xl">
              Robótica de competição.
              <span className="block text-vermelho-texto">Do seu quarto para o Brasil.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-nevoa">
              Monte sua equipe, dispute o estadual no simulador e chegue ao nacional. Sem comprar robô, sem viajar.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <BotaoLink href={ctaArea}>{usuario ? "Ir para minha área" : "Criar minha conta"}</BotaoLink>
              <BotaoLink href="/#como-funciona" variante="secundario">
                Como funciona
              </BotaoLink>
            </div>
          </div>

          {/* Painel com dado real no lugar do vídeo vazio */}
          <Cartao className="relative overflow-hidden p-6 shadow-2xl">
            <div className="flex items-center justify-between font-mono text-xs uppercase tracking-widest text-nevoa">
              <span>Status do circuito</span>
              <span className="tabular">27 estaduais</span>
            </div>
            <div className="mt-6 flex items-end gap-3">
              <span className="font-mono text-6xl font-bold tabular">{abertos.length}</span>
              <span className="pb-2 text-sm text-nevoa">
                {abertos.length === 1 ? "estadual com inscrições abertas" : "estaduais com inscrições abertas"}
              </span>
            </div>
            <ul className="mt-6 space-y-2">
              {abertos.slice(0, 4).map((e) => (
                <li key={e.uf}>
                  <Link
                    href={usuario ? `/area/estaduais?uf=${e.uf}` : "/#estaduais"}
                    className="flex min-h-11 items-center justify-between rounded-md border border-eletrico/40 bg-meia-noite/70 px-4 hover:border-eletrico"
                  >
                    <span className="font-semibold">
                      <span className="mr-2 font-mono text-azul-texto">{e.uf}</span>
                      {e.nome}
                    </span>
                    <span className="font-mono text-xs text-nevoa tabular">{formatarData(e.data_prevista)}</span>
                  </Link>
                </li>
              ))}
              {abertos.length === 0 && (
                <li className="rounded-md border border-dashed border-aco px-4 py-3 text-sm text-nevoa">
                  Nenhum estadual aberto ainda. Crie a conta, monte a equipe e entre na lista de espera do seu estado: a
                  inscrição vai sozinha quando abrir.
                </li>
              )}
            </ul>
          </Cartao>
        </div>
      </section>

      {/* NÚMEROS (só quando forem relevantes) */}
      {mostrarNumeros && (
        <section aria-label="A OTC em números" className="border-b border-aco bg-grafite/50">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-10 md:grid-cols-4">
            {[
              ["pessoas inscritas", numeros.pessoas],
              ["equipes", numeros.equipes],
              ["cidades", numeros.cidades],
              ["estados abertos", numeros.estados_abertos],
            ].map(([rotulo, valor]) => (
              <div key={rotulo as string}>
                <dd className="font-mono text-4xl font-bold tabular">{valor}</dd>
                <dt className="mt-1 text-sm text-nevoa">{rotulo}</dt>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* ESTADUAIS */}
      <section id="estaduais" className="scroll-mt-20 border-b border-aco">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <Sobretitulo>Estaduais</Sobretitulo>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Escolha onde sua equipe vai competir</h2>
          <p className="mt-3 max-w-2xl text-nevoa">
            Cada equipe disputa um estadual por temporada. As melhores avançam para o nacional.
          </p>

          <div className="mt-10">
            <MapaPublico estaduais={estaduais} logado={Boolean(usuario)} />
          </div>
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section id="como-funciona" className="scroll-mt-20 border-b border-aco bg-grafite/40">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <Sobretitulo>Como funciona</Sobretitulo>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Quatro passos até a arena</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-4">
            {PASSOS.map((passo, i) => (
              <li key={passo.titulo} className="rounded-xl border border-aco bg-pista p-6">
                <span className="font-mono text-sm font-bold text-vermelho-texto tabular">0{i + 1}</span>
                <h3 className="mt-3 text-lg font-semibold">{passo.titulo}</h3>
                <p className="mt-2 text-sm text-nevoa">{passo.texto}</p>
              </li>
            ))}
          </ol>
          <BotaoLink href={ctaArea} className="mt-10">
            {usuario ? "Ir para minha área" : "Começar agora"}
          </BotaoLink>
        </div>
      </section>

      {/* PRÊMIOS */}
      <section id="premios" className="scroll-mt-20 border-b border-aco">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <Sobretitulo>Prêmios</Sobretitulo>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Não é só placar</h2>
          <p className="mt-3 max-w-2xl text-nevoa">
            Além das partidas, a OTC reconhece estratégia, documentação e o quanto a equipe ajuda a comunidade a crescer.
          </p>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {PREMIOS.map((p) => (
              <li key={p.titulo} className="rounded-xl border border-aco bg-grafite p-5">
                <svg viewBox="0 0 24 24" className="h-6 w-6 text-ouro" aria-hidden>
                  <path d="M12 2 21 7v10l-9 5-9-5V7z" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
                <h3 className="mt-4 font-semibold">{p.titulo}</h3>
                <p className="mt-2 text-sm text-nevoa">{p.texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* DÚVIDAS */}
      <section id="perguntas" className="scroll-mt-20 border-b border-aco bg-grafite/40">
        <div className="mx-auto max-w-3xl px-5 py-20">
          <Sobretitulo>Dúvidas</Sobretitulo>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Perguntas frequentes</h2>
          <div className="mt-8 divide-y divide-aco rounded-xl border border-aco bg-pista">
            {PERGUNTAS.map((q) => (
              <details key={q.p} className="group px-5">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {q.p}
                  <span className="text-nevoa transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="pb-5 text-nevoa">{q.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CHAMADA FINAL */}
      <section className="fundo-colmeia relative overflow-hidden">
        <div className="brilhos absolute inset-0" aria-hidden />
        <div className="relative mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-20 md:flex-row md:items-center md:justify-between">
          <h2 className="font-impacto text-4xl uppercase leading-none sm:text-5xl">
            Sua equipe cabe <span className="text-vermelho-texto">na arena.</span>
          </h2>
          <BotaoLink href={ctaArea}>{usuario ? "Ir para minha área" : "Criar minha conta"}</BotaoLink>
        </div>
      </section>
    </>
  );
}
