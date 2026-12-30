import { Link } from 'react-router';

interface Entry {
  titulo: string;
  resumo: string;
  minutes: number;
}

export function ChapterList({ chapters }: { chapters: Entry[] }) {
  return (
    <ol className="chapters">
      {chapters.map(({ titulo, resumo, minutes }, i) => (
        <li key={titulo}>
          <Link to={`/livro/${i + 1}`}>
            <b aria-hidden="true">{i + 1}</b>
            <span>
              <strong>{titulo}</strong>
              <span>{resumo}</span>
              {minutes > 0 && <small>{minutes} min de leitura</small>}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
