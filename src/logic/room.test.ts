import { describe, expect, it } from 'vitest';
import { startBlocker } from './room';

describe('начать раунд', () => {
  it('можно от трёх игроков, если есть слова', () => {
    expect(startBlocker(3, 1)).toBeNull();
    expect(startBlocker(12, 100)).toBeNull();
  });

  it('нельзя, если мало игроков или нет слов', () => {
    expect(startBlocker(1, 100)).toBe('Нужно минимум 3 игрока');
    expect(startBlocker(2, 100)).toBe('Нужен ещё один игрок');
    expect(startBlocker(5, 0)).toBe('Слова закончились');
  });
});
