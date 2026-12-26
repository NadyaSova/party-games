import { describe, expect, it } from 'vitest';
import type { Player, RoundResult } from './room';
import { currentName, playersByIds, scoreboard, waitingFor } from './round';

const player = (id: number, score = 0): Player => ({ id, name: `Игрок ${id}`, score, toy: id, is_host: id === 1 });
const ids = (rows: { id: number }[]) => rows.map((row) => row.id);

describe('раунд', () => {
  it('порядок подсказок — как прислала база, убранные пропущены', () => {
    expect(ids(playersByIds([player(1), player(2), player(3)], [3, 9, 1]))).toEqual([3, 1]);
  });

  it('ждёт только участников раунда, которые не проголосовали', () => {
    const players = [player(1), player(2), player(3), player(4)];
    expect(ids(waitingFor({ players, turn_order: [3, 1, 2], voted: [1] }))).toEqual([3, 2]);
  });

  it('счёт: лучшие сверху, рядом голос; у опоздавшего нет ни очков за раунд, ни голоса', () => {
    const result: RoundResult = {
      outcome: 'not_caught',
      word: 'тест',
      impostor: { id: 2, name: 'Игрок 2' },
      votes: [{ from: 1, from_name: 'Игрок 1', to: 2, to_name: 'Игрок 2' }],
      points: [
        { id: 1, name: 'Игрок 1', points: 0 },
        { id: 2, name: 'Игрок 2', points: 2 },
      ],
    };
    const rows = scoreboard({ players: [player(1, 1), player(2, 3), player(3, 0)], result });
    expect(rows.map((row) => [row.id, row.score, row.gained, row.votedFor])).toEqual([
      [2, 3, 2, null],
      [1, 1, 0, 'Игрок 2'],
      [3, 0, null, null],
    ]);

    const renamed = { ...player(2, 3), name: 'Аня' };
    expect(scoreboard({ players: [player(1, 1), renamed], result }).map((row) => row.votedFor)).toEqual([null, 'Аня']);
    expect(scoreboard({ players: [player(1, 1)], result })[0]?.votedFor).toBe('Игрок 2');
  });

  it('имя — нынешнее, а у убранного игрока прежнее', () => {
    expect(currentName([player(1)], 1, 'Опечатка')).toBe('Игрок 1');
    expect(currentName([player(1)], 2, 'Боря')).toBe('Боря');
  });
});
