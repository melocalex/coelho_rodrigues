/** A conta que a ADVC publica em coelhorodrigues.ong.br. Só muda aqui, no código: veja AGENTS.md, Segurança. */

export const BANK = [
  { label: 'Nome', value: 'Associação V Coelho' },
  { label: 'CNPJ', value: '41.246.426/0001-07' },
  { label: 'Banco', value: '001 - Banco do Brasil S.A.' },
  { label: 'Agência', value: '1110-X' },
  { label: 'Conta corrente', value: '36589-0' },
];
/**
 * A chave PIX da ADVC é o CNPJ. Os bancos esperam só os números.
 * `public/imagens/pix.svg` é o QR code desta chave, sem valor. Mudou a chave? Gere outro QR no aplicativo do banco e troque o arquivo.
 */
export const PIX_KEY = '41246426000107';
