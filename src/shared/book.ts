/*
 * “Genealogia de Valério Coelho Rodrigues”, o livro que abre o site da ADVC.
 * Aqui ficam os títulos e um resumo nosso de cada capítulo. O texto completo é da ADVC e não entra no repositório:
 * `scripts/importar-livro.mjs` o traz do site dela para o banco, e o painel o edita.
 */

/** Âncora do capítulo no site da ADVC. A ordem é a mesma dos capítulos. */
export const BOOK_ANCHORS = ['intro', 'memoria', 'patriarca', 'tricent', 'dna', 'medalhas', 'advc', 'homenagem', 'colaborador', 'bibli'];
export const BOOK_SOURCE = 'https://www.coelhorodrigues.ong.br/default.asp';

const chapter = (titulo: string, resumo: string) => ({ titulo, resumo, texto: '' });

export const BOOK_CHAPTERS = [
  chapter('Introdução', 'Por que este livro existe, de onde vieram os dados e como cada parente pode completar a árvore.'),
  chapter('Preservando a Memória de Valério Coelho', 'O caminho até a ADVC: a ideia do encontro de 2013, o grupo de pesquisa de 2019, a associação e o site em 2021.'),
  chapter('O Patriarca da Família Coelho Rodrigues', 'A vida de Valério, de Paço de Sousa ao sertão do Piauí: os batismos, Domiciana, os 16 filhos, as fazendas e as testemunhas de 1793.'),
  chapter('O Tricentenário de Valério Coelho', 'A festa de 1º de setembro de 2013 em Paulistana: quem organizou, a missa, o memorial planejado e as medalhas.'),
  chapter('O DNA de Valério Coelho por Seus Descendentes', 'O que um teste de DNA mostra, como ele ajuda a genealogia e o que ele não responde sozinho.'),
  chapter('Relação dos Agraciados com a Medalha Estadual Valério Coelho', 'Quem recebeu a medalha criada pelo Governo do Piauí, nas entregas de 2013 e 2014.'),
  chapter('A ADVC - Associação dos Descendentes de Valério Coelho', 'O que a associação faz: encontros, livros, pesquisa e a luta pelo Memorial Valério Coelho.'),
  chapter('Homenagem', 'O agradecimento aos parentes que pesquisaram a família quando tudo dependia de papel e viagem.'),
  chapter('Pesquisadores', 'As pessoas que constroem esta genealogia.'),
  chapter('Bibliografia', 'Os livros, arquivos e sites que sustentam a pesquisa.'),
];

export type Block = { kind: 'titulo' | 'citacao' | 'texto'; text: string } | { kind: 'lista'; items: string[] } | { kind: 'registro'; id: number };

/** Marcas simples, que o voluntário digita no painel: `## título`, `> citação`, `- item` e `[registro 3]`. */
export function blocksOf(text: string): Block[] {
  return text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part): Block => {
      const record = part.match(/^\[registro (\d{1,9})\]$/);
      if (record) return { kind: 'registro', id: Number(record[1]) };
      if (part.startsWith('## ')) return { kind: 'titulo', text: part.slice(3) };
      if (part.startsWith('> ')) return { kind: 'citacao', text: part.slice(2) };
      if (part.startsWith('- ')) return { kind: 'lista', items: part.split('\n').map((line) => line.replace(/^- /, '')) };
      return { kind: 'texto', text: part };
    });
}

const WORDS_PER_MINUTE = 200;
export const readingMinutes = (text: string): number => (text ? Math.max(1, Math.round(text.split(/\s+/).length / WORDS_PER_MINUTE)) : 0);
