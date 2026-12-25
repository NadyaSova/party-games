import { useState } from 'preact/hooks';
import { joinRoom } from '../api';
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
    <main class="start">
      <header>
        <p class="lead">Комната</p>
        <h1 class="room-code">{code}</h1>
      </header>

      {notice && !error && (
        <p class="notice" role="status">
          {notice}
        </p>
      )}

      <form
        class="card"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(join);
        }}
      >
        <NameField value={name} onChange={setName} />
        {error && (
          <p class="error" role="alert">
            {error.message}
          </p>
        )}
        <button type="submit" class="primary" disabled={busy || !name.trim()}>
          {busy ? 'Вхожу…' : 'Войти'}
        </button>
      </form>

      <button type="button" class="secondary" onClick={onBack}>
        Ввести другой код
      </button>
    </main>
  );
}
