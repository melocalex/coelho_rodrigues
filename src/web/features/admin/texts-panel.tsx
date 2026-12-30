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
      <p className="hint">O quadro de doações, com PIX e conta, não muda por aqui. É uma proteção contra desvio.</p>
    </section>
  );
}
