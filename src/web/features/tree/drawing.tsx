import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type PointerEvent } from 'react';
import { Link } from 'react-router';
import type { PersonSummary } from '../../../shared/contracts';
import { branch, CARD, layout, type Direction, type TreeNode } from './tree-layout';

const phone = window.matchMedia('(max-width: 859px)');
const watchPhone = (listener: () => void) => {
  phone.addEventListener('change', listener);
  return () => phone.removeEventListener('change', listener);
};

const ZOOMS = [0.4, 0.55, 0.7, 0.85, 1, 1.2, 1.45];
const NORMAL = 4;

/** Com o mouse, arrastar o fundo move a árvore. No toque, a rolagem do próprio aparelho já faz isso. */
function drag(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType === 'mouse' && event.buttons === 1) event.currentTarget.scrollBy(-event.movementX, -event.movementY);
}

interface Props {
  root: TreeNode;
  up?: boolean;
  /** Quem está com os filhos à mostra. Ausente quando a árvore não abre nem fecha. */
  open?: ReadonlySet<number>;
  onToggle?: (person: PersonSummary) => void;
}

export function Drawing({ root, up = false, open, onToggle }: Props) {
  const onPhone = useSyncExternalStore(watchPhone, () => phone.matches);
  const direction: Direction = onPhone ? 'lado' : up ? 'cima' : 'baixo';
  const { nodes, width, height } = layout(root, direction);
  const frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(NORMAL);
  const scale = ZOOMS[zoom] ?? 1;
  const rootAt = nodes[0]!;

  // Começa com a pessoa principal à vista. Abrir um galho depois não move a tela.
  const center = useEffectEvent((toward: Direction, size: number) => {
    const box = frame.current;
    if (!box) return;
    box.scrollLeft = toward === 'lado' ? 0 : rootAt.x * size - box.clientWidth / 2;
    box.scrollTop = toward === 'baixo' ? 0 : rootAt.y * size - box.clientHeight / 2;
  });
  const ready = nodes.length > 1;
  useEffect(() => {
    if (ready) center(direction, scale);
  }, [ready, direction, scale]);

  const fit = () => {
    const box = frame.current;
    if (!box) return;
    const best = ZOOMS.findLastIndex((value) => width * value <= box.clientWidth && height * value <= box.clientHeight && value <= 1);
    setZoom(Math.max(0, best));
  };
  return (
    <div className="drawing">
      <div className="zoom">
        <button type="button" aria-label="Diminuir" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}>
          −
        </button>
        <button type="button" onClick={fit}>
          Ver tudo
        </button>
        <button type="button" aria-label="Aumentar" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)}>
          +
        </button>
      </div>
      <div className="canvas" ref={frame} onPointerMove={drag}>
        <div style={{ width: width * scale, height: height * scale, margin: '0 auto' }}>
          <div className="plane" style={{ width, height, transform: `scale(${scale})` }}>
            <svg width={width} height={height} aria-hidden="true">
              {nodes.map((node) => node.from && <path key={node.key} d={branch(node.from, node, direction)} strokeWidth={Math.max(2, 9 - node.depth * 2)} />)}
            </svg>
            <ul>
              {nodes.map(({ key, person, x, y, depth }) => (
                <li key={key} className={`card ${person.sex === 'F' ? 'f' : 'm'} ${depth === 0 ? 'root' : ''} ${direction}`} style={{ left: x - CARD.width / 2, top: y - CARD.height / 2, width: CARD.width, height: CARD.height }}>
                  <Link to={`/pessoa/${person.id}`} draggable={false}>
                    <strong>{person.name}</strong>
                    <small>{person.living ? 'dados protegidos' : person.lifespan?.replace(/^(n|f)[a-z]+ (em )?/, '$1. ')}</small>
                  </Link>
                  {onToggle && person.childCount > 0 && (
                    <button type="button" aria-expanded={open?.has(person.id)} aria-label={`${open?.has(person.id) ? 'Fechar' : 'Abrir'} os filhos de ${person.name}`} onClick={() => onToggle(person)}>
                      <span aria-hidden="true">{open?.has(person.id) ? '−' : person.childCount}</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
