// Telefone é salvo só com dígitos (com DDD) e formatado só na hora de exibir.

export function normalizePhone(input: string): string {
  return input.replace(/\D/g, '');
}

// "11912345678" vira "(11) 91234-5678"; "1132345678" vira "(11) 3234-5678".
// Qualquer outro tamanho volta como veio.
export function formatPhone(digits: string): string {
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return digits;
}
