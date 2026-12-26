import { useState } from 'preact/hooks';
import { NoToy, Pencil, Toy } from '../art';
import type { GameError } from '../logic/errors';
import { TOY_NAMES, garlands } from '../logic/toys';
import { Bottom } from './round-parts';

const GARLANDS = garlands();

interface Props {
  name: string;
  /** Игрушки других игроков. */
  taken: number[];
  /** Что выбрано сначала: игрок меняет игрушку. */
  current?: number;
  busy: boolean;
  busyText: string;
  error: GameError | null;
  onChoose: (toy: number) => void;
  /** Только до входа в комнату: вернуться к имени и исправить его. */
  onEditName?: () => void;
}

/** Выбор игрушки. Если выбранную забрал кто-то другой, просит выбрать ещё раз. */
export function ToyPicker({ name, taken, current, busy, busyText, error, onChoose, onEditName }: Props) {
  const [picked, setPicked] = useState<number | null>(current ?? null);
  const lost = picked !== null && taken.includes(picked);
  const toy = lost ? null : picked;
  const message = lost
    ? 'Эту игрушку только что забрали. Выбери другую'
    : error?.code !== 'toy_taken' && error?.message;

  return (
    <div class="picker">
      <header>
        <h1>Выбери игрушку</h1>
        <div class="chosen">{toy === null ? <NoToy /> : <Toy toy={toy} />}</div>
        <p class="big">
          {name}
          {onEditName && (
            <button
              type="button"
              class="edit-name"
              aria-label="Исправить имя"
              disabled={busy}
              onClick={onEditName}
            >
              <Pencil />
            </button>
          )}
        </p>
      </header>

      <div class="garlands" role="group" aria-label="Игрушки">
        {GARLANDS.map((spots, i) => (
          <div key={i} class="garland">
            <svg class="line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 0Q50 200 100 0" vector-effect="non-scaling-stroke" />
            </svg>
            {spots.map((spot) => {
              const gone = taken.includes(spot.toy);
              return (
                <button
                  key={spot.toy}
                  type="button"
                  class="hanging"
                  style={{ left: `${spot.x * 100}%`, '--sag-here': spot.sag }}
                  aria-label={`${TOY_NAMES[spot.toy]}${gone ? ', занята' : ''}`}
                  aria-pressed={toy === spot.toy}
                  disabled={gone || busy}
                  onClick={() => setPicked(spot.toy)}
                >
                  <Toy toy={spot.toy} gone={gone} />
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <Bottom>
        {message && (
          <p class="message" role="alert">
            {message}
          </p>
        )}
        <button
          type="button"
          class="primary"
          disabled={busy || toy === null}
          onClick={() => toy !== null && onChoose(toy)}
        >
          {busy ? busyText : 'Выбрать'}
        </button>
      </Bottom>
    </div>
  );
}
