/** A line drawing that belongs to one name: the same title always gives the same loops. */
export function Signature({ name, className }: { name: string; className?: string }) {
  let seed = 7;
  for (const letter of name) seed = (seed * 31 + (letter.codePointAt(0) ?? 0)) >>> 0;
  const petals = 5 + (seed % 7);
  const steps = 720;

  const loop = (reach: number, swing: number, turn: number): string =>
    `M${Array.from({ length: steps }, (_, index) => {
      const t = (index / steps) * Math.PI * 2;
      const r = reach * (1 + swing * Math.cos(petals * t + turn));
      const a = t + 0.22 * Math.sin(petals * t + turn);
      return `${(200 + r * Math.cos(a)).toFixed(1)} ${(200 + r * Math.sin(a)).toFixed(1)}`;
    }).join("L")}Z`;

  return (
    <svg viewBox="0 0 400 400" className={className} fill="none" aria-hidden="true">
      {Array.from({ length: 9 }, (_, index) => (
        <path
          key={index}
          d={loop(44 + index * 14, 0.42 - index * 0.022, (index % 2) * Math.PI)}
          stroke="var(--hue)"
          strokeWidth="1.4"
          opacity={0.3 + index * 0.075}
        />
      ))}
    </svg>
  );
}
