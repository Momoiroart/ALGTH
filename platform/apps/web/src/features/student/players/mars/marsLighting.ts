// Scene-local lighting for Full Mars. All receivers share the same few uniform objects.
// Keep Three's material maps, normal response, shadow pass, fog and tone mapping intact.
import * as THREE from 'three';
import type { Cell, RoverMap } from '@algorithmics/posn/rover';

const vertex = /* glsl */ `
  vec4 marsLocal = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    marsLocal = instanceMatrix * marsLocal;
  #endif
  vMarsPosition = (modelMatrix * marsLocal).xyz;
`;
const fields = /* glsl */ `
  varying vec3 vMarsPosition;
  uniform vec4 marsLamp, marsDocks, marsBeacons, marsCharge;
  uniform vec4 marsPulse;
  uniform vec2 marsThird;
  float marsNearest(vec2 p, vec4 pair) {
    vec2 a = p - pair.xy, b = p - pair.zw;
    return min(dot(a,a), dot(b,b));
  }
`;
const lighting = /* glsl */ `
  // Sand bounced onto the undersides and rims of the vehicle, dome and rocks.
  float marsUp = dot(normal, viewMatrix[1].xyz);
  float marsRim = 1.0 - abs(dot(normal, normalize(vViewPosition)));
  outgoingLight += diffuseColor.rgb * vec3(.22,.065,.022) *
    (1.0 - smoothstep(-.6,.7,marsUp)) * (.5 + marsRim);
  vec2 marsP = vMarsPosition.xz;
  vec2 relLamp = marsP - marsLamp.xy;
  float dock2 = marsNearest(marsP, marsDocks);
  float beacon2 = min(marsNearest(marsP, marsBeacons), dot(marsP - marsThird, marsP - marsThird));
  #ifdef MARS_PANEL
    // Repeat powers the existing path panels. A fine cyan grid breathes with the dock.
    if (marsPulse.w > 0.0 && marsUp > .85) {
      vec2 cell = abs(fract(marsP * 4.0 + .5) - .5);
      float grid = smoothstep(.445,.49,max(cell.x,cell.y));
      outgoingLight += vec3(.04,.32,.44) * grid * (.25 + .55*marsPulse.x);
    }
  #endif
  vec2 fromCharge = marsP - marsCharge.xy;
  float charge2 = dot(fromCharge,fromCharge);
  if (vMarsPosition.y < 1.45 && (dot(relLamp,relLamp) < 8.0 ||
      dock2 < 3.24 || beacon2 < 2.89 || charge2 < 17.0)) {
    // A broad honey-coloured headlamp falls off sideways and follows actual yaw.
    float ahead = dot(relLamp, marsLamp.zw);
    float across = dot(relLamp, vec2(marsLamp.w, -marsLamp.z));
    vec2 lens = vec2((ahead - 1.1) * .82, across * 1.32);
    float pool = max(0.0, 1.0 - dot(lens,lens));
    float belly = max(0.0, 1.0 - dot(relLamp,relLamp) * 1.55);
    float breath = marsPulse.x;
    float dockGlow = 1.0 - smoothstep(.18,3.24,dock2);
    float beaconGlow = 1.0 - smoothstep(.04,2.89,beacon2);
    float dockRing = 1.0 - smoothstep(.035,.18,abs(dock2 - .54));
    float signalRing = 1.0 - smoothstep(.025,.15,abs(beacon2 - .38));
    float wave = 0.0;
    if (marsCharge.w > 0.0) {
      float edge = abs(sqrt(charge2) - marsCharge.z);
      wave = marsCharge.w * (1.0 - smoothstep(.018,.12,edge)
        + .28 * (1.0 - smoothstep(.03,.38,edge)));
    }
    vec3 amber = vec3(1.0,.48,.105) * (pool*pool*(.51 + marsPulse.z*.23) + .20*belly
      + (beaconGlow*.22 + signalRing*.30) * (.52 + breath*.46 + marsPulse.y));
    vec3 ice = vec3(.16,.78,1.0) * ((.12*dockGlow + .28*dockRing) * (.64 + breath*.36)
      + .32 * (1.0 - smoothstep(.0,2.56,charge2)) + .96*wave);
    float nearSand = 1.0 - smoothstep(.24,1.45,vMarsPosition.y);
    outgoingLight += (amber + ice) * nearSand * (.54 + .46*max(0.0,marsUp)) * (.54 + .46*diffuseColor.rgb);
  }
`;

const MOTES = 160, WAKE = 32, STARS = 16, COUNT = MOTES + WAKE + STARS;
const particleVertex = /* glsl */ `
  uniform float marsTime, marsPixels;
  attribute vec4 flight;
  varying vec4 tint;
  varying float sparkle;
  void main() {
    vec3 p = position;
    float seed = float(gl_VertexID);
    sparkle = 0.0;
    float size;
    if (gl_VertexID < ${MOTES}) {
      float glint = .5 + .5*sin(marsTime*1.9 + seed*3.1);
      p.x += .65*sin(marsTime*.27 + seed);
      p.y += .13*sin(marsTime*.61 + seed*2.7);
      p.z += .28*cos(marsTime*.32 + seed);
      size = .022 + .022*glint;
      tint = vec4(mix(vec3(.92,.36,.14), vec3(1.,.88,.48), glint), .24 + .48*glint);
    } else {
      float age = marsTime - flight.w;
      bool star = gl_VertexID >= ${MOTES + WAKE};
      float t = age / (star ? .92 : .52);
      if (t < 0.0 || t >= 1.0) {
        gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 1.; return;
      }
      p += flight.xyz * age;
      if (star) {
        p.y -= 1.32*age*age;
        sparkle = 1.0;
        size = .16 * (1.0 - .52*t);
        tint = vec4(mix(vec3(.24,1.,1.), vec3(1.,.76,.22), mod(seed,2.)), 1.-t*t);
      } else {
        size = .11 + .27*t;
        tint = vec4(mix(vec3(.49,.095,.034), vec3(1.,.45,.15), t), .71*(1.-t));
      }
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
    gl_PointSize = clamp(size * marsPixels * projectionMatrix[1][1] / max(gl_Position.w, .1), 1.35, 26.);
  }
`;
const particleFragment = /* glsl */ `
  varying vec4 tint;
  varying float sparkle;
  void main() {
    vec2 p = abs(gl_PointCoord*2.0-1.0);
    float alpha = 1.0 - smoothstep(.05, 1.0, dot(p,p));
    if (sparkle > .5) {
      float star = 1.0 - smoothstep(.85,1.,sqrt(p.x)+sqrt(p.y));
      alpha = max(star, alpha*.42);
    }
    gl_FragColor = vec4(tint.rgb, tint.a*alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createMarsLighting(tile: number) {
  const third = new THREE.Vector2(100, 100);
  const lamp = new THREE.Vector4(), docks = new THREE.Vector4(), beacons = new THREE.Vector4();
  const charge = new THREE.Vector4(), pulse = new THREE.Vector4();
  const uniforms = {
    marsLamp: { value: lamp }, marsDocks: { value: docks }, marsBeacons: { value: beacons }, marsThird: { value: third },
    marsCharge: { value: charge }, marsPulse: { value: pulse },
  };
  const shade: THREE.Material['onBeforeCompile'] = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = 'varying vec3 vMarsPosition;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', '#include <project_vertex>\n' + vertex);
    shader.fragmentShader = fields + shader.fragmentShader.replace(
      '#include <opaque_fragment>', lighting + '\n#include <opaque_fragment>');
  };
  function bind(material: THREE.Material) {
    if (!(material instanceof THREE.MeshStandardMaterial) || material.onBeforeCompile === shade) return;
    material.onBeforeCompile = shade;
    material.customProgramCacheKey = () => 'mars-sand-light-v1';
    material.needsUpdate = true;
  }
  function illuminate(root: THREE.Object3D) {
    root.traverse(node => {
      if (node instanceof THREE.Mesh) {
        if (Array.isArray(node.material)) node.material.forEach(bind);
        else bind(node.material);
      }
    });
  }

  // One point draw. Only new births upload attributes; drift and finite lifetimes run on the GPU.
  const positions = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const flight = new THREE.BufferAttribute(new Float32Array(COUNT * 4), 4).setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < MOTES; i++) positions.setXYZ(i, -6 + Math.random()*18, .15 + Math.random()*3, -8 + Math.random()*12);
  const geometry = new THREE.BufferGeometry().setAttribute('position', positions).setAttribute('flight', flight);
  const clock = { value: 0 }, pixels = { value: 1 };
  const material = new THREE.ShaderMaterial({
    uniforms: { marsTime: clock, marsPixels: pixels }, vertexShader: particleVertex, fragmentShader: particleFragment,
    depthWrite: false, transparent: true,
  });
  const particles = new THREE.Points(geometry, material);
  particles.name = 'MarsStardust'; particles.frustumCulled = false;
  let cursor = 0, wakeTime = 0, waveAge = Infinity;

  function pair(out: THREE.Vector4, cells: readonly Cell[]) {
    // The first two sources share a vec4. A missing source stays well outside the play area.
    const [a,b] = cells;
    out.set(a ? a[0]*tile : 100, a ? -a[1]*tile : 100, b ? b[0]*tile : 100, b ? -b[1]*tile : 100);
  }
  function reset(map: RoverMap) {
    pair(docks, map.docks); pair(beacons, map.beacons ?? []);
    const last = map.beacons?.[2];
    third.set(last ? last[0] * tile : 100, last ? -last[1] * tile : 100);
    waveAge = Infinity; charge.set(100,100,0,0); pulse.set(.5,0,0,0);
    clock.value = cursor = wakeTime = 0;
    for (let i = MOTES; i < COUNT; i++) flight.setW(i, -10);
    flight.needsUpdate = true;
  }
  function celebrate(p: THREE.Vector3) {
    waveAge = 0; charge.set(p.x, p.z, .44, 1);
    for (let j = 0; j < STARS; j++) {
      const i = MOTES + WAKE + j, angle = j * Math.PI * 2 / STARS;
      const dx = Math.cos(angle), dz = Math.sin(angle);
      positions.setXYZ(i, p.x + dx*.48, .34, p.z + dz*.48);
      flight.setXYZW(i, dx*1.14, 1.48 + (j%4)*.27, dz*1.14, clock.value);
    }
    positions.needsUpdate = flight.needsUpdate = true;
  }
  function tick(dt: number, rover: THREE.Object3D, moving: boolean, height: number) {
    clock.value += Math.min(dt, .1);
    const t = clock.value;
    pixels.value = height * .5;
    const { x, z } = rover.position;
    const dx = Math.sin(rover.rotation.y), dz = Math.cos(rover.rotation.y);
    lamp.set(x, z, dx, dz);
    pulse.x = .5 + .5*Math.sin(t*2.7);
    pulse.y = Math.max(0, pulse.y - dt*1.45);
    pulse.z = moving ? 1 : Math.max(0, pulse.z - dt*3);
    if (waveAge < 1.2) {
      waveAge = Math.min(1.2, waveAge + dt);
      charge.z = .44 + waveAge * 2.65;
      charge.w = 1 - THREE.MathUtils.smoothstep(waveAge, .48, 1.2);
    }
    if (!moving) { wakeTime = 0; return; }
    wakeTime -= dt;
    if (wakeTime > 0) return;
    wakeTime = .045;
    for (let side = -1; side <= 1; side += 2) {
      const i = MOTES + cursor;
      cursor = (cursor + 1) % WAKE;
      positions.setXYZ(i, x - .36*dx + side*.33*dz, .195, z - .36*dz - side*.33*dx);
      flight.setXYZW(i, -.55*dx + side*.46*dz, .26 + (i%5)*.055, -.55*dz - side*.46*dx, t);
    }
    positions.needsUpdate = flight.needsUpdate = true;
  }
  return {
    particles, bind, illuminate, reset, celebrate, tick, pulse,
    signal() { pulse.y = 1; },
    lap() { pulse.w = 1; },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
