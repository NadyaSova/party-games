import { resolveGuess } from '../api';
import { Toy } from '../art';
import type { GuessState } from '../logic/room';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';
import { useToys } from './players';
import { Bottom, ManagePlayers, MyCard, ScreenHeader, Waiting, type PhaseProps } from './round-parts';

export function Guess({ state, run }: PhaseProps<GuessState>) {
  const { me, code, caught } = state;
  const { busy, error, submit, retry } = useSubmit();
  const mine = caught.id === me.id;
  const toyOf = useToys(state.players);
  const resolve = (guessed: boolean) => void submit(() => run(() => resolveGuess(code, guessed)));

  return (
    <>
      <ScreenHeader title="Самозванец пойман">
        {mine ? 'Назови слово вслух. Одна попытка' : 'Сейчас самозванец назовёт слово'}
      </ScreenHeader>
      <MyCard card={state.card} />

      <div class="caught">
        <Toy toy={toyOf(caught.id)} masked />
        <p class="big">{mine ? 'Это ты' : caught.name}</p>
      </div>

      {me.is_host ? (
        <Bottom>
          <ActionError error={error} onRetry={retry} />
          <ManagePlayers state={state} run={run} />
          <p id="verdict">{mine ? 'Спроси у остальных, верно ли это слово' : 'Самозванец назвал слово?'}</p>
          <div class="pair" role="group" aria-labelledby="verdict">
            <button type="button" class="primary" disabled={busy} onClick={() => resolve(true)}>
              Угадал
            </button>
            <button type="button" class="primary" disabled={busy} onClick={() => resolve(false)}>
              Не угадал
            </button>
          </div>
        </Bottom>
      ) : (
        <Waiting>Ведущий отметит, угадано ли слово</Waiting>
      )}
    </>
  );
}
