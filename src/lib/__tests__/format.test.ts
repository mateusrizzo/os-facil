import { formatCents, formatShortCents, maskMoneyInput, MAX_CENTS, parseMoneyToCents } from '../money';
import { formatPhone, normalizePhone } from '../phone';
import { normalizeText } from '../text';

describe('parseMoneyToCents', () => {
  it.each([
    ['1.250,50', 125050],
    ['1250,50', 125050],
    ['80', 8000],
    ['0,5', 50],
    ['0,99', 99],
    ['R$ 1.000.000,00', 100000000],
    [' 150,00 ', 15000],
  ])('"%s" vira %i centavos', (input, cents) => {
    expect(parseMoneyToCents(input)).toBe(cents);
  });

  it.each(['', 'abc', '12,345', '1.25,00', '1,250.50', '-10', '10,', ',50', '12.5'])(
    'recusa "%s"',
    (input) => {
      expect(parseMoneyToCents(input)).toBeNull();
    },
  );

  it('recusa valor que não cabe no banco', () => {
    expect(parseMoneyToCents('21.474.837,00')).toBeNull();
    expect(parseMoneyToCents('21.474.836,47')).toBe(MAX_CENTS);
  });
});

describe('formatCents', () => {
  it.each([
    [125050, 'R$ 1.250,50'],
    [0, 'R$ 0,00'],
    [5, 'R$ 0,05'],
    [100000000, 'R$ 1.000.000,00'],
  ])('%i vira "%s"', (cents, text) => {
    expect(formatCents(cents)).toBe(text);
  });

  it('faz o caminho inverso do parse', () => {
    expect(parseMoneyToCents(formatCents(987654))).toBe(987654);
  });
});

describe('maskMoneyInput', () => {
  it.each([
    ['1', '0,01'],
    ['12', '0,12'],
    ['125', '1,25'],
    ['125050', '1.250,50'],
    ['1.250,505', '12.505,05'],
    ['1.250,5', '125,05'],
  ])('"%s" vira "%s"', (input, masked) => {
    expect(maskMoneyInput(input)).toBe(masked);
  });

  it('apagar tudo deixa o campo vazio', () => {
    expect(maskMoneyInput('0,0')).toBe('');
    expect(maskMoneyInput('')).toBe('');
  });

  it('não passa do maior valor aceito pelo banco', () => {
    expect(maskMoneyInput('21.474.836,479')).toBe('21.474.836,47');
  });

  it('o texto mascarado sempre passa no parse', () => {
    expect(parseMoneyToCents(maskMoneyInput('987654'))).toBe(987654);
  });
});

describe('formatShortCents', () => {
  it.each([
    [0, '0'],
    [85_000, '850'],
    [99_949, '999'],
    [100_000, '1 mil'],
    [430_000, '4,3 mil'],
    [1_255_000, '12,6 mil'],
    [120_000_000, '1,2 mi'],
  ])('%i centavos vira "%s"', (cents, text) => {
    expect(formatShortCents(cents)).toBe(text);
  });
});

describe('telefone', () => {
  it('guarda só os dígitos', () => {
    expect(normalizePhone('(11) 91234-5678')).toBe('11912345678');
  });

  it('formata celular e fixo para exibir', () => {
    expect(formatPhone('11912345678')).toBe('(11) 91234-5678');
    expect(formatPhone('1132345678')).toBe('(11) 3234-5678');
    expect(formatPhone('123')).toBe('123');
  });
});

describe('normalizeText', () => {
  it('tira acentos e põe em minúsculas', () => {
    expect(normalizeText('  João Conceição ÁGUA  ')).toBe('joao conceicao agua');
  });
});
