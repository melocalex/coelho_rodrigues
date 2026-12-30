import { Link } from 'react-router';
import { Picture } from '../../ui/picture';
import { Restored } from '../../ui/restored';
import { CHAPTERS } from '../history/chapters';

/** A história de Valério na capa: quem ele foi e a porta para cada capítulo. */
export function Patriarch() {
  return (
    <section className="patriarch">
      <div className="page">
        <div className="intro">
          <Restored name="valerio" alt="Retrato desenhado de Valério Coelho Rodrigues, de barba longa e paletó claro." />
          <div>
            <h2>Tudo começa com Valério</h2>
            <p>Ele nasceu em 1713, em Paço de Sousa, no norte de Portugal. Em 1735 já estava no Piauí. Com Domiciana Vieira de Carvalho, teve 16 filhos.</p>
            <p>Mais de 73 mil pessoas estão hoje na árvore deles. Talvez você seja uma.</p>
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
            (chapter) =>
              chapter.picture && (
                <li key={chapter.id}>
                  <Link to={`/historia#${chapter.id}`}>
                    <Picture name={chapter.picture.name} alt="" />
                    <b>{chapter.year}</b>
                    <strong>{chapter.title}</strong>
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
