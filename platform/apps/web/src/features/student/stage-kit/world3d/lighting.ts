import * as THREE from 'three';

// Only the basin and the dressed rock receive this soft mineral bounce. The real
// PointLights (torch, hearth and lanterns) also light the animated actors and road.
export function mineralLight(scene: THREE.Scene, anchors: THREE.Vector3[]) {
  const power = { value: .85 };
  const sources = { value: anchors };
  const fragment = /* glsl */ `
    varying vec3 vBasin;
    uniform vec3 seams[5];
    uniform float seamPower;
    float spill(vec3 source) {
      vec3 delta = source - vBasin;
      float falloff = max(0.0, 1.0 - dot(delta, delta) * .38);
      return falloff * falloff;
    }
  `;
  const shade: THREE.Material['onBeforeCompile'] = shader => {
    shader.uniforms.seams = sources;
    shader.uniforms.seamPower = power;
    shader.vertexShader = 'varying vec3 vBasin;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', `#include <project_vertex>
      vBasin = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = fragment + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
      float haze = spill(seams[0]) + spill(seams[1]) + spill(seams[2]) + spill(seams[3]) + spill(seams[4]);
      outgoingLight += vec3(.035, .36, .59) * haze * seamPower * (.35 + diffuseColor.rgb);
      #include <opaque_fragment>`);
  };
  // The terrain and crystal bases never move. Bake the five falloffs on the
  // dense ground grid, leaving just the pulse and tint per pixel. Chunky rock
  // faces keep fragment sampling so the highlights don't spread across facets.
  const groundShade: THREE.Material['onBeforeCompile'] = shader => {
    shader.uniforms.seamPower = power;
    shader.vertexShader = 'attribute float mineral; varying float bounce;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n bounce = mineral;');
    shader.fragmentShader = 'uniform float seamPower; varying float bounce;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight += vec3(.035, .36, .59) * bounce * seamPower * (.35 + diffuseColor.rgb);\n#include <opaque_fragment>');
  };
  scene.traverse(node => {
    if (!(node instanceof THREE.Mesh) || node instanceof THREE.InstancedMesh) return;
    if (node.geometry instanceof THREE.PlaneGeometry && node.material instanceof THREE.MeshStandardMaterial) {
      const position = node.geometry.getAttribute('position');
      const weights = new Float32Array(position.count);
      const point = new THREE.Vector3();
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i);
        for (const source of anchors) {
          const w = Math.max(0, 1 - .38 * source.distanceToSquared(point));
          weights[i] += w * w;
        }
      }
      node.geometry.setAttribute('mineral', new THREE.BufferAttribute(weights, 1));
      node.material.onBeforeCompile = groundShade;
      node.material.customProgramCacheKey = () => 'mineral-ground';
      return;
    }
    for (const m of Array.isArray(node.material) ? node.material : [node.material]) {
      if (!(m instanceof THREE.MeshStandardMaterial) || m.emissiveIntensity > 1) continue;
      m.onBeforeCompile = shade;
      m.customProgramCacheKey = () => 'mineral-bounce-1';
    }
  });
  return power;
}

export function stageSun(sun: THREE.DirectionalLight, cols: number, rows: number) {
  const radius = Math.hypot(cols / 2 + 3.5, rows / 2 + 3.5);
  sun.position.setLength(radius + 6);
  Object.assign(sun.shadow.camera, {
    left: -radius, right: radius, top: radius, bottom: -radius, near: .25, far: radius * 2 + 12,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .012;
  sun.shadow.bias = -.00019;
}
