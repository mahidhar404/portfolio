/**
 * The camera, shared by the points and the solid form so that they occupy the
 * same space and can hide one another.
 */
export const SPACE = `
#define CAMERA 4.2
uniform float uRatio, uScale;
uniform vec2 uPlace;
uniform vec3 uTurn;

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

vec3 place(vec3 p) {
  p.xy = turn(uTurn.z) * p.xy;
  p.xz = turn(uTurn.x) * p.xz;
  p.yz = turn(uTurn.y) * p.yz;
  return p;
}

vec4 project(vec3 p) {
  float depth = CAMERA - p.z;
  vec2 at = p.xy * 2.3 / depth;
  at.x /= uRatio;
  return vec4(at + uPlace, depth / 5.0 - 1.0, 1.0);
}
`;
