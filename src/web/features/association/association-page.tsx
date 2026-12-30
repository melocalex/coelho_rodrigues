import { Link } from 'react-router';
import { paragraphs } from '../../../shared/texts';
import { useTexts } from '../../app/texts';
import { ExternalLink } from '../../ui/external-link';
import { useTitle } from '../../ui/use-title';
import { Donate } from './donate';
import { News } from './news';

export function AssociationPage() {
  useTitle('A associação');
  const { fields } = useTexts('associacao');
  const donors = useTexts('doadores').items;
  const links = useTexts('links').items;
  return (
    <div className="page">
      <h1>A associação</h1>
      {paragraphs(fields.apresentacao).map((text) => (
        <p className="lead" key={text}>
          {text}
        </p>
      ))}
      <ul className="plain">
        {paragraphs(fields.objetivos).map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
      <p className="hint">{fields.endereco}</p>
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
        <p>{fields.agradecimento}</p>
        <ul className="chips">
          {donors.map((donor) => (
            <li key={donor.nome}>{donor.endereco ? <ExternalLink href={donor.endereco}>{donor.nome}</ExternalLink> : <span>{donor.nome}</span>}</li>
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
          {links.map((item) => (
            <li key={item.endereco}>
              <ExternalLink href={item.endereco}>
                <strong>{item.nome}</strong>
                <span>{item.texto}</span>
              </ExternalLink>
            </li>
          ))}
        </ul>
      </section>
      <section className="sponsor">
        <h2>Nossos patrocinadores</h2>
        <p>{fields.patrocinio}</p>
        <Link className="button quiet" to="/contato?assunto=patrocinio">
          Quero patrocinar
        </Link>
      </section>
    </div>
  );
}
