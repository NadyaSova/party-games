import { describe, expect, it } from 'vitest';
import { GameError, fromAuthError, fromRpcError, toGameError } from './errors';

describe('ошибки базы', () => {
  it('берут код из hint, а текст из message', () => {
    const error = fromRpcError({ code: 'P0001', hint: 'name_taken', message: 'Это имя уже занято' }, 400);
    expect(error.code).toBe('name_taken');
    expect(error.message).toBe('Это имя уже занято');
  });

  it('не показывают игроку технический текст', () => {
    const error = fromRpcError({ code: '22P02', message: 'invalid input syntax' }, 400);
    expect(error.code).toBe('unknown');
    expect(error.message).not.toContain('invalid');
  });

  it('отличают потерю связи и пропавший вход', () => {
    expect(fromRpcError({ code: '', message: 'TypeError: Failed to fetch' }, 0).code).toBe('network');
    expect(fromRpcError({ message: 'bad gateway' }, 502).code).toBe('network');
    expect(fromRpcError({ code: '42501', message: 'permission denied' }, 401).code).toBe('not_signed_in');
  });
});

describe('ошибки входа', () => {
  it('понятны ведущему', () => {
    expect(fromAuthError({ code: 'invalid_credentials', status: 400 }).code).toBe('bad_login');
    expect(fromAuthError({ status: 429 }).code).toBe('too_many');
    expect(fromAuthError({ status: 0 }).code).toBe('network');
  });
});

it('неизвестное исключение превращается в общую ошибку, своё не меняется', () => {
  const own = new GameError('kicked', 'Ведущий убрал тебя');
  expect(toGameError(own)).toBe(own);
  expect(toGameError(new Error('x')).code).toBe('unknown');
});
