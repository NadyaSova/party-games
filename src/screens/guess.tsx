import { resolveGuess } from '../api';
import type { GuessState } from '../logic/room';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';
import { ManagePlayers, MyCard, RoundHeader, type PhaseProps } from './round-parts';

export function Guess({ state, run }: PhaseProps<GuessState>) {
  const { me, code, caught } = state;
  const { busy, error, submit, retry } = useSubmit();
  const mine = caught.id === me.id;
  const resolve = (guessed: boolean) => void submit(() => run(() => resolveGuess(code, guessed)));

  return (
    <>
      <RoundHeader round={state.round}>Самозванец пойман</RoundHeader>

      <section class="card reveal">
        <p class="reveal-name">{mine ? 'Это ты' : caught.name}</p>
        <p>{mine ? 'Назови слово вслух. Одна попытка' : 'Сейчас самозванец назовёт слово вслух'}</p>
      </section>

      <MyCard card={state.card} />

      {me.is_host ? (
        <section class="verdict" aria-labelledby="verdict-title">
          <h2 id="verdict-title">
            {mine ? 'Спроси у остальных, верно ли это слово' : 'Самозванец назвал слово?'}
          </h2>
          <div class="pair">
            <button type="button" class="primary" disabled={busy} onClick={() => resolve(true)}>
              Угадал
            </button>
            <button type="button" class="primary" disabled={busy} onClick={() => resolve(false)}>
              Не угадал
            </button>
          </div>
          <ActionError error={error} onRetry={retry} />
        </section>
      ) : (
        <p class="notice">Ведущий отметит, угадано ли слово</p>
      )}
      <ManagePlayers state={state} run={run} />
    </>
  );
}
