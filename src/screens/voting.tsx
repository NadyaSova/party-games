import { useState } from 'preact/hooks';
import { closeVoting, vote } from '../api';
import type { VotingState } from '../logic/room';
import { playersByIds, waitingFor } from '../logic/round';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';
import { ManagePlayers, MyCard, RoundHeader, type PhaseProps } from './round-parts';

export function Voting({ state, run }: PhaseProps<VotingState>) {
  const { me, code } = state;
  // Выбор виден сразу, не дожидаясь ответа базы.
  const [sending, setSending] = useState<number | null>(null);
  const voting = useSubmit();
  const closing = useSubmit();

  const chosen = sending ?? state.my_vote;
  const waiting = waitingFor(state);
  const candidates = playersByIds(state.players, state.turn_order).filter(({ id }) => id !== me.id);

  const choose = (target: number) =>
    voting.submit(async () => {
      setSending(target);
      try {
        await run(() => vote(code, target));
      } finally {
        setSending(null);
      }
    });

  return (
    <>
      <RoundHeader round={state.round}>Голосование</RoundHeader>

      {state.in_round && (
        <section class="card" aria-labelledby="vote-title">
          <h2 id="vote-title">Кто самозванец?</h2>
          <div class="vote-grid">
            {candidates.map((player) => (
              <button
                key={player.id}
                type="button"
                class="vote"
                aria-pressed={chosen === player.id}
                onClick={() => void choose(player.id)}
              >
                <span class="player-name">{player.name}</span>
                {chosen === player.id && <span class="vote-mark">твой голос</span>}
              </button>
            ))}
          </div>
          <p class="hint">Голос можно менять, пока голосование открыто</p>
          <ActionError error={voting.error} onRetry={voting.retry} />
        </section>
      )}

      <section class="progress" role="status">
        <p>
          Проголосовали: {state.turn_order.length - waiting.length} из {state.turn_order.length}
        </p>
        {waiting.length > 0 && <p>Ждём: {waiting.map(({ name }) => name).join(', ')}</p>}
      </section>

      <MyCard card={state.card} />

      {me.is_host && (
        <>
          <button
            type="button"
            class="secondary"
            disabled={closing.busy}
            onClick={() => void closing.submit(() => run(() => closeVoting(code)))}
          >
            {closing.busy ? 'Закрываю…' : 'Закрыть голосование'}
          </button>
          <ActionError error={closing.error} onRetry={closing.retry} />
        </>
      )}
      <ManagePlayers state={state} run={run} />
    </>
  );
}
