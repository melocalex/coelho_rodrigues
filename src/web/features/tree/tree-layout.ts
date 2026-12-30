import type { PersonSummary } from '../../../shared/contracts';

export interface TreeNode {
  person: PersonSummary;
  children: TreeNode[];
}
export interface Placed {
  key: string;
  person: PersonSummary;
  x: number;
  y: number;
  depth: number;
  /** Centro da pessoa de onde sai o galho. */
  from: { x: number; y: number } | null;
}
export type Direction = 'baixo' | 'cima' | 'lado';

export const CARD = { width: 140, height: 56 };
const GAP = 8;
/** Com muitos irmãos, eles se alternam em duas alturas. Assim a árvore ocupa metade da largura. */
const STAGGER_FROM = 5;

/**
 * Dá um lugar a cada pessoa. O eixo “transversal” separa irmãos e o eixo “da geração” separa pais e filhos.
 * No celular a árvore cresce para o lado; no computador, para baixo ou para cima.
 */
export function layout(root: TreeNode, direction: Direction): { nodes: Placed[]; width: number; height: number } {
  const sideways = direction === 'lado';
  const slot = (sideways ? CARD.height : CARD.width) + GAP;
  const generation = sideways ? CARD.width + 48 : CARD.height * 2 + 130;
  const placed: (Omit<Placed, 'x' | 'y' | 'from'> & { cross: number; along: number; parent: number | null })[] = [];
  let cursor = 0;

  const visit = (node: TreeNode, depth: number, parent: number | null, path: string, row: number, space: number): number => {
    const index = placed.length;
    const key = `${path}/${node.person.id}`;
    placed.push({ key, person: node.person, depth, cross: 0, along: depth * generation + row * (CARD.height + 14), parent });
    const start = cursor;
    let cross: number;
    if (node.children.length === 0) {
      cross = cursor + space / 2;
    } else {
      const stagger = !sideways && node.children.length >= STAGGER_FROM;
      const childSpace = stagger ? slot / 2 : slot;
      if (stagger) cursor += slot / 4;
      const centers = node.children.map((child, i) => visit(child, depth + 1, index, key, stagger ? i % 2 : 0, childSpace));
      if (stagger) cursor += slot / 4;
      cross = ((centers[0] ?? 0) + (centers.at(-1) ?? 0)) / 2;
    }
    cursor = Math.max(cursor, start + space);
    placed[index]!.cross = cross;
    return cross;
  };
  visit(root, 0, null, '', 0, slot);

  const depth = Math.max(...placed.map((node) => node.along));
  const breadth = Math.max(cursor, slot);
  const point = (node: { cross: number; along: number }) => {
    if (sideways) return { x: node.along + CARD.width / 2, y: node.cross };
    return { x: node.cross, y: (direction === 'cima' ? depth - node.along : node.along) + CARD.height / 2 };
  };
  return {
    nodes: placed.map(({ key, person, depth: level, parent, ...at }) => ({ key, person, depth: level, ...point(at), from: parent === null ? null : point(placed[parent]!) })),
    width: sideways ? depth + CARD.width + 24 : breadth,
    height: sideways ? breadth : depth + CARD.height + 24,
  };
}

/** Galho curvo entre as bordas de dois cartões. */
export function branch(from: { x: number; y: number }, to: { x: number; y: number }, direction: Direction): string {
  if (direction === 'lado') {
    const [x1, x2] = [from.x + CARD.width / 2, to.x - CARD.width / 2];
    const middle = (x1 + x2) / 2;
    return `M${x1} ${from.y}C${middle} ${from.y} ${middle} ${to.y} ${x2} ${to.y}`;
  }
  const side = direction === 'cima' ? -1 : 1;
  const [y1, y2] = [from.y + (side * CARD.height) / 2, to.y - (side * CARD.height) / 2];
  const middle = y1 + side * 78;
  return `M${from.x} ${y1}C${from.x} ${y1 + side * 62} ${to.x} ${y1 + side * 22} ${to.x} ${middle}L${to.x} ${y2}`;
}
