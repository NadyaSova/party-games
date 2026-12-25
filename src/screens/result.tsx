import { backToLobby, startRound } from '../api';
import { startBlocker, type ResultState } from '../logic/room';
import { OUTCOME_TITLES, scoreboard } from '../logic/round';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';
import { ManagePlayers, RoundHeader, type PhaseProps } from './round-parts';
import { WordsLeft } from './words-left';

export function Result({ state, run }: PhaseProps<ResultState>) {
  const { me, result } = state;

  return (
    <>
      <RoundHeader round={state.round}>{OUTCOME_TITLES[result.outcome]}</RoundHeader>

      <dl class="card reveal">
        <dt>Слово</dt>
        <dd class="reveal-name">{result.word}</dd>
        <dt>Самозванец</dt>
        <dd class="reveal-name">{result.impostor.name}</dd>
      </dl>

      <section class="card" aria-labelledby="score-title">
        <h2 id="score-title">Счёт</h2>
        <ul class="players">
          {scoreboard(state).map((row) => (
            <li key={row.id}>
              <span class="player-name">{row.name}</span>
              {row.id === me.id && <span class="tag">ты</span>}
              <span class="score">
                {row.gained !== null && row.gained > 0 && <span class="gained">+{row.gained}</span>}
                <b>{row.score}</b>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section class="card" aria-labelledby="votes-title">
        <h2 id="votes-title">Кто за кого голосовал</h2>
        {result.votes.length > 0 ? (
          <ul class="votes">
            {result.votes.map((row) => (
              <li key={row.from}>
                <span class="player-name">{row.from_name}</span>
                <span aria-label="за">→</span>
                <span class="player-name">{row.to_name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>Никто не проголосовал</p>
        )}
      </section>

      {me.is_host ? (
        <NextStep state={state} run={run} />
      ) : (
        <p class="notice">Ждём, что решит ведущий: ещё раунд или лобби</p>
      )}
      <ManagePlayers state={state} run={run} />
    </>
  );
}

function NextStep({ state, run }: PhaseProps<ResultState>) {
  const { busy, error, submit, retry } = useSubmit();
  const wordsLeft = state.words_left ?? 0;
  const blocker = startBlocker(state.players.length, wordsLeft);

  return (
    <section class="start-round">
      <button
        type="button"
        class="primary"
        disabled={busy || blocker !== null}
        onClick={() => void submit(() => run(() => startRound(state.code)))}
      >
        Ещё раунд
      </button>
      <button
        type="button"
        class="secondary"
        disabled={busy}
        onClick={() => void submit(() => run(() => backToLobby(state.code)))}
      >
        В лобби
      </button>
      {blocker && (
        <p class="hint" role="status">
          {blocker}
        </p>
      )}
      <ActionError error={error} onRetry={retry} />
      <WordsLeft count={wordsLeft} />
    </section>
  );
}
