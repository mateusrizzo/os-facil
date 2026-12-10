export const MAX_CENTS = 2_147_483_647;

const MONEY_PATTERN = /^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/;

export function parseMoneyToCents(input: string): number | null {
  const cleaned = input.replace(/R\$/i, '').replace(/\s/g, '');
  if (!MONEY_PATTERN.test(cleaned)) {
    return null;
  }

  const [reais, centavos = ''] = cleaned.replace(/\./g, '').split(',');
  const cents = Number(reais) * 100 + Number(centavos.padEnd(2, '0'));
  return cents <= MAX_CENTS ? cents : null;
}

export function formatCents(cents: number): string {
  const reais = Math.floor(cents / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const centavos = String(cents % 100).padStart(2, '0');
  return `R$ ${reais},${centavos}`;
}

// Máscara do campo de valor: os dígitos entram pela direita, como numa
// maquininha de cartão. "1", "12", "125" viram "0,01", "0,12", "1,25".
export function maskMoneyInput(text: string): string {
  let digits = text.replace(/\D/g, '');
  while (Number(digits) > MAX_CENTS) {
    digits = digits.slice(0, -1);
  }
  const cents = Number(digits);
  if (cents === 0) {
    return '';
  }
  return formatCents(cents).replace('R$ ', '');
}

export function formatShortCents(cents: number): string {
  const reais = Math.round(cents / 100);
  if (reais < 1000) {
    return String(reais);
  }
  const thousandTenths = Math.round(reais / 100);
  if (thousandTenths < 10_000) {
    return `${withOneDecimal(thousandTenths)} mil`;
  }
  return `${withOneDecimal(Math.round(reais / 100_000))} mi`;
}

function withOneDecimal(tenths: number): string {
  const whole = Math.floor(tenths / 10);
  const decimal = tenths % 10;
  return decimal === 0 ? String(whole) : `${whole},${decimal}`;
}
