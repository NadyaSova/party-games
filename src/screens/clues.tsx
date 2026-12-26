import { openVoting } from '../api';
import { Toy } from '../art';
import type { CluesState } from '../logic/room';
import { playersByIds } from '../logic/round';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';
import { useToys } from './players';
import { Bottom, ManagePlayers, MyCard, ScreenHeader, Waiting, type PhaseProps } from './round-parts';

export function Clues({ state, run }: PhaseProps<CluesState>) {
  const { me, code } = state;
  const { busy, error, submit, retry } = useSubmit();
  const toyOf = useToys(state.players);

  return (
    <>
      <ScreenHeader title={`Раунд ${state.round}`} />
      <MyCard card={state.card} />

      <section class="turns" aria-labelledby="turns-title">
        <h2 id="turns-title">Порядок ходов</h2>
        <ol class="rows spread" aria-labelledby="turns-title">
          {playersByIds(state.players, state.turn_order).map((player, index) => (
            <li key={player.id}>
              <Toy toy={toyOf(player.id)} />
              <span class="name">
                {player.name}
                {player.id === me.id && ' (ты)'}
                {index === 0 && ' начинает'}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {me.is_host ? (
        <Bottom>
          <ActionError error={error} onRetry={retry} />
          <ManagePlayers state={state} run={run} />
          <button
            type="button"
            class="primary"
            disabled={busy}
            onClick={() => void submit(() => run(() => openVoting(code)))}
          >
            {busy ? 'Открываю…' : 'Открыть голосование'}
          </button>
        </Bottom>
      ) : (
        <Waiting>Когда все скажут подсказки, ведущий откроет голосование</Waiting>
      )}
    </>
  );
}
