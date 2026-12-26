import { useRef, useState } from 'preact/hooks';
import { rename } from '../api';
import { Pencil } from '../art';
import { saveName } from '../saved-name';
import type { RunAction } from '../use-room';
import { useSubmit } from '../use-submit';
import { ActionError } from './action-error';
import { NameField } from './name-field';

/** Карандаш рядом с именем. */
export function EditName({ onClick, disabled = false }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" class="edit-name" aria-label="Исправить имя" disabled={disabled} onClick={onClick}>
      <Pencil />
    </button>
  );
}

interface Props {
  code: string;
  name: string;
  run: RunAction;
}

/** В комнате карандаш открывает окно, где игрок исправляет своё имя. */
export function Rename({ code, name, run }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState(name);
  const { busy, error, submit, retry } = useSubmit();

  const open = () => {
    setValue(name);
    dialogRef.current?.showModal();
  };

  const save = () =>
    submit(async () => {
      if (value.trim() !== name) {
        await run(async () => {
          const state = await rename(code, value);
          saveName(state.me.name);
          return state;
        });
      }
      dialogRef.current?.close();
    });

  return (
    <>
      <EditName onClick={open} />
      <dialog ref={dialogRef} class="manage finish" aria-labelledby="rename-title">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <h2 id="rename-title">Исправить имя</h2>
          <NameField value={value} onChange={setValue} />
          <ActionError error={error} onRetry={retry} />
          <div class="pair">
            <button type="button" class="outline" onClick={() => dialogRef.current?.close()}>
              Отмена
            </button>
            <button type="submit" class="primary" disabled={busy || !value.trim()}>
              {busy ? 'Сохраняю…' : 'Сохранить'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
