import { describe, expect, it } from 'vitest';
import { TOY_COUNT, assignToys } from './toys';

describe('игрушки', () => {
  it('у 12 игроков 12 разных игрушек, даже если id совпадают по остатку', () => {
    const ids = Array.from({ length: 12 }, (_, i) => 5 + i * TOY_COUNT);
    expect(new Set(assignToys(ids).values()).size).toBe(12);
  });

  it('не зависит от порядка игроков', () => {
    expect(assignToys([31, 7, 19])).toEqual(assignToys([7, 19, 31]));
  });
});
