import { toGameError, type GameError } from './errors';

interface Options<S> {
  load: () => Promise<S>;
  onState: (state: S) => void;
  /** true — последнее чтение не удалось, на экране могут быть старые данные. */
  onStale: (stale: boolean) => void;
  /** Игрока больше нет в комнате или вход пропал. После этого синхронизация остановлена. */
  onGone: (error: GameError) => void;
}

/**
 * Держит состояние комнаты свежим. Ответы могут прийти не в том порядке, в каком ушли запросы,
 * поэтому более старый запрос никогда не затирает результат более нового.
 */
export class RoomSync<S> {
  private started = 0;
  private applied = 0;
  private loading = false;
  private again = false;
  private stopped = false;
  private readonly options: Options<S>;

  constructor(options: Options<S>) {
    this.options = options;
  }

  /** Перечитать состояние. Сигнал во время чтения не теряется: после него будет ещё одно. */
  async refresh(): Promise<void> {
    if (this.stopped) return;
    if (this.loading) {
      this.again = true;
      return;
    }
    this.loading = true;
    const number = ++this.started;
    try {
      const state = await this.options.load();
      this.apply(number, state);
      if (!this.stopped) this.options.onStale(false);
    } catch (error) {
      this.fail(toGameError(error));
    } finally {
      this.loading = false;
    }
    if (this.again) {
      this.again = false;
      await this.refresh();
    }
  }

  /** Действие, которое само возвращает новое состояние. Ошибку получает вызвавший. */
  async run(action: () => Promise<S>): Promise<void> {
    const number = ++this.started;
    try {
      this.apply(number, await action());
    } catch (error) {
      // База отказала — значит, экран мог устареть: например, игра уже на другом этапе.
      if (toGameError(error).code !== 'network') void this.refresh();
      throw error;
    }
  }

  stop(): void {
    this.stopped = true;
  }

  private apply(number: number, state: S): void {
    if (this.stopped || number < this.applied) return;
    this.applied = number;
    this.options.onState(state);
  }

  private fail(error: GameError): void {
    if (this.stopped) return;
    if (error.code === 'not_in_room' || error.code === 'not_signed_in') {
      this.stopped = true;
      this.options.onGone(error);
    } else {
      this.options.onStale(true);
    }
  }
}
