import { backToLobby, startRound } from '../api';
import { Toy } from '../art';
import { canFinish } from '../logic/final';
import { startBlocker, type ResultState } from '../logic/room';
import { OUTCOMES, currentName, scoreboard } from '../logic/round';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';
import { FinishGame } from './finish-game';
import { useToys } from './players';
import { Rename } from './rename';
import { Bottom, ScreenHeader, type PhaseProps } from './round-parts';

export function Result({ state, run }: PhaseProps<ResultState>) {
  const { me, result } = state;
  const toyOf = useToys(state.players);

  return (
    <>
      <ScreenHeader title={`Раунд ${state.round}`}>
        <span class="outcome">{OUTCOMES[result.outcome]}</span>
      </ScreenHeader>

      <div class="reveal">
        <div class="unmasked">
          <span class="medal">
            <Toy toy={toyOf(result.impostor.id)} masked />
          </span>
          <div class="who">
            <p>Самозванец</p>
            <p class="big">{currentName(state.players, result.impostor.id, result.impostor.name)}</p>
          </div>
        </div>
        <div class="answer">
          <p>Слово</p>
          <p class="big">{result.word}</p>
        </div>
      </div>

      <section aria-labelledby="score-title">
        <h2 id="score-title">Счёт и голоса</h2>
        <ul class="rows score">
          {scoreboard(state).map((row) => (
            <li key={row.id}>
              <Toy toy={toyOf(row.id)} />
              <span class="name">
                {row.name}
                {row.id === me.id && <Rename code={state.code} name={me.name} run={run} />}
                {row.votedFor && (
                  <>
                    {' '}
                    <span role="img" aria-label="голосует за">
                      →
                    </span>{' '}
                    {row.votedFor}
                  </>
                )}
              </span>
              <span class="end">{row.gained ? `+${row.gained}` : ''}</span>
              <b class="total">{row.score}</b>
            </li>
          ))}
        </ul>
      </section>

      {me.is_host && <NextStep state={state} run={run} />}
    </>
  );
}

function NextStep({ state, run }: PhaseProps<ResultState>) {
  const { busy, error, submit, retry } = useSubmit();
  const blocker = startBlocker(state.players.length, state.words_left ?? 0);

  return (
    <Bottom>
      <ActionError error={error} onRetry={retry} />
      {blocker && <p role="status">{blocker}</p>}
      <div class="links">
        {canFinish(state.players) && <FinishGame code={state.code} run={run} />}
        <button
          type="button"
          class="quiet"
          disabled={busy}
          onClick={() => void submit(() => run(() => backToLobby(state.code)))}
        >
          В лобби
        </button>
      </div>
      <button
        type="button"
        class="primary"
        disabled={busy || blocker !== null}
        onClick={() => void submit(() => run(() => startRound(state.code)))}
      >
        Ещё раунд
      </button>
    </Bottom>
  );
}
