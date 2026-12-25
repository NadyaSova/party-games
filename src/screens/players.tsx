import { useState } from 'preact/hooks';
import { kick } from '../api';
import type { Player } from '../logic/room';
import type { RunAction } from '../use-room';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';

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

  const remove = (player: Player) =>
    submit(async () => {
      await run(() => kick(code, player.id));
      setAsking(null);
    });

  return (
    <section class="card" aria-labelledby="players-title">
      <h2 id="players-title">Игроки: {players.length}</h2>
      <ul class="players">
        {players.map((player) => (
          <li key={player.id}>
            <span class="player-name">{player.name}</span>
            {player.id === meId && <span class="tag">ты</span>}
            {player.is_host && <span class="tag">ведущий</span>}
            {canKick && !player.is_host && asking !== player.id && (
              <button
                type="button"
                class="small"
                aria-label={`Убрать: ${player.name}`}
                onClick={() => setAsking(player.id)}
              >
                Убрать
              </button>
            )}
            {asking === player.id && (
              <div class="confirm">
                <p>Убрать из комнаты? Вернуться в неё будет нельзя.</p>
                <button
                  type="button"
                  class="small danger"
                  disabled={busy}
                  onClick={() => void remove(player)}
                >
                  Убрать
                </button>
                <button type="button" class="small" onClick={() => setAsking(null)}>
                  Отмена
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <ActionError error={error} onRetry={retry} />
    </section>
  );
}
