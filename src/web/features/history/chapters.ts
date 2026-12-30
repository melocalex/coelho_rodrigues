import type { ComponentProps } from 'react';
import type { Picture } from '../../ui/picture';

interface Chapter {
  id: string;
  picture: Pick<ComponentProps<typeof Picture>, 'name' | 'alt'> | null;
  links: { to: string; label: string }[];
}

/** Imagem e caminhos de cada capítulo. O texto vem de `shared/texts.ts`, na mesma ordem. */
export const CHAPTERS: Chapter[] = [
  {
    id: 'portugal',
    picture: { name: 'paco', alt: 'Painel de azulejos: uma mulher leva um recém-nascido à igreja do mosteiro, entre vinhas.' },
    links: [
      { to: '/registros/1', label: 'Ler o batismo' },
      { to: '/pessoa/1', label: 'Ver a página de Valério' },
    ],
  },
  {
    id: 'travessia',
    picture: { name: 'travessia', alt: 'Um navio navega em um painel de azulejos. À esquerda, o azulejo se quebra e o mar vira xilogravura.' },
    links: [{ to: '/registros/3', label: 'Ler o registro de 1735' }],
  },
  {
    id: 'sertao',
    picture: { name: 'sertao', alt: 'Xilogravura do sertão: carnaúbas, casa de fazenda, um vaqueiro e o gado.' },
    links: [
      { to: '/pessoa/2', label: 'Conhecer Domiciana' },
      { to: '/registros/2', label: 'Ler o batismo dela' },
    ],
  },
  {
    id: 'fazenda',
    picture: null,
    links: [
      { to: '/arvore/1', label: 'Ver os filhos na árvore' },
      { to: '/registros', label: 'Ler os batismos' },
    ],
  },
  {
    id: 'hoje',
    picture: { name: 'encontro', alt: 'Xilogravura de uma família grande em volta de uma árvore, com crianças nos galhos e um sanfoneiro.' },
    links: [
      { to: '/buscar', label: 'Achar minha família' },
      { to: '/associacao', label: 'Conhecer a ADVC' },
    ],
  },
];
