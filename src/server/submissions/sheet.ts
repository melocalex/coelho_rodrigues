/** Texto que começa assim vira fórmula no Excel. Quem envia o formulário poderia usar isso contra o voluntário. */
const FORMULA = /^[=+\-@\t\r]/;

const cell = (text: string): string => `"${(FORMULA.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;

/** CSV que o Excel em português abre direto: ponto e vírgula, e a marca que diz que há acentos. */
export function toSheet(rows: Record<string, string>[]): string {
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  return `\uFEFF${[columns, ...rows.map((row) => columns.map((column) => row[column] ?? ''))].map((line) => line.map(cell).join(';')).join('\r\n')}\r\n`;
}
