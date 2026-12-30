import { normalize } from '../../shared/text.js';
import { STATES } from './towns.js';

export interface Spot {
  key: string;
  /** Do município para cima: “Paulistana, Piauí, Brasil”. */
  name: string;
  lat: number;
  lon: number;
}

/** O IBGE só cobre o Brasil. Lugar de Portugal que aparecer no acervo entra aqui, à mão. */
const PORTUGAL = new Map<string, { lat: number; lon: number }>([['paco de sousa', { lat: 41.17, lon: -8.34 }]]);

const towns = new Map<string, { lat: number; lon: number }>(
  STATES.flatMap(({ name, towns: list }) =>
    list.split(';').map((item) => {
      const [town = '', lat, lon] = item.split(':');
      return [`${town}|${name}`, { lat: Number(lat), lon: Number(lon) }] as const;
    }),
  ),
);
const states = new Map(STATES.flatMap(({ name, short }) => [[name, name], [short, name]]));

/**
 * Acha o município escrito no lugar: “Fazenda X, Paulistana, Piauí, Brasil”.
 * Sem município conhecido, devolve `null`: um ponto no meio do estado diria algo que ninguém sabe.
 */
export function geocode(place: string): Spot | null {
  const parts = place.split(',').map((part) => part.trim());
  const plain = parts.map((part) => normalize(part));
  const at = plain.findLastIndex((part) => states.has(part));
  const inPortugal = plain.includes('portugal');
  const last = inPortugal ? plain.length : at;
  for (let i = last - 1; i >= 0; i -= 1) {
    const town = plain[i] ?? '';
    const key = inPortugal ? `${town}|portugal` : `${town}|${states.get(plain[at] ?? '')}`;
    const spot = inPortugal ? PORTUGAL.get(town) : towns.get(key);
    if (spot) return { key, name: parts.slice(i).join(', '), ...spot };
  }
  return null;
}
