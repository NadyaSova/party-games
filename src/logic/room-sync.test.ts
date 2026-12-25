import { describe, expect, it } from 'vitest';
import { GameError } from './errors';
import { RoomSync } from './room-sync';

interface Pending {
  resolve: (state: string) => void;
  reject: (error: unknown) => void;
}

function setup() {
  const loads: Pending[] = [];
  const states: string[] = [];
  const stale: boolean[] = [];
  const gone: string[] = [];
  const sync = new RoomSync<string>({
    load: () => new Promise((resolve, reject) => loads.push({ resolve, reject })),
    onState: (state) => states.push(state),
    onStale: (value) => stale.push(value),
    onGone: (error) => gone.push(error.code),
  });
  return { sync, loads, states, stale, gone };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('RoomSync', () => {
  it('сигналы во время чтения дают ровно одно повторное чтение', async () => {
    const { sync, loads, states } = setup();
    void sync.refresh();
    void sync.refresh();
    void sync.refresh();
    expect(loads).toHaveLength(1);
    loads[0]!.resolve('a');
    await tick();
    expect(loads).toHaveLength(2);
    loads[1]!.resolve('b');
    await tick();
    expect(loads).toHaveLength(2);
    expect(states).toEqual(['a', 'b']);
  });

  it('опоздавшее чтение не затирает результат действия', async () => {
    const { sync, loads, states } = setup();
    void sync.refresh();
    await sync.run(async () => 'после действия');
    loads[0]!.resolve('до действия');
    await tick();
    expect(states).toEqual(['после действия']);
  });

  it('потеря связи не выкидывает из комнаты', async () => {
    const { sync, loads, stale, gone } = setup();
    void sync.refresh();
    loads[0]!.reject(new GameError('network', ''));
    await tick();
    expect(stale).toEqual([true]);
    expect(gone).toEqual([]);
    void sync.refresh();
    loads[1]!.resolve('a');
    await tick();
    expect(stale).toEqual([true, false]);
  });

  it('когда игрока убрали, сообщает один раз и больше не читает', async () => {
    const { sync, loads, gone } = setup();
    void sync.refresh();
    void sync.refresh();
    loads[0]!.reject(new GameError('not_in_room', ''));
    await tick();
    void sync.refresh();
    expect(gone).toEqual(['not_in_room']);
    expect(loads).toHaveLength(1);
  });

  it('после stop ничего не показывает', async () => {
    const { sync, loads, states } = setup();
    void sync.refresh();
    sync.stop();
    loads[0]!.resolve('a');
    await tick();
    expect(states).toEqual([]);
  });

  it('ошибку действия получает вызвавший', async () => {
    const { sync } = setup();
    await expect(
      sync.run(async () => {
        throw new GameError('host_only', '');
      }),
    ).rejects.toMatchObject({ code: 'host_only' });
  });

  it('после отказа базы перечитывает состояние, а без связи — нет', async () => {
    const { sync, loads } = setup();
    const failing = (code: string) => sync.run(() => Promise.reject(new GameError(code, '')));
    await expect(failing('network')).rejects.toMatchObject({ code: 'network' });
    expect(loads).toHaveLength(0);
    await expect(failing('wrong_phase')).rejects.toMatchObject({ code: 'wrong_phase' });
    expect(loads).toHaveLength(1);
  });
});
