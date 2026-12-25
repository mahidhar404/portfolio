import { buildSculpture, SCULPTURE_FRAGMENT, SCULPTURE_VERTEX } from "./sculpture";
import { SPACE } from "./space";
import { buildForm, random, type Form } from "./shapes";

/** Everything a frame needs to know. Set by React, read by the loop. */
export interface FieldState {
  form: Form;
  dark: boolean;
  /** Where the form sits, in screen units from -1 to 1, and how large it is. */
  x: number;
  y: number;
  scale: number;
  strength: number;
  /** Whether the solid form is standing. It is drawn, and undrawn, in one stroke. */
  solid: boolean;
  /** Where evidence flows to, or null when nobody has asked anything. */
  sink: readonly [number, number] | null;
}

const VERTEX = `#version 300 es
in vec3 aFrom;
in vec3 aTo;
in vec4 aSeed;
uniform float uTime, uMix, uFlow, uPixels, uStrength;
uniform vec2 uSink;
${SPACE}uniform vec3 uInk[5];
out vec4 vColour;

void main() {
  // Each point leaves a little after its neighbour, so a change ripples through.
  float go = smoothstep(0.0, 1.0, clamp(uMix * 1.6 - aSeed.x * 0.6, 0.0, 1.0));
  vec3 p = mix(aFrom, aTo, go);
  float loose = sin(go * 3.14159);
  p += loose * 0.45 * vec3(sin(aSeed.y * 40.0 + p.y * 3.0), cos(aSeed.z * 40.0 + p.x * 3.0), sin(aSeed.w * 40.0));
  p += 0.012 * sin(uTime * 0.9 + aSeed.yzw * 60.0);

  float hueAt = fract(atan(p.y, p.x) / 6.28318 + length(p) * 0.16 + uTime * 0.012) * 5.0;

  p = place(p) * uScale;
  float depth = CAMERA - p.z;
  vec4 spot = project(p);
  vec2 at = spot.xy;

  // A share of the points streams out of the form and into the answer.
  float streaming = step(aSeed.w, 0.14) * uFlow;
  float along = fract(uTime * (0.16 + aSeed.y * 0.14) + aSeed.z);
  vec2 bend = vec2(0.0, (aSeed.x - 0.5) * 0.7) * sin(along * 3.14159);
  at = mix(at, mix(at, uSink, along * along) + bend, streaming);

  gl_Position = vec4(at, mix(spot.z, -0.9, streaming), 1.0);
  float near = clamp((5.6 - depth) / 2.8, 0.12, 1.0);
  gl_PointSize = uPixels * (0.9 + aSeed.x * aSeed.x * 3.0) * (0.55 + near * 1.1) * (1.0 + streaming * 0.5);

  int first = int(hueAt);
  vec3 ink = mix(uInk[first % 5], uInk[(first + 1) % 5], smoothstep(0.25, 0.75, fract(hueAt)));
  float twinkle = 0.78 + 0.22 * sin(uTime * 1.7 + aSeed.y * 50.0);
  float fade = mix(1.0, sin(along * 3.14159) * 1.5, streaming);
  vColour = vec4(ink, near * twinkle * uStrength * fade);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
in vec4 vColour;
uniform float uDark;
out vec4 colour;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float body = smoothstep(1.0, 0.0, r);
  body = mix(body, body * body, uDark);
  float a = vColour.a * body;
  // Light adds on a dark page and covers on a white one.
  colour = vec4(vColour.rgb * a, a * (1.0 - uDark));
}`;

/** Saffron, rani, indigo, peacock, leaf. */
const INKS = {
  dark: [1, 0.55, 0.1, 1, 0.17, 0.5, 0.38, 0.36, 1, 0.05, 0.8, 0.82, 0.45, 0.88, 0.42],
  light: [0.93, 0.4, 0, 0.82, 0.05, 0.36, 0.24, 0.2, 0.82, 0, 0.48, 0.54, 0.12, 0.54, 0.25],
};

function compile(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

const MORPH_SECONDS = 1.9;
const DRAW_SECONDS = 3.2;
const TURN = Math.PI * 2;

/** The uniforms both programs read, so that they always agree. */
interface Shared {
  time: number;
  scale: number;
  place: readonly [number, number];
  turn: readonly [number, number, number];
  flow: number;
  dark: boolean;
}

function share(gl: WebGL2RenderingContext, program: WebGLProgram): (values: Shared) => void {
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const at = {
    time: uniform("uTime"),
    ratio: uniform("uRatio"),
    scale: uniform("uScale"),
    place: uniform("uPlace"),
    turn: uniform("uTurn"),
    flow: uniform("uFlow"),
    dark: uniform("uDark"),
    ink: uniform("uInk"),
  };
  return ({ time, scale, place, turn, flow, dark }) => {
    gl.uniform1f(at.time, time);
    gl.uniform1f(at.ratio, gl.drawingBufferWidth / Math.max(1, gl.drawingBufferHeight));
    gl.uniform1f(at.scale, scale);
    gl.uniform2f(at.place, ...place);
    gl.uniform3f(at.turn, ...turn);
    gl.uniform1f(at.flow, flow);
    gl.uniform1f(at.dark, dark ? 1 : 0);
    gl.uniform3fv(at.ink, dark ? INKS.dark : INKS.light);
  };
}

export interface FieldHandle {
  /** Show a change of state now, if nothing is moving. */
  refresh: () => void;
  setStill: (still: boolean) => void;
  stop: () => void;
}

/**
 * Draw the field into `canvas` until the returned handle is stopped.
 *
 * Returns null when WebGL 2 is missing: the page is complete without the field.
 * While still, it draws only when something changed, and nothing moves.
 */
export function startField(
  canvas: HTMLCanvasElement,
  state: FieldState,
  { count, still: startStill }: { count: number; still: boolean },
): FieldHandle | null {
  let still = startStill;
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const program = gl ? compile(gl, VERTEX, FRAGMENT) : null;
  const solid = gl ? compile(gl, SCULPTURE_VERTEX, SCULPTURE_FRAGMENT) : null;
  if (!gl || !program || !solid) return null;

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const at = {
    mix: uniform("uMix"),
    pixels: uniform("uPixels"),
    strength: uniform("uStrength"),
    sink: uniform("uSink"),
  };
  const setPoints = share(gl, program);
  const setSolid = share(gl, solid);
  const drawnAt = gl.getUniformLocation(solid, "uDrawn");
  const growAt = gl.getUniformLocation(solid, "uGrow");
  const haloAt = gl.getUniformLocation(solid, "uHalo");

  const mesh = buildSculpture();
  const body = gl.createVertexArray();
  gl.bindVertexArray(body);
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
  const faces = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
  for (const [name, size, offset] of [
    ["aCentre", 3, 0],
    ["aNormal", 3, 12],
    ["aLine", 2, 24],
  ] as const) {
    const location = gl.getAttribLocation(solid, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 32, offset);
  }

  const cloud = gl.createVertexArray();
  gl.bindVertexArray(cloud);

  const buffers = new Map<Form, WebGLBuffer>();
  const bufferOf = (form: Form): WebGLBuffer | null => {
    const known = buffers.get(form);
    if (known) return known;
    const made = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, made);
    gl.bufferData(gl.ARRAY_BUFFER, buildForm(form, count), gl.STATIC_DRAW);
    buffers.set(form, made);
    return made;
  };
  const feed = (name: string, buffer: WebGLBuffer | null, size: number): void => {
    const location = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
  };

  const next = random(1);
  const seeds = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, seeds);
  gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: count * 4 }, next), gl.STATIC_DRAW);
  feed("aSeed", seeds, 4);

  let from: Form = state.form;
  let to: Form = state.form;
  let morph = 1;
  let drawn = 0;
  let spin = 0;
  const shown = { x: state.x, y: state.y, scale: state.scale, strength: 0, flow: 0, face: 1 };
  const sink = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0, toX: 0, toY: 0 };
  const point = (): void => {
    gl.bindVertexArray(cloud);
    feed("aFrom", bufferOf(from), 3);
    feed("aTo", bufferOf(to), 3);
  };
  point();

  const resize = (): void => {
    const density = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(program);
    gl.uniform1f(at.pixels, density * Math.max(1, Math.min(1.7, canvas.clientHeight / 620)));
  };
  resize();

  let last = performance.now();
  let time = 8;
  let frame = 0;

  const draw = (now: number): void => {
    const step = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!still) time += step;
    const ease = still ? 1 : 1 - Math.exp(-step * 3.2);

    // A new form waits for the last change to land, so nothing ever jumps.
    if (morph >= 1 && state.form !== to) {
      from = to;
      to = state.form;
      morph = 0;
      point();
    }
    if (morph < 1) morph = still ? 1 : Math.min(1, morph + step / MORPH_SECONDS);

    shown.x += (state.x - shown.x) * ease;
    shown.y += (state.y - shown.y) * ease;
    shown.scale += (state.scale - shown.scale) * ease;
    shown.strength += (state.strength - shown.strength) * ease;
    shown.flow += ((state.sink && !still ? 1 : 0) - shown.flow) * ease;
    if (state.sink) [sink.x, sink.y] = state.sink;
    pointer.x += (pointer.toX - pointer.x) * ease;
    pointer.y += (pointer.toY - pointer.y) * ease;

    const goal = state.solid ? 1 : 0;
    const stroke = still ? 1 : step / (state.solid ? DRAW_SECONDS : 0.9);
    drawn += Math.max(-stroke, Math.min(stroke, goal - drawn));
    // The solid form sways so its face stays towards you; the others keep turning.
    if (state.solid) spin += (Math.round(spin / TURN) * TURN - spin) * ease;
    else if (!still) spin += step * 0.12;
    const face = to === "kolam" ? 1 : 0;
    shown.face += (face - shown.face) * ease;

    const shared: Shared = {
      time,
      scale: shown.scale,
      place: [shown.x, shown.y],
      turn: [
        spin + 0.42 * Math.sin(time * 0.23) * shown.face + pointer.x * 0.7,
        -0.42 + 0.12 * Math.sin(time * 0.31) + pointer.y * 0.5,
        time * 0.06 * shown.face,
      ],
      flow: shown.flow,
      dark: state.dark,
    };

    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);

    if (drawn > 0) {
      gl.useProgram(solid);
      gl.bindVertexArray(body);
      setSolid(shared);
      // Slow at both ends, like a hand.
      gl.uniform1f(drawnAt, drawn * drawn * (3 - 2 * drawn));
      gl.uniform1f(growAt, 1);
      gl.uniform1f(haloAt, 0);
      gl.disable(gl.BLEND);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
      if (state.dark) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.depthMask(false);
        gl.uniform1f(growAt, 3.2);
        gl.uniform1f(haloAt, 1);
        gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
      }
    }

    gl.useProgram(program);
    gl.bindVertexArray(cloud);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, state.dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    setPoints(shared);
    gl.uniform1f(at.mix, morph);
    gl.uniform1f(at.strength, shown.strength);
    gl.uniform2f(at.sink, sink.x, sink.y);
    gl.drawArrays(gl.POINTS, 0, count);
  };

  const loop = (now: number): void => {
    draw(now);
    frame = requestAnimationFrame(loop);
  };
  const wake = (): void => {
    cancelAnimationFrame(frame);
    last = performance.now();
    if (!document.hidden) frame = requestAnimationFrame(still ? draw : loop);
  };
  const follow = (event: PointerEvent): void => {
    if (still || event.pointerType !== "mouse") return;
    pointer.toX = event.clientX / window.innerWidth - 0.5;
    pointer.toY = event.clientY / window.innerHeight - 0.5;
  };
  const refresh = (): void => {
    if (still) wake();
  };
  const refit = (): void => {
    resize();
    refresh();
  };

  window.addEventListener("resize", refit);
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("pointermove", follow, { passive: true });
  wake();

  return {
    refresh,
    setStill: (next) => {
      still = next;
      wake();
    },
    stop: () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", refit);
      window.removeEventListener("pointermove", follow);
      document.removeEventListener("visibilitychange", wake);
      // Not loseContext(): a canvas that is reused, as StrictMode does, would get
      // the same dead context back.
      for (const buffer of [...buffers.values(), seeds, corners, faces]) gl.deleteBuffer(buffer);
      gl.deleteVertexArray(body);
      gl.deleteVertexArray(cloud);
      gl.deleteProgram(program);
      gl.deleteProgram(solid);
    },
  };
}
