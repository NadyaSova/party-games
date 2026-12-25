import { describe, expect, it } from 'vitest';
import { isHostUrl, isRoomCode, normalizeRoomCode, roomCodeFromUrl } from './room-code';

describe('код комнаты', () => {
  it('одинаков в русской и английской раскладке', () => {
    expect(normalizeRoomCode('АВЕКМНРСТУХ'.slice(0, 4))).toBe('ABEK');
    expect(normalizeRoomCode('мнрс')).toBe('MHPC');
    expect(normalizeRoomCode('тух')).toBe('TYX');
    expect(normalizeRoomCode('ktmp')).toBe('KTMP');
  });

  it('выбрасывает пробелы и чужие символы, обрезает лишнее', () => {
    expect(normalizeRoomCode(' k-t 1mж p x')).toBe('KTMP');
  });

  it('полный только из четырёх допустимых букв', () => {
    expect(isRoomCode('KTMP')).toBe(true);
    expect(isRoomCode('KTM')).toBe(false);
    expect(isRoomCode('KTMZ')).toBe(false);
    expect(isRoomCode('КТМР')).toBe(false); // кириллица: сначала нужна нормализация
  });

  it('берётся из ссылки', () => {
    expect(roomCodeFromUrl('?room=ktmp')).toBe('KTMP');
    expect(roomCodeFromUrl('')).toBe('');
  });

  it('адрес ведущего', () => {
    expect(isHostUrl('?host')).toBe(true);
    expect(isHostUrl('?room=KTMP')).toBe(false);
  });
});
