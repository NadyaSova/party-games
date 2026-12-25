import { useMemo, useState } from 'preact/hooks';
import { kick } from '../api';
import { Toy } from '../art';
import type { Player } from '../logic/room';
import { toyFinder } from '../logic/toys';
import type { RunAction } from '../use-room';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';

export const useToys = (players: Player[]) => useMemo(() => toyFinder(players), [players]);

interface Props {
  players: Player[];
  meId: number;
  canKick: boolean;
  code: string;
  run: RunAction;
  /** Только в лобби: посреди игры игрушку не меняют. */
  onChangeToy?: () => void;
}

export function Players({ players, meId, canKick, code, run, onChangeToy }: Props) {
  const [asking, setAsking] = useState<number | null>(null);
  const { busy, error, submit, retry } = useSubmit();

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
            <Toy toy={player.toy} />
            <span class="name">
              {player.name}
              {player.id === meId && ' (ты)'}
              {player.is_host && ', ведущий'}
              {player.id === meId && onChangeToy && (
                <button type="button" class="quiet change-toy" onClick={onChangeToy}>
                  Поменять игрушку
                </button>
              )}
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
