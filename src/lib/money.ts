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

// Valor curto para caber em cima das barras do gráfico, sem centavos:
// 85000 vira "850", 430000 vira "4,3 mil", 120000000 vira "1,2 mi".
export function formatShortCents(cents: number): string {
  const reais = Math.round(cents / 100);
  if (reais < 1000) {
    return String(reais);
  }
  // Em décimos de mil: 4300 reais são 43 décimos, que viram "4,3".
  const thousandTenths = Math.round(reais / 100);
  if (thousandTenths < 10_000) {
    return `${withOneDecimal(thousandTenths)} mil`;
  }
  return `${withOneDecimal(Math.round(reais / 100_000))} mi`;
}

// 43 vira "4,3"; 40 vira "4" (sem ",0").
function withOneDecimal(tenths: number): string {
  const whole = Math.floor(tenths / 10);
  const decimal = tenths % 10;
  return decimal === 0 ? String(whole) : `${whole},${decimal}`;
}
