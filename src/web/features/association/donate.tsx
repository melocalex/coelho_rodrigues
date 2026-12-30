import { useState } from 'react';
import { BANK, PIX_KEY } from './association';

export function Donate() {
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
        <p>Mensalidades e doações mantêm o site, os encontros e as pesquisas.</p>
        <div className="pix">
          <img src="/imagens/pix.svg" width="180" height="180" alt="QR code do PIX da Associação V Coelho" />
          <div>
            <p>Aponte a câmera do aplicativo do banco. Você escolhe o valor.</p>
            <button type="button" className="button" onClick={() => void copy(PIX_KEY, 'Chave PIX')}>
              Copiar chave PIX
            </button>
          </div>
        </div>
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
