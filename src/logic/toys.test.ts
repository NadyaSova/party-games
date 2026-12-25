import { describe, expect, it } from 'vitest';
import { TOY_NAMES, garlands, toyFinder } from './toys';

describe('игрушки', () => {
  it('на лесках висят все игрушки по одному разу и не выходят за края', () => {
    const spots = garlands().flat();
    expect(spots.map(({ toy }) => toy)).toEqual(TOY_NAMES.map((_, i) => i));
    for (const { x, sag } of spots) {
      expect(x).toBeGreaterThan(0.09);
      expect(x).toBeLessThan(0.91);
      expect(sag).toBeGreaterThan(0);
      expect(sag).toBeLessThanOrEqual(1);
    }
  });

  it('игрушка игрока — та, что пришла из базы', () => {
    const toyOf = toyFinder([
      { id: 31, toy: 12 },
      { id: 7, toy: 0 },
    ]);
    expect(toyOf(31)).toBe(12);
    expect(toyOf(7)).toBe(0);
  });

  it('у того, кого уже убрали, тоже есть игрушка', () => {
    expect(TOY_NAMES[toyFinder([])(40)]).toBeDefined();
  });
});
