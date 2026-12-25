import { useState } from 'preact/hooks';
import { Faces } from './faces';
import { ROOM_CODE_LENGTH, isRoomCode, normalizeRoomCode, roomCodeFromUrl } from './logic/room-code';

export function App() {
  const [code, setCode] = useState(() => roomCodeFromUrl(location.search));
  const [notice, setNotice] = useState('');

  // Вход и комнаты появятся в шаге 4.
  const notReady = () => setNotice('Комнаты ещё в разработке. Скоро здесь можно будет играть.');

  return (
    <main class="start">
      <header>
        <Faces />
        <h1>Самозванец</h1>
        <p class="lead">Все знают слово, кроме одного. Найдите его по подсказкам.</p>
      </header>

      <form
        class="card"
        onSubmit={(event) => {
          event.preventDefault();
          notReady();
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
            setNotice('');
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

      <button type="button" class="secondary" onClick={notReady}>
        Я ведущий
      </button>

      <p class="notice" role="status">
        {notice}
      </p>
    </main>
  );
}
