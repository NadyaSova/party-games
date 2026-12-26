export interface Player {
  id: number;
  name: string;
  score: number;
  /** Номер игрушки: src/logic/toys.ts. */
  toy: number;
  is_host: boolean;
}

interface CommonState {
  code: string;
  channel: string;
  me: { id: number; name: string; is_host: boolean };
  players: Player[];
  /** Только у ведущего. */
  words_left?: number;
}

export interface LobbyState extends CommonState {
  phase: 'lobby';
  /** Последний раунд отменён: убрали самозванца. */
  round_cancelled: boolean;
}

interface RoundCommon extends CommonState {
  round: number;
  /** id игроков в порядке подсказок. */
  turn_order: number[];
  /** false у того, кто зашёл посреди раунда. */
  in_round: boolean;
}

export type Card = { role: 'player'; word: string; category: string } | { role: 'impostor'; category: string };

interface ActiveRound extends RoundCommon {
  /** Нет у того, кто зашёл посреди раунда. */
  card?: Card;
}

export interface CluesState extends ActiveRound {
  phase: 'clues';
}

export interface VotingState extends ActiveRound {
  phase: 'voting';
  /** id проголосовавших. */
  voted: number[];
  my_vote: number | null;
}

export interface GuessState extends ActiveRound {
  phase: 'guess';
  caught: { id: number; name: string };
}

export type Outcome = 'not_caught' | 'guessed' | 'not_guessed';

export interface RoundResult {
  outcome: Outcome;
  word: string;
  impostor: { id: number; name: string };
  votes: { from: number; from_name: string; to: number; to_name: string }[];
  points: { id: number; name: string; points: number }[];
}

export interface ResultState extends RoundCommon {
  phase: 'result';
  result: RoundResult;
}

/** Ведущий завершил игру: дальше только итоги. */
export interface FinishedState extends CommonState {
  phase: 'finished';
}

/** Ответ impostor_state. */
export type RoomState =
  | LobbyState
  | CluesState
  | VotingState
  | GuessState
  | ResultState
  | FinishedState;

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
