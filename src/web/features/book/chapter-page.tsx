import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { BOOK_ANCHORS, BOOK_SOURCE, blocksOf, readingMinutes, type Block } from '../../../shared/book';
import type { Texts } from '../../../shared/texts';
import { api } from '../../app/api';
import { setChapter } from '../../app/stored';
import { ExternalLink } from '../../ui/external-link';
import { Icon } from '../../ui/icon';
import { PrintButton } from '../../ui/print-button';
import { Loaded } from '../../ui/states';
import { useTitle } from '../../ui/use-title';
import { DocumentPhoto } from '../records/document-photo';

export function ChapterPage() {
  const number = Number(useParams().number);
  const query = useQuery({ queryKey: ['book', 'full'], queryFn: api.book });
  return <Loaded query={query}>{({ items }) => <Chapter key={number} items={items} number={number} />}</Loaded>;
}

function Chapter({ items, number }: { items: Texts['livro']['items']; number: number }) {
  const chapter = items[number - 1];
  useTitle(chapter?.titulo ?? 'Capítulo não encontrado');
  useEffect(() => {
    if (chapter) setChapter(number);
  }, [chapter, number]);
  if (!chapter)
    return (
      <div className="page narrow">
        <h1>Este capítulo não existe</h1>
        <Link to="/livro">Ver todos os capítulos</Link>
      </div>
    );
  const blocks = blocksOf(chapter.texto);
  const headings = blocks.flatMap((block, i) => (block.kind === 'titulo' ? [{ id: `parte-${i}`, text: block.text }] : []));
  const minutes = readingMinutes(chapter.texto);
  const message = `${chapter.titulo}: ${window.location.origin}/livro/${number}`;
  return (
    <article className="page narrow book">
      <p className="hint">
        <Link to="/livro">Livro da genealogia</Link> · Capítulo {number} de {items.length}
        {minutes > 0 && ` · ${minutes} min de leitura`}
      </p>
      <h1>{chapter.titulo}</h1>
      <p className="lead">{chapter.resumo}</p>
      <ul className="toolbar">
        <li>
          <ExternalLink href={`https://wa.me/?text=${encodeURIComponent(message)}`}>
            <Icon name="share" /> Mandar no WhatsApp
          </ExternalLink>
        </li>
        <li>
          <PrintButton />
        </li>
      </ul>
      {headings.length > 1 && (
        <nav aria-label="Neste capítulo">
          <h2>Neste capítulo</h2>
          <ul className="plain">
            {headings.map(({ id, text }) => (
              <li key={id}>
                <a href={`#${id}`}>{text}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {blocks.map((block, i) => (
        // O texto não muda com a página aberta: a posição identifica o bloco.
        // oxlint-disable-next-line react/no-array-index-key
        <BlockView key={i} id={`parte-${i}`} block={block} />
      ))}
      {blocks.length === 0 && (
        <p className="notice">
          O texto completo ainda não veio para este site. <ExternalLink href={`${BOOK_SOURCE}#${BOOK_ANCHORS[number - 1] ?? ''}`}>Ler no site da ADVC</ExternalLink>
        </p>
      )}
      <nav className="turn" aria-label="Outros capítulos">
        {number > 1 && <Link to={`/livro/${number - 1}`}>Anterior: {items[number - 2]?.titulo}</Link>}
        {number < items.length && <Link to={`/livro/${number + 1}`}>Próximo: {items[number]?.titulo}</Link>}
      </nav>
    </article>
  );
}

function BlockView({ id, block }: { id: string; block: Block }) {
  if (block.kind === 'titulo') return <h2 id={id}>{block.text}</h2>;
  if (block.kind === 'registro')
    return (
      <figure>
        <DocumentPhoto recordId={block.id} title="documento citado no texto" />
        <figcaption>
          <Link to={`/registros/${block.id}`}>Ler o registro</Link>
        </figcaption>
      </figure>
    );
  if (block.kind === 'citacao') return <blockquote>{block.text}</blockquote>;
  if (block.kind !== 'lista') return <p>{block.text}</p>;
  return (
    <ul className={block.items.length > 8 && block.items.every((item) => item.length < 70) ? 'plain short' : 'plain'}>
      {block.items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
