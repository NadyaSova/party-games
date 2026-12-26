import { useEffect, useState } from 'preact/hooks';
import { currentSession, forgetSession, roomState } from './api';
import { toGameError, type GameError } from './logic/errors';
import type { RoomState } from './logic/room';
import { isHostUrl, isRoomCode, roomCodeFromUrl } from './logic/room-code';
import { hostPath, roomPath } from './room-link';
import { HostScreen } from './screens/host';
import { JoinScreen } from './screens/join';
import { RoomScreen } from './screens/room';
import { StartScreen } from './screens/start';

type Screen =
  | { name: 'start'; code?: string; notice?: string }
  | { name: 'opening'; code: string }
  | { name: 'offline'; code: string; message: string }
  | { name: 'join'; code: string; notice?: string }
  | { name: 'host' }
  | { name: 'room'; state: RoomState };

function firstScreen(): Screen {
  const code = roomCodeFromUrl(location.search);
  if (isRoomCode(code)) return { name: 'opening', code };
  return isHostUrl(location.search) ? { name: 'host' } : { name: 'start', code };
}

export function App() {
  const [screen, setScreen] = useState<Screen>(firstScreen);

  // Адрес страницы помнит комнату: после обновления человек возвращается в неё.
  const enter = (state: RoomState) => {
    history.replaceState(null, '', roomPath(state.code));
    setScreen({ name: 'room', state });
  };
  const toStart = (notice?: string) => {
    history.replaceState(null, '', roomPath());
    setScreen(notice ? { name: 'start', notice } : { name: 'start' });
  };

  // Адрес ведущего остаётся в строке браузера: его можно сохранить в закладки.
  const toHost = () => {
    history.replaceState(null, '', hostPath());
    setScreen({ name: 'host' });
  };

  const openingCode = screen.name === 'opening' ? screen.code : null;
  useEffect(() => {
    if (openingCode === null) return;
    let alive = true;
    void open(openingCode).then((next) => {
      if (!alive) return;
      if (next.name === 'room') enter(next.state);
      else setScreen(next);
    });
    return () => {
      alive = false;
    };
  }, [openingCode]);

  const onGone = async (code: string, error: GameError) => {
    if (error.code === 'user_gone' || error.code === 'not_signed_in') {
      await forgetSession();
      setScreen({ name: 'join', code, notice: 'Вход устарел. Напиши имя, чтобы вернуться в игру' });
    } else if (error.code === 'room_not_found') {
      toStart('Эта комната уже закрыта');
    } else {
      toStart('Ведущий убрал тебя из этой комнаты');
    }
  };

  switch (screen.name) {
    case 'start':
      return (
        <StartScreen
          initialCode={screen.code ?? ''}
          notice={screen.notice ?? ''}
          onCode={(code) => setScreen({ name: 'opening', code })}
          onHost={toHost}
        />
      );
    case 'opening':
      return (
        <main class="screen centered">
          <p role="status">
            Открываю комнату…
          </p>
        </main>
      );
    case 'offline':
      return (
        <main class="screen centered">
          <p role="alert">
            {screen.message}
          </p>
          <button
            type="button"
            class="primary"
            onClick={() => setScreen({ name: 'opening', code: screen.code })}
          >
            Повторить
          </button>
        </main>
      );
    case 'join':
      return (
        <JoinScreen
          code={screen.code}
          notice={screen.notice ?? ''}
          onJoined={enter}
          onKicked={toStart}
          onBack={() => toStart()}
        />
      );
    case 'host':
      return <HostScreen onCreated={enter} onBack={() => toStart()} />;
    case 'room':
      return (
        <RoomScreen
          key={screen.state.channel}
          initial={screen.state}
          onGone={(error) => void onGone(screen.state.code, error)}
          onHome={() => toStart()}
        />
      );
  }
}

/** Если этот браузер уже в комнате, сразу возвращает в неё. Иначе спрашивает имя. */
async function open(code: string): Promise<Screen> {
  try {
    if (!(await currentSession())) return { name: 'join', code };
    return { name: 'room', state: await roomState(code) };
  } catch (error) {
    const { code: reason, message } = toGameError(error);
    // Кто ещё не входил, кого убрали или чья комната удалена — точный ответ даст вход по имени.
    if (reason === 'not_in_room' || reason === 'not_signed_in') return { name: 'join', code };
    return { name: 'offline', code, message };
  }
}
