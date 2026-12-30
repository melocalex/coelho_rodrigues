interface Props {
  name: 'bandeiras' | 'paco' | 'travessia' | 'sertao' | 'encontro';
  alt: string;
  /** A imagem do topo carrega na hora; as outras, quando chegam perto da tela. */
  eager?: boolean;
}

export function Picture({ name, alt, eager = false }: Props) {
  return (
    <img
      className="picture"
      src={`/imagens/${name}-1600.jpg`}
      srcSet={`/imagens/${name}-800.jpg 800w, /imagens/${name}-1600.jpg 1600w`}
      sizes="(min-width: 860px) 60vw, 100vw"
      width="1600"
      height="900"
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
    />
  );
}
