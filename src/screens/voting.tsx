import { useState } from 'preact/hooks';
import { closeVoting, vote } from '../api';
import { Toy } from '../art';
import type { VotingState } from '../logic/room';
import { playersByIds, waitingFor } from '../logic/round';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';
import { useToys } from './players';
import { Bottom, ManagePlayers, MyCard, ScreenHeader, Waiting, type PhaseProps } from './round-parts';

export function Voting({ state, run }: PhaseProps<VotingState>) {
  const { me, code } = state;
  // Выбор виден сразу, не дожидаясь ответа базы.
  const [sending, setSending] = useState<number | null>(null);
  const voting = useSubmit();
  const closing = useSubmit();

  const chosen = sending ?? state.my_vote;
  const waiting = waitingFor(state);
  const everyoneVoted = waiting.length === 0;
  const toyOf = useToys(state.players);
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
      <ScreenHeader title="Кто самозванец?">
        {state.in_round ? 'Выбери игрушку. Голос можно менять' : `Раунд ${state.round}. Идёт голосование`}
      </ScreenHeader>
      <MyCard card={state.card} />

      {state.in_round && (
        <div class="vote-grid" role="group" aria-label="Кто самозванец?">
          {candidates.map((player) => (
            <button
              key={player.id}
              type="button"
              class="vote"
              aria-pressed={chosen === player.id}
              onClick={() => void choose(player.id)}
            >
              <Toy toy={toyOf(player.id)} masked={chosen === player.id} />
              <span class="name">{player.name}</span>
            </button>
          ))}
        </div>
      )}
      <ActionError error={voting.error} onRetry={voting.retry} />

      <p class="progress" role="status">
        {everyoneVoted
          ? 'Проголосовали все'
          : `Проголосовали ${state.turn_order.length - waiting.length} из ${state.turn_order.length}. Ждём: ${waiting.map(({ name }) => name).join(', ')}`}
      </p>

      {me.is_host ? (
        <Bottom>
          <ActionError error={closing.error} onRetry={closing.retry} />
          <ManagePlayers state={state} run={run} />
          <button
            type="button"
            class="primary"
            disabled={closing.busy || !everyoneVoted}
            onClick={() => void closing.submit(() => run(() => closeVoting(code)))}
          >
            {closing.busy ? 'Открываю…' : 'Узнать результат'}
          </button>
        </Bottom>
      ) : (
        <Waiting>
          {everyoneVoted
            ? 'Ждём, когда ведущий откроет результат'
            : 'Когда проголосуют все, ведущий откроет результат'}
        </Waiting>
      )}
    </>
  );
}
