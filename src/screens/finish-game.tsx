import { useRef } from 'preact/hooks';
import { finishGame } from '../api';
import type { RunAction } from '../use-room';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';

/** Продолжить завершённую игру нельзя, поэтому сначала вопрос в отдельном окне. */
export function FinishGame({ code, run }: { code: string; run: RunAction }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { busy, error, submit, retry } = useSubmit();

  return (
    <>
      <button type="button" class="quiet" onClick={() => dialogRef.current?.showModal()}>
        Завершить игру
      </button>
      <dialog ref={dialogRef} class="manage finish" aria-labelledby="finish-title">
        <h2 id="finish-title">Завершить игру?</h2>
        <p>Все увидят итоги. Продолжить игру в этой комнате будет нельзя.</p>
        <ActionError error={error} onRetry={retry} />
        <div class="pair">
          <button type="button" class="outline" onClick={() => dialogRef.current?.close()}>
            Отмена
          </button>
          <button
            type="button"
            class="primary"
            disabled={busy}
            onClick={() => void submit(() => run(() => finishGame(code)))}
          >
            {busy ? 'Завершаю…' : 'Завершить'}
          </button>
        </div>
      </dialog>
    </>
  );
}
