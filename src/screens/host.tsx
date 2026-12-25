import { useEffect, useState } from 'preact/hooks';
import { amIHost, createRoom, currentSession, forgetSession, signInAsHost } from '../api';
import { GameError } from '../logic/errors';
import type { RoomState } from '../logic/room';
import { saveName, savedName } from '../saved-name';
import { useSubmit } from '../use-submit';
import { NameField } from './name-field';

interface Props {
  onCreated: (state: RoomState) => void;
  onBack: () => void;
}

export function HostScreen({ onCreated, onBack }: Props) {
  const [step, setStep] = useState<'checking' | 'login' | 'create'>('checking');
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

  const create = async () => {
    try {
      const state = await createRoom(name);
      saveName(state.me.name);
      onCreated(state);
    } catch (caught) {
      if (caught instanceof GameError && caught.code === 'not_signed_in') setStep('login');
      throw caught;
    }
  };

  const message = error && (
    <p class="error" role="alert">
      {error.message}
    </p>
  );

  return (
    <main class="start">
      <header>
        <h1>{step === 'create' ? 'Новая комната' : 'Вход для ведущего'}</h1>
      </header>

      {step === 'checking' && (
        <>
          {message ?? (
            <p class="notice" role="status">
              Проверяю вход…
            </p>
          )}
          {error && (
            <button type="button" class="primary" onClick={() => void check()}>
              Повторить
            </button>
          )}
        </>
      )}

      {step === 'login' && (
        <form
          class="card"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(login);
          }}
        >
          <label for="email">Почта</label>
          <input
            id="email"
            class="field"
            type="email"
            autocomplete="username"
            value={email}
            onInput={(event) => setEmail(event.currentTarget.value)}
          />
          <label for="password">Пароль</label>
          <input
            id="password"
            class="field"
            type="password"
            autocomplete="current-password"
            value={password}
            onInput={(event) => setPassword(event.currentTarget.value)}
          />
          {message}
          <button type="submit" class="primary" disabled={busy || !email.trim() || !password}>
            {busy ? 'Вхожу…' : 'Войти'}
          </button>
        </form>
      )}

      {step === 'create' && (
        <form
          class="card"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(create);
          }}
        >
          <NameField value={name} onChange={setName} />
          {message}
          <button type="submit" class="primary" disabled={busy || !name.trim()}>
            {busy ? 'Создаю…' : 'Создать комнату'}
          </button>
        </form>
      )}

      <button type="button" class="secondary" onClick={onBack}>
        Назад
      </button>
    </main>
  );
}
