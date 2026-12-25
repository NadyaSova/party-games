// В коде только буквы, которые одинаково выглядят в латинице и кириллице:
// код можно набрать в любой раскладке, не переключая клавиатуру.
const LATIN = 'ABEKMHPCTYX';
const CYRILLIC = 'АВЕКМНРСТУХ';

export const ROOM_CODE_LENGTH = 4;

/** Приводит введённое к латинице, выбрасывает всё лишнее и обрезает до длины кода. */
export function normalizeRoomCode(input: string): string {
  let code = '';
  for (const char of input.toUpperCase()) {
    const index = CYRILLIC.indexOf(char);
    const latin = index >= 0 ? LATIN.charAt(index) : char;
    if (LATIN.includes(latin)) code += latin;
  }
  return code.slice(0, ROOM_CODE_LENGTH);
}

export function isRoomCode(code: string): boolean {
  return code.length === ROOM_CODE_LENGTH && normalizeRoomCode(code) === code;
}

/** Код из ссылки вида …/party-games/?room=KTMP. */
export function roomCodeFromUrl(search: string): string {
  return normalizeRoomCode(new URLSearchParams(search).get('room') ?? '');
}

/** Отдельный адрес ведущего: …/party-games/?host. */
export function isHostUrl(search: string): boolean {
  return new URLSearchParams(search).has('host');
}
