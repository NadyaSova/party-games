import { byScore } from './final';
import type { Outcome, Player, ResultState, VotingState } from './room';

/** Игроки с этими id в том же порядке. Кого уже убрали из комнаты, пропускает. */
export function playersByIds(players: Player[], ids: number[]): Player[] {
  return ids.flatMap((id) => players.find((player) => player.id === id) ?? []);
}

/** Кто ещё не проголосовал. */
export function waitingFor(state: Pick<VotingState, 'players' | 'turn_order' | 'voted'>): Player[] {
  return playersByIds(
    state.players,
    state.turn_order.filter((id) => !state.voted.includes(id)),
  );
}

/** Итог раунда: одна строка под номером раунда. */
export const OUTCOMES: Record<Outcome, string> = {
  not_caught: 'Самозванец выиграл',
  guessed: 'Самозванец пойман',
  not_guessed: 'Самозванец пойман, слово не угадано',
};

export interface ScoreRow {
  id: number;
  name: string;
  score: number;
  /** Очки за этот раунд. null — игрок зашёл посреди раунда. */
  gained: number | null;
  /** За кого голосовал. null — не голосовал. */
  votedFor: string | null;
}

/** Имя сейчас: в итоге раунда записаны прежние. Прежнее нужно, если игрока уже убрали. */
export function currentName(players: Player[], id: number, before: string): string {
  return players.find((player) => player.id === id)?.name ?? before;
}

/** Общий счёт, лучшие сверху. */
export function scoreboard(state: Pick<ResultState, 'players' | 'result'>): ScoreRow[] {
  return byScore(
    state.players.map(({ id, name, score }) => {
      const vote = state.result.votes.find((row) => row.from === id);
      return {
        id,
        name,
        score,
        gained: state.result.points.find((row) => row.id === id)?.points ?? null,
        votedFor: vote ? currentName(state.players, vote.to, vote.to_name) : null,
      };
    }),
  );
}
