import { useMemo, useState } from 'preact/hooks';
import { kick } from '../api';
import { Toy } from '../art';
import type { Player } from '../logic/room';
import { assignToys } from '../logic/toys';
import type { RunAction } from '../use-room';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';

/** Номер игрушки по id игрока. Кого уже нет в комнате, тоже получает игрушку. */
export function useToys(players: Player[]): (id: number) => number {
  const toys = useMemo(() => assignToys(players.map(({ id }) => id)), [players]);
  return (id) => toys.get(id) ?? id;
}

interface Props {
  players: Player[];
  meId: number;
  canKick: boolean;
  code: string;
  run: RunAction;
}

export function Players({ players, meId, canKick, code, run }: Props) {
  const [asking, setAsking] = useState<number | null>(null);
  const { busy, error, submit, retry } = useSubmit();
  const toyOf = useToys(players);

  const remove = (player: Player) =>
    submit(async () => {
      await run(() => kick(code, player.id));
      setAsking(null);
    });

  return (
    <>
      <ul class="rows" aria-label="Игроки">
        {players.map((player) => (
          <li key={player.id}>
            <Toy toy={toyOf(player.id)} />
            <span class="name">
              {player.name}
              {player.id === meId && ' (ты)'}
              {player.is_host && ', ведущий'}
            </span>
            {canKick && !player.is_host && asking !== player.id && (
              <button
                type="button"
                class="quiet end"
                aria-label={`Убрать: ${player.name}`}
                onClick={() => setAsking(player.id)}
              >
                Убрать
              </button>
            )}
            {asking === player.id && (
              <div class="confirm">
                <p>Убрать из комнаты? Вернуться в неё будет нельзя.</p>
                <button type="button" class="quiet" onClick={() => setAsking(null)}>
                  Отмена
                </button>
                <button
                  type="button"
                  class="primary"
                  disabled={busy}
                  onClick={() => void remove(player)}
                >
                  Убрать
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <ActionError error={error} onRetry={retry} />
    </>
  );
}
