// Datas são guardadas em ISO (UTC) e mostradas no fuso do aparelho.
// Formatação feita à mão para não depender do Intl do aparelho.

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

// "10/12/2026 14:30"
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
