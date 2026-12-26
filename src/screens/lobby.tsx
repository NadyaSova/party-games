import { useState } from 'preact/hooks';
import { setToy, startRound } from '../api';
import { canFinish } from '../logic/final';
import { startBlocker, type LobbyState } from '../logic/room';
import { QrCode } from '../qr';
import { roomLink } from '../room-link';
import type { RunAction } from '../use-room';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';
import { FinishGame } from './finish-game';
import { Players } from './players';
import { Rename } from './rename';
import { Bottom, ScreenHeader, Waiting } from './round-parts';
import { ToyPicker } from './toy-picker';
import { WordsLeft } from './words-left';

interface Props {
  state: LobbyState;
  run: RunAction;
}

export function Lobby({ state, run }: Props) {
  const { me, players } = state;
  const [changing, setChanging] = useState(false);

  if (changing) return <ChangeToy state={state} run={run} onDone={() => setChanging(false)} />;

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

      {me.is_host && <Invite code={state.code} />}

      <Players
        players={players}
        meId={me.id}
        canKick={me.is_host}
        code={state.code}
        run={run}
        onChangeToy={() => setChanging(true)}
      />

      {me.is_host ? (
        <StartRound
          code={state.code}
          playerCount={players.length}
          wordsLeft={state.words_left ?? 0}
          finishable={canFinish(players)}
          run={run}
        />
      ) : (
        <Waiting>Ждём, когда ведущий начнёт раунд</Waiting>
      )}
    </>
  );
}

/** Если ведущий начнёт раунд раньше, лобби сменится игрой, а игрушка останется прежней. */
function ChangeToy({ state, run, onDone }: Props & { onDone: () => void }) {
  const { busy, error, submit } = useSubmit();
  const mine = state.players.find(({ id }) => id === state.me.id)?.toy;

  return (
    <ToyPicker
      name={state.me.name}
      taken={state.players.filter(({ id }) => id !== state.me.id).map(({ toy }) => toy)}
      current={mine}
      busy={busy}
      busyText="Меняю…"
      error={error}
      pencil={<Rename code={state.code} name={state.me.name} run={run} />}
      onChoose={(toy) =>
        void submit(async () => {
          if (toy !== mine) await run(() => setToy(state.code, toy));
          onDone();
        })
      }
    />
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
  finishable: boolean;
  run: RunAction;
}

function StartRound({ code, playerCount, wordsLeft, finishable, run }: StartRoundProps) {
  const { busy, error, submit, retry } = useSubmit();
  const blocker = startBlocker(playerCount, wordsLeft);

  return (
    <Bottom>
      <ActionError error={error} onRetry={retry} />
      {blocker && <p role="status">{blocker}</p>}
      {wordsLeft > 0 && <WordsLeft count={wordsLeft} />}
      {finishable && <FinishGame code={code} run={run} />}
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
