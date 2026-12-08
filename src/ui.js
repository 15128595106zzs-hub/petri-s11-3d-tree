// @ts-check
/** @typedef {import('./data.js').Version} Version */
import {statuses,delta,words,PROTOTYPE_URL,rejectionScreens} from './data.js';

/** @param {string} tag @param {string} [text] */
function el(tag,text='') {
  const item = document.createElement(tag);
  item.textContent = text;
  return item;
}
/** @param {string} status */
function symbol(status) {
  const shape = el('i');
  shape.className = 'shape ' + statuses[status][1];
  shape.style.setProperty('--tone',statuses[status][0]);
  shape.setAttribute('aria-hidden','true');
  return shape;
}
/** @param {Version[]} nodes @param {(n:Version, fly:boolean)=>void} select */
export function setupUI(nodes,select) {
  const search = /** @type {HTMLInputElement} */ (document.querySelector('#search'));
  const index = /** @type {HTMLDetailsElement} */ (document.querySelector('#index'));
  const card = document.querySelector('#card');
  const outline = document.querySelector('#outline');
  let returnTo = null;
  let selected = null;
  for (const status of Object.keys(statuses)) {
    const row = el('div');
    row.append(symbol(status),el('span',status),el('b',String(nodes.filter(n=>n.status===status).length)));
    document.querySelector('#legend').append(row);
  }
  /** @param {Version} n */
  function row(n) {
    const b = document.createElement('button');
    b.className = 'version';
    b.dataset.id = n.id;
    b.setAttribute('aria-pressed',String(n.id===selected));
    b.append(symbol(n.status),el('code',n.short),el('span',n.status));
    b.onclick = () => select(n,true);
    return b;
  }
  function results() {
    const query = search.value.trim().toLowerCase();
    const matches = nodes.filter(n=>n.short.includes(query));
    const list = document.querySelector('#results');
    list.replaceChildren(...matches.map(row));
    if (!matches.length) list.append(el('p','No matching versions.'));
    return matches;
  }
  results();
  search.oninput = () => {
    const matches = results();
    index.open = matches.length !== 1 && !!search.value;
    if (matches.length === 1 && matches[0].id !== selected) select(matches[0],true);
  };
  search.onkeydown = e => {
    if (e.key !== 'Enter') return;
    const first = index.querySelector('button');
    first?.click();
  };
  /** @param {string|null} id */
  function mark(id) {
    selected = id;
    document.querySelectorAll('button[data-id]').forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute('data-id')===id)));
  }
  return {
    clearSearch() {
      search.value = '';
      index.open = false;
      results();
    },
    /** @param {string} reason */
    fallback(reason) {
      document.querySelector('#message').textContent = reason + ' Showing the 2D version tree.';
      document.querySelector('#plot').replaceChildren();
      outline.removeAttribute('hidden');
      /** @param {string} parent @param {Element} host */
      function branch(parent,host) {
        const children = nodes.filter(n=>n.parent===parent);
        if (!children.length) return;
        const ul = el('ul');
        for (const n of children) {
          const li = el('li');
          li.append(row(n));
          branch(n.id,li);
          ul.append(li);
        }
        host.append(ul);
      }
      branch('root',outline);
    },
    /** @param {Version} n */
    show(n) {
      if (!card.contains(document.activeElement)) returnTo = document.activeElement;
      mark(n.id);
      const title = el('h2',n.short);
      title.id = 'cardTitle';
      const status = el('strong',n.status[0].toUpperCase()+n.status.slice(1)+' — '+words(n.statusCode));
      const badge = el('div');
      badge.className = 'statusline';
      badge.append(symbol(n.status),status);
      const dl = el('dl');
      for (const [key,value] of [['Verified delta',delta(n.verifiedDeltaBp)],['Reason',n.statusReason],['Hypothesis',n.hypothesis],['Area',n.primaryArea],['Files',n.files.join(', ')]]) {
        dl.append(el('dt',key),el('dd',value));
      }
      const parts = [el('small','Version · '+n.label),title,badge,dl,el('small','Sound: '+statuses[n.status][2]+' = '+n.status)];
      const screen = rejectionScreens[n.short];
      if (screen) {
        const link = /** @type {HTMLAnchorElement} */ (el('a','Open rejection details (S04) →'));
        link.href = PROTOTYPE_URL + screen;
        link.className = 'handoff';
        parts.push(link);
      }
      document.querySelector('#content').replaceChildren(...parts);
      card.removeAttribute('hidden');
      card.scrollTop = 0;
      const selectedRow = outline.querySelector('[aria-pressed=true]');
      if (selectedRow && !outline.hasAttribute('hidden')) {
        outline.scrollTop += selectedRow.getBoundingClientRect().top - outline.getBoundingClientRect().top - outline.clientHeight/2;
      }
      if (document.activeElement !== search) document.getElementById('close').focus({preventScroll:true});
      document.querySelector('#announce').textContent = 'Version '+n.short+', '+status.textContent+', '+delta(n.verifiedDeltaBp);
    },
    close() {
      if (card.hasAttribute('hidden')) return;
      card.setAttribute('hidden','');
      mark(null);
      if (returnTo instanceof HTMLElement && returnTo.isConnected && returnTo !== document.body) returnTo.focus({preventScroll:true});
      else search.focus({preventScroll:true});
    }
  };
}
