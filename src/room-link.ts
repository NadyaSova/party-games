/** Адрес игры, с кодом комнаты или без него. */
export function roomPath(code?: string): string {
  return code ? `${import.meta.env.BASE_URL}?room=${code}` : import.meta.env.BASE_URL;
}

/** Адрес, который сразу открывает вход для ведущего. */
export function hostPath(): string {
  return `${import.meta.env.BASE_URL}?host`;
}

export function roomLink(code: string): string {
  return new URL(roomPath(code), location.origin).href;
}
