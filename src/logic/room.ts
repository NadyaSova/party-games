export type Phase = 'lobby' | 'clues' | 'voting' | 'guess' | 'result';

export interface Player {
  id: number;
  name: string;
  score: number;
  is_host: boolean;
}

/** Ответ impostor_state. Поля раундов добавятся вместе с экранами раунда. */
export interface RoomState {
  code: string;
  channel: string;
  phase: Phase;
  me: { id: number; name: string; is_host: boolean };
  players: Player[];
  /** Только у ведущего. */
  words_left?: number;
  /** Только в лобби. */
  round_cancelled?: boolean;
}

export const MIN_PLAYERS = 3;
export const FEW_WORDS = 10;

/** Почему раунд пока нельзя начать. null — можно. */
export function startBlocker(playerCount: number, wordsLeft: number): string | null {
  if (wordsLeft <= 0) return 'Слова закончились';
  if (playerCount < MIN_PLAYERS) {
    return playerCount === MIN_PLAYERS - 1 ? 'Нужен ещё один игрок' : `Нужно минимум ${MIN_PLAYERS} игрока`;
  }
  return null;
}
