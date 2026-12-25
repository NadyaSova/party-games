interface Props {
  value: string;
  onChange: (value: string) => void;
}

export function NameField({ value, onChange }: Props) {
  return (
    <input
      class="field"
      aria-label="Твоё имя в игре"
      placeholder="Твоё имя в игре"
      value={value}
      onInput={(event) => onChange(event.currentTarget.value)}
      maxLength={20}
      autocomplete="nickname"
      spellcheck={false}
    />
  );
}
