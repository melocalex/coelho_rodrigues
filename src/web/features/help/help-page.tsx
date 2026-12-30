import { Link } from 'react-router';
import { useTitle } from '../../ui/use-title';

const QUESTIONS = [
  { question: 'Como acho um parente?', answer: 'Digite um nome e um sobrenome na busca. Acentos não fazem diferença. O número antigo da pessoa também funciona.', to: '/buscar', action: 'Ir para a busca' },
  { question: 'Não achei minha família. E agora?', answer: 'Procure um avô ou bisavô. Se ele estiver no acervo, inclua sua família a partir dele.', to: '/participar/familia', action: 'Incluir minha família' },
  { question: 'Como descubro meu parentesco com alguém?', answer: 'Abra sua página e toque em Sou eu. Depois abra a página de qualquer pessoa. O parentesco aparece no alto.', to: '/parentesco', action: 'Comparar duas pessoas' },
  { question: 'Achei um erro. Como corrijo?', answer: 'Abra a página da pessoa e toque em Corrigir. Um voluntário confere antes de mudar.', to: '/buscar', action: 'Achar a pessoa' },
  { question: 'Por que algumas pessoas não mostram datas?', answer: 'Elas estão vivas. O site mostra só o nome e a família de quem está vivo.', to: '/contato', action: 'Falar sobre meus dados' },
  { question: 'O que significa “Provável” ou “Incerto”?', answer: 'É a força da prova. Toque no fato para ver a fonte. Quando as fontes discordam, o site mostra todas.', to: '/pessoa/1', action: 'Ver um exemplo' },
];

export function HelpPage() {
  useTitle('Ajuda');
  return (
    <div className="page narrow">
      <h1>Ajuda</h1>
      {QUESTIONS.map((item) => (
        <details className="faq" key={item.question}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
          <Link to={item.to}>{item.action}</Link>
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
