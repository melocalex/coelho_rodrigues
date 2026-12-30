import { Link } from 'react-router';
import { ExternalLink } from '../../ui/external-link';
import { useTitle } from '../../ui/use-title';
import { DONORS, LINKS } from './association';
import { Donate } from './donate';
import { News } from './news';

export function AssociationPage() {
  useTitle('A associação');
  return (
    <div className="page">
      <h1>A associação</h1>
      <p className="lead">
        A Associação dos Descendentes de Valério Coelho (ADVC) fica em Paulistana, no Piauí. Ela organiza os encontros, mantém a árvore e apoia livros sobre a família.
      </p>
      <p className="actions">
        <Link className="button" to="/participar/associar">
          Quero me associar
        </Link>
        <Link className="button quiet" to="/contato">
          Fale conosco
        </Link>
      </p>
      <Donate />
      <section>
        <h2>Doadores</h2>
        <p>Obrigado a quem ajuda a manter esta memória.</p>
        <ul className="chips">
          {DONORS.map((donor) => (
            <li key={donor.name}>
              <ExternalLink href={donor.href}>{donor.name}</ExternalLink>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Notícias</h2>
        <News />
      </section>
      <section>
        <h2>Links</h2>
        <ul className="news">
          {LINKS.map((item) => (
            <li key={item.href}>
              <ExternalLink href={item.href}>
                <strong>{item.name}</strong>
                <span>{item.text}</span>
              </ExternalLink>
            </li>
          ))}
        </ul>
      </section>
      <section className="sponsor">
        <h2>Nossos patrocinadores</h2>
        <p>Anuncie aqui a sua empresa e torne-se também um colaborador deste site.</p>
        <Link className="button quiet" to="/contato?assunto=patrocinio">
          Quero patrocinar
        </Link>
      </section>
    </div>
  );
}
