import { useState } from 'react';
import { Link } from 'react-router';
import type { FamilyMap } from '../../../shared/contracts';
import { Choice } from '../contribute/fields';
import { LAND, STATES } from './map-shapes';

type Point = FamilyMap['points'][number];

/** Quadros do mapa em graus: esquerda, topo, largura e altura. O norte é negativo, como no SVG. */
const VIEWS = {
  tudo: { name: 'Brasil e Portugal', box: [-76, -47, 80, 82] },
  sertao: { name: 'Piauí e vizinhos', box: [-47, 1.5, 13, 13] },
  brasil: { name: 'Brasil', box: [-75, -6, 42, 42] },
  portugal: { name: 'Portugal', box: [-13, -43, 8, 8] },
} as const;
type View = keyof typeof VIEWS;
const NAMES: Record<View, string> = { tudo: VIEWS.tudo.name, sertao: VIEWS.sertao.name, brasil: VIEWS.brasil.name, portugal: VIEWS.portugal.name };

const LABELS = 6;
const short = (name: string): string => name.split(', ')[0] ?? name;
const people = (count: number): string => (count === 1 ? '1 pessoa' : `${count} pessoas`);

export function FamilyMapView({ map }: { map: FamilyMap }) {
  const [view, setView] = useState<View>('tudo');
  const { box } = VIEWS[view];
  const [left, top, width, height] = box;
  const byKey = new Map(map.points.map((point) => [point.key, point]));
  const inside = map.points.filter(({ lat, lon }) => lon > left && lon < left + width && -lat > top && -lat < top + height);
  const most = Math.max(1, ...map.points.map((point) => point.people));
  const radius = (point: Point): number => width * (0.011 + 0.017 * Math.sqrt(point.people / most));
  const routes = map.routes.flatMap((route) => {
    const from = byKey.get(route.from);
    const to = byKey.get(route.to);
    return from && to ? [{ ...route, from, to }] : [];
  });
  return (
    <section className="family-map">
      <Choice legend="Parte do mapa" options={NAMES} value={view} onChange={setView} />
      {/* O mapa tem links dentro: `img` os esconderia do leitor de tela. */}
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role */}
      <svg viewBox={box.join(' ')} role="group" aria-label={`Mapa da família: ${VIEWS[view].name}`}>
        <path className="land" d={LAND} />
        <path className="states" d={STATES} strokeWidth={width * 0.0015} />
        {routes.map(({ from, to }) => (
          <path key={`${from.key}>${to.key}`} className="route" strokeWidth={width * 0.004} d={curve(from, to)} />
        ))}
        {inside.map((point) => (
          <Link key={point.key} to={`/buscar?campo=lugar&q=${encodeURIComponent(point.name)}`} aria-label={`${point.name}: ${people(point.people)}`}>
            {/* O círculo maior não se vê. Ele dá espaço para o dedo. */}
            <circle cx={point.lon} cy={-point.lat} r={width * 0.055} fill="transparent" />
            <circle className="spot" cx={point.lon} cy={-point.lat} r={radius(point)} strokeWidth={width * 0.004} />
          </Link>
        ))}
        {labels(inside, width).map((point) => (
          <text key={point.key} aria-hidden="true" x={point.lon} y={-point.lat - radius(point) - width * 0.012} fontSize={width * 0.04} strokeWidth={width * 0.01}>
            {short(point.name)}
          </text>
        ))}
      </svg>
      <p className="hint">Quanto maior o círculo, mais gente nasceu ou faleceu ali. Toque nele para ver quem.</p>
      {routes.length > 0 && (
        <>
          <h3>Os caminhos da família</h3>
          <ul className="routes">
            {routes.slice(0, LABELS).map(({ from, to, people: count }) => (
              <li key={`${from.key}>${to.key}`}>
                <span>
                  De <strong>{short(from.name)}</strong> para <strong>{short(to.name)}</strong>
                </span>
                <small>{people(count)}</small>
              </li>
            ))}
          </ul>
          <p className="hint">Cada linha liga o lugar onde alguém nasceu ao lugar onde faleceu, ou onde nasceram os filhos.</p>
        </>
      )}
      {map.missing > 0 && <p className="hint">Alguns lugares não dizem o município. Eles estão na lista, mas não no mapa.</p>}
    </section>
  );
}

function curve(from: Point, to: Point): string {
  const [x1, y1, x2, y2] = [from.lon, -from.lat, to.lon, -to.lat];
  return `M${x1} ${y1}Q${(x1 + x2) / 2 - (y2 - y1) * 0.15} ${(y1 + y2) / 2 + (x2 - x1) * 0.15} ${x2} ${y2}`;
}

/** Só os maiores ganham nome, e nenhum nome fica em cima do outro. Os pontos já chegam do maior para o menor. */
function labels(points: Point[], width: number): Point[] {
  const chosen: Point[] = [];
  for (const point of points)
    if (chosen.length < LABELS && chosen.every((other) => Math.abs(other.lat - point.lat) > width * 0.06 || Math.abs(other.lon - point.lon) > width * 0.25)) chosen.push(point);
  return chosen;
}
