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

export const OUTCOME_TITLES: Record<Outcome, string> = {
  not_caught: 'Самозванец не пойман',
  guessed: 'Самозванец пойман, но угадал слово',
  not_guessed: 'Самозванец пойман и не угадал слово',
};

export interface ScoreRow {
  id: number;
  name: string;
  score: number;
  /** Очки за этот раунд. null — игрок зашёл посреди раунда. */
  gained: number | null;
}

/** Общий счёт, лучшие сверху. */
export function scoreboard(state: Pick<ResultState, 'players' | 'result'>): ScoreRow[] {
  return state.players
    .map(({ id, name, score }) => ({
      id,
      name,
      score,
      gained: state.result.points.find((row) => row.id === id)?.points ?? null,
    }))
    .sort((a, b) => b.score - a.score);
}
