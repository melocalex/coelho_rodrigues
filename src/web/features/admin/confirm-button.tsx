import { useState } from 'react';

/** Ação sem volta: o primeiro toque só mostra a pergunta. */
export function ConfirmButton({ label, confirm, onConfirm }: { label: string; confirm: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button type="button" className="linklike" onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  return (
    <>
      <button
        type="button"
        className="linklike danger"
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {confirm}
      </button>
      <button type="button" className="linklike" onClick={() => setAsking(false)}>
        Cancelar
      </button>
    </>
  );
}
