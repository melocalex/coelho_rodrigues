import type { PedigreeNode } from '../../../shared/contracts';
import { PersonLink } from '../../ui/person';

const NAMES = ['Pais', 'Avós', 'Bisavós', 'Trisavós', 'Tetravós'];

interface Entry {
  node: PedigreeNode;
  label: string;
}

const parentsOf = ({ node }: Entry): Entry[] => {
  const child = node.person.name.split(' ')[0];
  return [
    ...(node.father ? [{ node: node.father, label: `Pai de ${child}` }] : []),
    ...(node.mother ? [{ node: node.mother, label: `Mãe de ${child}` }] : []),
  ];
};

/** Uma coluna por geração. No celular, cada coluna ocupa a tela e a pessoa desliza para o lado. */
export function Pedigree({ tree }: { tree: PedigreeNode }) {
  const columns: Entry[][] = [];
  let level = parentsOf({ node: tree, label: '' });
  while (level.length > 0) {
    columns.push(level);
    level = level.flatMap(parentsOf);
  }
  if (columns.length === 0) return <p className="notice">O acervo ainda não tem os pais desta pessoa.</p>;
  return (
    <>
      <p className="hint">Deslize para o lado para voltar no tempo.</p>
      {/* A região rola para o lado; o foco permite rolar também pelo teclado. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <section className="pedigree" aria-label="Ancestrais por geração" tabIndex={0}>
        {columns.map((people, i) => (
          <div key={NAMES[i]}>
            <h2>
              {NAMES[i]} <small>{people.length} de {2 ** (i + 1)}</small>
            </h2>
            <ul className="people">
              {people.map(({ node, label }) => (
                <li key={label + node.person.id}>
                  <PersonLink person={node.person} label={label} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </>
  );
}
