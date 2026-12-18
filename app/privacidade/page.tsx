import type { Metadata } from "next";
import { Sobretitulo } from "@/components/ui";

export const metadata: Metadata = { title: "Uso dos seus dados" };

const SECOES = [
  {
    titulo: "O que coletamos",
    texto:
      "Nome, e-mail, data de nascimento, cidade, estado e, se você quiser, escola ou instituição. Da equipe: nome, membros, inscrição, resultados das partidas e o que vocês registrarem no Portfólio.",
  },
  {
    titulo: "Para que usamos",
    texto:
      "Para criar sua conta, organizar equipes e estaduais, entrar em contato sobre a competição e calcular resultados. A data de nascimento serve para organizar categorias e saber quando falar com um responsável.",
  },
  {
    titulo: "O que fica público",
    texto:
      "Só o nome da equipe, a cidade, o estado e os resultados das partidas. Seu nome, e-mail e data de nascimento não aparecem para visitantes. Colegas de equipe veem os nomes uns dos outros.",
  },
  {
    titulo: "Menores de 18 anos",
    texto:
      "Podem participar. Ao criar a conta, a pessoa confirma que o responsável está ciente. A organização pode pedir o contato do responsável antes de eventos ao vivo.",
  },
  {
    titulo: "Com quem compartilhamos",
    texto:
      "Com ninguém para fins comerciais. Os dados ficam no Supabase (banco de dados do portal e do simulador). A coordenação da OTC acessa os dados para organizar a competição.",
  },
  {
    titulo: "Seus direitos",
    texto:
      "Você pode pedir a correção ou a exclusão da sua conta e dos seus dados a qualquer momento pelo Instagram @robotechftc.",
  },
];

export default function Privacidade() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <Sobretitulo>Privacidade</Sobretitulo>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Uso dos seus dados</h1>
      <p className="mt-3 text-nevoa">Resumo direto de como a OTC trata as informações de quem participa.</p>
      <div className="mt-10 space-y-8">
        {SECOES.map((s) => (
          <section key={s.titulo}>
            <h2 className="text-lg font-semibold">{s.titulo}</h2>
            <p className="mt-2 text-nevoa">{s.texto}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
