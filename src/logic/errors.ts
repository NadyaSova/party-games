/** Ошибка, которую можно показать игроку: message — готовый текст, code — для программы. */
export class GameError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'GameError';
    this.code = code;
  }
}

interface RpcError {
  message: string;
  code?: string | null;
  hint?: string | null;
}

/** Ответ базы → ошибка для экрана. Свои ошибки база присылает с кодом P0001 и постоянным кодом в hint. */
export function fromRpcError(error: RpcError, status: number): GameError {
  if (error.code === 'P0001' && error.hint) return new GameError(error.hint, error.message);
  // Без входа функции недоступны: сессия пропала или её больше не принимают.
  if (status === 401 || error.code === '42501') {
    return new GameError('not_signed_in', 'Вход устарел, войди заново');
  }
  if (status === 0 || status >= 500) return networkError();
  return new GameError('unknown', 'Что-то пошло не так, попробуй ещё раз');
}

export function networkError(): GameError {
  return new GameError('network', 'Нет связи. Проверь интернет и попробуй ещё раз');
}

/** Ошибка входа (Supabase Auth) → ошибка для экрана. */
export function fromAuthError(error: { code?: string | undefined; status?: number | undefined }): GameError {
  if (error.code === 'invalid_credentials') {
    return new GameError('bad_login', 'Почта или пароль не подходят');
  }
  if (error.status === 429) {
    return new GameError('too_many', 'Слишком много входов подряд. Подожди немного и попробуй ещё раз');
  }
  if (!error.status || error.status >= 500) return networkError();
  return new GameError('unknown', 'Войти не получилось, попробуй ещё раз');
}

export function toGameError(error: unknown): GameError {
  return error instanceof GameError
    ? error
    : new GameError('unknown', 'Что-то пошло не так, попробуй ещё раз');
}
