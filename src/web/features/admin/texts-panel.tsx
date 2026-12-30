import { Link } from 'react-router';
import { SECTION_IDS, sectionOf } from '../../../shared/texts';

export function TextsPanel() {
  return (
    <section>
      <h2>Textos do site</h2>
      <ul className="menu">
        {SECTION_IDS.map((id) => {
          const { title, page, item } = sectionOf(id);
          return (
            <li key={id}>
              <Link to={`/admin/textos/${id}`}>
                <strong>{title}</strong>
                <small>
                  {item ? 'Textos e lista' : 'Textos'} da página {page}
                </small>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="hint">PIX e conta da associação não mudam por aqui. Assim, quem tiver a chave não consegue desviar uma doação.</p>
    </section>
  );
}
