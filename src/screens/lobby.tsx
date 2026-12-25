import { useState } from 'preact/hooks';
import { startRound } from '../api';
import { startBlocker, type LobbyState } from '../logic/room';
import { QrCode } from '../qr';
import { roomLink } from '../room-link';
import type { RunAction } from '../use-room';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';
import { Players } from './players';
import { WordsLeft } from './words-left';

interface Props {
  state: LobbyState;
  run: RunAction;
}

export function Lobby({ state, run }: Props) {
  const { me, players } = state;

  return (
    <>
      <header>
        <p class="lead">Код комнаты</p>
        <h1 class="room-code">{state.code}</h1>
      </header>

      {state.round_cancelled && (
        <p class="cancelled" role="status">
          Раунд отменён
        </p>
      )}

      <Invite code={state.code} />

      <Players players={players} meId={me.id} canKick={me.is_host} code={state.code} run={run} />

      {me.is_host ? (
        <StartRound
          code={state.code}
          playerCount={players.length}
          wordsLeft={state.words_left ?? 0}
          run={run}
        />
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

interface StartRoundProps {
  code: string;
  playerCount: number;
  wordsLeft: number;
  run: RunAction;
}

function StartRound({ code, playerCount, wordsLeft, run }: StartRoundProps) {
  const { busy, error, submit, retry } = useSubmit();
  const blocker = startBlocker(playerCount, wordsLeft);

  return (
    <section class="start-round">
      <button
        type="button"
        class="primary"
        disabled={busy || blocker !== null}
        onClick={() => void submit(() => run(() => startRound(code)))}
      >
        {busy ? 'Начинаю…' : 'Начать'}
      </button>
      {blocker && (
        <p class="hint" role="status">
          {blocker}
        </p>
      )}
      <ActionError error={error} onRetry={retry} />
      <WordsLeft count={wordsLeft} />
    </section>
  );
}
