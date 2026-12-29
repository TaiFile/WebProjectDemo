import { expect, it } from 'vitest';
import { splitDescription } from './products';

it('usa as primeiras frases curtas como subtítulo', () => {
  expect(splitDescription('Fino no perfil. Forte no trabalho. Tela de 14 polegadas, 16 GB.')).toEqual({
    tagline: 'Fino no perfil. Forte no trabalho.',
    details: 'Tela de 14 polegadas, 16 GB.',
  });
  expect(splitDescription('Sem ponto final')).toEqual({ tagline: 'Sem ponto final', details: '' });
  expect(splitDescription(null)).toEqual({ tagline: '', details: '' });
});
