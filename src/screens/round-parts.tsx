import type { ComponentChildren } from 'preact';
import type { Card, CluesState, GuessState, ResultState, VotingState } from '../logic/room';
import type { RunAction } from '../use-room';
import { Players } from './players';
import { SecretCard } from './secret-card';

export interface PhaseProps<S> {
  state: S;
  run: RunAction;
}

export function RoundHeader({ round, children }: { round: number; children: ComponentChildren }) {
  return (
    <header>
      <p class="lead">Раунд {round}</p>
      <h1 class="round-title">{children}</h1>
    </header>
  );
}

export function MyCard({ card }: { card: Card | undefined }) {
  return card ? (
    <SecretCard card={card} />
  ) : (
    <p class="notice">Раунд уже идёт. Ты играешь со следующего</p>
  );
}

/** Ведущий может убрать игрока и посреди раунда. Свёрнуто, чтобы не нажать случайно. */
export function ManagePlayers({
  state,
  run,
}: PhaseProps<CluesState | VotingState | GuessState | ResultState>) {
  if (!state.me.is_host) return null;
  return (
    <details class="manage">
      <summary>Убрать игрока</summary>
      <Players players={state.players} meId={state.me.id} canKick code={state.code} run={run} />
    </details>
  );
}
