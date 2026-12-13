import * as THREE from 'three';

/** Draw the sky behind the terrain. Distant outcrops reuse one G7 mesh
 * with varied scale and rotation, without extending the shadow frustum. */
export function skyline(scene: THREE.Scene, cave: boolean, rear: number, rock: THREE.Group, daylight = false) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(85, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { cave: { value: cave }, daylight: { value: daylight } },
    vertexShader: `
      varying vec3 ray;
      varying float sunElevation;
      void main() {
        ray = position - cameraPosition;
        // Keep the camp sunset below the mission card on narrow screens.
        float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
        sunElevation = mix(-.009, .055, smoothstep(.64, 1., aspect));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform bool cave;
      uniform bool daylight;
      varying vec3 ray;
      varying float sunElevation;
      void main() {
        vec3 d = normalize(ray);
        float h = smoothstep(-.035, .16, d.y);
        vec3 horizon = cave ? vec3(.43,.79,.92) : vec3(1.,.73,.44);
        vec3 zenith = cave ? vec3(.11,.18,.40) : vec3(.69,.28,.34);
        if (daylight) { horizon = vec3(1.,.91,.73); zenith = vec3(.29,.71,.91); }
        vec3 colour = mix(horizon,zenith,h);
        vec3 delta = d - normalize(vec3(.217,cave ? .055 : sunElevation,-1.));
        float halo = dot(delta,delta);
        colour += (cave ? vec3(.15,.3,.4) : vec3(.24,.16,.06)) * exp(-halo*45.);
        if (!cave) colour = mix(colour,vec3(1.,.94,.68),1.-smoothstep(.0011,.0013,halo));
        gl_FragColor = vec4(colour,1.);
      }`,
  }));
  sky.name = cave ? 'Light above the grotto' : 'Last light at camp';
  // Draw only in the gaps left in the depth buffer by opaque terrain.
  sky.renderOrder = 2;
  scene.add(sky);

  const source = rock.getObjectByProperty('isMesh', true);
  if (!(source instanceof THREE.Mesh)) return;
  rock.updateWorldMatrix(true, true);
  const ridge: [number, number, number, number][] = cave ? [
    [-12, 11, 6, -.2], [-7.8, 11, 7.1, .6], [-4.85, 10.3, 4.7, -.4],
    [11.4, 11.7, 5.4, .48], [15, 11.5, 7.5, -.7],
    [-2, 17, 3.3, .5], [3.1, 17, 1.86, -.45], [8.6, 16.7, 2.6, .35],
  ] : [
    [-7, 12, 3.2, .4], [-2.35, 11.45, 2.3, -.42], [1.55, 14.2, 2.76, .3],
    [6.9, 12.7, 3.35, -.26], [10.64, 11.8, 2.66, .63], [15, 10, 2.5, -.32],
    [-8, 17, 3.4, .25], [-1, 18, 2.9, .12], [5, 18, 3.45, -.2], [11, 18, 3.2, -.54],
  ];
  const material = source.material.clone();
  material.side = THREE.FrontSide;
  const rocks = new THREE.InstancedMesh(source.geometry, material, ridge.length);
  source.geometry.addEventListener('dispose', () => rocks.dispose());
  const baseHeight = new THREE.Box3().setFromObject(rock).getSize(new THREE.Vector3()).y;
  const pose = new THREE.Object3D();
  ridge.forEach(([x, depth, height, yaw], i) => {
    pose.position.set(x, -.35, rear + 1.5 - depth);
    pose.rotation.y = yaw;
    pose.scale.setScalar(height / baseHeight);
    pose.updateMatrix();
    rocks.setMatrixAt(i, pose.matrix.multiply(source.matrixWorld));
  });
  rocks.name = 'Beyond the trail';
  scene.add(rocks);
}
