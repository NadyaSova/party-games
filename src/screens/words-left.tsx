import { FEW_WORDS } from '../logic/room';

export function WordsLeft({ count }: { count: number }) {
  const few = count < FEW_WORDS;
  return (
    <p class={few ? 'hint few-words' : 'hint'}>
      Осталось слов: {count}
      {few && '. Пора пополнить'}
    </p>
  );
}
