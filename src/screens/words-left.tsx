import { FEW_WORDS } from '../logic/room';

export function WordsLeft({ count }: { count: number }) {
  return (
    <p>
      Осталось слов: {count}
      {count < FEW_WORDS && '. Пора пополнить'}
    </p>
  );
}
