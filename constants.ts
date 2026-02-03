import { FrequencyBand, VisualParam, ModulationRoute, ParticleConfig } from './types';

// --- VAPOR SHADERS (Particles) ---
export const VAPOR_VERTEX_SHADER = `
uniform float uTime;
uniform float uBass;
uniform float uMid;
uniform float uHigh;
uniform float uDistortionStrength;
uniform float uDirection; 
uniform float uShock; // Trigger: Tremble/Earthquake
uniform float uChaos; // Trigger: Random scattering

attribute float aScale;
attribute vec3 aVelocity;
attribute float aLife;
attribute vec3 aRandom; // Stable random per particle

varying float vAlpha;
varying float vLife;

void main() {
    float lifeCycle = mod(uTime * 0.1 + aLife, 1.0);
    vLife = lifeCycle;
    vec3 pos = position;
    
    // Physics: Directional Movement
    // Fire accelerates up, Snow drifts down constantly
    float speedMultiplier = 1.0 + (uBass * 0.5);
    pos.y += (lifeCycle * 15.0 * uDirection) * speedMultiplier;
    
    // Curl Noise / Spirals
    float angle = uTime * 0.5 + pos.y * 0.2;
    float radius = 2.0 + (uBass * 3.0);
    
    // Apply Chaos Trigger (scatter particles)
    vec3 chaosOffset = aRandom * uChaos * 10.0;
    pos += chaosOffset;
    
    pos.x += cos(angle) * radius * lifeCycle;
    pos.z += sin(angle) * radius * lifeCycle;
    
    // Brutal Shock Effect (Vibration)
    float shake = sin(uTime * 50.0 + pos.y) * uShock * 2.0;
    pos.x += shake;
    pos.z += shake;
    
    // Turbulence
    pos.x += sin(pos.y * 2.0 + uTime) * uDistortionStrength * uMid;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    
    // Scale Logic
    float audioScale = 1.0 + (uBass * 1.0);
    gl_PointSize = (aScale * audioScale * (1.0 - lifeCycle) * 300.0) / -mvPosition.z;
    
    gl_Position = projectionMatrix * mvPosition;
    
    // Fade Logic: Fire fades at top, Snow fades at bottom
    vAlpha = 1.0 - smoothstep(0.0, 0.9, lifeCycle);
    if (lifeCycle < 0.1) vAlpha *= lifeCycle * 10.0; // Fade in
}
`;

export const VAPOR_FRAGMENT_SHADER = `
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform float uStrobe;
varying float vAlpha;
varying float vLife;

void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    if (length(coord) > 0.5) discard;
    
    // Color Mixing based on Life
    // Life 0.0 (Birth) -> Color 1 (Core) -> Color 2 (Edge) -> Life 1.0 (Death)
    vec3 finalColor = mix(uColor1, uColor2, vLife);
    
    // Strobe Effect (White flash)
    finalColor = mix(finalColor, vec3(1.0), uStrobe);
    
    gl_FragColor = vec4(finalColor, vAlpha);
}
`;

// --- MESH WARP SHADERS ---
export const WARP_VERTEX_SHADER = `
uniform float uTime;
uniform float uBass;
uniform float uMid;
uniform float uHigh;
uniform float uShock;
uniform float uChaos;

varying vec2 vUv;

// Simplex 2D noise (Standard optimized)
vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy) );
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1;
  i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 )) + i.x + vec3(0.0, i1.x, 1.0 ));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m ;
  m = m*m ;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

void main() {
  vUv = uv;
  vec3 pos = position;
  
  // Rhythm Pulse (Z-axis push)
  float pulse = uBass * 3.0;
  pos.z += pulse * sin(uv.x * 3.14 + uTime);
  
  // Glitch/Warp based on Noise
  float noiseVal = snoise(uv * (3.0 + uChaos * 10.0) + uTime);
  pos.x += noiseVal * (uHigh + uChaos) * 1.5;
  pos.y += noiseVal * (uMid + uShock) * 1.5;
  
  // Shock displacement
  pos.x += sin(uTime * 60.0) * uShock;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

export const WARP_FRAGMENT_SHADER = `
uniform sampler2D uTexture;
uniform float uBass;
uniform float uStrobe;
uniform float uChaos;
varying vec2 vUv;

void main() {
    vec2 uv = vUv;
    
    // Chromatic Aberration based on Bass + Chaos
    float shift = (uBass * 0.02) + (uChaos * 0.05);
    
    float r = texture2D(uTexture, uv + vec2(shift, 0.0)).r;
    float g = texture2D(uTexture, uv).g;
    float b = texture2D(uTexture, uv - vec2(shift, 0.0)).b;
    float a = texture2D(uTexture, uv).a;
    
    vec3 color = vec3(r, g, b);
    
    // Invert colors on heavy Bass hits if Chaos is high
    if (uChaos > 0.5 && uBass > 0.8) {
        color = 1.0 - color;
    }
    
    // Strobe
    color = mix(color, vec3(1.0), uStrobe);

    gl_FragColor = vec4(color, a);
    if (gl_FragColor.a < 0.1) discard;
}
`;

export const DEFAULT_ROUTES: ModulationRoute[] = [
  { id: '1', band: FrequencyBand.Bass, param: VisualParam.Scale, sensitivity: 1.2, smoothing: 0.8 },
  { id: '2', band: FrequencyBand.Mid, param: VisualParam.Distortion, sensitivity: 0.8, smoothing: 0.5 },
];

export const DEFAULT_PARTICLE_CONFIG: ParticleConfig = {
  count: 3000,
  baseColor: '#00ffff',
  secondaryColor: '#ff00ff',
  size: 1.5,
  speed: 1.0,
  spread: 5.0,
  direction: 'up'
};
