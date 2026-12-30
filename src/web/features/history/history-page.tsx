import { Link } from 'react-router';
import { useTitle } from '../../ui/use-title';

const EVENTS: { year: string; title: string; text: string; to?: string }[] = [
  { year: '1713', title: 'Nasce Valério', text: 'No lugar do Assento, em Paço de Sousa, a 30 km do Porto. O mosteiro da vila é do século X.', to: '/registros/1' },
  { year: '1728', title: 'Domiciana é batizada', text: 'Na fazenda da Volta, na ribeira do rio Canindé, em Oeiras.', to: '/registros/2' },
  { year: '1735', title: 'Primeira prova de Valério no Piauí', text: 'Ele é padrinho de Alexandre, filho de Maria, mulher escravizada.', to: '/registros/3' },
  { year: 'Cerca de 1745', title: 'Casamento e fazenda de gado', text: 'Ninguém achou o registro. A data vem das idades dos filhos e de testemunhas.', to: '/pessoa/2' },
  { year: '1762', title: 'As terras', text: 'Um documento da capitania lista três fazendas dele: Terra Nova, Carnaíba e Tranqueira. Pessoas escravizadas trabalhavam nessas terras.', to: '/registros/6' },
  { year: '1781 a 1783', title: 'Morrem Domiciana e Valério', text: 'Ela em 1781. Para ele, as fontes dão 1782 e 1783.', to: '/pessoa/1' },
  { year: '2013', title: 'Trezentos anos', text: 'Centenas de descendentes se encontram em Paulistana.' },
  { year: '2021', title: 'Nasce a ADVC', text: 'A associação é fundada em 1º de janeiro. O site entra no ar em 1º de junho.' },
  { year: '2022', title: 'Os verdadeiros pais de Domiciana', text: 'Ivonete Paixão acha, em um processo de 1793, a prova de que Domiciana nasceu no Piauí.', to: '/pessoa/2' },
];

export function HistoryPage() {
  useTitle('História');
  return (
    <div className="page narrow">
      <h1>De Paço de Sousa a Paulistana</h1>
      <p className="lead">Três séculos em nove momentos. Cada um leva ao documento ou à pessoa.</p>
      <ol className="timeline">
        {EVENTS.map((event) => (
          <li key={event.title}>
            <b>{event.year}</b>
            <div>
              <h2>{event.title}</h2>
              <p>{event.text}</p>
              {event.to && <Link to={event.to}>{event.to.startsWith('/registros') ? 'Ler o registro' : 'Ver a pessoa'}</Link>}
            </div>
          </li>
        ))}
      </ol>
      <p className="hint">
        Fonte: textos do Grupo de Genealogia Valério Coelho Rodrigues, no <a href="https://www.coelhorodrigues.ong.br/">site da ADVC</a>.
      </p>
    </div>
  );
}
