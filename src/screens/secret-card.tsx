import { useEffect, useState } from 'preact/hooks';
import type { Card } from '../logic/room';

/**
 * Карточка открыта, только пока палец на ней. Закрытая не содержит слова вообще.
 * У самозванца она той же формы и цвета, что у всех: издалека их не отличить.
 */
export function SecretCard({ card }: { card: Card }) {
  const [open, setOpen] = useState(false);
  const hide = () => setOpen(false);

  // Телефон заблокировали или свернули браузер, не отпустив палец.
  useEffect(() => {
    window.addEventListener('blur', hide);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('blur', hide);
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);

  const [title, note] =
    card.role === 'impostor'
      ? ['Ты самозванец', `Категория: ${card.category}`]
      : [card.word, 'Это секретное слово'];

  return (
    <button
      type="button"
      class="secret"
      onPointerDown={(event) => {
        if (event.button === 0) setOpen(true);
      }}
      // Браузер считает палец «на кнопке», даже когда он с неё ушёл, поэтому сверяем координаты.
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        const inside =
          event.clientX >= box.left &&
          event.clientX <= box.right &&
          event.clientY >= box.top &&
          event.clientY <= box.bottom;
        if (!inside) hide();
      }}
      onPointerUp={hide}
      onPointerLeave={hide}
      onPointerCancel={hide}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key === ' ' || event.key === 'Enter') setOpen(true);
      }}
      onKeyUp={hide}
      onBlur={hide}
    >
      <span class="secret-title">{open ? title : 'Твоя карточка'}</span>
      <span class="secret-note">{open ? note : 'Нажми и держи, чтобы посмотреть'}</span>
    </button>
  );
}
