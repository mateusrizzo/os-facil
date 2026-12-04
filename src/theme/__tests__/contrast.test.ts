import { colors } from '..';

// Garante que mudanças na paleta não quebrem a legibilidade em campo (WCAG AA).
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('paleta', () => {
  it.each([
    ['ink', 'surface'],
    ['ink', 'background'],
    ['inkMuted', 'surface'],
    ['inkMuted', 'background'],
    ['onPrimary', 'primary'],
    ['primary', 'primarySubtle'],
    ['success', 'surface'],
    ['warning', 'surface'],
    ['danger', 'surface'],
  ] as const)('texto %s sobre %s passa de 4,5:1', (fg, bg) => {
    expect(contrast(colors[fg], colors[bg])).toBeGreaterThanOrEqual(4.5);
  });

  it('borda de campo passa de 3:1', () => {
    expect(contrast(colors.borderInput, colors.surface)).toBeGreaterThanOrEqual(3);
  });
});
