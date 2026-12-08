// Letras acentuadas do português e o equivalente sem acento.
const ACCENTS: Record<string, string> = {
  á: 'a', à: 'a', â: 'a', ã: 'a', ä: 'a',
  é: 'e', è: 'e', ê: 'e', ë: 'e',
  í: 'i', ì: 'i', î: 'i', ï: 'i',
  ó: 'o', ò: 'o', ô: 'o', õ: 'o', ö: 'o',
  ú: 'u', ù: 'u', û: 'u', ü: 'u',
  ç: 'c', ñ: 'n',
};

// Para a busca: "João" e "joao" ficam iguais.
// Usa a tabela acima em vez de String.normalize para não depender do motor JS do aparelho.
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\u0000-\u007f]/g, (char) => ACCENTS[char] ?? char)
    .trim();
}
