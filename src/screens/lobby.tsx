import { useState } from 'preact/hooks';
import { kick } from '../api';
import { FEW_WORDS, startBlocker, type Player, type RoomState } from '../logic/room';
import { QrCode } from '../qr';
import { roomLink } from '../room-link';
import { useSubmit } from '../use-submit';

interface Props {
  state: RoomState;
  run: (action: () => Promise<RoomState>) => Promise<void>;
}

export function Lobby({ state, run }: Props) {
  const { me, players } = state;

  return (
    <>
      <header>
        <p class="lead">Код комнаты</p>
        <h1 class="room-code">{state.code}</h1>
      </header>

      <Invite code={state.code} />

      {state.round_cancelled && (
        <p class="notice" role="status">
          Раунд отменён
        </p>
      )}

      <Players players={players} meId={me.id} canKick={me.is_host} code={state.code} run={run} />

      {me.is_host ? (
        <StartRound playerCount={players.length} wordsLeft={state.words_left ?? 0} />
      ) : (
        <p class="notice">Ждём, когда ведущий начнёт раунд</p>
      )}
    </>
  );
}

function Invite({ code }: { code: string }) {
  const link = roomLink(code);
  const [result, setResult] = useState<'copied' | 'failed' | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setResult('copied');
    } catch {
      setResult('failed');
    }
  };

  return (
    <section class="card invite" aria-label="Пригласить игроков">
      <QrCode text={link} />
      <button type="button" class="secondary" onClick={() => void copy()}>
        {result === 'copied' ? 'Ссылка скопирована' : 'Скопировать ссылку'}
      </button>
      {result === 'failed' && (
        <input
          class="field"
          readOnly
          value={link}
          aria-label="Ссылка на комнату"
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </section>
  );
}

interface PlayersProps {
  players: Player[];
  meId: number;
  canKick: boolean;
  code: string;
  run: Props['run'];
}

function Players({ players, meId, canKick, code, run }: PlayersProps) {
  const [asking, setAsking] = useState<number | null>(null);
  const { busy, error, submit } = useSubmit();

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
      {error && (
        <p class="error" role="alert">
          {error.message}
        </p>
      )}
    </section>
  );
}

function StartRound({ playerCount, wordsLeft }: { playerCount: number; wordsLeft: number }) {
  const [notice, setNotice] = useState('');
  const blocker = startBlocker(playerCount, wordsLeft);

  return (
    <section class="start-round">
      <button
        type="button"
        class="primary"
        disabled={blocker !== null}
        // impostor_start_round тратит слово, поэтому кнопка заработает вместе с экранами раунда (шаг 5).
        onClick={() => setNotice('Раунды ещё в разработке. Слово не потрачено.')}
      >
        Начать
      </button>
      <p class="hint" role="status">
        {blocker ?? notice}
      </p>
      <p class={wordsLeft < FEW_WORDS ? 'hint few-words' : 'hint'}>
        Осталось слов: {wordsLeft}
        {wordsLeft < FEW_WORDS && '. Пора пополнить'}
      </p>
    </section>
  );
}
