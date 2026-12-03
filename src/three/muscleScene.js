import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Procedural, bilateral muscle-region illustration. No external model or texture requests.
export function createMuscleScene(host, onSelect) {
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', '可旋转的全身肌肉位置示意模型，使用下方按钮也可操作');
  renderer.domElement.setAttribute('role', 'img');
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  camera.position.set(0, 3.7, 13.5);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 3.7, 0);
  controls.enablePan = false;
  controls.minDistance = 8;
  controls.maxDistance = 20;
  controls.minPolarAngle = Math.PI * .18;
  controls.maxPolarAngle = Math.PI * .82;
  controls.enableDamping = false;
  controls.rotateSpeed = .7;
  // One finger rotates; two fingers zoom, with scroll available around the canvas.
  scene.add(new THREE.HemisphereLight(0xe3e9e1, 0x343a31, 2.5));
  const key = new THREE.DirectionalLight(0xffeadb, 3);
  key.position.set(-4, 9, 7); scene.add(key);
  const rim = new THREE.DirectionalLight(0xb6ccdf, 2);
  rim.position.set(4, 5, -5); scene.add(rim);
  const body = new THREE.Group(); scene.add(body);
  const muscles = [], fibers = [], bones = [];
  const boneMaterial = new THREE.MeshStandardMaterial({ color: 0xbdb6a1, roughness: .78 });
  const baseMaterial = new THREE.MeshStandardMaterial({ color: 0x454c46, roughness: .9 });
  const sphere = new THREE.SphereGeometry(1, 24, 18);
  function ellipsoid(position, scale, material = boneMaterial) {
    const mesh = new THREE.Mesh(sphere, material);
    mesh.position.set(...position); mesh.scale.set(...scale); body.add(mesh);
    if (material === boneMaterial) bones.push(mesh);
    return mesh;
  }
  function bone(a, b, radius) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * .8, radius, start.distanceTo(end), 12), boneMaterial);
    mesh.position.copy(start).add(end).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.sub(start).normalize());
    body.add(mesh); bones.push(mesh);
  }
  // A tapered volume with longitudinal striations, following anatomical attachment directions.
  function muscle(id, a, b, width, depth, twist = 0) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const direction = end.clone().sub(start).normalize();
    let side = new THREE.Vector3(0, 0, 1).cross(direction).normalize();
    if (side.lengthSq() < .1) side = new THREE.Vector3(1, 0, 0);
    side.applyAxisAngle(direction, twist);
    const normal = side.clone().cross(direction).normalize();
    const rings = 22, segments = 16, positions = [], indices = [];
    function point(t, angle, lift = 1) {
      const taper = .07 + .93 * Math.pow(Math.sin(Math.PI * t), .68);
      return start.clone().lerp(end, t)
        .addScaledVector(side, Math.cos(angle) * width * taper * lift)
        .addScaledVector(normal, Math.sin(angle) * depth * taper * lift);
    }
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= segments; j++) {
      positions.push(...point(i / rings, j / segments * Math.PI * 2).toArray());
      if (i < rings && j < segments) {
        const n = i * (segments + 1) + j;
        indices.push(n, n + segments + 1, n + 1, n + 1, n + segments + 1, n + segments + 2);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ color: 0x8b8279, roughness: .68, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geometry, material); mesh.userData.muscle = id;
    body.add(mesh); muscles.push(mesh);
    const lines = [];
    for (let j = 0; j < 12; j++) for (let i = 1; i < rings - 1; i++) {
      const angle = j / 12 * Math.PI * 2;
      lines.push(...point(i / rings, angle, 1.012).toArray(), ...point((i + 1) / rings, angle, 1.012).toArray());
    }
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    const line = new THREE.LineSegments(lineGeometry, new THREE.LineBasicMaterial({ color: 0xc6b6a3, transparent: true, opacity: .16 }));
    line.userData.muscle = id; body.add(line); fibers.push(line);
  }
  // The neutral core supports the rib cage and separate front/back muscle volumes.
  ellipsoid([0, 5.25, 0], [.82, 1.03, .36], baseMaterial);
  ellipsoid([0, 4.12, 0], [.58, .6, .31], baseMaterial);
  ellipsoid([0, 3.68, 0], [.68, .38, .32]);
  bone([0, 3.7, -.31], [0, 6.28, -.25], .065);
  for (let i = 0; i < 15; i++) ellipsoid([0, 3.85 + i * .15, -.34], [.095, .055, .07]);
  bone([0, 6.2, 0], [0, 6.63, 0], .14);
  ellipsoid([0, 6.99, 0], [.31, .4, .29]);
  ellipsoid([0, 6.73, .075], [.23, .18, .23]);
  const dark = new THREE.MeshStandardMaterial({ color: 0x383c36, roughness: 1 });
  for (const s of [-1, 1]) ellipsoid([s * .12, 6.98, .258], [.074, .058, .022], dark);
  ellipsoid([0, 6.87, .285], [.035, .055, .035]);
  for (const s of [-1, 1]) {
    const p = (x,y,z) => [s*x,y,z];
    bone(p(.05,6.07,.18), p(1.02,6.0,.03), .06);
    bone(p(1.05,5.97,0), p(1.52,4.94,0), .075);
    bone(p(1.52,4.94,0), p(1.89,3.94,.04), .045);
    bone(p(1.58,4.96,.04), p(1.97,3.94,.08), .04);
    ellipsoid(p(1.55,4.94,.02), [.12,.13,.12]);
    ellipsoid(p(1.99,3.75,.07), [.14,.23,.07]);
    for (let f=0; f<4; f++) {
      const x = 1.88+f*.067;
      bone(p(x,3.69,.08),p(x+.09,3.37+Math.abs(f-1.5)*.04,.1),.025);
    }
    bone(p(1.85,3.86,.08),p(1.74,3.65,.15),.035);
    bone(p(.4,3.6,0),p(.52,1.98,0),.095);
    ellipsoid(p(.53,1.98,.12),[.14,.16,.11]);
    bone(p(.53,1.94,0),p(.58,.48,0),.065);
    bone(p(.66,1.9,-.04),p(.71,.48,0),.035);
    ellipsoid(p(.63,.28,.16),[.19,.15,.39]);
    // Shoulder caps / three distinct deltoid regions.
    muscle('deltoidFront',p(.94,6.06,.17),p(1.25,5.53,.2),.22,.18);
    muscle('deltoidSide',p(1.08,6.1,0),p(1.39,5.48,0),.22,.22);
    muscle('deltoidRear',p(.95,6.04,-.2),p(1.25,5.5,-.22),.23,.16);
    muscle('biceps',p(1.21,5.58,.17),p(1.51,5.0,.13),.17,.17);
    muscle('triceps',p(1.19,5.65,-.18),p(1.53,4.99,-.13),.21,.18);
    muscle('forearms',p(1.57,4.88,.09),p(1.94,3.99,.1),.14,.12);
    muscle('forearms',p(1.59,4.86,-.09),p(1.93,4.03,-.04),.12,.11);
    // Chest is a fan of three adjacent clavicular/sternal/costal slips.
    for(let i=0;i<3;i++) muscle('chest',p(.08,5.86-i*.21,.36),p(.97,5.83-i*.08,.2),.16,.16);
    for(let i=0;i<4;i++) muscle('serratus',p(.68,5.48-i*.15,.31),p(.88,5.55-i*.16,.12),.065,.06);
    muscle('obliques',p(.69,5.02,.21),p(.47,4.02,.25),.18,.09);
    for(let i=0;i<4;i++) muscle('abs',p(.17,5.37-i*.29,.39),p(.17,5.11-i*.29,.37),.14,.085);
    // Back, with separate shoulder blade regions and long posterior chain.
    muscle('trapsUpper',p(.12,6.42,-.08),p(.99,6.02,-.13),.16,.12);
    muscle('trapsMid',p(.07,5.9,-.39),p(.79,5.73,-.37),.22,.11);
    muscle('trapsMid',p(.09,4.95,-.37),p(.7,5.63,-.4),.16,.1);
    muscle('rhomboids',p(.17,5.78,-.49),p(.5,5.55,-.47),.13,.035);
    muscle('rotatorCuff',p(.58,5.8,-.39),p(1.02,5.58,-.27),.18,.1);
    muscle('teresMajor',p(.64,5.52,-.4),p(1.0,5.42,-.26),.105,.09);
    muscle('lats',p(.87,5.44,-.27),p(.39,4.33,-.26),.3,.15);
    muscle('erectors',p(.15,5.3,-.37),p(.16,3.94,-.31),.09,.08);
    muscle('glutes',p(.42,3.97,-.23),p(.42,3.28,-.26),.32,.27);
    muscle('gluteMed',p(.57,4.0,-.07),p(.7,3.59,-.08),.18,.18);
    muscle('hipFlexors',p(.27,3.96,.29),p(.49,3.39,.24),.105,.07);
    muscle('adductors',p(.2,3.52,.08),p(.37,2.32,.08),.19,.17);
    muscle('quads',p(.46,3.53,.19),p(.52,2.13,.17),.23,.22);
    muscle('quads',p(.7,3.45,.07),p(.65,2.16,.08),.17,.18);
    muscle('hamstrings',p(.44,3.37,-.22),p(.48,2.1,-.14),.21,.19);
    muscle('hamstrings',p(.68,3.37,-.14),p(.68,2.1,-.1),.14,.15);
    muscle('calves',p(.55,1.92,-.11),p(.57,.88,-.11),.21,.22);
    muscle('soleus',p(.67,1.55,-.09),p(.67,.63,-.03),.14,.13);
    muscle('tibialis',p(.54,1.84,.1),p(.58,.53,.07),.115,.09);
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.04,1.055,80), new THREE.MeshBasicMaterial({ color: 0x73816a, side: THREE.DoubleSide, transparent:true,opacity:.4 }));
  ring.rotation.x = -Math.PI/2; ring.position.y = .06; scene.add(ring);
  let disposed = false, frame;
  function render() { if (!disposed) renderer.render(scene,camera); }
  function requestRender() { cancelAnimationFrame(frame); frame = requestAnimationFrame(render); }
  controls.addEventListener('change',requestRender);
  let fitDistance = 13.5;
  function resize() {
    const {width,height} = host.getBoundingClientRect();
    if(!width || !height) return;
    renderer.setSize(width,height); camera.aspect=width/height;
    const nextFit = Math.max(12.5, 2.4 / (Math.tan(Math.PI / 10) * camera.aspect));
    const offset = camera.position.clone().sub(controls.target);
    offset.setLength(THREE.MathUtils.clamp(offset.length() / fitDistance * nextFit, 8, 24));
    fitDistance = nextFit; camera.position.copy(controls.target).add(offset);
    controls.maxDistance = Math.max(20, nextFit * 1.5);
    camera.updateProjectionMatrix(); controls.update(); requestRender();
  }
  const observer = new ResizeObserver(resize); observer.observe(host); resize();
  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  let down;
  const pointerDown = e => { down = {x:e.clientX,y:e.clientY}; };
  const pointerUp = e => {
    if (!down || Math.hypot(e.clientX-down.x,e.clientY-down.y)>6) return;
    const bounds=renderer.domElement.getBoundingClientRect();
    pointer.set((e.clientX-bounds.left)/bounds.width*2-1,-(e.clientY-bounds.top)/bounds.height*2+1);
    raycaster.setFromCamera(pointer,camera);
    // Include bones/core for occlusion so clicks cannot select muscles through the body.
    const hit=raycaster.intersectObjects(body.children.filter(o=>o.isMesh))[0];
    onSelect(hit?.object.userData.muscle || '');
  };
  renderer.domElement.addEventListener('pointerdown',pointerDown);
  renderer.domElement.addEventListener('pointerup',pointerUp);
  return {
    highlight(primary=[],secondary=[],selected='') {
      for(const mesh of muscles) {
        const id=mesh.userData.muscle;
        const color=selected===id?0xd4f87a:primary.includes(id)?0xf04b4f:secondary.includes(id)?0xe3a15f:0x8b8279;
        mesh.material.color.setHex(color);
        mesh.material.emissive.setHex(selected===id?0x23330c:primary.includes(id)?0x360407:0x000000);
      }
      for(const line of fibers) line.material.opacity=primary.includes(line.userData.muscle)?.28:.16;
      requestRender();
    },
    view(back=false) {
      camera.position.set(0,3.7,back?-fitDistance:fitDistance); controls.target.set(0,3.7,0); controls.update(); requestRender();
    },
    rotate(delta) {
      const offset=camera.position.clone().sub(controls.target); offset.applyAxisAngle(new THREE.Vector3(0,1,0),delta);
      camera.position.copy(controls.target).add(offset); controls.update(); requestRender();
    },
    zoom(factor) {
      const offset=camera.position.clone().sub(controls.target); offset.setLength(THREE.MathUtils.clamp(offset.length()*factor,8,controls.maxDistance));
      camera.position.copy(controls.target).add(offset); controls.update(); requestRender();
    },
    skeleton(show) { for(const mesh of bones) mesh.visible=show; requestRender(); },
    dispose() {
      disposed=true; cancelAnimationFrame(frame); observer.disconnect(); controls.dispose();
      renderer.domElement.removeEventListener('pointerdown',pointerDown);
      renderer.domElement.removeEventListener('pointerup',pointerUp);
      const geometries=new Set(), materials=new Set();
      scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
      geometries.forEach(g=>g.dispose()); materials.forEach(m=>m.dispose());
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    },
  };
}
