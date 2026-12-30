import { Link } from 'react-router';
import { paragraphs } from '../../../shared/texts';
import { useTexts } from '../../app/texts';
import { Picture } from '../../ui/picture';
import { Restored } from '../../ui/restored';
import { CHAPTERS } from '../history/chapters';

/** A história de Valério na capa: quem ele foi e a porta para cada capítulo. */
export function Patriarch() {
  const texts = useTexts('capa').fields;
  const chapters = useTexts('historia').items;
  return (
    <section className="patriarch">
      <div className="page">
        <div className="intro">
          <Restored name="valerio" size={[1008, 1491]} alt="Retrato desenhado de Valério Coelho Rodrigues, de barba longa e paletó claro." />
          <div>
            <h2>{texts.valerioTitulo}</h2>
            {paragraphs(texts.valerioTexto).map((text) => (
              <p key={text}>{text}</p>
            ))}
            <p className="actions">
              <Link className="button sun" to="/historia">
                Ler a história
              </Link>
              <Link className="button ghost" to="/pessoa/1">
                Página de Valério
              </Link>
            </p>
          </div>
        </div>
        <ul className="scenes">
          {CHAPTERS.map(
            (chapter, i) =>
              chapter.picture && (
                <li key={chapter.id}>
                  <Link to={`/historia#${chapter.id}`}>
                    <Picture name={chapter.picture.name} alt="" />
                    <b>{chapters[i]?.ano}</b>
                    <strong>{chapters[i]?.titulo}</strong>
                  </Link>
                </li>
              ),
          )}
        </ul>
        <p className="credit">Retrato: desenho assinado, do site da ADVC. Bandeiras e cenas: feitas com IA, à maneira do azulejo português e da xilogravura de cordel.</p>
      </div>
    </section>
  );
}
