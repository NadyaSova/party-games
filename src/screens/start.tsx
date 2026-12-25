import { useState } from 'preact/hooks';
import { Faces } from '../faces';
import { ROOM_CODE_LENGTH, isRoomCode, normalizeRoomCode } from '../logic/room-code';

interface Props {
  initialCode: string;
  notice: string;
  onCode: (code: string) => void;
  onHost: () => void;
}

export function StartScreen({ initialCode, notice, onCode, onHost }: Props) {
  const [code, setCode] = useState(initialCode);

  return (
    <main class="start">
      <header>
        <Faces />
        <h1>Самозванец</h1>
        <p class="lead">Все знают слово, кроме одного. Найдите его по подсказкам.</p>
      </header>

      {notice && (
        <p class="notice" role="alert">
          {notice}
        </p>
      )}

      <form
        class="card"
        onSubmit={(event) => {
          event.preventDefault();
          if (isRoomCode(code)) onCode(code);
        }}
      >
        <label for="room-code">Код комнаты</label>
        <input
          id="room-code"
          class="code"
          value={code}
          onInput={(event) => {
            const next = normalizeRoomCode(event.currentTarget.value);
            event.currentTarget.value = next;
            setCode(next);
          }}
          aria-describedby="room-code-hint"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck={false}
        />
        <p id="room-code-hint" class="hint">
          {ROOM_CODE_LENGTH} буквы от ведущего, раскладка любая
        </p>
        <button type="submit" class="primary" disabled={!isRoomCode(code)}>
          Войти в комнату
        </button>
      </form>

      <button type="button" class="secondary" onClick={onHost}>
        Я ведущий
      </button>
    </main>
  );
}
