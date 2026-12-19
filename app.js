(() => {
'use strict';
const D = window.DATA;
const KEY = 'mayenglish.v1';
const LEVELS = ['A1', 'A2', 'B1', 'B2'];
const GROUPS = [
  { id: 'A1', name: 'A1 · Mới bắt đầu' },
  { id: 'A2', name: 'A2 · Cơ bản' },
  { id: 'B1', name: 'B1 · Trung cấp' },
  { id: 'B2', name: 'B2 · Khá' },
  { id: 'Work', name: 'Công việc & SAP' },
  { id: 'Mine', name: 'Của tôi' }
];
const INTERVALS = [0, 1, 2, 4, 8, 16, 32];

/* ---------- lưu trữ: chỉ nằm trong máy người dùng ---------- */
const DEFAULTS = {
  level: 'A1', accent: 'en-US', placed: false, goal: 10,
  srs: {}, streak: { last: 0, n: 0 }, daily: { day: 0, count: 0 },
  custom: { words: [], sentences: [] }, vgroup: null, sgroup: null, tunit: null, unit: null, pgroup: null, xp: 0, best: {}, stories: {}, sfx: true
};
let state = load();
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    return Object.assign(structuredClone(DEFAULTS), s);
  } catch (e) { return structuredClone(DEFAULTS); }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* bộ nhớ đầy hoặc bị chặn */ } }
const dn = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
function mark() {
  const d = dn();
  if (state.daily.day !== d) state.daily = { day: d, count: 0 };
  state.daily.count++;
  if (state.streak.last !== d) {
    state.streak.n = (state.streak.last === d - 1) ? state.streak.n + 1 : 1;
    state.streak.last = d;
  }
  save(); paintBadge();
}
function addXP(n) { state.xp = (state.xp || 0) + n; save(); paintBadge(); }
function paintBadge() {
  const d = dn();
  const c = state.daily.day === d ? state.daily.count : 0;
  const live = state.streak.last >= d - 1 ? state.streak.n : 0;
  document.getElementById('badge').textContent = `Lv ${Math.floor((state.xp || 0) / 100) + 1} · ${state.xp || 0} XP · ${live} ngày`;
  document.getElementById('badge').title = `Hôm nay: ${c}/${state.goal} lượt luyện`;
}

/* ---------- tiện ích dựng giao diện (không dùng innerHTML để an toàn) ---------- */
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const c of kids.flat(Infinity)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return e;
}
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* ---------- bài học theo sách: dữ liệu riêng, chỉ nằm trong máy người dùng ---------- */
const LESSON_KEY = 'mayenglish.lessons';
let LESSONS = null;
let IPAMAP = null;
function ipaMap() { if (!IPAMAP) IPAMAP = Object.assign({}, window.IPA || {}, (LESSONS && LESSONS.ipa) || {}); return IPAMAP; }
function ipaTxt(t) {
  if (/[^\x00-\x7F]/.test(String(t).replace(/[”‘’…–—]/g, ''))) return '';
  const m = ipaMap(); const r = String(t).match(/[A-Za-z0-9]+(?:'[A-Za-z]+)*/g) || []; const o = r.map(x => m[x.toLowerCase()] || null);
  return o.some(Boolean) ? '/' + r.map((x, i) => o[i] || x.toLowerCase()).join(' ') + '/' : '';
}
function ipaEl(t, cls) { const s = ipaTxt(t); return h('div', { class: 'ipa' + (cls ? ' ' + cls : '') }, s); }
function setLessons(obj) {
  if (!obj || !Array.isArray(obj.units) || !obj.units.length || !obj.units[0].v) throw new Error('bad');
  LESSONS = obj; IPAMAP = null; localStorage.setItem(LESSON_KEY, JSON.stringify(obj));
}
try { const t = localStorage.getItem(LESSON_KEY); if (t) LESSONS = JSON.parse(t); } catch (e) { LESSONS = null; }
const isU = g => /^[UL]\d+$/.test(g || '');
const unitOf = g => !LESSONS ? null : String(g)[0] === 'L' ? ((LESSONS.class || []).find(c => c.n === +String(g).slice(1)) || null) : (LESSONS.units.find(u => u.n === +String(g).slice(1)) || null);
const className = c => c.n >= 100 ? 'Chủ đề: ' + c.t : `Buổi ${c.n}: ${c.t}`;
const words = g => isU(g) ? ((unitOf(g) || { v: [] }).v.map(v => [v.w, v.vi, v.ex, v.src, v.m])) : g === 'Mine' ? state.custom.words : D.vocab[g] || [];
const sents = g => isU(g) ? ((unitOf(g) || { speak: [] }).speak) : g === 'Mine' ? state.custom.sentences : D.sentences[g] || [];
const sk = (g, w) => g + '|' + w[0];
const groupName = id => { if (isU(id)) { const u = unitOf(id); return !u ? id : id[0] === 'L' ? className(u) : `Bài ${u.n}: ${u.vi}`; } return (GROUPS.find(g => g.id === id) || {}).name || id; };
const srcTag = w => w[3] === 'class' ? h('span', { class: 'tag' }, 'Câu trong file buổi học') : w[3] === 'script' ? h('span', { class: 'tag' }, 'Câu trong script') : w[3] === 'own' ? h('span', { class: 'tag own' }, 'Câu tớ đặt') : null;
async function unlockLessons(pw) {
  const r = await fetch('lessons.enc', { cache: 'no-store' });
  if (!r.ok) throw new Error('nofile');
  const j = await r.json(); const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const k0 = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(j.salt), iterations: j.iter, hash: 'SHA-256' }, k0, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(j.iv) }, key, b64(j.data));
  setLessons(JSON.parse(new TextDecoder().decode(buf)));
  try { localStorage.setItem(LESSON_KEY + '.iv', j.iv); localStorage.setItem(LESSON_KEY + '.pw', pw); } catch (e) { /* bỏ qua */ }
}
async function refreshLessons() {
  try {
    const pw = localStorage.getItem(LESSON_KEY + '.pw'); if (!pw || !LESSONS) return;
    const r = await fetch('lessons.enc', { cache: 'no-store' }); if (!r.ok) return;
    const j = await r.json(); if (j.iv === localStorage.getItem(LESSON_KEY + '.iv')) return;
    await unlockLessons(pw); route();
  } catch (e) { /* giữ bản đang có */ }
}
function srcSelect(cur, onPick, extra) {
  const sel = h('select', { 'aria-label': 'Chọn nguồn học', onchange: e => onPick(e.target.value) });
  if (LESSONS) {
    const og = h('optgroup', { label: 'Bài học theo sách' });
    LESSONS.units.forEach(u => og.append(h('option', { value: 'U' + u.n, selected: cur === 'U' + u.n }, `Bài ${u.n}: ${u.vi}`)));
    sel.append(og);
    const cl = (LESSONS.class || []).filter(c => c.v.length || c.speak.length);
    if (cl.length) { const og3 = h('optgroup', { label: 'Buổi học với giáo viên' }); cl.forEach(c => og3.append(h('option', { value: 'L' + c.n, selected: cur === 'L' + c.n }, className(c)))); sel.append(og3); }
  }
  const og2 = h('optgroup', { label: 'Bộ chung' });
  GROUPS.filter(g => !extra || extra.includes(g.id)).forEach(g => og2.append(h('option', { value: g.id, selected: cur === g.id }, g.name)));
  sel.append(og2);
  return h('div', { style: 'margin:8px 0' }, sel);
}

/* ---------- giọng đọc, ghi âm, nhận giọng nói ---------- */
const hasTTS = 'speechSynthesis' in window;
let voices = [];
if (hasTTS) { const lv = () => { voices = speechSynthesis.getVoices(); }; lv(); speechSynthesis.addEventListener('voiceschanged', lv); }
function speak(text, slow) {
  if (!hasTTS) { toast('Máy này chưa có giọng đọc tiếng Anh.'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = state.accent;
  const v = voices.find(x => x.lang.replace('_', '-') === state.accent) || voices.find(x => x.lang.toLowerCase().startsWith('en'));
  if (v) u.voice = v;
  u.rate = slow ? 0.6 : 0.92;
  speechSynthesis.speak(u);
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function listen(onText, onDone, onErr) {
  const r = new SR();
  r.lang = state.accent; r.interimResults = false; r.maxAlternatives = 1;
  let got = false;
  r.onresult = e => { got = true; onText(e.results[0][0].transcript); };
  r.onerror = e => { onErr(e.error); };
  r.onend = () => { onDone(got); };
  try { r.start(); } catch (e) { onErr('start'); }
  return r;
}
function micMsg(code) {
  if (code === 'not-allowed' || code === 'service-not-allowed') return 'Chưa cho phép dùng micro. Bấm vào biểu tượng ổ khóa cạnh địa chỉ trang, chọn cho phép Micro, rồi thử lại.';
  if (code === 'no-speech') return 'Máy chưa nghe thấy tiếng. Thử nói to hơn, gần micro hơn.';
  if (code === 'network') return 'Cần có mạng để máy nghe và chép lời. Kiểm tra Wi-Fi rồi thử lại.';
  return 'Chưa nghe được. Thử lại nhé.';
}
function toast(msg) {
  const t = h('div', { class: 'note', role: 'status', style: 'position:fixed;left:16px;right:16px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:9;box-shadow:0 4px 14px rgba(0,0,0,.2)' }, msg);
  document.body.append(t); setTimeout(() => t.remove(), 3800);
}
const norm = s => s.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean);
function compare(target, heard) {
  const hw = norm(heard); const pool = hw.slice();
  const tw = target.split(/\s+/).filter(Boolean);
  let hit = 0;
  const marks = tw.map(w => {
    const n = norm(w).join('');
    const i = pool.indexOf(n);
    if (i >= 0) { pool.splice(i, 1); hit++; return [w, true]; }
    return [w, false];
  });
  return { pct: Math.round(100 * hit / tw.length), marks };
}

/* ---------- điều hướng ---------- */
const TABS = [
  ['home', 'Trang chủ', 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'],
  ['lessons', 'Bài học', 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13M9 7h6'],
  ['vocab', 'Từ vựng', 'M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM8 8h8M8 12h8M8 16h5'],
  ['grammar', 'Ngữ pháp', 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4'],
  ['speak', 'Nghe-nói', 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3'],
  ['play', 'Chơi', 'M6 12h4M8 10v4M15 13h.01M18 11h.01M7 6h10a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4h-1l-2-2h-4l-2 2H7a4 4 0 0 1-4-4v-4a4 4 0 0 1 4-4z'],
  ['quiz', 'Bài tập', 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9']
];
const nav = document.getElementById('tabs');
TABS.forEach(([id, label, path]) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', path); svg.append(p);
  nav.append(h('a', { href: '#/' + id, 'data-id': id }, svg, label));
});
let cleanup = null;
const main = document.getElementById('main');
const VIEWS = { home: homeView, lessons: lessonsView, unit: unitView, class: classView, grammar: grammarView, vocab: vocabView, speak: speakView, talk: talkView, quiz: quizView, test: testView };
function route() {
  if (cleanup) { try { cleanup(); } catch (e) { /* bỏ qua */ } cleanup = null; }
  if (hasTTS) speechSynthesis.cancel();
  try { if (sayRecog) sayRecog.abort(); } catch (e) { /* bỏ qua */ }
  const [id, arg] = (location.hash.replace('#/', '') || 'home').split('/');
  const v = VIEWS[id] || homeView;
  nav.querySelectorAll('a').forEach(a => a.removeAttribute('aria-current'));
  const tabId = (id === 'unit' || id === 'story' || id === 'class') ? 'lessons' : (VIEWS[id] ? id : 'home');
  const cur = nav.querySelector(`a[data-id="${tabId}"]`); if (cur) cur.setAttribute('aria-current', 'page');
  main.replaceChildren(); window.scrollTo(0, 0);
  v(arg);
}
window.addEventListener('hashchange', route);
const go = id => { location.hash = '#/' + id; };

/* ---------- Trang chủ ---------- */
function homeView() {
  const d = dn();
  const c = state.daily.day === d ? state.daily.count : 0;
  const pct = Math.min(100, Math.round(100 * c / state.goal));
  const dueAll = Object.values(state.srs).filter(s => s.due <= d).length;
  main.append(
    h('h1', null, 'Chào bạn, học một chút nào'),
    h('p', { class: 'mute' }, 'Mỗi ngày 10 phút, nói thành tiếng mỗi lần học. Càng đều càng nhớ lâu.'),
    h('div', { class: 'card' },
      h('div', { class: 'row' }, h('b', null, `Hôm nay: ${c}/${state.goal} lượt luyện`)),
      h('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: `width:${pct}%` })),
      h('p', { class: 'mute' }, dueAll ? `Có ${dueAll} từ đến hạn ôn lại.` : 'Chưa có từ nào đến hạn ôn.')
    ),
    LESSONS ? h('div', { class: 'card' },
      h('b', null, state.unit ? `Bài đang học: Bài ${state.unit}, ${(LESSONS.units.find(u => u.n === state.unit) || {}).vi || ''}` : 'Học theo cuốn sách của bạn'),
      h('p', { class: 'mute' }, '24 bài, mỗi bài có mẫu câu, từ vựng lấy từ script, ôn tập theo câu, luyện nói và tập vai hội thoại.'),
      h('div', { class: 'row grow' }, h('button', { onclick: () => go(state.unit ? 'unit/' + state.unit : 'lessons') }, state.unit ? 'Tiếp tục bài này' : 'Chọn bài học'),
        h('button', { class: 'ghost', onclick: () => go('lessons') }, 'Tất cả bài'))
    ) : h('div', { class: 'card' },
      h('b', null, 'Bài học theo cuốn sách'),
      h('p', { class: 'mute' }, 'Chưa mở khóa. Vào mục Bài học để mở.'),
      h('button', { onclick: () => go('lessons') }, 'Mở mục Bài học')
    ),
    h('div', { class: 'card' },
      h('b', null, state.placed ? `Trình độ bộ từ chung: ${state.level}` : 'Bộ từ chung theo trình độ'),
      h('p', { class: 'mute' }, state.placed ? 'Muốn đo lại? Bài ngắn, 16 câu, khoảng 4 phút.' : 'Làm bài 16 câu (khoảng 4 phút) để app chọn bài vừa sức.'),
      h('div', { class: 'row grow' },
        h('button', { class: state.placed ? 'ghost' : 'acc', onclick: () => go('test') }, state.placed ? 'Đo lại trình độ' : 'Kiểm tra trình độ'),
        h('button', { class: 'ghost', onclick: () => { state.vgroup = state.level; save(); go('vocab'); } }, 'Học từ vựng ' + state.level)
      )
    ),
    h('div', { class: 'grid2' },
      h('button', { class: 'big', onclick: () => go('speak') }, 'Nghe và nói'),
      h('button', { class: 'big', onclick: () => go('talk') }, 'Hội thoại')
    ),
    settingsCard()
  );
}
function settingsCard() {
  const lvSel = h('select', { id: 'lv', onchange: e => { state.level = e.target.value; save(); paintBadge(); toast('Đã đổi trình độ sang ' + state.level); } },
    LEVELS.map(l => h('option', { value: l, selected: l === state.level }, l)));
  const acSel = h('select', { id: 'ac', onchange: e => { state.accent = e.target.value; save(); speak('Hello, nice to meet you.'); } },
    [['en-US', 'Giọng Mỹ'], ['en-GB', 'Giọng Anh']].map(([v, t]) => h('option', { value: v, selected: v === state.accent }, t)));
  const goalSel = h('select', { id: 'gl', onchange: e => { state.goal = +e.target.value; save(); } },
    [5, 10, 20, 30].map(n => h('option', { value: n, selected: n === state.goal }, n + ' lượt mỗi ngày')));
  return h('div', null,
    h('h2', null, 'Cài đặt'),
    h('div', { class: 'card' },
      h('label', { for: 'lv' }, 'Trình độ'), lvSel,
      h('label', { for: 'ac' }, 'Giọng đọc'), acSel,
      h('label', { for: 'gl' }, 'Mục tiêu mỗi ngày'), goalSel,
      h('label', { for: 'sf' }, 'Âm thanh khi chơi game'),
      h('select', { id: 'sf', onchange: e => { state.sfx = e.target.value === '1'; save(); } }, h('option', { value: '1', selected: state.sfx !== false }, 'Bật'), h('option', { value: '0', selected: state.sfx === false }, 'Tắt'))
    )
  );
}

/* ---------- Bài học theo sách ---------- */
function lockCard() {
  const pw = h('input', { type: 'password', placeholder: 'Mật khẩu bài học', 'aria-label': 'Mật khẩu bài học', autocomplete: 'current-password', name: 'password' });
  const user = h('input', { type: 'text', name: 'username', value: 'mayenglish', autocomplete: 'username', 'aria-hidden': 'true', tabindex: '-1', style: 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0' });
  const msg = h('p', { class: 'mute', 'aria-live': 'polite' });
  const file = h('input', { type: 'file', accept: '.json,application/json', onchange: e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { setLessons(JSON.parse(String(r.result))); route(); } catch (x) { msg.textContent = 'File này không phải file bài học của app.'; } };
    r.readAsText(f);
  } });
  const btn = h('button', { class: 'big', type: 'submit' }, 'Mở khóa bài học');
  const unlock = async () => {
    if (!pw.value) { msg.textContent = 'Nhập mật khẩu trước nhé.'; return; }
    btn.disabled = true; msg.textContent = 'Đang mở khóa...';
    try { await unlockLessons(pw.value); try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (z) {} route(); }
    catch (e) { btn.disabled = false; msg.textContent = e.message === 'nofile' ? 'Chưa có file bài học trên máy chủ.' : 'Mật khẩu chưa đúng hoặc trình duyệt chưa hỗ trợ. Thử lại nhé.'; }
  };
  const form = h('form', { onsubmit: e => { e.preventDefault(); unlock(); } }, user, h('label', { for: 'lpw' }, 'Mật khẩu'), Object.assign(pw, { id: 'lpw' }), h('div', { style: 'margin-top:10px' }, btn), msg);
  return h('div', { class: 'card' }, form,
    h('p', { class: 'mute' }, 'Chỉ cần nhập một lần. Máy sẽ nhớ bài học, và trình duyệt có thể đề nghị lưu mật khẩu: cậu bấm Lưu.'),
    h('details', null, h('summary', null, 'Hoặc nạp bằng file bài học'), h('div', { style: 'margin-top:8px' }, file)));
}
/* ---------- Buổi học với giáo viên và ngữ pháp ---------- */
function needClassData() {
  main.append(h('h1', null, 'Buổi học với giáo viên'),
    h('p', { class: 'mute' }, LESSONS ? 'Có nội dung mới. Nhập mật khẩu một lần để cập nhật.' : 'Nội dung này nằm trong bài học đã khóa. Nhập mật khẩu để mở.'), lockCard());
}
function gramCard(s) {
  return h('div', { class: 'card gram' }, h('b', null, s.t),
    ...(s.n || []).map(t => h('p', { class: 'gnote' }, t)),
    ...(s.ex || []).map(e => h('div', { class: 'listrow' }, h('div', { class: 't' }, e, ipaEl(e)), spk(e, false, 'Nghe'))));
}
function classView(n) {
  if (!LESSONS || !LESSONS.class) { needClassData(); return; }
  const c = LESSONS.class.find(x => x.n === +n); if (!c) { go('lessons'); return; }
  const g = 'L' + c.n; const btns = [];
  if (c.v.length) btns.push(h('button', { onclick: () => { state.vgroup = g; save(); go('vocab'); } }, `Học từ vựng (${c.v.length})`));
  if (c.v.length >= 4) btns.push(h('button', { onclick: () => { state.vgroup = g; save(); go('quiz'); } }, 'Ôn tập theo câu'));
  if (c.speak.length) btns.push(h('button', { class: 'ghost', onclick: () => { state.sgroup = g; save(); go('speak'); } }, `Luyện nói (${c.speak.length})`));
  if (c.v.length >= 4) btns.push(h('button', { class: 'ghost', onclick: () => { state.pgroup = g; save(); go('play'); } }, '🎮 Chơi game'));
  main.append(h('button', { class: 'ghost', onclick: () => go('lessons') }, '← Tất cả bài'),
    h('div', { class: 'hero', style: 'background:linear-gradient(135deg,#7bb7a8,#1f6f64);margin-top:10px' }, h('div', { class: 'heroicon', 'aria-hidden': 'true' }, '🧑‍🏫'),
      h('div', null, h('div', { class: 'heroch' }, c.n >= 100 ? 'Chủ đề' : 'Buổi ' + c.n), h('div', { class: 'herot' }, c.t))),
    h('div', { class: 'grid2' }, ...btns));
  if (c.gram.length) main.append(h('h2', null, 'Ghi chú ngữ pháp và cách nói'));
  c.gram.forEach(s => main.append(gramCard(s)));
}
function grammarView() {
  if (!LESSONS || !LESSONS.class) { needClassData(); return; }
  const list = h('div'); const q = h('input', { type: 'search', placeholder: 'Tìm trong ngữ pháp, ví dụ: wish, prefer, would rather', 'aria-label': 'Tìm trong ngữ pháp' });
  const lowTxt = s => (s.t + ' ' + (s.n || []).join(' ') + ' ' + (s.ex || []).join(' ')).toLowerCase();
  function paint() {
    const key = q.value.trim().toLowerCase(); list.replaceChildren(); let total = 0;
    LESSONS.class.filter(c => c.gram.length).forEach(c => {
      const gs = key ? c.gram.filter(s => lowTxt(s).includes(key)) : c.gram; if (!gs.length) return; total += gs.length;
      const d = h('details', { class: 'gsec' }, h('summary', null, className(c), h('span', { class: 'mute' }, `  (${gs.length})`)), ...gs.map(gramCard));
      if (key) d.open = true; list.append(d);
    });
    if (!total) list.append(h('p', { class: 'mute' }, 'Không thấy mục nào khớp.'));
  }
  q.addEventListener('input', paint); paint();
  main.append(h('h1', null, 'Ngữ pháp'), h('p', { class: 'mute' }, 'Ghi chú rút từ các buổi học với giáo viên. Bấm tên buổi để mở. Bấm loa để nghe ví dụ.'), h('div', { style: 'margin:8px 0' }, q), list);
}
function lessonsView() {
  main.append(h('h1', null, 'Bài học theo sách'));
  if (!LESSONS) {
    main.append(h('p', { class: 'mute' }, 'Các bài làm theo cuốn Basic Tactics for Listening của bạn. Nội dung thuộc về sách nên được khóa bằng mật khẩu và chỉ mở trên máy của bạn.'), lockCard());
    return;
  }
  main.append(h('p', { class: 'mute' }, 'Chọn một bài để học. Thanh dưới mỗi bài là số từ đã thuộc.'));
  LESSONS.units.forEach(u => {
    const g = 'U' + u.n; const ws = words(g); let learned = 0;
    ws.forEach(w => { const s = state.srs[sk(g, w)]; if (s && s.box >= 3) learned++; });
    const stt = u.story || { icon: '📘', color: '#cfd9df,#6f86a8' }; const [c1, c2] = stt.color.split(',');
    const sc = (state.stories || {})[u.n] || 0;
    main.append(h('a', { href: '#/unit/' + u.n, class: 'card unitcard' }, h('div', { class: 'ucrow' },
      h('div', { class: 'uico', style: `background:linear-gradient(135deg,${c1},${c2})`, 'aria-hidden': 'true' }, stt.icon),
      h('div', { class: 'ut' }, h('span', { class: 'tag' }, 'Bài ' + u.n), h('b', null, u.vi), h('div', { class: 'mute' }, u.en))),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(100 * learned / ws.length)}%` })), h('div', { class: 'mute' }, `${learned}/${ws.length} từ đã thuộc · Truyện: ${sc ? '⭐'.repeat(sc) : 'chưa đọc'}`)));
  });
  if (LESSONS.class && LESSONS.class.length) {
    main.append(h('h2', null, 'Buổi học với giáo viên'), h('p', { class: 'mute' }, 'Từ vựng, câu luyện nói và ghi chú ngữ pháp rút từ file học của bạn.'),
      h('a', { href: '#/grammar', class: 'card unitcard' }, h('b', null, '📝 Ghi chú ngữ pháp'), h('div', { class: 'mute' }, 'Tất cả mục ngữ pháp, chia theo buổi, có tìm kiếm.')));
    LESSONS.class.filter(c => c.v.length || c.speak.length || c.gram.length).forEach(c => main.append(h('a', { href: '#/class/' + c.n, class: 'card unitcard' }, h('b', null, className(c)),
      h('div', { class: 'mute' }, ` từ · ${c.speak.length} câu nói · ${c.gram.length} mục ngữ pháp`))));
  } else main.append(h('div', { class: 'card' }, h('p', null, 'Có nội dung mới: buổi học với giáo viên và ngữ pháp. Nhập mật khẩu một lần để cập nhật.'), lockCard()));
  main.append(h('button', { class: 'bad', onclick: () => { if (confirm('Gỡ bài học khỏi máy này? Muốn học lại phải nhập mật khẩu.')) { localStorage.removeItem(LESSON_KEY); localStorage.removeItem(LESSON_KEY + '.pw'); localStorage.removeItem(LESSON_KEY + '.iv'); LESSONS = null; route(); } } }, 'Gỡ bài học khỏi máy này'));
}
function unitView(n) {
  if (!LESSONS) { go('lessons'); return; }
  const u = LESSONS.units.find(x => x.n === +n); if (!u) { go('lessons'); return; }
  state.unit = u.n; save();
  const g = 'U' + u.n;
  const stt = u.story || { icon: '📘', color: '#cfd9df,#6f86a8' }; const [c1, c2] = stt.color.split(',');
  main.append(h('button', { class: 'ghost', onclick: () => go('lessons') }, '← Tất cả bài'),
    h('div', { class: 'hero', style: `background:linear-gradient(135deg,${c1},${c2});margin-top:10px` }, h('div', { class: 'heroicon', 'aria-hidden': 'true' }, stt.icon),
      h('div', null, h('div', { class: 'heroch' }, 'Bài ' + u.n), h('div', { class: 'herot' }, u.vi))),
    h('p', { class: 'mute' }, u.en + '. ' + u.topic + '.'),
    ...(u.story ? [h('button', { class: 'acc big', style: 'width:100%;margin-bottom:10px', onclick: () => go('story/' + u.n) }, '📖 Đọc truyện chương ' + u.n)] : []),
    h('button', { class: 'big', style: 'width:100%;margin-bottom:10px', onclick: () => { state.pgroup = g; save(); go('play'); } }, '🎮 Chơi game bài này'),
    h('div', { class: 'grid2' },
      h('button', { onclick: () => { state.vgroup = g; save(); go('vocab'); } }, `Học từ vựng (${u.v.length})`),
      h('button', { onclick: () => { state.vgroup = g; save(); go('quiz'); } }, 'Ôn tập theo câu'),
      h('button', { class: 'ghost', onclick: () => { state.sgroup = g; save(); go('speak'); } }, 'Luyện nói'),
      h('button', { class: 'ghost', onclick: () => { state.tunit = u.n; save(); go('talk'); } }, 'Tập vai hội thoại')),
    h('h2', null, 'Mẫu câu cần nhớ'));
  u.st.forEach(s => main.append(h('div', { class: 'card' }, h('b', null, s.p), h('div', { class: 'mute' }, s.vi),
    s.ex.map(e => h('div', { class: 'listrow' }, h('div', { class: 't' }, e, ipaEl(e)), spk(e, false, 'Nghe câu'))))));
}

/* ---------- Từ vựng ---------- */
const spk = (text, slow, label) => h('button', { class: 'icon ghost', 'aria-label': label || 'Nghe', onclick: () => speak(text, slow) }, '🔊');
let sayRecog = null;
// Nút "đọc to cả câu" dùng chung: máy nghe, so với câu mẫu, tô đỏ từ chưa nghe ra
function sayCheck(text) {
  const out = h('div', { 'aria-live': 'polite' });
  const btn = h('button', { class: 'ghost', disabled: !SR }, '🎤 Đọc to cả câu');
  btn.onclick = () => {
    out.replaceChildren(h('p', { class: 'mute' }, 'Đang nghe... hãy đọc cả câu.')); btn.disabled = true;
    sayRecog = listen(heard => {
      const r = compare(text, heard); mark();
      out.replaceChildren(h('p', { class: 'center' }, h('b', null, r.pct + '% '), r.marks.map(([w, ok]) => [h('span', { class: ok ? 'hit' : 'miss' }, w), ' '])),
        h('p', { class: 'mute center' }, 'Máy nghe được: “' + heard + '”. Từ đỏ là chỗ máy chưa nghe ra, hãy nghe mẫu rồi thử lại.'));
    }, () => { btn.disabled = false; if (out.textContent.startsWith('Đang nghe')) out.replaceChildren(h('p', { class: 'mute' }, 'Chưa nghe được gì. Bấm thử lại.')); },
      code => { btn.disabled = false; out.replaceChildren(h('p', { class: 'note' }, micMsg(code))); });
  };
  return h('div', null, btn, SR ? null : h('p', { class: 'mute' }, 'Máy này chưa hỗ trợ chấm tự động. Dùng mục Nghe-nói để ghi âm và tự so sánh.'), out);
}
function vocabView() {
  let gid = state.vgroup || state.level;
  const root = h('div'); main.append(root);
  function menu() {
    root.replaceChildren();
    const ws = words(gid), d = dn();
    let due = 0, fresh = 0, learned = 0;
    ws.forEach(w => { const s = state.srs[sk(gid, w)]; if (!s) fresh++; else { if (s.due <= d) due++; if (s.box >= 3) learned++; } });
    root.append(
      h('h1', null, 'Từ vựng'),
      srcSelect(gid, id => { gid = id; state.vgroup = id; save(); menu(); }),
      h('div', { class: 'card' },
        ws.length ? h('div', { class: 'stat' },
          h('div', null, h('b', null, fresh), 'từ mới'), h('div', null, h('b', null, due), 'cần ôn'), h('div', null, h('b', null, learned), 'đã thuộc')) :
          h('p', null, gid === 'Mine' ? 'Bộ này chưa có từ.' : 'Bộ này chưa có từ.'),
        h('div', { class: 'row grow', style: 'margin-top:12px' },
          h('button', { class: 'big', disabled: !(due + fresh), onclick: () => study() }, due + fresh ? `Học ${Math.min(due, 20) + Math.min(fresh, 8)} thẻ` : 'Đã xong hôm nay'),
          h('button', { class: 'ghost big', disabled: !ws.length, onclick: () => list() }, 'Xem danh sách')
        )
      )
    );
  }
  function list() {
    root.replaceChildren(h('button', { class: 'ghost', onclick: menu }, '← Quay lại'), h('h1', null, groupName(gid)));
    const c = h('div', { class: 'card' });
    words(gid).forEach(w => c.append(h('div', { class: 'listrow' }, h('div', { class: 't' }, h('b', null, w[0]), w[1], w[2] ? h('div', { class: 'mute' }, w[2]) : null, srcTag(w)), spk(w[0], false, 'Nghe từ ' + w[0]))));
    root.append(c);
  }
  function study() {
    const d = dn(); const ws = words(gid); const due = [], fresh = [];
    ws.forEach(w => { const s = state.srs[sk(gid, w)]; if (!s) fresh.push(w); else if (s.due <= d) due.push(w); });
    const queue = [...shuffle(due).slice(0, 20), ...fresh.slice(0, 8)];
    const total = queue.length; const again = new Map(); let done = 0, knew = 0;
    function show() {
      root.replaceChildren();
      if (!queue.length) {
        root.append(h('h1', null, 'Xong rồi'), h('div', { class: 'card center' }, h('div', { class: 'score' }, `${knew}/${total}`), h('p', null, 'từ bạn nhớ ngay ở lần đầu.'),
          h('div', { class: 'row grow' }, h('button', { onclick: menu }, 'Về danh sách bộ từ'), h('button', { class: 'ghost', onclick: () => go('quiz') }, 'Làm bài tập')))); return;
      }
      const w = queue[0]; let shown = false;
      const body = h('div');
      const ctrl = h('div', { class: 'row grow', style: 'margin-top:14px' });
      function front() {
        body.replaceChildren(h('div', { class: 'bigemo' }, G.emo ? G.emo(w) : ''), h('div', { class: 'word' }, w[0]), ipaEl(w[0], 'big'), h('div', { class: 'center' }, spk(w[0], false, 'Nghe từ ' + w[0]), ' ', spk(w[0], true, 'Nghe chậm')), h('p', { class: 'mute center' }, 'Thử nhớ nghĩa và đọc to từ này, rồi bấm xem nghĩa.'));
        ctrl.replaceChildren(h('button', { class: 'big', onclick: back }, 'Xem nghĩa'));
      }
      function back() {
        shown = true;
        body.replaceChildren(h('div', { class: 'bigemo' }, G.emo ? G.emo(w) : ''), h('div', { class: 'word' }, w[0]), ipaEl(w[0], 'big'), h('div', { class: 'vi' }, w[1]),
          w[2] ? h('div', null, h('p', { class: 'ex' }, w[2]), ipaEl(w[2], 'center'), h('div', { class: 'center' }, spk(w[2], false, 'Nghe câu ví dụ'), ' ', srcTag(w)), h('div', { style: 'margin-top:8px' }, sayCheck(w[2]))) : null);
        ctrl.replaceChildren(
          h('button', { class: 'bad big', onclick: () => rate(false) }, 'Chưa nhớ'),
          h('button', { class: 'ok big', onclick: () => rate(true) }, 'Nhớ rồi'));
        speak(w[0]);
      }
      function rate(ok) {
        const key = sk(gid, w); const s = state.srs[key] || { box: 0, due: d };
        const first = !again.has(key);
        if (ok) { s.box = Math.min(s.box + 1, 6); s.due = d + INTERVALS[s.box]; if (first) knew++; }
        else { s.box = 0; s.due = d; const n = (again.get(key) || 0) + 1; again.set(key, n); if (n < 3) queue.push(w); }
        state.srs[key] = s; queue.shift(); done++; if (ok) addXP(2); mark(); show();
      }
      root.append(
        h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: menu }, '← Dừng'), h('span', { class: 'mute' }, `Còn ${queue.length} thẻ`)),
        h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(100 * done / (done + queue.length))}%` })),
        h('div', { class: 'card' }, body, ctrl));
      front();
    }
    show();
  }
  menu();
}

/* ---------- Nghe và nói ---------- */
function speakView() {
  let lv = state.sgroup || state.level; const root = h('div'); main.append(root);
  let stream = null, mediaRec = null, recUrl = null, recog = null;
  cleanup = () => { try { if (recog) recog.abort(); } catch (e) {} stopStream(); if (recUrl) URL.revokeObjectURL(recUrl); };
  function stopStream() { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
  function menu() {
    root.replaceChildren(h('h1', null, 'Nghe và nói'), h('p', { class: 'mute' }, 'Nghe câu mẫu, nói theo, rồi nghe lại giọng mình để so sánh.'),
      srcSelect(lv, id => { lv = id; state.sgroup = id; save(); menu(); }, [...LEVELS, 'Mine']));
    const ss = sents(lv); const c = h('div', { class: 'card' });
    if (!ss.length) c.append(h('p', null, 'Chưa có câu nào. Vào Trang chủ để thêm câu của bạn.'));
    ss.forEach((s, i) => c.append(h('div', { class: 'listrow' }, h('div', { class: 't' }, s), h('button', { class: 'icon', 'aria-label': 'Luyện câu ' + (i + 1), onclick: () => practice(i) }, '▶'))));
    root.append(c);
  }
  function practice(i) {
    const ss = sents(lv); const text = ss[i];
    if (recUrl) { URL.revokeObjectURL(recUrl); recUrl = null; }
    const out = h('div', { 'aria-live': 'polite' });
    const player = h('div');
    const recBtn = h('button', { class: 'big' }, '● Ghi âm giọng mình');
    let recording = false;
    recBtn.onclick = async () => {
      if (!navigator.mediaDevices || !window.MediaRecorder) { toast('Trình duyệt này chưa hỗ trợ ghi âm. Hãy mở bằng Chrome hoặc Safari mới.'); return; }
      if (!recording) {
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
        catch (e) { toast('Chưa cho phép dùng micro. Bấm ổ khóa cạnh địa chỉ trang, chọn cho phép Micro.'); return; }
        const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(m => MediaRecorder.isTypeSupported(m));
        mediaRec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
        const chunks = [];
        mediaRec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        mediaRec.onstop = () => {
          stopStream();
          if (recUrl) URL.revokeObjectURL(recUrl);
          recUrl = URL.createObjectURL(new Blob(chunks, { type: mediaRec.mimeType }));
          player.replaceChildren(h('p', { class: 'mute' }, 'Giọng của bạn (bấm nghe lại):'), h('audio', { controls: true, src: recUrl }),
            h('p', { class: 'mute' }, 'So với câu mẫu: nghe lại câu mẫu rồi nghe giọng mình, chú ý chỗ nhấn và âm cuối.'));
          mark();
        };
        mediaRec.start(); recording = true; recBtn.textContent = '■ Dừng ghi'; recBtn.classList.add('rec');
      } else { mediaRec.stop(); recording = false; recBtn.textContent = '● Ghi âm lại'; recBtn.classList.remove('rec'); }
    };
    const scoreBtn = h('button', { class: 'ghost big', disabled: !SR }, 'Nói để chấm điểm');
    scoreBtn.onclick = () => {
      out.replaceChildren(h('p', { class: 'mute' }, 'Đang nghe... hãy nói cả câu.')); scoreBtn.disabled = true;
      recog = listen(heard => {
        const r = compare(text, heard); mark();
        const verdict = r.pct >= 85 ? 'Rất tốt, máy nghe ra gần hết câu.' : r.pct >= 60 ? 'Khá ổn. Thử lại các từ màu đỏ.' : 'Nghe lại câu mẫu một lần nữa rồi nói chậm hơn.';
        out.replaceChildren(h('div', { class: 'score' }, r.pct + '%'), h('p', { class: 'center' }, verdict),
          h('p', { class: 'center' }, r.marks.map(([w, ok], k) => [h('span', { class: ok ? 'hit' : 'miss' }, w), k < r.marks.length - 1 ? ' ' : ''])),
          h('p', { class: 'mute center' }, 'Máy nghe được: “' + heard + '”'),
          h('p', { class: 'mute center' }, 'Điểm này đo việc máy có nghe hiểu bạn không. Nó không thay được thầy cô chấm phát âm.'));
      }, () => { scoreBtn.disabled = false; if (!out.textContent || out.textContent.startsWith('Đang nghe')) out.replaceChildren(h('p', { class: 'mute' }, 'Chưa nghe được gì. Bấm thử lại.')); },
        code => { scoreBtn.disabled = false; out.replaceChildren(h('p', { class: 'note' }, micMsg(code))); });
    };
    root.replaceChildren(
      h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: menu }, '← Danh sách'), h('span', { class: 'mute' }, `Câu ${i + 1}/${ss.length}`)),
      h('div', { class: 'card' },
        h('div', { class: 'sentence' }, text), ipaEl(text, 'big'),
        h('div', { class: 'row grow' }, h('button', { onclick: () => speak(text) }, '🔊 Nghe'), h('button', { class: 'ghost', onclick: () => speak(text, true) }, '🐢 Nghe chậm')),
        h('div', { style: 'margin-top:12px' }, recBtn), player,
        h('div', { style: 'margin-top:12px' }, scoreBtn, SR ? null : h('p', { class: 'mute' }, 'Trình duyệt này chưa hỗ trợ chấm tự động. Dùng Ghi âm để tự so sánh, hoặc mở bằng Chrome trên Android.')),
        out),
      h('div', { class: 'row grow' },
        h('button', { class: 'ghost', disabled: i === 0, onclick: () => practice(i - 1) }, '← Câu trước'),
        h('button', { disabled: i === ss.length - 1, onclick: () => practice(i + 1) }, 'Câu sau →')));
    speak(text);
  }
  menu();
}

/* ---------- Hội thoại ---------- */
function talkView() {
  const root = h('div'); main.append(root);
  let recog = null; cleanup = () => { try { if (recog) recog.abort(); } catch (e) {} };
  function menu() {
    root.replaceChildren(h('h1', null, 'Hội thoại'),
      h('p', { class: 'mute' }, 'Tập nói với một người trong tình huống thật. Đây là kịch bản soạn sẵn, không phải AI: người kia nói câu cố định, bạn trả lời bằng giọng nói hoặc gõ.'));
    let list = D.dialogs;
    if (LESSONS) {
      const sel = h('select', { 'aria-label': 'Chọn bài', onchange: e => { state.tunit = +e.target.value || null; save(); menu(); } },
        h('option', { value: '' }, 'Tình huống chung'),
        LESSONS.units.map(u => h('option', { value: u.n, selected: state.tunit === u.n }, `Bài ${u.n}: ${u.vi}`)));
      root.append(h('div', { style: 'margin:8px 0' }, sel));
      const u = state.tunit && LESSONS.units.find(x => x.n === state.tunit);
      if (u) {
        root.append(h('p', { class: 'mute' }, 'Hội thoại lấy từ script của bài. Bạn đóng vai người trả lời (người nói thứ hai), thử nói đúng ý rồi so với câu mẫu.'));
        list = u.dialogs.map((d, k) => ({ level: 'Bài ' + u.n, title: `${u.vi}, hội thoại ${k + 1}`, turns: d.turns, ratio: true }));
        if (!list.length) root.append(h('p', null, 'Bài này chưa có hội thoại phù hợp để tập vai.'));
      }
    }
    list.forEach(dl => root.append(h('div', { class: 'card' }, h('span', { class: 'tag' }, dl.level), h('b', null, dl.title),
      h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { onclick: () => play(dl) }, 'Bắt đầu')))));
  }
  function play(dl) {
    let i = 0, okCount = 0; const chat = h('div', { class: 'chat', 'aria-live': 'polite' }); const ctrl = h('div');
    root.replaceChildren(h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: menu }, '← Thoát'), h('b', null, dl.title)), chat, ctrl);
    function turn() {
      if (i >= dl.turns.length) {
        ctrl.replaceChildren(h('div', { class: 'card center' }, h('div', { class: 'score' }, `${okCount}/${dl.turns.length}`), h('p', null, 'câu trả lời đúng ý. Thử lại để nói tự nhiên hơn.'),
          h('div', { class: 'row grow' }, h('button', { onclick: () => play(dl) }, 'Nói lại từ đầu'), h('button', { class: 'ghost', onclick: menu }, 'Chọn tình huống khác')))); return;
      }
      const t = dl.turns[i];
      chat.append(h('div', { class: 'bub them' }, t.p, ipaEl(t.p), h('div', null, spk(t.p, false, 'Nghe lại câu của đối phương'))));
      speak(t.p);
      const input = h('input', { type: 'text', placeholder: 'Gõ câu trả lời tiếng Anh...', 'aria-label': 'Câu trả lời của bạn', autocomplete: 'off', autocapitalize: 'sentences' });
      const status = h('p', { class: 'mute', 'aria-live': 'polite' });
      const micBtn = h('button', { class: 'big', disabled: !SR }, '🎤 Nói trả lời');
      micBtn.onclick = () => {
        micBtn.disabled = true; status.textContent = 'Đang nghe...';
        recog = listen(txt => { input.value = txt; }, got => { micBtn.disabled = false; status.textContent = got ? 'Kiểm tra lại câu rồi bấm Gửi.' : 'Chưa nghe được gì, thử lại.'; }, code => { micBtn.disabled = false; status.textContent = micMsg(code); });
      };
      const hint = h('button', { class: 'ghost', onclick: () => { status.textContent = 'Gợi ý: ' + t.a + (ipaTxt(t.a) ? '  ' + ipaTxt(t.a) : ''); speak(t.a); } }, 'Gợi ý');
      const send = h('button', { onclick: () => submit(input.value) }, 'Gửi');
      input.addEventListener('keydown', e => { if (e.key === 'Enter') submit(input.value); });
      ctrl.replaceChildren(h('div', { class: 'card' }, input, h('div', { class: 'row grow', style: 'margin-top:10px' }, micBtn, send, hint), status));
      function submit(txt) {
        txt = txt.trim(); if (!txt) { status.textContent = 'Bạn chưa trả lời. Bấm Gợi ý nếu cần.'; return; }
        const say = norm(txt); let good;
        if (dl.ratio) {
          const ans = norm(t.a); const kw = t.k.length ? t.k : ans;
          const hits = new Set(say.filter(w => kw.includes(w))).size;
          good = say.length >= 2 && hits >= Math.max(1, Math.round(0.34 * Math.min(kw.length, 6)));
        } else {
          const hit = t.k.some(k => say.includes(k) || txt.toLowerCase().includes(k));
          good = hit && say.length >= 2;
        }
        if (good) okCount++;
        mark();
        chat.append(h('div', { class: 'bub me' }, txt, h('small', { class: good ? 'good' : '' }, good ? 'Đúng ý' : 'Chưa sát ý')));
        chat.append(h('div', { class: 'bub me' }, h('small', null, 'Câu mẫu:'), t.a, h('div', null, spk(t.a, false, 'Nghe câu mẫu'))));
        i++; ctrl.replaceChildren(h('button', { class: 'big', onclick: turn }, i >= dl.turns.length ? 'Xem kết quả' : 'Tiếp tục'));
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      }
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    }
    turn();
  }
  menu();
}

/* ---------- Bài tập ---------- */
function makeQuiz(gid) {
  const ws = words(gid); if (ws.length < 4) return [];
  const pickWrong = (w, idx) => shuffle(ws.filter(x => x !== w)).slice(0, 3).map(x => x[idx]);
  const unit = isU(gid);
  return shuffle(ws).slice(0, 10).map((w, n) => {
    const kind = (unit ? ['blank', 'listen', 'blank'] : ['mean', 'blank', 'listen'])[n % 3];
    const form = w[4] || w[0];
    const re = new RegExp('\\b' + form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
    if (kind === 'blank' && w[2] && re.test(w[2])) {
      return { kind, w, q: w[2].replace(re, '_____'), a: w[0], hint: form.toLowerCase() !== w[0].toLowerCase(), o: shuffle([w[0], ...pickWrong(w, 0)]) };
    }
    if (kind === 'listen' && (!unit || w[2])) return { kind, w, say: unit ? w[2] : w[0], q: unit ? 'Nghe cả câu, chọn từ bạn nghe được trong câu' : 'Nghe và chọn từ bạn nghe được', a: w[0], o: shuffle([w[0], ...pickWrong(w, 0)]) };
    return { kind: 'mean', w, q: w[0], a: w[1], o: shuffle([w[1], ...pickWrong(w, 1)]) };
  });
}
function quizView() {
  let gid = state.vgroup || state.level; const root = h('div'); main.append(root);
  function menu() {
    const n = words(gid).length;
    root.replaceChildren(h('h1', null, isU(gid) ? 'Ôn tập theo câu' : 'Bài tập'),
      h('p', { class: 'mute' }, isU(gid) ? '10 câu lấy từ script của bài: điền từ vào chỗ trống, nghe câu chọn từ, rồi đọc to cả câu.' : '10 câu: chọn nghĩa, điền từ vào câu, và nghe rồi chọn từ.'),
      srcSelect(gid, id => { gid = id; state.vgroup = id; save(); menu(); }),
      h('div', { class: 'card' }, h('button', { class: 'big', disabled: n < 4, onclick: run }, 'Làm bài'), n < 4 ? h('p', { class: 'mute' }, 'Cần ít nhất 4 từ trong bộ này.') : null));
  }
  function run() {
    const qs = makeQuiz(gid); let i = 0, right = 0; const wrong = [];
    function ask() {
      if (i >= qs.length) {
        wrong.forEach(w => { state.srs[sk(gid, w)] = { box: 0, due: dn() }; }); save();
        root.replaceChildren(h('h1', null, 'Kết quả'), h('div', { class: 'card center' }, h('div', { class: 'score' }, `${right}/${qs.length}`),
          wrong.length ? h('div', null, h('p', null, 'Các từ cần ôn thêm (đã đưa vào lịch ôn):'), h('p', null, h('b', null, wrong.map(w => w[0]).join(', ')))) : h('p', null, 'Chính xác hết. Tuyệt vời!'),
          h('div', { class: 'row grow' }, h('button', { onclick: run }, 'Làm bộ khác'), h('button', { class: 'ghost', onclick: menu }, 'Về Bài tập')))); return;
      }
      const q = qs[i]; const fb = h('div', { 'aria-live': 'polite' });
      const opts = q.o.map(o => h('button', { class: 'opt', onclick: e => pick(e.currentTarget, o) }, o));
      function pick(btn, o) {
        opts.forEach(b => { b.disabled = true; if (b.textContent === q.a) b.classList.add('right'); });
        if (o === q.a) { right++; addXP(3); } else { btn.classList.add('wrong'); wrong.push(q.w); }
        mark(); speak(isU(gid) && q.w[2] ? q.w[2] : q.w[0]);
        fb.replaceChildren(h('p', { class: o === q.a ? 'good' : 'miss' }, o === q.a ? 'Đúng rồi' : `Đáp án: ${q.a}`),
          q.w[2] ? h('div', null, h('p', { class: 'ex' }, q.w[2]), ipaEl(q.w[2], 'center'), h('div', { class: 'center' }, srcTag(q.w)), h('div', { style: 'margin:8px 0' }, sayCheck(q.w[2]))) : null,
          h('button', { class: 'big', onclick: () => { i++; ask(); } }, i + 1 >= qs.length ? 'Xem kết quả' : 'Câu tiếp'));
      }
      root.replaceChildren(
        h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: menu }, '← Dừng'), h('span', { class: 'mute' }, `Câu ${i + 1}/${qs.length}`)),
        h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(100 * i / qs.length)}%` })),
        h('div', { class: 'card' },
          q.kind === 'listen' ? h('div', { class: 'center' }, h('button', { class: 'big', onclick: () => speak(q.say) }, '🔊 Nghe'), ' ', h('button', { class: 'ghost big', onclick: () => speak(q.say, true) }, '🐢 Chậm'), h('p', { class: 'mute' }, q.q)) :
            q.kind === 'blank' ? h('div', null, h('p', { class: 'mute' }, 'Điền từ còn thiếu' + (q.hint ? ' (có thể phải đổi dạng từ):' : ':')), h('div', { class: 'sentence' }, q.q)) :
              h('div', null, h('p', { class: 'mute' }, 'Từ này nghĩa là gì?'), h('div', { class: 'word' }, q.q), ipaEl(q.q, 'big'), h('div', { class: 'center' }, spk(q.w[0], false, 'Nghe từ'))),
          opts, fb));
      if (q.kind === 'listen') speak(q.say);
    }
    ask();
  }
  menu();
}

/* ---------- Kiểm tra trình độ ---------- */
function testView() {
  const qs = D.placement; let i = 0; const score = { A1: 0, A2: 0, B1: 0, B2: 0 };
  const root = h('div'); main.append(root);
  function ask() {
    if (i >= qs.length) {
      let lvl = 'A1';
      for (const l of LEVELS) { if (score[l] >= 3) lvl = l; else break; }
      state.level = lvl; state.placed = true; state.vgroup = lvl; save(); paintBadge();
      root.replaceChildren(h('h1', null, 'Kết quả'), h('div', { class: 'card center' }, h('p', null, 'Trình độ gợi ý cho bạn'), h('div', { class: 'score' }, lvl),
        h('p', { class: 'mute' }, `Đúng: A1 ${score.A1}/4 · A2 ${score.A2}/4 · B1 ${score.B1}/4 · B2 ${score.B2}/4`),
        h('p', { class: 'mute' }, 'Đây chỉ là mức ước lượng nhanh. Bạn đổi lại được trong Cài đặt ở Trang chủ.'),
        h('div', { class: 'row grow' }, h('button', { onclick: () => go('vocab') }, 'Học từ vựng ' + lvl), h('button', { class: 'ghost', onclick: () => go('home') }, 'Về Trang chủ')))); return;
    }
    const q = qs[i];
    root.replaceChildren(h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(100 * i / qs.length)}%` })), h('p', { class: 'mute' }, `Câu ${i + 1}/${qs.length}`),
      h('div', { class: 'card' }, h('div', { class: 'sentence' }, q.q),
        q.o.map((o, k) => h('button', { class: 'opt', onclick: () => { if (k === q.c) score[q.lv]++; i++; ask(); } }, o)),
        h('button', { class: 'ghost', onclick: () => { i++; ask(); } }, 'Không biết, bỏ qua')));
    window.scrollTo(0, 0);
  }
  root.append(h('h1', null, 'Kiểm tra trình độ'), h('div', { class: 'card' }, h('p', null, '16 câu, từ dễ đến khó, khoảng 4 phút. Không biết thì bấm “Bỏ qua”, đừng đoán bừa để kết quả đúng với bạn.'), h('button', { class: 'big', onclick: ask }, 'Bắt đầu')));
}

/* ---------- khởi động ---------- */
const ME = { h, ipaEl, ipaTxt, get state() { return state; }, save, speak, words, sents, srcSelect, shuffle, go, spk, sayCheck, addXP, mark, main, setCleanup: fn => { cleanup = fn; }, lessons: () => LESSONS };
const G = window.__games ? window.__games(ME) : {};
if (G.play) { VIEWS.play = G.play; VIEWS.story = G.story; }
paintBadge(); route();
refreshLessons();
try { if (navigator.storage && navigator.storage.persist && LESSONS) navigator.storage.persist(); } catch (e) {}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
