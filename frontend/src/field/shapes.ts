import { kolamLine } from "./sculpture";

/**
 * The forms the particle field can take.
 *
 * Each builder fills `count` points, roughly inside a sphere of radius 1.6. They
 * share one ordering, so point n of one form travels to point n of the next.
 */
export const FORMS = ["kolam", "network", "helix", "clusters", "landscape"] as const;
export type Form = (typeof FORMS)[number];

type Vec3 = readonly [number, number, number];

/** Small seeded generator, so the field looks the same on every visit. */
export function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(next: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
}

function onSphere(next: () => number): Vec3 {
  const z = next() * 2 - 1;
  const angle = next() * Math.PI * 2;
  const ring = Math.sqrt(1 - z * z);
  return [ring * Math.cos(angle), ring * Math.sin(angle), z];
}

/** Dust along the kolam: most of it hugs the line, the rest drifts around it. */
function kolam(next: () => number): Vec3 {
  if (next() < 0.16) {
    const [x, y, z] = onSphere(next);
    const reach = 1.3 + next() * 0.9;
    return [x * reach, y * reach, z * reach * 0.7];
  }
  const [x = 0, y = 0, z = 0] = kolamLine(next()).at;
  const spread = next() < 0.6 ? 0.05 : 0.14;
  return [x + gaussian(next) * spread, y + gaussian(next) * spread, z + gaussian(next) * spread];
}

const LAYERS = [5, 8, 8, 6, 3] as const;

function neuron(layer: number, index: number): Vec3 {
  const size = LAYERS[layer] ?? 1;
  const angle = (index / size) * Math.PI * 2 + layer * 0.4;
  const ring = 0.32 + size * 0.075;
  return [
    (layer / (LAYERS.length - 1) - 0.5) * 2.9,
    ring * Math.cos(angle),
    ring * Math.sin(angle),
  ];
}

/** A small network: dense spheres for neurons, threads of points for the weights. */
function network(next: () => number): Vec3 {
  const layer = Math.floor(next() * LAYERS.length);
  const from = neuron(layer, Math.floor(next() * (LAYERS[layer] ?? 1)));
  if (next() < 0.42 || layer === LAYERS.length - 1) {
    const [x, y, z] = onSphere(next);
    return [from[0] + x * 0.075, from[1] + y * 0.075, from[2] + z * 0.075];
  }
  const to = neuron(layer + 1, Math.floor(next() * (LAYERS[layer + 1] ?? 1)));
  const along = next();
  return [
    from[0] + (to[0] - from[0]) * along,
    from[1] + (to[1] - from[1]) * along,
    from[2] + (to[2] - from[2]) * along,
  ];
}

/** Two strands and the rungs between them. */
function helix(next: () => number): Vec3 {
  const along = next() * 2 - 1;
  const angle = along * Math.PI * 3;
  const rung = next();
  const side = next() < 0.5 ? 1 : -1;
  const reach = rung < 0.24 ? (next() * 2 - 1) * 0.6 : side * (0.6 + gaussian(next) * 0.025);
  const height = rung < 0.24 ? Math.round(along * 18) / 18 : along;
  const twist = rung < 0.24 ? height * Math.PI * 3 : angle;
  return [
    reach * Math.cos(twist) + gaussian(next) * 0.012,
    height * 1.7,
    reach * Math.sin(twist) + gaussian(next) * 0.012,
  ];
}

const CENTRES = Array.from({ length: 9 }, (_, index): Vec3 => {
  const z = 1 - (2 * (index + 0.5)) / 9;
  const angle = index * 2.399963;
  const ring = Math.sqrt(1 - z * z);
  return [ring * Math.cos(angle) * 1.25, z * 1.15, ring * Math.sin(angle) * 1.25];
});

/** An embedding space: related things gather. */
function clusters(next: () => number): Vec3 {
  const [x, y, z] = CENTRES[Math.floor(next() * CENTRES.length)] ?? [0, 0, 0];
  const spread = next() < 0.75 ? 0.13 : 0.36;
  return [x + gaussian(next) * spread, y + gaussian(next) * spread, z + gaussian(next) * spread];
}

/** A loss landscape, with the valley every training run is looking for. */
function landscape(next: () => number): Vec3 {
  const columns = 72;
  const x = (Math.round(next() * columns) / columns) * 4.4 - 2.2;
  const z = next() * 3.4 - 1.7;
  const height =
    0.28 * Math.sin(x * 2.1) * Math.cos(z * 1.9) +
    0.12 * Math.sin(x * 4.6 + z * 3.1) -
    0.75 * Math.exp(-((x - 0.5) ** 2 + (z - 0.2) ** 2) * 2.2);
  return [x, height - 0.1, z];
}

const BUILDERS: Record<Form, (next: () => number) => Vec3> = {
  kolam,
  network,
  helix,
  clusters,
  landscape,
};

export function buildForm(form: Form, count: number): Float32Array {
  const next = random(FORMS.indexOf(form) + 7);
  const points = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) points.set(BUILDERS[form](next), index * 3);
  return points;
}
