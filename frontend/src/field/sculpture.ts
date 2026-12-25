import { SPACE } from "./space";

/**
 * The solid form in the hero: a kolam drawn in space.
 *
 * A kolam is one unbroken line that loops around a set of dots. This one winds
 * around a ring, closing only after five trips, so it passes over and under
 * itself and every dot ends up inside a loop.
 */
const WINDS = 5;
const LOOPS = 14;
const RING = 1;
const SWING = 0.44;
const DOTS = 28;

/** Position on the line, and the direction pointing away from the ring's core. */
export function kolamLine(along: number): { at: number[]; out: number[] } {
  const angle = along * Math.PI * 2 * WINDS;
  const loop = along * Math.PI * 2 * LOOPS;
  const out = [Math.cos(loop) * Math.cos(angle), Math.cos(loop) * Math.sin(angle), Math.sin(loop)];
  const [x = 0, y = 0, z = 0] = out;
  return {
    at: [RING * Math.cos(angle) + x * SWING, RING * Math.sin(angle) + y * SWING, z * SWING],
    out,
  };
}

const SEGMENTS = 1800;
const SIDES = 12;
/** Floats per vertex: centre, normal, place on the line, radius. */
const STRIDE = 8;

function cross(a: number[], b: number[]): number[] {
  const [ax = 0, ay = 0, az = 0] = a;
  const [bx = 0, by = 0, bz = 0] = b;
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

function unit(v: number[]): number[] {
  const size = Math.hypot(...v) || 1;
  return v.map((part) => part / size);
}

export function buildSculpture(): { vertices: Float32Array; indices: Uint16Array } {
  const vertices: number[] = [];
  const indices: number[] = [];

  const grid = (rows: number, columns: number, first: number): void => {
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const a = first + row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  };

  for (let segment = 0; segment <= SEGMENTS; segment += 1) {
    const along = segment / SEGMENTS;
    const { at, out } = kolamLine(along);
    const ahead = kolamLine(along + 1e-4).at;
    const side = cross(unit(ahead.map((part, axis) => part - (at[axis] ?? 0))), out);
    for (let step = 0; step <= SIDES; step += 1) {
      const angle = (step / SIDES) * Math.PI * 2;
      const normal = out.map(
        (part, axis) => part * Math.cos(angle) + (side[axis] ?? 0) * Math.sin(angle),
      );
      vertices.push(...at, ...normal, along, 0.034);
    }
  }
  grid(SEGMENTS, SIDES, 0);

  for (let dot = 0; dot < DOTS; dot += 1) {
    const angle = ((dot + 0.5) / DOTS) * Math.PI * 2;
    const first = vertices.length / STRIDE;
    for (let row = 0; row <= 10; row += 1) {
      for (let column = 0; column <= 14; column += 1) {
        const polar = (row / 10) * Math.PI;
        const turn = (column / 14) * Math.PI * 2;
        vertices.push(RING * Math.cos(angle), RING * Math.sin(angle), 0);
        vertices.push(Math.sin(polar) * Math.cos(turn), Math.sin(polar) * Math.sin(turn));
        // A place on the line of -1 marks a dot, and the fraction says which one.
        vertices.push(Math.cos(polar), -1 - dot / DOTS, 0.036);
      }
    }
    grid(10, 14, first);
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

export const SCULPTURE_VERTEX = `#version 300 es
in vec3 aCentre;
in vec3 aNormal;
in vec2 aLine;
uniform float uGrow;
${SPACE}
out vec3 vNormal;
out vec3 vView;
out float vLine;
out vec2 vAround;
void main() {
  vec3 p = place(aCentre + aNormal * aLine.y * uGrow) * uScale;
  vNormal = place(aNormal);
  vView = vec3(0.0, 0.0, CAMERA) - p;
  vLine = aLine.x;
  vAround = aCentre.xy;
  gl_Position = project(p);
}`;

export const SCULPTURE_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vView;
in float vLine;
in vec2 vAround;
uniform float uTime, uDrawn, uDark, uFlow, uHalo;
uniform vec3 uInk[5];
out vec4 colour;

vec3 ink(float at) {
  float five = fract(at) * 5.0;
  int first = int(five);
  return mix(uInk[first % 5], uInk[(first + 1) % 5], smoothstep(0.15, 0.85, fract(five)));
}

// The room the lacquer reflects: a window overhead, a strip to the side, a warm floor.
float room(vec3 r) {
  float window = smoothstep(0.55, 0.75, r.y) * smoothstep(0.75, 0.35, abs(r.x + 0.15));
  float strip = smoothstep(0.1, 0.0, abs(r.x - 0.72)) * smoothstep(0.9, 0.2, abs(r.y));
  return window * 1.1 + strip * 0.9;
}

void main() {
  bool dot_ = vLine < 0.0;
  // The line is drawn in one stroke; each dot is set down before it starts.
  if (dot_ ? (-vLine - 1.0) > uDrawn * 3.0 : vLine > uDrawn) discard;

  // Taken per pixel: a vertex on either side of the wrap would blend every colour.
  float around = atan(vAround.y, vAround.x) / 6.28318;
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vView);
  float facing = max(dot(n, v), 0.0);

  // Signals running along the line, and the bright tip while it is being drawn.
  float run = fract(vLine * 7.0 - uTime * 0.09);
  float signal = dot_ ? 0.0 : pow(run, 14.0) * smoothstep(1.0, 0.985, run) * (0.75 + uFlow * 1.2);
  if (!dot_ && uDrawn < 0.999) signal += exp(-(uDrawn - vLine) * 70.0) * 1.6;
  vec3 pigment = dot_ ? uInk[0] : ink(around + 0.5 + uTime * 0.01);

  if (uHalo > 0.5) {
    float glow = pow(facing, 2.5) * (dot_ ? 0.34 : signal * 0.55) * uDark;
    colour = vec4(mix(pigment, vec3(1.0, 0.85, 0.65), 0.2) * glow, 0.0);
    return;
  }

  vec3 key = normalize(vec3(-0.45, 0.8, 0.65));
  float light = max(dot(n, key), 0.0);
  float under = max(dot(n, normalize(vec3(0.7, -0.6, 0.2))), 0.0);
  float rim = pow(1.0 - facing, 3.0);
  vec3 r = reflect(-v, n);
  float far = clamp((length(vView) - 3.0) / 2.4, 0.0, 1.0);

  vec3 body = pigment * (mix(0.34, 0.1, uDark) + light * 0.85);
  body += ink(around + 0.8) * under * 0.35;
  body += room(r) * mix(vec3(1.0), pigment, 0.25) * 0.8;
  body += pow(max(dot(r, key), 0.0), 60.0) * 0.9;
  body += rim * mix(pigment, vec3(1.0), 0.25) * mix(0.15, 0.7, uDark);
  body *= mix(1.0, 0.3, far * uDark);
  if (dot_) body = mix(body, uInk[0] * 1.25, 0.55 * uDark);
  body = mix(body, mix(pigment, vec3(1.0, 0.95, 0.85), 0.75) * 1.3, clamp(signal, 0.0, 1.0));
  // Distance fades to the page: into the dark at night, into paper by day.
  body = mix(body, mix(vec3(0.93, 0.92, 0.94), body, uDark), far * 0.45);
  colour = vec4(body, 1.0);
}`;
