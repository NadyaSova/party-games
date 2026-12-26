import { isAuthRetryableFetchError, type Session } from '@supabase/supabase-js';
import { GameError, fromAuthError, fromRpcError, networkError } from './logic/errors';
import type { RoomState } from './logic/room';
import { supabase } from './supabase';

const TIMEOUT_MS = 8000;

async function call<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  // Без ограничения времени зависший запрос (телефон уснул) остановил бы обновление комнаты.
  const { data, error, status } = await supabase
    .rpc(name, args)
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
  if (error) throw fromRpcError(error, status);
  return data as T;
}

/** Сессия из этого браузера. null — входа нет или пользователя уже удалили. */
export async function currentSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  // Нет сети — не то же самое, что нет входа: новый гость потерял бы своё место в комнате.
  if (error && isAuthRetryableFetchError(error)) throw networkError();
  return data.session;
}

async function signInAsGuest(): Promise<void> {
  const { error } = await supabase.auth.signInAnonymously();
  if (error) throw fromAuthError(error);
}

/** Только в этом браузере: в других местах пользователь остаётся в игре. */
export async function forgetSession(): Promise<void> {
  await supabase.auth.signOut({ scope: 'local' });
}

export async function signInAsHost(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw fromAuthError(error);
}

export const amIHost = () => call<boolean>('impostor_am_i_host');
export const createRoom = (name: string, toy: number) =>
  call<RoomState>('impostor_create_room', { name, toy });
export const roomState = (code: string) => call<RoomState>('impostor_state', { code });
export const kick = (code: string, player: number) =>
  call<RoomState>('impostor_kick', { code, player });
export const startRound = (code: string) => call<RoomState>('impostor_start_round', { code });
export const openVoting = (code: string) => call<RoomState>('impostor_open_voting', { code });
export const vote = (code: string, target: number) =>
  call<RoomState>('impostor_vote', { code, target });
export const closeVoting = (code: string) => call<RoomState>('impostor_close_voting', { code });
export const resolveGuess = (code: string, guessed: boolean) =>
  call<RoomState>('impostor_resolve_guess', { code, guessed });
export const backToLobby = (code: string) => call<RoomState>('impostor_back_to_lobby', { code });
export const finishGame = (code: string) => call<RoomState>('impostor_finish_game', { code });
export const setToy = (code: string, toy: number) =>
  call<RoomState>('impostor_set_toy', { code, toy });
export const rename = (code: string, name: string) =>
  call<RoomState>('impostor_rename', { code, name });

/** Вход без создания нового гостя. */
export const rejoin = (code: string, name: string) =>
  call<RoomState>('impostor_join', { code, name });

/** Если входа в этом браузере ещё нет, создаёт гостя. */
async function asGuest<T>(action: () => Promise<T>): Promise<T> {
  if (!(await currentSession())) await signInAsGuest();
  try {
    return await action();
  } catch (error) {
    // Гостя удалила уборка, а сессия в браузере осталась. Убранных ведущим ('kicked') это не касается.
    if (!(error instanceof GameError) || error.code !== 'user_gone') throw error;
    await forgetSession();
    await signInAsGuest();
    return action();
  }
}

/** Свободно ли имя. Возвращает занятые игрушки, в комнату ещё не пускает. */
export const checkName = (code: string, name: string) =>
  asGuest(async () => {
    const { taken_toys } = await call<{ taken_toys: number[] }>('impostor_check_name', { code, name });
    return taken_toys;
  });

export const joinRoom = (code: string, name: string, toy: number) =>
  asGuest(() => call<RoomState>('impostor_join', { code, name, toy }));

/** Сигналы «состояние изменилось». Возвращает отписку. */
export function watchRoom(channelName: string, onChange: () => void): () => void {
  let closed = false;
  const channel = supabase
    .channel(channelName, { config: { private: true } })
    .on('broadcast', { event: 'changed' }, onChange);

  // Приватный канал проверяет вход, поэтому токен нужен до подписки.
  void supabase.realtime
    .setAuth()
    .catch(() => undefined)
    .then(() => {
      if (closed) return;
      channel.subscribe((status) => {
        // Срабатывает и после восстановления связи: пропущенное перечитываем.
        if (status === 'SUBSCRIBED') onChange();
      });
    });

  return () => {
    closed = true;
    void supabase.removeChannel(channel);
  };
}
