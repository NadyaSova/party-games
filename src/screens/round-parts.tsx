import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import type { Card, CluesState, GuessState, ResultState, VotingState } from '../logic/room';
import type { RunAction } from '../use-room';
import { Players } from './players';
import { SecretCard } from './secret-card';

export interface PhaseProps<S> {
  state: S;
  run: RunAction;
}

/** Заголовок и одна строка под ним: на всех экранах одной высоты, чтобы карточка не сдвигалась. */
export function ScreenHeader({ title, children }: { title: ComponentChildren; children: ComponentChildren }) {
  return (
    <header>
      <h1>{title}</h1>
      <p>{children}</p>
    </header>
  );
}

export function MyCard({ card }: { card: Card | undefined }) {
  return card ? (
    <SecretCard card={card} />
  ) : (
    <p class="panel late">Раунд уже идёт. Ты играешь со следующего</p>
  );
}

/** Низ экрана: главная кнопка всегда последняя. У гостя на том же месте строка о том, чего ждём. */
export function Bottom({ children }: { children: ComponentChildren }) {
  return <div class="bottom">{children}</div>;
}

export function Waiting({ children }: { children: ComponentChildren }) {
  return (
    <div class="bottom waiting">
      <p>{children}</p>
    </div>
  );
}

/** Ведущий может убрать игрока и посреди раунда. Список в отдельном окне, чтобы не нажать случайно. */
export function ManagePlayers({ state, run }: PhaseProps<CluesState | VotingState | GuessState | ResultState>) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" class="quiet" onClick={() => dialogRef.current?.showModal()}>
        Убрать игрока
      </button>
      <dialog ref={dialogRef} class="manage" aria-labelledby="manage-title">
        <h2 id="manage-title">Убрать игрока</h2>
        <Players players={state.players} meId={state.me.id} canKick code={state.code} run={run} />
        <button type="button" class="outline" onClick={() => dialogRef.current?.close()}>
          Закрыть
        </button>
      </dialog>
    </>
  );
}
