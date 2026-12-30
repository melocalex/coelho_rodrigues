/**
 * Texto que começa com estes sinais vira fórmula no Excel. Quem envia o formulário poderia usar isso contra o voluntário.
 * Vale também depois de vírgula, ponto e vírgula ou aspas: o Excel em outra língua pode cortar a célula ali.
 */
const FORMULA = /(^|[,;"])(\s*)(?=[=+\-@])/g;

const cell = (text: string): string => `"${text.replace(/\s+/g, ' ').replace(FORMULA, "$1$2'").replaceAll('"', '""')}"`;

/** CSV que o Excel em português abre direto: ponto e vírgula, e a marca que diz que há acentos. */
export function toSheet(rows: Record<string, string>[]): string {
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  return `\uFEFF${[columns, ...rows.map((row) => columns.map((column) => row[column] ?? ''))].map((line) => line.map(cell).join(';')).join('\r\n')}\r\n`;
}
