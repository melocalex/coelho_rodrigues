import { useState } from 'react';
import { useTexts } from '../../app/texts';
import { BANK, PIX_KEY } from './association';

export function Donate() {
  const { fields } = useTexts('associacao');
  const [message, setMessage] = useState('');
  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(`${what}: copiado.`);
    } catch {
      setMessage('Não consegui copiar. Segure o dedo sobre o número e copie.');
    }
  };
  return (
    <section className="donate" id="doar">
      <div>
        <h2>Doações e pagamentos</h2>
        <p>{fields.doacao}</p>
        <button type="button" className="button" onClick={() => void copy(PIX_KEY, 'Chave PIX')}>
          Copiar chave PIX
        </button>
        <p className="hint">A chave é o CNPJ da associação. Antes de pagar, confira se o banco mostra “Associação V Coelho”.</p>
        <output>{message}</output>
      </div>
      <dl>
        {BANK.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
            <button type="button" className="linklike" aria-label={`Copiar ${label}`} onClick={() => void copy(value, label)}>
              Copiar
            </button>
          </div>
        ))}
      </dl>
    </section>
  );
}
