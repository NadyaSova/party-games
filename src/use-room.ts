import { useEffect, useRef, useState } from 'preact/hooks';
import { rejoin, roomState, watchRoom } from './api';
import { toGameError, type GameError } from './logic/errors';
import type { RoomState } from './logic/room';
import { RoomSync } from './logic/room-sync';

const POLL_MS = 10_000;

/**
 * Почему игрок выпал из комнаты. База отвечает 'not_in_room' и убранному, и когда саму комнату удалили.
 * Повторный вход тем же пользователем даёт точный ответ и не создаёт нового гостя.
 */
async function explain(gone: GameError, last: RoomState): Promise<GameError | RoomState> {
  if (gone.code !== 'not_in_room') return gone;
  try {
    return await rejoin(last.code, last.me.name);
  } catch (error) {
    const reason = toGameError(error);
    return reason.code === 'network' ? gone : reason;
  }
}

/** Выполняет действие и показывает состояние, которое вернула база. */
export type RunAction = (action: () => Promise<RoomState>) => Promise<void>;

export function useRoom(initial: RoomState, onGone: (error: GameError) => void) {
  const [state, setState] = useState(initial);
  const [stale, setStale] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const syncRef = useRef<RoomSync<RoomState> | null>(null);
  const lastRef = useRef(initial);
  const onGoneRef = useRef(onGone);
  onGoneRef.current = onGone;

  useEffect(() => {
    let alive = true;
    const show = (next: RoomState) => {
      lastRef.current = next;
      setState(next);
    };
    const sync = new RoomSync<RoomState>({
      load: () => roomState(initial.code),
      onState: show,
      onStale: setStale,
      onGone: (error) => {
        void explain(error, lastRef.current).then((result) => {
          if (!alive) return;
          if (result instanceof Error) {
            onGoneRef.current(result);
          } else {
            // Место в комнате вернулось: начинаем следить заново.
            show(result);
            setAttempt((n) => n + 1);
          }
        });
      },
    });
    syncRef.current = sync;

    const refresh = () => void sync.refresh();
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const unwatch = watchRoom(initial.channel, refresh);
    const timer = setInterval(refreshIfVisible, POLL_MS);
    document.addEventListener('visibilitychange', refreshIfVisible);
    window.addEventListener('pageshow', refresh);
    window.addEventListener('online', refresh);

    return () => {
      alive = false;
      sync.stop();
      unwatch();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [initial.code, initial.channel, attempt]);

  /** Действие ведущего или игрока: база сразу возвращает новое состояние. */
  const run: RunAction = (action) =>
    syncRef.current ? syncRef.current.run(action) : Promise.resolve();

  const refresh = () => void syncRef.current?.refresh();

  return { state, stale, run, refresh };
}
