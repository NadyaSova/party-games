import { useEffect, useState } from 'preact/hooks';
import { amIHost, createRoom, currentSession, forgetSession, signInAsHost } from '../api';
import { Tree, Twig } from '../art';
import { GameError } from '../logic/errors';
import type { RoomState } from '../logic/room';
import { saveName, savedName } from '../saved-name';
import { useSubmit } from '../use-submit';
import { NameField } from './name-field';
import { EditName } from './rename';
import { ToyPicker } from './toy-picker';

interface Props {
  onCreated: (state: RoomState) => void;
  onBack: () => void;
}

export function HostScreen({ onCreated, onBack }: Props) {
  const [step, setStep] = useState<'checking' | 'login' | 'create' | 'toy'>('checking');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState(savedName);
  const { busy, error, submit } = useSubmit();

  // Ведущий, который уже входил в этом браузере, сразу создаёт комнату.
  const check = () =>
    submit(async () => {
      const session = await currentSession();
      const ready = session !== null && !session.user.is_anonymous && (await amIHost());
      setStep(ready ? 'create' : 'login');
    });
  useEffect(() => void check(), []);

  const login = async () => {
    await signInAsHost(email.trim(), password);
    if (!(await amIHost())) {
      await forgetSession();
      throw new GameError('host_only', 'Этот аккаунт не может вести игру. Войди под аккаунтом ведущего');
    }
    setPassword('');
    setStep('create');
  };

  const create = async (toy: number) => {
    try {
      const state = await createRoom(name, toy);
      saveName(state.me.name);
      onCreated(state);
    } catch (caught) {
      if (caught instanceof GameError && caught.code === 'not_signed_in') setStep('login');
      throw caught;
    }
  };

  if (step === 'toy') {
    return (
      <main class="screen">
        <Twig />
        <ToyPicker
          name={name.trim()}
          taken={[]}
          busy={busy}
          busyText="Создаю…"
          error={error}
          onChoose={(toy) => void submit(() => create(toy))}
          pencil={<EditName disabled={busy} onClick={() => void submit(async () => setStep('create'))} />}
        />
      </main>
    );
  }

  const message = error && (
    <p class="message" role="alert">
      {error.message}
    </p>
  );
  const back = (
    <button type="button" class="quiet" onClick={onBack}>
      Назад
    </button>
  );

  return (
    <main class="screen entry">
      <Tree unmasked />
      <header>
        <h1>{step === 'create' ? 'Новая комната' : 'Вход для ведущего'}</h1>
      </header>

      {step === 'checking' && (
        <div class="bottom">
          {message ?? (
            <p class="message" role="status">
              Проверяю вход…
            </p>
          )}
          {back}
          {error && (
            <button type="button" class="primary" onClick={() => void check()}>
              Повторить
            </button>
          )}
        </div>
      )}

      {step === 'login' && (
        <form
          class="bottom"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(login);
          }}
        >
          {message}
          <input
            class="field"
            type="email"
            aria-label="Почта"
            placeholder="Почта"
            autocomplete="username"
            value={email}
            onInput={(event) => setEmail(event.currentTarget.value)}
          />
          <input
            class="field"
            type="password"
            aria-label="Пароль"
            placeholder="Пароль"
            autocomplete="current-password"
            value={password}
            onInput={(event) => setPassword(event.currentTarget.value)}
          />
          {back}
          <button type="submit" class="primary" disabled={busy || !email.trim() || !password}>
            {busy ? 'Вхожу…' : 'Войти'}
          </button>
        </form>
      )}

      {step === 'create' && (
        <form
          class="bottom"
          onSubmit={(event) => {
            event.preventDefault();
            setStep('toy');
          }}
        >
          {message}
          <NameField value={name} onChange={setName} />
          {back}
          <button type="submit" class="primary" disabled={!name.trim()}>
            Дальше
          </button>
        </form>
      )}
    </main>
  );
}
