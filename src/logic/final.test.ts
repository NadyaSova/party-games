import { describe, expect, it } from 'vitest';
import { byScore, canFinish, victoryTitle, winners } from './final';
import type { Player } from './room';

const player = (id: number, score: number): Player => ({
  id,
  name: `Игрок ${id}`,
  score,
  toy: id,
  is_host: id === 1,
});
const ids = (rows: Player[]) => rows.map(({ id }) => id);

describe('итоги игры', () => {
  it('завершить можно, только когда у кого-то есть очки', () => {
    expect(canFinish([player(1, 0), player(2, 0)])).toBe(false);
    expect(canFinish([player(1, 0), player(2, 1)])).toBe(true);
  });

  it('побеждает лучший счёт, при ничьей — все с этим счётом', () => {
    expect(ids(winners([player(1, 2), player(2, 5), player(3, 0)]))).toEqual([2]);
    expect(ids(winners([player(1, 5), player(2, 1), player(3, 5)]))).toEqual([1, 3]);
  });

  it('таблица: лучшие сверху, исходный список не меняется', () => {
    const players = [player(1, 1), player(2, 4), player(3, 1)];
    expect(ids(byScore(players))).toEqual([2, 1, 3]);
    expect(ids(players)).toEqual([1, 2, 3]);
  });

  it('надпись для одного, двоих и троих', () => {
    expect(victoryTitle(['Аня'])).toBe('Победитель: Аня');
    expect(victoryTitle(['Аня', 'Боря'])).toBe('Победители: Аня и Боря');
    expect(victoryTitle(['Аня', 'Боря', 'Вера'])).toBe('Победители: Аня, Боря и Вера');
  });
});
