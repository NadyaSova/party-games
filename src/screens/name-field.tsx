interface Props {
  value: string;
  onChange: (value: string) => void;
}

export function NameField({ value, onChange }: Props) {
  return (
    <>
      <label for="player-name">Твоё имя в игре</label>
      <input
        id="player-name"
        class="field"
        value={value}
        onInput={(event) => onChange(event.currentTarget.value)}
        maxLength={20}
        autocomplete="nickname"
        spellcheck={false}
      />
    </>
  );
}
