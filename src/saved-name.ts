const KEY = 'party-games-name';

// В приватном режиме хранилище может быть недоступно, игра работает и без него.
export function savedName(): string {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveName(name: string): void {
  try {
    localStorage.setItem(KEY, name);
  } catch {
    // Просто не запомним имя.
  }
}
