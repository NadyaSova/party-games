import { useRef, useState } from 'preact/hooks';
import { toGameError, type GameError } from './logic/errors';

/** Одно действие за раз: пока оно идёт, повторное нажатие ничего не делает. */
export function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<GameError | null>(null);
  const busyRef = useRef(false);

  const submit = async (action: () => Promise<void>): Promise<void> => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (caught) {
      setError(toGameError(caught));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return { busy, error, submit };
}
