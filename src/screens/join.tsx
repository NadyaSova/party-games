import { useState } from 'preact/hooks';
import { joinRoom } from '../api';
import { Tree } from '../art';
import { GameError } from '../logic/errors';
import type { RoomState } from '../logic/room';
import { saveName, savedName } from '../saved-name';
import { useSubmit } from '../use-submit';
import { NameField } from './name-field';

interface Props {
  code: string;
  notice: string;
  onJoined: (state: RoomState) => void;
  onKicked: (message: string) => void;
  onBack: () => void;
}

export function JoinScreen({ code, notice, onJoined, onKicked, onBack }: Props) {
  const [name, setName] = useState(savedName);
  const { busy, error, submit } = useSubmit();

  const join = async () => {
    try {
      const state = await joinRoom(code, name);
      saveName(state.me.name);
      onJoined(state);
    } catch (caught) {
      if (caught instanceof GameError && caught.code === 'kicked') onKicked(caught.message);
      else throw caught;
    }
  };

  return (
    <main class="screen entry">
      <Tree />
      <header>
        <h1>
          Комната <span class="room-code">{code}</span>
        </h1>
      </header>

      <form
        class="bottom"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(join);
        }}
      >
        {notice && !error && (
          <p class="message" role="status">
            {notice}
          </p>
        )}
        {error && (
          <p class="message" role="alert">
            {error.message}
          </p>
        )}
        <NameField value={name} onChange={setName} />
        <button type="button" class="quiet" onClick={onBack}>
          Ввести другой код
        </button>
        <button type="submit" class="primary" disabled={busy || !name.trim()}>
          {busy ? 'Вхожу…' : 'Войти'}
        </button>
      </form>
    </main>
  );
}
