import { ExternalLink } from '../../ui/external-link';
import { NEWS } from './association';

export function News({ limit = NEWS.length }: { limit?: number }) {
  return (
    <ul className="news">
      {NEWS.slice(0, limit).map((item) => (
        <li key={item.href}>
          <ExternalLink href={item.href}>
            <strong>{item.title}</strong>
            <span>{item.text}</span>
            <small>{item.source}</small>
          </ExternalLink>
        </li>
      ))}
    </ul>
  );
}
