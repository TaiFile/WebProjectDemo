const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' });

export const money = (value: number) => brl.format(value);
export const longDate = (value: string) => date.format(new Date(value));
