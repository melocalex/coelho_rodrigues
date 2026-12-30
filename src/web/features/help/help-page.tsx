import { Link } from 'react-router';
import { paragraphs } from '../../../shared/texts';
import { useTexts } from '../../app/texts';
import { useTitle } from '../../ui/use-title';

export function HelpPage() {
  useTitle('Ajuda');
  const { items } = useTexts('ajuda');
  return (
    <div className="page narrow">
      <h1>Ajuda</h1>
      {items.map((item) => (
        <details className="faq" key={item.pergunta}>
          <summary>{item.pergunta}</summary>
          {paragraphs(item.resposta).map((text) => (
            <p key={text}>{text}</p>
          ))}
          {item.pagina && <Link to={item.pagina}>{item.botao || 'Abrir a página'}</Link>}
        </details>
      ))}
      <p className="actions">
        <Link className="button quiet" to="/contato">
          Fazer outra pergunta
        </Link>
      </p>
    </div>
  );
}
