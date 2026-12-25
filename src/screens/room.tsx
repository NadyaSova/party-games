import type { GameError } from '../logic/errors';
import type { RoomState } from '../logic/room';
import { useRoom } from '../use-room';
import { Lobby } from './lobby';

interface Props {
  initial: RoomState;
  onGone: (error: GameError) => void;
}

export function RoomScreen({ initial, onGone }: Props) {
  const { state, stale, run } = useRoom(initial, onGone);

  return (
    <main class="start room">
      {stale && (
        <p class="stale" role="status">
          Нет связи, пробую снова…
        </p>
      )}
      {state.phase === 'lobby' ? (
        <Lobby state={state} run={run} />
      ) : (
        // Экраны раунда появятся в шаге 5.
        <p class="notice">Раунд идёт. Экраны раунда ещё в разработке.</p>
      )}
    </main>
  );
}
