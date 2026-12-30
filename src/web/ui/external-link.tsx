import type { ReactNode } from 'react';

/** Outro site ou arquivo: abre em aba nova e avisa quem usa leitor de tela. */
export function ExternalLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <a href={href} className={className} target="_blank" rel="noreferrer">
      {children}
      <span className="sr-only"> (abre em aba nova)</span>
    </a>
  );
}
