import { useTexts } from '../../app/texts';
import { ExternalLink } from '../../ui/external-link';

export function News({ limit }: { limit?: number }) {
  const { items } = useTexts('noticias');
  return (
    <ul className="news">
      {items.slice(0, limit).map((item) => (
        <li key={item.endereco}>
          <ExternalLink href={item.endereco}>
            <strong>{item.titulo}</strong>
            <span>{item.texto}</span>
            <small>{item.fonte}</small>
          </ExternalLink>
        </li>
      ))}
    </ul>
  );
}
