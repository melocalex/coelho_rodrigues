import { Link } from 'react-router';
import { paragraphs } from '../../../shared/texts';
import { useTexts } from '../../app/texts';
import { ExternalLink } from '../../ui/external-link';
import { Picture } from '../../ui/picture';
import { Restored } from '../../ui/restored';
import { useTitle } from '../../ui/use-title';
import { CHAPTERS } from './chapters';

export function HistoryPage() {
  useTitle('A história de Valério');
  const { fields, items } = useTexts('historia');
  const chapters = CHAPTERS.flatMap((chapter, i) => (items[i] ? [{ ...chapter, ...items[i] }] : []));
  return (
    <article className="saga">
      <header>
        <Restored name="valerio" size={[1008, 1491]} alt="Retrato desenhado de Valério Coelho Rodrigues, de barba longa e paletó claro." />
        <div>
          <h1>Valério Coelho Rodrigues</h1>
          {paragraphs(fields.abertura).map((text) => (
            <p key={text}>{text}</p>
          ))}
          <nav aria-label="Capítulos">
            {chapters.map((chapter) => (
              <a key={chapter.id} href={`#${chapter.id}`}>
                {chapter.ano}
              </a>
            ))}
          </nav>
        </div>
      </header>
      {chapters.map((chapter) => (
        <section key={chapter.id} id={chapter.id} className={chapter.picture ? 'chapter' : 'chapter plain'}>
          {chapter.picture && <Picture {...chapter.picture} />}
          <div className="telling">
            <p className="year">{chapter.ano}</p>
            <h2>{chapter.titulo}</h2>
            {paragraphs(chapter.texto).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {chapter.citacao && (
              <figure>
                <blockquote>{chapter.citacao}</blockquote>
                {chapter.fonte && <figcaption>{chapter.fonte}</figcaption>}
              </figure>
            )}
            <p className="actions">
              {chapter.links.map((link) => (
                <Link key={link.to} to={link.to}>
                  {link.label}
                </Link>
              ))}
            </p>
          </div>
        </section>
      ))}
      <footer className="page narrow">
        <p className="actions">
          <Link className="button" to="/livro">
            Ler o livro completo
          </Link>
        </p>
        <p className="hint">
          Texto baseado nas pesquisas do Grupo de Genealogia Valério Coelho Rodrigues, no <ExternalLink href="https://www.coelhorodrigues.ong.br/">site da ADVC</ExternalLink>. O retrato é um desenho assinado e vem do mesmo site. As cenas foram feitas com inteligência artificial. Portugal aparece em azulejo, na linha de Jorge Colaço. O Piauí aparece em xilogravura de cordel. Na travessia, um vira o outro.
        </p>
      </footer>
    </article>
  );
}
