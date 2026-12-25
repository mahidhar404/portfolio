/** A figure worth reading first: 47%, 1.2s, 250K+, 1,000. Not a bare year or a small count. */
const FIGURE =
  /((?<![-.\w])\d[\d,.]*\d?(?:%|K\+?|M\+?|B|x|ms|s|\+)(?![a-z0-9])|(?<![-.\w])\d{1,3}(?:,\d{3})+)/i;

/** Prose with its measured results picked out, so a skim still finds the evidence. */
export function Figures({ children }: { children: string }) {
  return children.split(FIGURE).map((part, index) =>
    index % 2 === 1 ? (
      <strong key={index} className="tabular font-bold whitespace-nowrap text-hue-deep">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}
