import { useEffect } from 'preact/hooks';
import { Twig } from '../art';
import type { GameError } from '../logic/errors';
import type { RoomState } from '../logic/room';
import { useRoom, type RunAction } from '../use-room';
import { Clues } from './clues';
import { Finished } from './finished';
import { Guess } from './guess';
import { Lobby } from './lobby';
import { Result } from './result';
import { Voting } from './voting';

interface Props {
  initial: RoomState;
  onGone: (error: GameError) => void;
  onHome: () => void;
}

export function RoomScreen({ initial, onGone, onHome }: Props) {
  const { state, stale, run, refresh } = useRoom(initial, onGone);

  // Новый этап начинается сверху страницы, а не там, где была нажата кнопка.
  useEffect(() => window.scrollTo(0, 0), [state.phase]);

  return (
    <main class="screen">
      <Twig />
      {stale && (
        <div class="stale" role="status">
          <span>Нет связи, пробую снова…</span>
          <button type="button" class="quiet" onClick={refresh}>
            Повторить
          </button>
        </div>
      )}
      <PhaseScreen state={state} run={run} onHome={onHome} />
    </main>
  );
}

interface PhaseScreenProps {
  state: RoomState;
  run: RunAction;
  onHome: () => void;
}

function PhaseScreen({ state, run, onHome }: PhaseScreenProps) {
  switch (state.phase) {
    case 'lobby':
      return <Lobby state={state} run={run} />;
    case 'clues':
      return <Clues state={state} run={run} />;
    case 'voting':
      return <Voting state={state} run={run} />;
    case 'guess':
      return <Guess state={state} run={run} />;
    case 'result':
      return <Result state={state} run={run} />;
    case 'finished':
      return <Finished state={state} onHome={onHome} />;
  }
}
