import { useEffect, useState } from 'preact/hooks';
import { checkName, joinRoom } from '../api';
import { Tree, Twig } from '../art';
import { GameError } from '../logic/errors';
import type { RoomState } from '../logic/room';
import { saveName, savedName } from '../saved-name';
import { useSubmit } from '../use-submit';
import { NameField } from './name-field';
import { EditName } from './rename';
import { ToyPicker } from './toy-picker';

const POLL_MS = 3000;

interface Props {
  code: string;
  notice: string;
  onJoined: (state: RoomState) => void;
  onKicked: (message: string) => void;
  onBack: () => void;
}

/** Вход гостя: сначала имя, потом игрушка. В комнату он попадает только с игрушкой. */
export function JoinScreen({ code, notice, onJoined, onKicked, onBack }: Props) {
  const [name, setName] = useState(savedName);
  const [step, setStep] = useState<'name' | 'toy'>('name');
  const [taken, setTaken] = useState<number[]>([]);
  const { busy, error, submit } = useSubmit();

  // Пока гость выбирает, другие тоже выбирают. Сигналов комнаты он ещё не получает.
  useEffect(() => {
    if (step !== 'toy') return;
    let alive = true;
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      checkName(code, name).then(
        (toys) => alive && setTaken(toys),
        () => undefined, // Об ошибке скажет сам вход.
      );
    }, POLL_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [step, code, name]);

  const orKicked = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (caught) {
      if (caught instanceof GameError && caught.code === 'kicked') onKicked(caught.message);
      else throw caught;
    }
  };

  const next = () =>
    orKicked(async () => {
      setTaken(await checkName(code, name));
      setStep('toy');
    });

  const join = (toy: number) =>
    orKicked(async () => {
      try {
        const state = await joinRoom(code, name, toy);
        saveName(state.me.name);
        onJoined(state);
      } catch (caught) {
        const reason = caught instanceof GameError ? caught.code : 'unknown';
        if (reason === 'toy_taken') setTaken((toys) => [...toys, toy]);
        // Пока гость выбирал, заняли имя или место либо игра закончилась: об этом говорит первый шаг.
        else if (['name_taken', 'room_full', 'room_not_found', 'game_over'].includes(reason)) setStep('name');
        throw caught;
      }
    });

  if (step === 'toy') {
    return (
      <main class="screen">
        <Twig />
        <ToyPicker
          name={name.trim()}
          taken={taken}
          busy={busy}
          busyText="Вхожу…"
          error={error}
          onChoose={(toy) => void submit(() => join(toy))}
          pencil={<EditName disabled={busy} onClick={() => void submit(async () => setStep('name'))} />}
        />
      </main>
    );
  }

  return (
    <main class="screen entry">
      <Tree />
      <div class="where">
        <p class="room-code" aria-label={`Комната ${code}`}>
          {code}
        </p>
        <button type="button" class="quiet small" onClick={onBack}>
          Другой код
        </button>
      </div>

      <form
        class="bottom"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(next);
        }}
      >
        <h1>Как тебя зовут?</h1>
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
        <button type="submit" class="primary" disabled={busy || !name.trim()}>
          {busy ? 'Проверяю…' : 'Дальше'}
        </button>
      </form>
    </main>
  );
}
