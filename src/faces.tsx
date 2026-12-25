// Пять одинаковых лиц, и одно из них в маске.
export function Faces() {
  return (
    <svg class="faces" viewBox="0 0 300 64" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => {
        const x = 30 + i * 60;
        const masked = i === 3;
        return (
          <g key={i} class={masked ? 'face face-masked' : 'face'}>
            <circle cx={x} cy="32" r="25" />
            {masked && (
              <path
                class="mask"
                d={`M${x - 27} 23h54c1 10-6 16-14 16-7 0-10-5-13-5s-6 5-13 5c-8 0-15-6-14-16z`}
              />
            )}
            <circle class="eye" cx={x - 11} cy="30" r="3.6" />
            <circle class="eye" cx={x + 11} cy="30" r="3.6" />
            <path class="mouth" d={`M${x - 8} 45q8 6 16 0`} />
          </g>
        );
      })}
    </svg>
  );
}
