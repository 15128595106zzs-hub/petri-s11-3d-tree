// @ts-check
/** @typedef {{id:string, short:string, parent:string, label:string, status:string, statusCode:string, statusReason:string, verifiedDeltaBp:number|null, hypothesis:string, primaryArea:string, files:string[]}} Version */

/** Display colours, shape names and sound descriptions shared by both views.
 * Shapes follow the group's six-status legend (C's storyboard). */
/** Group prototype (Part C), served from the same site. */
export const PROTOTYPE_URL = './prototype/';
/** Prototype screens that explain a rejected version: S04 and its earlier-attempt mode. */
export const rejectionScreens = {f07e0c55:'#S04', '872aaa3d':'#S04/earlier'};
export const statuses = {
  accepted: ['#58dc98','circle','rising tone'],
  rejected: ['#ff827f','square','falling tone'],
  pending: ['#ffcb68','triangle','single tone'],
  contested: ['#c299ff','diamond','three alternating notes'],
  withdrawn: ['#afb9c0','hexagon','two low pulses'],
  superseded: ['#91b9e1','ring','three descending notes']
};
/** @returns {Promise<Version[]>} */
export async function loadNodes() {
  const response = await fetch('./data/petri-snapshot.json');
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const data = await response.json();
  if (!Array.isArray(data.nodes) || !data.nodes.length) throw new Error('Empty or invalid snapshot');
  return data.nodes;
}
/** @param {string} value */
export const words = value => value.toLowerCase().replaceAll('_',' ');
/** @param {number|null} value */
export function delta(value) {
  if (value === null) return 'No verified delta yet';
  const sign = value < 0 ? '−' : value > 0 ? '+' : '';
  return sign + Math.abs(value) + ' bp (' + sign + Math.abs(value)/100 + ' percentage points)';
}
