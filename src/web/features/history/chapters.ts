import type { ComponentProps } from 'react';
import type { Picture } from '../../ui/picture';

interface Chapter {
  id: string;
  year: string;
  title: string;
  picture: Pick<ComponentProps<typeof Picture>, 'name' | 'alt'> | null;
  text: string[];
  quote?: { text: string; source: string };
  links: { to: string; label: string }[];
}

export const CHAPTERS: Chapter[] = [
  {
    id: 'portugal',
    year: '1713',
    title: 'Um domingo em Paço de Sousa',
    picture: { name: 'paco', alt: 'Painel de azulejos: uma mulher leva um recém-nascido à igreja do mosteiro, entre vinhas.' },
    text: [
      'Valério nasce em 3 de setembro, no lugar do Assento, a 30 km do Porto. Dois dias depois, o padre o batiza na igreja do mosteiro.',
      'O mosteiro já tinha uns oitocentos anos. Ali está sepultado Egas Moniz, o aio do primeiro rei de Portugal. No adro da mesma igreja repousam quase todos os antepassados de Valério.',
    ],
    quote: { text: 'Valério filho de Domingos Coelho e de sua mulher Agueda Rodrigues do lugar do Assento', source: 'Registro de batismo, 1713' },
    links: [
      { to: '/registros/1', label: 'Ler o batismo' },
      { to: '/pessoa/1', label: 'Ver a página de Valério' },
    ],
  },
  {
    id: 'travessia',
    year: '1730',
    title: 'Um oceano no meio',
    picture: { name: 'travessia', alt: 'Um navio navega em um painel de azulejos. À esquerda, o azulejo se quebra e o mar vira xilogravura.' },
    text: [
      'Ninguém sabe o dia em que ele partiu. Os relatos falam do começo da década de 1730.',
      'A primeira prova de Valério no Brasil é de 29 de março de 1735. Ele é o padrinho de Alexandre, filho de Maria, uma mulher escravizada. O livro ficou esquecido em Teresina até 2021.',
    ],
    quote: { text: 'Padrinhos Valério Coelho e Antônia Vieira solteira', source: 'Livro de batismos de Oeiras, 1735' },
    links: [{ to: '/registros/3', label: 'Ler o registro de 1735' }],
  },
  {
    id: 'sertao',
    year: '1745',
    title: 'Domiciana e o sertão do Canindé',
    picture: { name: 'sertao', alt: 'Xilogravura do sertão: carnaúbas, casa de fazenda, um vaqueiro e o gado.' },
    text: [
      'Domiciana Vieira de Carvalho nasceu ali mesmo, na ribeira do Canindé. Foi batizada em 1728, na fazenda da Volta.',
      'Eles se casaram por volta de 1745. Ele tinha pouco mais de 30 anos; ela, entre 15 e 17. Ninguém achou o registro do casamento. As idades dos filhos contam a história.',
    ],
    links: [
      { to: '/pessoa/2', label: 'Conhecer Domiciana' },
      { to: '/registros/2', label: 'Ler o batismo dela' },
    ],
  },
  {
    id: 'fazenda',
    year: '1763',
    title: 'Dezesseis filhos na fazenda do Paulista',
    picture: null,
    text: [
      'Foram oito homens e oito mulheres. Quinze deixaram descendentes, e daí vem a família de hoje. A fazenda do Paulista deu origem à cidade de Paulistana.',
      'As fazendas de gado cresceram com o trabalho de pessoas escravizadas. Os livros da igreja guardam o nome de algumas: Maria Rodrigues e Anna, vindas de Angola, Theodozia, e os filhos Euzebio, Maximiniano e Florêncio. Elas também fazem parte desta história.',
    ],
    links: [
      { to: '/arvore/1', label: 'Ver os filhos na árvore' },
      { to: '/registros', label: 'Ler os batismos' },
    ],
  },
  {
    id: 'hoje',
    year: 'Hoje',
    title: 'A família se reencontra',
    picture: { name: 'encontro', alt: 'Xilogravura de uma família grande em volta de uma árvore, com crianças nos galhos e um sanfoneiro.' },
    text: [
      'Em 2013, os descendentes festejam em Paulistana os 300 anos de Valério. Em 2021 nasce a ADVC, a associação que cuida desta memória.',
      'Em 2022, Ivonete Paixão acha no Maranhão um processo de 1793. Ele prova quem eram os pais de Domiciana. A história continua aberta, e a próxima descoberta pode ser sua.',
    ],
    links: [
      { to: '/buscar', label: 'Achar minha família' },
      { to: '/associacao', label: 'Conhecer a ADVC' },
    ],
  },
];
