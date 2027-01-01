export type PluralForms = { one: string; few: string; many: string };

// Romanian: 1 takes "one"; 0 and numbers ending in 01-19 take "few"; the rest
// (20-99, 100, 120...) add "de": "20 de sarcini", "101 sarcini", "120 de sarcini".
export function plural(count: number, forms: PluralForms): string {
  if (count === 1) return `${count} ${forms.one}`;
  const lastTwo = count % 100;
  if (count === 0 || (lastTwo >= 1 && lastTwo <= 19)) return `${count} ${forms.few}`;
  return `${count} ${forms.many}`;
}
