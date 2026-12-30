import type { LibraryFile } from '../../../shared/contracts';

export const sizeText = (bytes: number): string =>
  bytes >= 1_000_000 ? `${(bytes / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB` : `${Math.ceil(bytes / 1000)} KB`;

export const fileMeta = (file: LibraryFile): string => `${file.type.toUpperCase()}, ${sizeText(file.size)}`;
