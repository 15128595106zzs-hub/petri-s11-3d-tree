// @ts-check
/** @typedef {import('./data.js').Version} Version */
const PROTOTYPE_URL = '#'; // TODO: replace with the prototype URL.
import {loadNodes} from './data.js';
import {setupAudio} from './audio.js';
import {setupUI} from './ui.js';

document.getElementById('back').setAttribute('href',PROTOTYPE_URL);
const message = document.getElementById('message');
/** @type {ReturnType<typeof import('./scene.js').createScene>|undefined} */
let scene;
const firstInteraction = new AbortController();
for (const type of ['pointerdown','keydown','wheel']) {
  window.addEventListener(type,() => {
    scene?.stop();
    firstInteraction.abort();
  },{signal:firstInteraction.signal,capture:true,passive:true});
}
async function start() {
  const nodes = await loadNodes();
  const audio = setupAudio();
  /** @type {Version|null} */
  let current = null;
  /** @param {Version} node @param {boolean} fly */
  function select(node,fly) {
    current = node;
    ui.show(node);
    scene?.highlight(node,fly);
    audio.play(node);
  }
  const ui = setupUI(nodes,select);
  function close() { current = null; ui.close(); scene?.highlight(null,false); }
  function reset() {
    close();
    scene?.reset();
    ui.clearSearch();
    document.getElementById('outline').scrollTop = 0;
  }
  document.getElementById('close').onclick = close;
  document.getElementById('reset').onclick = reset;
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') { close(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    // Short IDs are hex (0-9, a-f), so M and R never clash with search input.
    const key = e.key.toLowerCase();
    if (key !== 'm' && key !== 'r') return;
    e.preventDefault();
    if (key === 'm') audio.toggle(); else reset();
  });
  try {
    const {createScene} = await import('./scene.js');
    try {
      scene = createScene(document.getElementById('plot'),nodes,n=>select(n,false));
      if (firstInteraction.signal.aborted) scene.stop();
      if (current) scene.highlight(current,true);
      message.hidden = true;
    } catch { ui.fallback('The WebGL view could not start.'); }
  } catch { ui.fallback('The Three.js viewer could not load.'); }
}
start().catch(error => {
  message.textContent = 'Could not load the Petri snapshot. Serve this folder over HTTP and check data/petri-snapshot.json. '+error.message;
});
