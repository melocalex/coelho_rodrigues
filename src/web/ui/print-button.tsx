import { Icon } from './icon';

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()}>
      <Icon name="print" /> Imprimir
    </button>
  );
}
