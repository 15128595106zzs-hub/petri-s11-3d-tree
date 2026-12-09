// @ts-check
/** @typedef {import('./data.js').Version} Version */
import {words} from './data.js';

/** Frequencies in playback order, one envelope per note. */
const notes = {accepted:[392,523], rejected:[440,294], pending:[370], contested:[392,494,392], withdrawn:[220,220], superseded:[523,440,349]};
export function setupAudio() {
  const button = /** @type {HTMLButtonElement} */ (document.querySelector('#enable'));
  const mute = /** @type {HTMLButtonElement} */ (document.querySelector('#mute'));
  const speech = /** @type {HTMLInputElement} */ (document.querySelector('#speech'));
  const state = document.querySelector('#soundstate');
  const synth = window.speechSynthesis;
  let muted = false;
  /** @type {AudioContext|undefined} */
  let context;
  /** @type {GainNode|undefined} */
  let output;
  if (!synth) {
    speech.disabled = true;
    document.querySelector('#speechNote').textContent = 'Read-aloud unavailable in this browser.';
  }
  speech.onchange = () => synth?.cancel();
  button.onclick = async () => {
    try {
      context ??= new AudioContext();
      await context.resume();
      output ??= context.createGain();
      output.connect(context.destination);
      button.hidden = true;
      mute.disabled = false;
      state.textContent = 'Sound enabled';
    } catch { state.textContent = 'Sound unavailable in this browser.'; }
  };
  mute.onclick = () => {
    muted = !muted;
    if (output) output.gain.value = muted ? 0 : 1;
    mute.textContent = muted ? 'Unmute' : 'Mute';
    state.textContent = muted ? 'Sound muted' : 'Sound enabled';
    if (muted) synth?.cancel();
  };
  return {
    toggle: () => mute.click(),
    /** @param {Version} node */
    play(node) {
      if (!context || !output || mute.disabled || muted) return;
      const ctx = context;
      const destination = output;
      notes[node.status].forEach((hz, i) => {
        const start = ctx.currentTime + i * 0.13;
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.frequency.value = hz;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.12, start + 0.015);
        gain.gain.linearRampToValueAtTime(0, start + 0.12);
        osc.connect(gain).connect(destination);
        osc.start(start);
        osc.stop(start + 0.12);
        osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      });
      if (speech.checked && synth) {
        synth.cancel();
        const bp = node.verifiedDeltaBp;
        const score = bp === null ? 'no verified delta yet' : (bp < 0 ? 'minus ' : bp > 0 ? 'plus ' : '') + Math.abs(bp) + ' basis points';
        synth.speak(new SpeechSynthesisUtterance(['Version ' + node.short,node.status,words(node.statusCode),score].join(', ')));
      }
    }
  };
}
