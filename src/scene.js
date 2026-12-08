// @ts-check
/** @typedef {import('./data.js').Version} Version */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {CSS2DObject, CSS2DRenderer} from 'three/addons/renderers/CSS2DRenderer.js';
import {statuses} from './data.js';

/** Give every leaf a slot around a fan. Centre parents above their descendants.
 * @param {Version[]} nodes */
function layout(nodes) {
  const positions = new Map();
  let slot = 0;
  const leaves = nodes.filter(n => !nodes.some(child => child.parent === n.id)).length;
  /** @param {Version} node @param {number} depth @returns {number} */
  function place(node, depth) {
    const children = nodes.filter(n => n.parent === node.id);
    const slots = children.map(child => place(child, depth + 1));
    const middle = slots.length ? (slots[0] + slots.at(-1)) / 2 : slot++;
    const angle = (middle / Math.max(1, leaves-1) - 0.5) * 2.25;
    const radius = depth ? 9 + depth * 1.8 : 0;
    positions.set(node.id, new THREE.Vector3(radius*Math.sin(angle), -depth*3.5, radius*Math.cos(angle)-depth*2));
    return middle;
  }
  place(nodes.find(n => n.parent === 'root'), 0);
  return positions;
}

/** @param {HTMLElement} host @param {Version[]} nodes @param {(n:Version)=>void} select */
export function createScene(host, nodes, select) {
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const labels = new CSS2DRenderer();
  labels.domElement.className = 'label-layer';
  host.append(renderer.domElement, labels.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40,1,0.1,350);
  const controls = new OrbitControls(camera,renderer.domElement);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  controls.autoRotate = !motion.matches;
  controls.autoRotateSpeed = 0.33;
  controls.minDistance = 4;
  controls.maxDistance = 220;
  const geometry = {
    accepted:new THREE.SphereGeometry(.42,24,16), rejected:new THREE.BoxGeometry(.75,.75,.75),
    // circle, square, triangle, diamond, hexagon, ring: the group's status legend in 3D
    pending:new THREE.ConeGeometry(.5,.85,3), contested:new THREE.OctahedronGeometry(.56),
    withdrawn:new THREE.CylinderGeometry(.45,.45,.28,6), superseded:new THREE.TorusGeometry(.36,.1,12,32)
  };
  scene.add(new THREE.HemisphereLight(0xffffff,0x7897ab,2.1));
  const light = new THREE.DirectionalLight(0xffffff,2.5);
  light.position.set(-6,12,10);
  scene.add(light);
  const positions = layout(nodes);
  const meshes = nodes.map(node => {
    const mesh = new THREE.Mesh(geometry[node.status],new THREE.MeshStandardMaterial({color:statuses[node.status][0],roughness:.5}));
    mesh.position.copy(positions.get(node.id));
    if (node.status === 'withdrawn') mesh.rotation.x = Math.PI/2;
    if (node.status === 'rejected') mesh.rotation.set(.22,.45,.08);
    scene.add(mesh);
    const tag = document.createElement('span');
    tag.textContent = node.short;
    tag.className = 'node-label';
    const anchor = document.createElement('div');
    anchor.className = 'label-anchor';
    const leader = document.createElement('i');
    leader.className = 'label-leader';
    anchor.append(leader,tag);
    const label = new CSS2DObject(anchor);
    mesh.add(label);
    mesh.userData = {node,tag,leader};
    if (node.parent !== 'root') {
      const line = new THREE.BufferGeometry().setFromPoints([mesh.position,positions.get(node.parent)]);
      scene.add(new THREE.Line(line,new THREE.LineBasicMaterial({color:0x608c90})));
    }
    return mesh;
  });
  const bounds = new THREE.Box3().setFromPoints([...positions.values()]);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const projected = new THREE.Vector3();
  // Place screen-sized labels beside visible nodes, with a leader when crowded.
  function arrangeLabels() {
    const width = host.clientWidth, height = host.clientHeight;
    const points = meshes.map(mesh => {
      projected.copy(mesh.position).project(camera);
      return {mesh,x:(1+projected.x)*width/2,y:(1-projected.y)*height/2,z:projected.z};
    }).filter(p => p.z >= -1 && p.z <= 1 && p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height);
    const boxes = points.map(p => ({x:p.x-5,y:p.y-5,w:10,h:10}));
    for (const {mesh,x,y} of points) {
      const {tag,leader} = mesh.userData;
      const w = tag.offsetWidth, h = tag.offsetHeight;
      const left = THREE.MathUtils.clamp(x-w/2,2,width-w-2);
      let top = y+8;
      let placed = false;
      for (let step=0; step < height/(h+3) && !placed; step++) {
        for (const candidate of [y+8+step*(h+3), y-8-h-step*(h+3)]) {
          if (candidate < 2 || candidate+h > height-2) continue;
          if (boxes.some(b => left < b.x+b.w+2 && left+w+2 > b.x && candidate < b.y+b.h+2 && candidate+h+2 > b.y)) continue;
          top = candidate;
          placed = true;
          break;
        }
      }
      boxes.push({x:left,y:top,w,h});
      tag.style.transform = `translate(${left-x}px,${top-y}px)`;
      const dx = left+w/2-x, dy = (top > y ? top : top+h)-y;
      leader.style.width = Math.hypot(dx,dy)+'px';
      leader.style.transform = `rotate(${Math.atan2(dy,dx)}rad)`;
    }
  }
  let flight = null;
  function stop() { controls.autoRotate = false; flight = null; }
  controls.addEventListener('start',stop);
  motion.addEventListener('change', () => { if (motion.matches) stop(); });
  function reset() {
    flight = null;
    const distance = Math.max(size.y+5,(size.x+6)/camera.aspect)*1.48 + size.z/2;
    controls.target.copy(center);
    camera.position.copy(center).add(new THREE.Vector3(0,distance*.12,distance));
    controls.update();
  }
  function resize() {
    const {clientWidth:w,clientHeight:h} = host;
    renderer.setSize(w,h);
    labels.setSize(w,h);
    camera.aspect = w/Math.max(1,h);
    camera.updateProjectionMatrix();
    reset();
  }
  resize();
  new ResizeObserver(resize).observe(host);
  const ray = new THREE.Raycaster();
  let down = null;
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', e => {
    down = e.isPrimary && e.button === 0 ? [e.clientX,e.clientY] : null;
  });
  canvas.addEventListener('pointercancel', () => { down = null; });
  canvas.addEventListener('pointerup', e => {
    const tap = down && Math.hypot(e.clientX-down[0],e.clientY-down[1]) <= 5;
    down = null;
    if (!tap) return;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);
    const hit = ray.intersectObjects(meshes,false)[0];
    if (hit) select(hit.object.userData.node);
  });
  let previous = performance.now();
  const lastView = new THREE.Matrix4();
  const view = new THREE.Matrix4();
  renderer.setAnimationLoop(now => {
    if (flight) {
      const t = Math.min(1,(now-flight.start)/550);
      const blend = 1-(1-t)**3;
      controls.target.lerpVectors(flight.from,flight.to,blend);
      camera.position.lerpVectors(flight.eye,flight.end,blend);
      if (t === 1) flight = null;
    }
    controls.update(Math.min(.1,(now-previous)/1000));
    previous = now;
    renderer.render(scene,camera);
    labels.render(scene,camera);
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if (!lastView.equals(view)) {
      arrangeLabels();
      lastView.copy(view);
    }
  });
  return {reset:() => {stop();reset();}, stop,
    /** @param {Version|null} node @param {boolean} fly */
    highlight(node,fly) {
      stop();
      for (const mesh of meshes) {
        const active = mesh.userData.node === node;
        mesh.material.emissive.setHex(active ? 0x63726e : 0);
        mesh.userData.tag.classList.toggle('active',active);
      }
      if (!fly || !node) return;
      const to = positions.get(node.id);
      const end = camera.position.clone().sub(controls.target).normalize().multiplyScalar(15).add(to);
      if (motion.matches) { controls.target.copy(to); camera.position.copy(end); }
      else flight = {from:controls.target.clone(),to,eye:camera.position.clone(),end,start:performance.now()};
    }
  };
}
