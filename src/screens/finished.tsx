import { Toy } from '../art';
import { byScore, victoryTitle, winners } from '../logic/final';
import type { FinishedState } from '../logic/room';
import { Bottom } from './round-parts';

interface Props {
  state: FinishedState;
  onHome: () => void;
}

export function Finished({ state, onHome }: Props) {
  const best = winners(state.players);

  return (
    <>
      <header>
        <h1 class={best.length > 2 ? 'many' : undefined}>{victoryTitle(best.map(({ name }) => name))}</h1>
      </header>

      <div class="winners">
        {best.map(({ id, toy }) => (
          <Toy key={id} toy={toy} />
        ))}
      </div>

      <section aria-labelledby="final-title">
        <h2 id="final-title">Итоги игры</h2>
        <ul class="rows score">
          {byScore(state.players).map((player) => (
            <li key={player.id}>
              <Toy toy={player.toy} />
              <span class="name">
                {player.name}
                {player.id === state.me.id && ' (ты)'}
              </span>
              <b class="total">{player.score}</b>
            </li>
          ))}
        </ul>
      </section>

      <Bottom>
        <button type="button" class="primary" onClick={onHome}>
          На главную
        </button>
      </Bottom>
    </>
  );
}
