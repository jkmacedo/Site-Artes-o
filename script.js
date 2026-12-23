'use strict';

/* ============ CONFIGURAÇÃO (edite só aqui) ============ */
const CONFIG = {
  // Número com DDI+DDD, só dígitos. Ex.: 5583999999999
  WHATSAPP: '5583900000000',
  INSTAGRAM: 'https://instagram.com/',
  EMAIL: 'contato@exemplo.com',
  // Link CSV da planilha: Google Sheets > Arquivo > Compartilhar > Publicar na Web > escolha a aba > formato CSV
  SHEET_CSV_URL: '',
};

/* Dados de exemplo (usados só enquanto SHEET_CSV_URL estiver vazio ou falhar) */
const FALLBACK = [
  { nome: 'Bolsa Sol', categoria: 'Bolsa', preco: '', descricao: '', foto: '' },
  { nome: 'Sousplat Flor', categoria: 'Sousplat', preco: '', descricao: '', foto: '' },
  { nome: 'Trilho de Mesa', categoria: 'Mesa', preco: '', descricao: '', foto: '' },
  { nome: 'Ursinho', categoria: 'Pelúcia', preco: '', descricao: '', foto: '' },
];

// Ícones fixos (escritos aqui, nunca vindos da planilha)
const svg = (d) => `<svg class="ic" viewBox="0 0 24 24">${d}</svg>`;
const ICONS = {
  Tudo: svg('<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>'),
  Sousplat: svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>'),
  Mesa: svg('<path d="M4 9h16M6 9v10M18 9v10M3.5 9l2-4h13l2 4"/>'),
  Bolsa: svg('<rect x="4.5" y="8" width="15" height="12" rx="2"/><path d="M8.5 8V7a3.5 3.5 0 0 1 7 0v1"/>'),
  'Pelúcia': svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  default: svg('<path d="M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z"/>'),
};
const HEART = svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>');

// Favoritos ficam só no navegador da pessoa
const loadFavs = () => { try { return new Set(JSON.parse(localStorage.getItem('gg_favs') || '[]')); } catch { return new Set(); } };
const saveFavs = (s) => { try { localStorage.setItem('gg_favs', JSON.stringify([...s])); } catch { /* ignora */ } };
const favs = loadFavs();

/* ============ Utilidades ============ */
const waLink = (msg) =>
  `https://wa.me/${CONFIG.WHATSAPP.replace(/\D/g, '')}` + (msg ? `?text=${encodeURIComponent(msg)}` : '');

// CSV parser simples com suporte a aspas
function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur); cur = ''; rows.push(row); row = [];
    } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

const norm = (s) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function rowsToProducts(rows) {
  const [head, ...data] = rows;
  const idx = {};
  head.forEach((h, i) => (idx[norm(h)] = i));
  const get = (r, k) => (idx[k] === undefined ? '' : (r[idx[k]] || '').trim());
  return data
    .map((r) => ({
      nome: get(r, 'nome').slice(0, 80),
      categoria: get(r, 'categoria').slice(0, 30),
      preco: get(r, 'preco'),
      descricao: get(r, 'descricao').slice(0, 200),
      foto: get(r, 'foto'),
      ativo: norm(get(r, 'ativo') || 'sim'),
    }))
    .filter((p) => p.nome && !['nao', 'n', 'false', '0'].includes(p.ativo));
}

function formatPrice(v) {
  if (!v) return null;
  // aceita "R$ 1.234,50", "89,90", "89.90"
  let s = v.replace(/[^\d.,]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  if (!isFinite(n) || n < 0 || n > 100000) return null;
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Só aceita imagens https (evita javascript:, data: etc.)
function safeImg(url) {
  try { const u = new URL(url); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; }
}

/* ============ Render (sem innerHTML: evita XSS vindo da planilha) ============ */
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => (k === 'class' ? (n.className = v) : n.setAttribute(k, v)));
  kids.forEach((k) => n.append(k));
  return n;
};

let products = [];
let active = 'Tudo';

function renderFilters() {
  const cats = ['Tudo', ...new Set(products.map((p) => p.categoria).filter(Boolean))];
  const box = document.getElementById('filters');
  box.replaceChildren(
    ...cats.map((c) => {
      const dot = el('span', { class: 'dot', 'aria-hidden': 'true' });
      dot.innerHTML = ICONS[c] || ICONS.default;
      const b = el('button', { class: 'filter', type: 'button', 'aria-pressed': String(c === active) }, dot, c);
      b.addEventListener('click', () => { active = c; renderFilters(); renderGrid(); });
      return b;
    })
  );
}

function renderGrid() {
  const list = products.filter((p) => active === 'Tudo' || p.categoria === active);
  const grid = document.getElementById('grid');
  grid.replaceChildren(
    ...list.map((p) => {
      const price = formatPrice(p.preco);
      const src = safeImg(p.foto);
      const img = src
        ? el('img', { class: 'img', src, alt: p.nome, loading: 'lazy', referrerpolicy: 'no-referrer' })
        : el('div', { class: 'img', role: 'img', 'aria-label': p.nome }, '[foto]');
      const msg = `Olá, Gil! Tenho interesse em: ${p.nome}` + (price ? ` (${price})` : '');
      const buy = el('a', { class: 'btn btn-green', href: waLink(msg), target: '_blank', rel: 'noopener noreferrer' }, 'Pedir no WhatsApp');

      const fav = el('button', { class: 'fav', type: 'button', 'aria-label': `Favoritar ${p.nome}`, 'aria-pressed': String(favs.has(p.nome)) });
      fav.innerHTML = HEART;
      fav.addEventListener('click', () => {
        favs.has(p.nome) ? favs.delete(p.nome) : favs.add(p.nome);
        saveFavs(favs);
        fav.setAttribute('aria-pressed', String(favs.has(p.nome)));
      });

      const more = el('button', { class: 'link', type: 'button' }, 'Ver detalhes');
      more.addEventListener('click', () => openDetails(p, price, src, msg));

      return el('article', { class: 'card' }, el('div', { class: 'media' }, img, fav),
        el('div', { class: 'body' },
          el('span', { class: 'cat' }, p.categoria || 'Peça'),
          el('h3', {}, p.nome),
          el('p', { class: 'price' }, price ? el('span', {}, 'A partir de ', el('b', {}, price)) : 'Consulte o valor'),
          buy, more));
    })
  );
  grid.scrollTo({ left: 0, behavior: 'auto' });
  const st = document.getElementById('status');
  st.hidden = list.length > 0;
  st.textContent = 'Nenhuma peça nesta categoria por enquanto.';
  document.getElementById('count').textContent = list.length ? `${list.length} ${list.length === 1 ? 'peça' : 'peças'}` : '';
  updateArrows();
}

/* ============ Detalhes do produto ============ */
const modal = document.getElementById('modal');
function openDetails(p, price, src, msg) {
  document.getElementById('m-img').replaceChildren(
    src ? el('img', { src, alt: p.nome, referrerpolicy: 'no-referrer' }) : el('div', { class: 'ph-txt' }, '[foto]')
  );
  document.getElementById('m-cat').textContent = p.categoria || 'Peça';
  document.getElementById('m-title').textContent = p.nome;
  document.getElementById('m-price').textContent = price ? `A partir de ${price}` : 'Consulte o valor';
  document.getElementById('m-desc').textContent = p.descricao || 'Peça feita à mão, sob encomenda. Fale com o Gil para escolher cores e tamanho.';
  document.getElementById('m-buy').href = waLink(msg);
  modal.showModal();
}
document.getElementById('m-close').addEventListener('click', () => modal.close());
modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });

/* ============ Carrossel ============ */
function updateArrows() {
  const g = document.getElementById('grid');
  document.getElementById('prev').disabled = g.scrollLeft <= 4;
  document.getElementById('next').disabled = g.scrollLeft + g.clientWidth >= g.scrollWidth - 4;
}
function slide(dir) {
  const g = document.getElementById('grid');
  g.scrollBy({ left: dir * g.clientWidth, behavior: 'smooth' });
}
document.getElementById('prev').addEventListener('click', () => slide(-1));
document.getElementById('next').addEventListener('click', () => slide(1));
document.getElementById('grid').addEventListener('scroll', updateArrows, { passive: true });
window.addEventListener('resize', updateArrows);

async function loadProducts() {
  if (!CONFIG.SHEET_CSV_URL) return FALLBACK;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(CONFIG.SHEET_CSV_URL, { signal: ctrl.signal, cache: 'no-cache' });
    clearTimeout(t);
    if (!res.ok) throw new Error(res.status);
    const items = rowsToProducts(parseCSV(await res.text()));
    return items.length ? items : FALLBACK;
  } catch (e) {
    console.warn('Planilha indisponível, usando dados de exemplo.', e);
    return FALLBACK;
  }
}

/* ============ Init ============ */
document.querySelectorAll('[data-wa]').forEach((a) => (a.href = waLink('Olá, Gil! Vim pelo site e gostaria de saber mais.')));
document.getElementById('ig').href = CONFIG.INSTAGRAM;
document.getElementById('mail').href = 'mailto:' + CONFIG.EMAIL;
loadProducts().then((p) => { products = p; renderFilters(); renderGrid(); });
