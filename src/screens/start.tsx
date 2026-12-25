import { useRef, useState } from 'preact/hooks';
import { Tree } from '../art';
import { ROOM_CODE_LENGTH, isRoomCode, normalizeRoomCode } from '../logic/room-code';

interface Props {
  initialCode: string;
  notice: string;
  onCode: (code: string) => void;
  onHost: () => void;
}

export function StartScreen({ initialCode, notice, onCode, onHost }: Props) {
  const [code, setCode] = useState(initialCode);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <main class="screen entry">
      <Tree onBall={onHost} />
      <header>
        <h1 class="game-title">Самозванец</h1>
        <p>Все знают слово, кроме одного. Найдите его по подсказкам.</p>
      </header>

      <form
        class="bottom"
        onSubmit={(event) => {
          event.preventDefault();
          if (isRoomCode(code)) onCode(code);
          else inputRef.current?.focus();
        }}
      >
        {notice && (
          <p class="message" role="alert">
            {notice}
          </p>
        )}
        <input
          ref={inputRef}
          class="field code"
          value={code}
          onInput={(event) => {
            const next = normalizeRoomCode(event.currentTarget.value);
            event.currentTarget.value = next;
            setCode(next);
          }}
          aria-label={`Код комнаты, ${ROOM_CODE_LENGTH} буквы`}
          placeholder={`Код комнаты, ${ROOM_CODE_LENGTH} буквы`}
          autocomplete="off"
          autocapitalize="characters"
          spellcheck={false}
        />
        <button type="submit" class="primary">
          Войти в комнату
        </button>
      </form>
    </main>
  );
}
