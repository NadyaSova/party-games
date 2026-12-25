import { describe, expect, it } from 'vitest';
import type { Player, RoundResult } from './room';
import { playersByIds, scoreboard, waitingFor } from './round';

const player = (id: number, score = 0): Player => ({ id, name: `Игрок ${id}`, score, is_host: id === 1 });
const ids = (rows: { id: number }[]) => rows.map((row) => row.id);

describe('раунд', () => {
  it('порядок подсказок — как прислала база, убранные пропущены', () => {
    expect(ids(playersByIds([player(1), player(2), player(3)], [3, 9, 1]))).toEqual([3, 1]);
  });

  it('ждёт только участников раунда, которые не проголосовали', () => {
    const players = [player(1), player(2), player(3), player(4)];
    expect(ids(waitingFor({ players, turn_order: [3, 1, 2], voted: [1] }))).toEqual([3, 2]);
  });

  it('счёт: лучшие сверху, у опоздавшего нет очков за раунд', () => {
    const result: RoundResult = {
      outcome: 'not_caught',
      word: 'тест',
      impostor: { id: 2, name: 'Игрок 2' },
      votes: [],
      points: [
        { id: 1, name: 'Игрок 1', points: 0 },
        { id: 2, name: 'Игрок 2', points: 2 },
      ],
    };
    const rows = scoreboard({ players: [player(1, 1), player(2, 3), player(3, 0)], result });
    expect(rows.map((row) => [row.id, row.score, row.gained])).toEqual([
      [2, 3, 2],
      [1, 1, 0],
      [3, 0, null],
    ]);
  });
});
