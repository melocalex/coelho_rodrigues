import { Link } from 'react-router';
import { ExternalLink } from '../../ui/external-link';
import { Picture } from '../../ui/picture';
import { Restored } from '../../ui/restored';
import { useTitle } from '../../ui/use-title';
import { CHAPTERS } from './chapters';

export function HistoryPage() {
  useTitle('A história de Valério');
  return (
    <article className="saga">
      <header>
        <Restored name="valerio" alt="Retrato desenhado de Valério Coelho Rodrigues, de barba longa e paletó claro." />
        <div>
          <h1>Valério Coelho Rodrigues</h1>
          <p>Ele saiu de uma aldeia portuguesa, atravessou o Atlântico e criou raízes no sertão do Piauí. Mais de 73 mil pessoas estão hoje na árvore dele.</p>
          <nav aria-label="Capítulos">
            {CHAPTERS.map((chapter) => (
              <a key={chapter.id} href={`#${chapter.id}`}>
                {chapter.year}
              </a>
            ))}
          </nav>
        </div>
      </header>
      {CHAPTERS.map((chapter) => (
        <section key={chapter.id} id={chapter.id} className={chapter.picture ? 'chapter' : 'chapter plain'}>
          {chapter.picture && <Picture {...chapter.picture} />}
          <div className="telling">
            <p className="year">{chapter.year}</p>
            <h2>{chapter.title}</h2>
            {chapter.text.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {chapter.quote && (
              <figure>
                <blockquote>{chapter.quote.text}</blockquote>
                <figcaption>{chapter.quote.source}</figcaption>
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
        <p className="hint">
          Texto baseado nas pesquisas do Grupo de Genealogia Valério Coelho Rodrigues, no <ExternalLink href="https://www.coelhorodrigues.ong.br/">site da ADVC</ExternalLink>. O retrato é um desenho assinado e vem do mesmo site. As cenas foram feitas com inteligência artificial. Portugal aparece em azulejo, na linha de Jorge Colaço. O Piauí aparece em xilogravura de cordel. Na travessia, um vira o outro.
        </p>
      </footer>
    </article>
  );
}
