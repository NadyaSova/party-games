import { openVoting } from '../api';
import type { CluesState } from '../logic/room';
import { playersByIds } from '../logic/round';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';
import { ManagePlayers, MyCard, RoundHeader, type PhaseProps } from './round-parts';

export function Clues({ state, run }: PhaseProps<CluesState>) {
  const { me, code } = state;
  const { busy, error, submit, retry } = useSubmit();

  return (
    <>
      <RoundHeader round={state.round}>Подсказки</RoundHeader>
      <MyCard card={state.card} />

      <section class="card" aria-labelledby="order-title">
        <h2 id="order-title">Говорите по очереди вслух</h2>
        <ol class="order">
          {playersByIds(state.players, state.turn_order).map((player, index) => (
            <li key={player.id} class={index === 0 ? 'first' : ''}>
              <span class="player-name">{player.name}</span>
              {player.id === me.id && <span class="tag">ты</span>}
              {index === 0 && <span class="tag">начинает</span>}
            </li>
          ))}
        </ol>
      </section>

      {me.is_host ? (
        <>
          <button
            type="button"
            class="primary"
            disabled={busy}
            onClick={() => void submit(() => run(() => openVoting(code)))}
          >
            {busy ? 'Открываю…' : 'Открыть голосование'}
          </button>
          <ActionError error={error} onRetry={retry} />
        </>
      ) : (
        <p class="notice">Когда все скажут подсказки, ведущий откроет голосование</p>
      )}
      <ManagePlayers state={state} run={run} />
    </>
  );
}
