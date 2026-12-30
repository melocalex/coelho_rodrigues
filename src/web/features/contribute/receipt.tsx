import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

export function Receipt({ protocol, title, next }: { protocol: string; title: string; next: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus();
  }, []);
  return (
    <section className="page narrow receipt">
      <h1 ref={heading} tabIndex={-1}>
        {title}
      </h1>
      <p>Anote o número do envio:</p>
      <p className="protocol">{protocol}</p>
      <p>{next}</p>
      <p className="hint">Esta é uma demonstração. O envio ficou só no banco de teste e a ADVC não o recebeu.</p>
      <Link className="button" to="/">
        Voltar ao início
      </Link>
    </section>
  );
}
