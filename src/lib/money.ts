// Dinheiro sempre em centavos (inteiro), para não ter erro de arredondamento.

// Maior valor que cabe na coluna integer do Postgres.
export const MAX_CENTS = 2_147_483_647;

// Com separador de milhar ("1.250,50") ou sem ("1250,50"), até 2 casas decimais.
const MONEY_PATTERN = /^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/;

// Converte o que o técnico digitou em centavos. Devolve null se não for um valor válido.
// "1.250,50" vira 125050; "80" vira 8000; "R$ 0,5" vira 50.
export function parseMoneyToCents(input: string): number | null {
  const cleaned = input.replace(/R\$/i, '').replace(/\s/g, '');
  if (!MONEY_PATTERN.test(cleaned)) {
    return null;
  }

  const [reais, centavos = ''] = cleaned.replace(/\./g, '').split(',');
  const cents = Number(reais) * 100 + Number(centavos.padEnd(2, '0'));
  return cents <= MAX_CENTS ? cents : null;
}

// 125050 vira "R$ 1.250,50". Feito à mão para não depender do Intl do aparelho.
export function formatCents(cents: number): string {
  const reais = Math.floor(cents / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const centavos = String(cents % 100).padStart(2, '0');
  return `R$ ${reais},${centavos}`;
}
