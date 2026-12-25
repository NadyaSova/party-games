import { useState } from 'preact/hooks';
import { startRound } from '../api';
import { startBlocker, type LobbyState } from '../logic/room';
import { QrCode } from '../qr';
import { roomLink } from '../room-link';
import type { RunAction } from '../use-room';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';
import { Players } from './players';
import { Bottom, ScreenHeader, Waiting } from './round-parts';
import { WordsLeft } from './words-left';

interface Props {
  state: LobbyState;
  run: RunAction;
}

export function Lobby({ state, run }: Props) {
  const { me, players } = state;

  return (
    <>
      <ScreenHeader
        title={
          <>
            Комната <span class="room-code">{state.code}</span>
          </>
        }
      >
        {state.round_cancelled ? 'Раунд отменён' : `Игроков: ${players.length}`}
      </ScreenHeader>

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
        <Waiting>Ждём, когда ведущий начнёт раунд</Waiting>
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
    <section class="invite" aria-label="Пригласить игроков">
      <QrCode text={link} />
      {result === 'failed' ? (
        <input
          class="field"
          readOnly
          value={link}
          aria-label="Ссылка на комнату"
          onFocus={(event) => event.currentTarget.select()}
        />
      ) : (
        <button type="button" class="quiet" onClick={() => void copy()}>
          {result === 'copied' ? 'Ссылка скопирована' : 'Скопировать ссылку'}
        </button>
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
    <Bottom>
      <ActionError error={error} onRetry={retry} />
      {blocker && <p role="status">{blocker}</p>}
      {wordsLeft > 0 && <WordsLeft count={wordsLeft} />}
      <button
        type="button"
        class="primary"
        disabled={busy || blocker !== null}
        onClick={() => void submit(() => run(() => startRound(code)))}
      >
        {busy ? 'Начинаю…' : 'Начать'}
      </button>
    </Bottom>
  );
}
