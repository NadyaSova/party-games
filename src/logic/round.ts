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

/** Заголовок в одну строку, чтобы карточка под ним не сдвигалась, и пояснение. */
export const OUTCOMES: Record<Outcome, { title: string; note: string }> = {
  not_caught: { title: 'Самозванец ушёл', note: 'Его не поймали' },
  guessed: { title: 'Самозванец пойман', note: 'Слово угадано' },
  not_guessed: { title: 'Самозванец пойман', note: 'Слово не угадано' },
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

/** Общий счёт, лучшие сверху. */
export function scoreboard(state: Pick<ResultState, 'players' | 'result'>): ScoreRow[] {
  return state.players
    .map(({ id, name, score }) => ({
      id,
      name,
      score,
      gained: state.result.points.find((row) => row.id === id)?.points ?? null,
      votedFor: state.result.votes.find((row) => row.from === id)?.to_name ?? null,
    }))
    .sort((a, b) => b.score - a.score);
}
