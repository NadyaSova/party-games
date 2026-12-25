import type { GameError } from '../logic/errors';

interface Props {
  error: GameError | null;
  onRetry: () => void;
}

/** Ошибка действия. «Повторить» — только когда повтор может помочь, а не когда база отказала по правилам. */
export function ActionError({ error, onRetry }: Props) {
  if (!error) return null;
  const canRetry = error.code === 'network' || error.code === 'unknown';
  return (
    <div class="action-error" role="alert">
      <p class="error">{error.message}</p>
      {canRetry && (
        <button type="button" class="small" onClick={onRetry}>
          Повторить
        </button>
      )}
    </div>
  );
}
