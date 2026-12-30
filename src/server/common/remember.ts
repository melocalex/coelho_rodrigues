const KEEP_MS = 5 * 60_000;

/** Guarda o resultado por cinco minutos. Serve para conta pesada sobre dados que mudam raramente. */
export function remember<T>(load: () => Promise<T>): () => Promise<T> {
  let kept: { at: number; value: Promise<T> } | null = null;
  return () => {
    if (kept && Date.now() - kept.at < KEEP_MS) return kept.value;
    const value = load();
    kept = { at: Date.now(), value };
    // Uma falha não pode ficar guardada por cinco minutos.
    value.catch(() => (kept = null));
    return value;
  };
}
