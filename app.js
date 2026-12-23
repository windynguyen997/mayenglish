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
  custom: { words: [], sentences: [] }, vgroup: null, sgroup: null, tunit: null, unit: null, pgroup: null, xp: 0, best: {}, stories: {}, sfx: true, quest: { day: 0, cards: 0, games: 0, right: 0, claimed: false }, cur: null, seen: {}, dict: {}, dgroup: null, path: {}, flow: null, talkMode: 'read'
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
  const b = document.getElementById('badge');
  b.replaceChildren(h('span', { class: 'pill', title: 'Chuỗi ngày học liên tiếp' }, '🔥 ' + live), h('span', { class: 'pill', title: 'Điểm kinh nghiệm' }, '⭐ ' + (state.xp || 0)), h('span', { class: 'pill', title: 'Cấp độ' }, 'Cấp ' + (Math.floor((state.xp || 0) / 100) + 1)));
  b.title = `Hôm nay: ${c}/${state.goal} lượt luyện`;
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
function trTxt(t) { const k = String(t).trim(); return ((LESSONS && LESSONS.tr) || {})[k] || (window.TR || {})[k] || ''; }
function trEl(t) { const v = trTxt(t); return v ? h('p', { class: 'center vi', style: 'font-size:1.05rem;margin:6px 0' }, v) : ''; }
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
const delW = g => ((state.del || {}).w || {})[g] || [];
const delS = g => ((state.del || {}).s || {})[g] || [];
const words = g => isU(g) ? ((unitOf(g) || { v: [] }).v.filter(v => !delW(g).includes(v.w)).map(v => [v.w, v.vi, v.ex, v.src, v.m])) : g === 'Mine' ? state.custom.words : D.vocab[g] || [];
const isC = g => /^C\d+\.\d+$/.test(g || '');
const convsOf = n => {
  const u = LESSONS && LESSONS.units.find(x => x.n === +n); if (!u || !u.listen) return [];
  const out = [];
  u.listen.parts.forEach(pt => {
    if (pt.script) pt.script.forEach(cv => out.push({ t: `${pt.t} · No. ${cv[0]}`, lines: cv.slice(1) }));
    if (pt.k === 'di' && pt.lines) { let k = 0; out.push({ t: 'Dictation (book)', lines: pt.lines.map(l => l.replace(/\{\}/g, () => [].concat(pt.ans[k++])[0])) }); }
  });
  return out.map(c => ({ t: c.t, lines: c.lines.map(l => l.replace(/^[AB]:\s*/, '').trim()).filter(Boolean) })).filter(c => c.lines.length);
};
const convSents = g => { const [n, k] = g.slice(1).split('.'); const c = convsOf(n)[+k]; return c ? c.lines : []; };
const sents = g => isC(g) ? convSents(g) : isU(g) ? ((unitOf(g) || { speak: [] }).speak.filter(x => !delS(g).includes(x))) : g === 'Mine' ? state.custom.sentences : D.sentences[g] || [];
const sk = (g, w) => g + '|' + w[0];
const groupName = id => { if (isC(id)) { const [n, k] = id.slice(1).split('.'); const c = convsOf(n)[+k]; return `Bài ${n}: ${c ? c.t : ''}`; } if (isU(id)) { const u = unitOf(id); return !u ? id : id[0] === 'L' ? className(u) : `Bài ${u.n}: ${u.vi}`; } return (GROUPS.find(g => g.id === id) || {}).name || id; };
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
  u.rate = typeof slow === 'number' ? slow : (slow ? 0.6 : 0.92);
  speechSynthesis.speak(u);
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function listen(onText, onDone, onErr) {
  const r = new SR();
  r.lang = state.accent; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
  let text = '', timer = null, hard = null, failed = false;
  const stopIt = () => { try { r.stop(); } catch (e) { /* bỏ qua */ } };
  const rearm = () => { clearTimeout(timer); timer = setTimeout(stopIt, 3200); };
  r.onresult = e => { text = ''; for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript + ' '; rearm(); };
  r.onerror = e => { failed = true; clearTimeout(timer); clearTimeout(hard); onErr(e.error); };
  r.onend = () => {
    clearTimeout(timer); clearTimeout(hard); if (failed) return;
    const t = text.trim(); if (t) onText(t); onDone(!!t);
  };
  try { r.start(); timer = setTimeout(stopIt, 12000); hard = setTimeout(stopIt, 45000); } catch (e) { onErr('start'); }
  return r;
}
function micMsg(code, en) {
  if (en) return code === 'not-allowed' || code === 'service-not-allowed' ? 'Microphone is blocked. Allow microphone access for this site and try again.' : code === 'no-speech' ? 'I heard nothing. Speak louder and closer to the microphone.' : code === 'network' ? 'You need an internet connection for speech checking.' : 'Could not listen. Please try again.';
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
const VIEWS = { dictc: dictcView, listen: listenView, home: homeView, lessons: lessonsView, unit: unitView, class: classView, grammar: grammarView, dict: dictView, path: pathView, vocab: vocabView, speak: speakView, talk: talkView, quiz: quizView, test: testView };
function route() {
  ['vgroup', 'sgroup', 'pgroup', 'dgroup', 'cur'].forEach(k => { if (/^L\d/.test(state[k] || '')) delete state[k]; });
  if (cleanup) { try { cleanup(); } catch (e) { /* bỏ qua */ } cleanup = null; }
  if (hasTTS) speechSynthesis.cancel();
  try { if (sayRecog) sayRecog.abort(); } catch (e) { /* bỏ qua */ }
  const [id, arg] = (location.hash.replace('#/', '') || 'home').split('/');
  const v = VIEWS[id] || homeView;
  nav.querySelectorAll('a').forEach(a => a.removeAttribute('aria-current'));
  const tabId = (id === 'unit' || id === 'story' || id === 'class') ? 'lessons' : id === 'dict' ? 'speak' : id === 'listen' ? 'quiz' : id === 'path' ? 'home' : (VIEWS[id] ? id : 'home');
  const cur = nav.querySelector(`a[data-id="${tabId}"]`); if (cur) cur.setAttribute('aria-current', 'page');
  main.replaceChildren(); window.scrollTo(0, 0);
  v(arg);
  paintFlow();
}
window.addEventListener('hashchange', route);
const go = id => { location.hash = '#/' + id; };

/* ---------- Trang chủ: bản đồ hành trình trên bầu trời ---------- */
const LV_TITLES = ['Mây nhỏ', 'Mây bay', 'Mây nắng', 'Mây cầu vồng', 'Mây giông', 'Chúa tể bầu trời'];
const QUESTS = [['cards', '🃏', 'Học 10 thẻ từ', 10], ['games', '🎮', 'Chơi 1 trò chơi hoặc đọc 1 truyện', 1], ['right', '✅', 'Trả lời đúng 8 câu', 8]];
function questNow() {
  const d = dn();
  if (!state.quest || state.quest.day !== d) state.quest = { day: d, cards: 0, games: 0, right: 0, claimed: false };
  return state.quest;
}
const questDone = () => { const q = questNow(); return QUESTS.every(([k, , , t]) => q[k] >= t); };
function addQuest(k, n) {
  const q = questNow(); const was = questDone(); q[k] += (n || 1); save();
  if (!was && questDone()) toast('Xong nhiệm vụ hôm nay! Về Trang chủ mở rương nhé.');
}
function claimChest() {
  const q = questNow(); if (!questDone() || q.claimed) return;
  q.claimed = true; addXP(50); save();
  if (G.confetti) G.confetti(); if (G.beep) G.beep(true);
  toast('Nhận 50 XP từ rương thưởng!'); route();
}
function mascot(mood) {
  const shapes = '<circle cx="28" cy="42" r="15"/><circle cx="46" cy="30" r="19"/><circle cx="64" cy="42" r="14"/><rect x="22" y="40" width="48" height="22" rx="11"/>';
  const ink = '#14275e';
  const eyes = mood === 'cheer' ? `<path d="M32 45q4-7 9 0M51 45q4-7 9 0" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`
    : mood === 'sleep' ? `<path d="M32 44q4 4 9 0M51 44q4 4 9 0" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`
      : `<circle cx="37" cy="44" r="4.6" fill="${ink}"/><circle cx="55" cy="44" r="4.6" fill="${ink}"/><circle cx="38.6" cy="42.4" r="1.6" fill="#fff"/><circle cx="56.6" cy="42.4" r="1.6" fill="#fff"/>`;
  const mouth = mood === 'cheer' ? `<path d="M40 50h12q-1 9-6 9t-6-9z" fill="#ff6b6b" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>`
    : mood === 'sleep' ? `<path d="M43 53h6" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>`
      : `<path d="M41 50q5 7 10 0" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>`;
  const d = h('div', { class: 'mascot', 'aria-hidden': 'true' });
  d.innerHTML = `<svg viewBox="0 0 88 72"><g fill="#a9d6f7" stroke="#a9d6f7" stroke-width="6" stroke-linejoin="round">${shapes}</g><g fill="#fff">${shapes}</g><circle cx="30" cy="52" r="4" fill="#ffb3c1" opacity=".85"/><circle cx="62" cy="52" r="4" fill="#ffb3c1" opacity=".85"/>${eyes}${mouth}</svg>`;
  return d;
}
function learnedPct(g) {
  const ws = words(g); if (!ws.length) return 0; let n = 0;
  ws.forEach(w => { const s = state.srs[sk(g, w)]; if (s && s.box >= 3) n++; });
  return Math.round(100 * n / ws.length);
}
function mapZones() {
  const zones = [];
  if (!LESSONS) return zones;
  const book = [['Vùng sương mai', '#59b5fb,#2f95ea'], ['Vùng nắng sớm', '#ffc94d,#ff9a3c'], ['Vùng trời xanh', '#46d6a4,#16a97a'], ['Vùng hoàng hôn', '#ff8fa3,#e8456b']];
  for (let i = 0; i < LESSONS.units.length; i += 6) {
    const z = book[Math.floor(i / 6)] || book[3];
    zones.push({ name: z[0], sub: 'Bài sách', color: z[1], nodes: LESSONS.units.slice(i, i + 6).map(u => ({ id: 'U' + u.n, kind: 'U', icon: (u.story || {}).icon || '📘', label: u.vi, u })) });
  }
  return zones;
}
function nodeDone(n) {
  if (pathDone(n.id)) return true;
  const pct = learnedPct(n.id);
  if (n.kind === 'U') return ((state.stories || {})[n.u.n] || 0) > 0 || pct >= 70;
  return n.c.v.length ? pct >= 70 : !!(state.seen || {})[n.id];
}
/* ---------- Lộ trình học từng bước ---------- */
const STEP_INFO = {
  gram: ['📝', 'Đọc ghi chú ngữ pháp', 'Xem lại các mẫu câu cô đã dạy cho bài này.'],
  vocab: ['🃏', 'Học từ vựng', 'Xem từ, nghe, đọc theo và tự đánh giá nhớ hay chưa.'],
  dict: ['✍️', 'Nghe chép chính tả', 'Nghe từng câu và gõ lại, máy chấm từng chữ.'],
  speak: ['🎤', 'Luyện nói từng câu', 'Nghe câu mẫu, nói theo, máy chấm điểm.'],
  talkread: ['🎭', 'Hội thoại: đọc theo vai', 'Nghe người kia nói, rồi đọc to câu trả lời mẫu của mình.'],
  talkfree: ['💬', 'Hội thoại: tự trả lời', 'Tự nghĩ câu trả lời, không nhìn câu mẫu.'],
  quiz: ['✅', 'Ôn tập câu', '10 câu hỏi nhanh để kiểm tra mình nhớ chưa.'],
  play: ['🎮', 'Chơi game ôn từ', 'Ghép thẻ, xếp câu, chạy đua từ.'],
  listen: ['🎧', 'Nghe và làm bài tập sách', 'Nghe audio của sách rồi làm bài tập, máy chấm đúng sai.'],
  story: ['📖', 'Đọc truyện thưởng', 'Truyện ngắn dùng chính những từ vừa học.']
};
const FLOW_ROUTE = { gram: 'class', vocab: 'vocab', dict: 'dict', listen: 'listen', speak: 'speak', talkread: 'talk', talkfree: 'talk', quiz: 'quiz', play: 'play', story: 'story' };
function stepsFor(g) {
  const ws = words(g).length, ss = sents(g).length, u = unitOf(g); const s = [];
  if (!u && !ws && !ss) return s;
  if (u && u.gram && u.gram.length) s.push('gram');
  if (ws) s.push('vocab');
  if (u && u.listen) s.push('listen');
  if (ss) s.push('dict', 'speak');
  if (g[0] === 'U' && u && u.dialogs && u.dialogs.length) s.push('talkread', 'talkfree');
  if (ws >= 4) s.push('quiz', 'play');
  if (g[0] === 'U' && u && u.story) s.push('story');
  return s;
}
const pathOf = g => { state.path = state.path || {}; return state.path[g] || (state.path[g] = { done: {}, bonus: false }); };
const pathDone = g => { const st = stepsFor(g); return st.length > 0 && st.every(k => (pathOf(g).done || {})[k]); };
function stepRoute(g, key) {
  const u = unitOf(g);
  switch (key) {
    case 'gram': return 'class/' + u.n;
    case 'vocab': state.vgroup = g; return 'vocab';
    case 'dict': state.dgroup = g; return 'dict/' + g;
    case 'listen': return 'listen/' + u.n;
    case 'speak': state.sgroup = g; return 'speak';
    case 'talkread': state.tunit = u.n; state.talkMode = 'read'; return 'talk';
    case 'talkfree': state.tunit = u.n; state.talkMode = 'free'; return 'talk';
    case 'quiz': state.vgroup = g; return 'quiz';
    case 'play': state.pgroup = g; return 'play';
    default: return 'story/' + u.n;
  }
}
function startStep(g, key) { state.flow = { g, key }; state.cur = g; const r = stepRoute(g, key); save(); if (location.hash === '#/' + r) route(); else go(r); }
function flowMatches() {
  const f = state.flow; if (!f) return false;
  const [id, arg] = (location.hash.replace('#/', '') || 'home').split('/');
  if (FLOW_ROUTE[f.key] !== id) return false;
  const g = f.g, u = unitOf(g);
  if (id === 'vocab' || id === 'quiz') return state.vgroup === g;
  if (id === 'speak') return state.sgroup === g;
  if (id === 'play') return state.pgroup === g;
  if (id === 'dict') return arg === g;
  if (id === 'class' || id === 'story' || id === 'listen') return !!u && String(arg) === String(u.n);
  return true;
}
function finishStep() {
  const f = state.flow; if (!f) return; const g = f.g; const p = pathOf(g);
  if (!p.done[f.key]) { p.done[f.key] = 1; addXP(5); }
  const steps = stepsFor(g); const next = steps[steps.indexOf(f.key) + 1]; save();
  if (next) startStep(g, next); else { state.flow = null; save(); go('path/' + g); }
}
function paintFlow() {
  const old = document.getElementById('flowbar'); if (old) old.remove();
  document.body.classList.remove('hasflow');
  if (!flowMatches()) return;
  const f = state.flow, steps = stepsFor(f.g), k = steps.indexOf(f.key); if (k < 0) return;
  const next = steps[k + 1];
  document.body.classList.add('hasflow');
  document.body.append(h('div', { id: 'flowbar', class: 'flowbar', role: 'region', 'aria-label': 'Lộ trình bài học' },
    h('div', { class: 'ftxt' }, h('b', null, `Bước ${k + 1}/${steps.length}`), h('span', null, STEP_INFO[f.key][1])),
    h('button', { class: 'ok', onclick: finishStep }, next ? `Xong, sang bước ${k + 2}` : 'Xong cả bài 🎉'),
    h('button', { class: 'ghost icon', 'aria-label': 'Xem lộ trình', onclick: () => go('path/' + f.g) }, '☰')));
}
function pathView(arg) {
  const g = arg || state.cur; const u = unitOf(g);
  if (!u) { main.append(h('h1', null, 'Lộ trình'), h('div', { class: 'card' }, h('p', null, 'Chưa có bài này. Về bản đồ để chọn bài nhé.'), h('button', { onclick: () => go('home') }, 'Về bản đồ'))); return; }
  const steps = stepsFor(g), p = pathOf(g); const doneN = steps.filter(k => p.done[k]).length;
  const nextKey = steps.find(k => !p.done[k]); const all = steps.length > 0 && !nextKey;
  state.cur = g; save();
  const ttl = g[0] === 'U' ? `Bài ${u.n}: ${u.vi}` : className(u);
  main.append(h('button', { class: 'ghost', onclick: () => go('home') }, '← Bản đồ'), h('h1', null, ttl),
    h('div', { class: 'qtxt' }, h('span', null, 'Tiến độ bài này'), h('span', null, `${doneN}/${steps.length} bước`)),
    h('div', { class: 'bar' }, h('i', { style: `width:${steps.length ? Math.round(100 * doneN / steps.length) : 0}%` })));
  if (all) {
    if (!p.bonus) { p.bonus = true; addXP(30); save(); if (G.confetti) G.confetti(); }
    main.append(h('div', { class: 'card center' }, h('div', { class: 'bigemo' }, '🏆'), h('h2', { style: 'margin:4px 0' }, 'Cậu đã xong bài này!'), h('p', { class: 'mute' }, 'Đã nhận thưởng hoàn thành bài. Làm lại bước nào cũng được, hoặc sang bài tiếp theo.'),
      h('button', { class: 'acc big', onclick: () => go('home') }, 'Về bản đồ, chọn bài tiếp')));
  } else if (nextKey) {
    const [ic, tt] = STEP_INFO[nextKey];
    main.append(h('button', { class: 'acc big cta', onclick: () => startStep(g, nextKey) }, `${doneN ? 'Tiếp tục' : 'Bắt đầu'}: ${ic} ${tt}`));
  }
  const list = h('div', { class: 'steps' });
  steps.forEach((k, i) => {
    const [ic, tt, ds] = STEP_INFO[k]; const dn2 = !!p.done[k]; const isNext = k === nextKey;
    list.append(h('div', { class: 'step' + (dn2 ? ' done' : '') + (isNext ? ' next' : '') },
      h('div', { class: 'snum' }, dn2 ? '✔' : String(i + 1)),
      h('div', { class: 'stext' }, h('b', null, `${ic} ${tt}`), h('div', { class: 'mute' }, ds)),
      h('button', { class: isNext ? '' : 'ghost', onclick: () => startStep(g, k) }, dn2 ? 'Làm lại' : 'Vào')));
  });
  main.append(list, h('p', { class: 'mute center' }, 'Làm lần lượt từ trên xuống. Xong mỗi bước, bấm nút xanh ở cuối màn hình để sang bước kế tiếp.'));
}

function openSheet(n) {
  state.cur = n.id; save();
  const g = n.id; const isUnit = n.kind === 'U'; const hasV = words(g).length;
  const bg = h('div', { class: 'sheetbg' });
  const close = () => { bg.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  const act = fn => () => { close(); fn(); };
  const setG = (k, to) => () => { state[k] = g; save(); go(to); };
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-label': n.label });
  const pct = learnedPct(g);
  sheet.append(h('h3', null, isUnit ? `Bài ${n.u.n}: ${n.label}` : className(n.c)),
    h('div', { class: 'mute' }, hasV ? `${hasV} từ · đã thuộc ${pct}%` : 'Buổi này chỉ có ghi chú và câu luyện nói.'),
    h('div', { class: 'bar' }, h('i', { style: `width:${pct}%` })));
  sheet.append(h('button', { class: 'acc big', onclick: act(() => go('path/' + g)) }, '▶ Học theo lộ trình'), h('p', { class: 'zonehint' }, 'Từng bước, có người dẫn đường. Hoặc tự chọn phần riêng:'));
  if (isUnit) {
    if (n.u.story) sheet.append(h('button', { class: 'ghost big', onclick: act(() => go('story/' + n.u.n)) }, '📖 Đọc truyện'));
    sheet.append(h('div', { class: 'grid2' },
      h('button', { onclick: act(setG('vgroup', 'vocab')) }, '🃏 Học từ'),
      h('button', { onclick: act(setG('vgroup', 'quiz')) }, '✅ Ôn tập câu'),
      h('button', { onclick: act(setG('pgroup', 'play')) }, '🎮 Chơi game'),
      h('button', { onclick: act(setG('sgroup', 'speak')) }, '🎤 Luyện nói'),
      h('button', { onclick: act(() => go('dict/' + g)) }, '✍️ Chép chính tả'),
      h('button', { class: 'ghost', onclick: act(() => { state.tunit = n.u.n; save(); go('talk'); }) }, '🧩 Hội thoại'),
      n.u.listen ? h('button', { onclick: act(() => go('listen/' + n.u.n)) }, '🎧 Nghe + bài tập sách') : null,
      h('button', { class: 'ghost', onclick: act(() => go('class/' + n.u.n)) }, '📝 Ngữ pháp của cô'),
      h('button', { class: 'ghost', onclick: act(() => go('unit/' + n.u.n)) }, '📋 Chi tiết bài')));
  } else {
    const c = n.c;
    if (c.v.length) sheet.append(h('button', { class: 'ghost big', onclick: act(setG('vgroup', 'vocab')) }, '🃏 Học từ vựng'));
    else sheet.append(h('button', { class: 'ghost big', onclick: act(() => go('class/' + c.n)) }, '📝 Xem ghi chú'));
    const bt = [];
    if (c.v.length >= 4) bt.push(h('button', { onclick: act(setG('vgroup', 'quiz')) }, '✅ Ôn tập câu'), h('button', { onclick: act(setG('pgroup', 'play')) }, '🎮 Chơi game'));
    if (c.speak.length) bt.push(h('button', { onclick: act(setG('sgroup', 'speak')) }, '🎤 Luyện nói'), h('button', { onclick: act(() => go('dict/' + g)) }, '✍️ Chép chính tả'));
    bt.push(h('button', { class: 'ghost', onclick: act(() => go('class/' + c.n)) }, c.gram.length ? '📝 Ngữ pháp' : '📋 Chi tiết buổi'));
    sheet.append(h('div', { class: 'grid2' }, ...bt));
  }
  sheet.append(h('button', { class: 'ghost big', onclick: close }, 'Để sau'));
  bg.append(sheet); bg.addEventListener('click', e => { if (e.target === bg) close(); });
  document.addEventListener('keydown', onKey); document.body.append(bg);
}
function journeyMap(zones, curId) {
  const XS = [50, 74, 84, 74, 50, 26, 16, 26]; const ROW = 108;
  const frag = h('div'); let idx = 0;
  zones.forEach(z => {
    const [c1, c2] = z.color.split(',');
    const doneN = z.nodes.filter(nodeDone).length;
    frag.append(h('div', { class: 'zone', style: `background:linear-gradient(135deg,${c1},${c2})` }, h('div', null, h('b', null, z.name), h('div', { class: 'heroch' }, z.sub)), h('span', null, `${doneN}/${z.nodes.length}`)));
    const H = z.nodes.length * ROW + 40; const box = h('div', { class: 'mapbox', style: `height:${H}px` });
    const pts = z.nodes.map((_, i) => [XS[i % XS.length], 50 + i * ROW]);
    let d = ''; pts.forEach((p, i) => { d += i ? ` C ${pts[i - 1][0]} ${p[1] - ROW / 2}, ${p[0]} ${p[1] - ROW / 2}, ${p[0]} ${p[1]}` : `M ${p[0]} ${p[1]}`; });
    const trail = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    trail.setAttribute('class', 'trail'); trail.setAttribute('viewBox', `0 0 100 ${H}`); trail.setAttribute('preserveAspectRatio', 'none'); trail.setAttribute('aria-hidden', 'true');
    const pa = document.createElementNS('http://www.w3.org/2000/svg', 'path'); pa.setAttribute('d', d); trail.append(pa); box.append(trail);
    z.nodes.forEach((n, i) => {
      idx++; const done = nodeDone(n); const cur = n.id === curId; const p = learnedPct(n.id);
      const st = n.kind === 'U' ? ((state.stories || {})[n.u.n] || 0) : 0;
      const btn = h('button', { class: 'node' + (done ? ' done' : '') + (cur ? ' cur' : ''), style: `--p:${done ? 100 : p}`, 'aria-label': (n.kind === 'U' ? 'Bài ' + n.u.n + ': ' : '') + n.label + (done ? ', đã xong' : ''), onclick: () => openSheet(n) }, h('i', null, done && n.kind === 'U' ? '⭐' : n.icon));
      const wrap = h('div', { class: 'nodewrap', style: `left:${pts[i][0]}%;top:${pts[i][1]}px` });
      if (cur) {
        wrap.append(h('div', { class: 'nstart' }, 'Bắt đầu'));
        const m = mascot('happy'); m.classList.add('nmascot'); m.style.cssText = pts[i][0] <= 50 ? 'left:calc(100% - 16px)' : 'right:calc(100% - 16px)'; wrap.append(m);
      }
      wrap.append(btn, h('div', { class: 'nlabel' }, n.label), st ? h('div', { class: 'nstars' }, '⭐'.repeat(st)) : '');
      box.append(wrap);
    });
    frag.append(box);
  });
  return frag;
}
function homeView() {
  const d = dn(); const q = questNow();
  const dueAll = Object.values(state.srs).filter(s => s.due <= d).length;
  const live = state.streak.last >= d - 1 ? state.streak.n : 0;
  const xp = state.xp || 0; const lv = Math.floor(xp / 100) + 1; const into = xp % 100;
  const zones = mapZones();
  let curId = state.cur; const all = zones.flatMap(z => z.nodes);
  if (!all.some(n => n.id === curId)) curId = (all.find(n => !nodeDone(n)) || all[0] || {}).id;
  const curNode = all.find(n => n.id === curId);
  const ready = questDone() && !q.claimed;
  const mood = ready || live >= 3 ? 'cheer' : (state.streak.n > 0 && !live ? 'sleep' : 'happy');
  const say = !LESSONS ? ['Chào bạn, mình là Mây!', 'Mở khóa bài học để bắt đầu hành trình.']
    : ready ? ['Xong nhiệm vụ rồi! Mở rương thôi!', 'Rương thưởng ở ngay bên dưới.']
      : dueAll ? [`Có ${dueAll} từ sắp quên.`, 'Ôn nhanh vài từ để nhớ lâu nhé.']
        : live ? [`Chuỗi ${live} ngày rồi, giỏi quá!`, 'Hôm nay mình bay tiếp nhé?'] : ['Hôm nay mình bay lên nhé?', 'Học một chút là bắt đầu chuỗi ngày mới.'];
  main.append(
    h('div', { class: 'mayrow' }, mascot(mood), h('div', { class: 'speech' }, say[0], h('small', null, say[1]))),
    h('div', { class: 'lvbar' }, h('span', { class: 'lvn' }, 'Cấp ' + lv), h('div', { class: 'bar', role: 'progressbar', 'aria-label': 'Điểm lên cấp', 'aria-valuenow': into, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: `width:${into}%` })), h('span', { class: 'xpn' }, `${LV_TITLES[Math.min(lv - 1, LV_TITLES.length - 1)]}`)),
    curNode ? h('button', { class: 'acc big cta', onclick: () => go('path/' + curNode.id) }, `Tiếp tục: ${curNode.kind === 'U' ? 'Bài ' + curNode.u.n + ', ' : ''}${curNode.label}`) : h('button', { class: 'acc big cta', onclick: () => go('lessons') }, 'Mở khóa bài học'),
    dueAll ? h('button', { class: 'ghost cta', onclick: () => { state.vgroup = state.vgroup || (curNode ? curNode.id : state.level); save(); go('vocab'); } }, `🧠 Ôn ${dueAll} từ đến hạn`) : '',
    h('div', { class: 'card quests' },
      h('div', { class: 'qhead' }, h('b', null, 'Nhiệm vụ hôm nay'),
        h('button', { class: 'chest' + (ready ? ' ready' : ''), disabled: !ready, 'aria-label': ready ? 'Mở rương thưởng' : q.claimed ? 'Đã nhận rương' : 'Rương thưởng, hoàn thành 3 nhiệm vụ để mở', onclick: claimChest }, q.claimed ? '🎉' : ready ? '🎁' : '🔒')),
      ...QUESTS.map(([k, ic, txt, tg]) => {
        const v = Math.min(q[k], tg);
        return h('div', { class: 'qrow' + (v >= tg ? ' done' : '') }, h('div', { class: 'qico' }, v >= tg ? '✔️' : ic),
          h('div', { class: 'qbody' }, h('div', { class: 'qtxt' }, h('span', null, txt), h('span', null, `${v}/${tg}`)), h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(100 * v / tg)}%` }))));
      }),
      h('p', { class: 'mute' }, q.claimed ? 'Đã nhận rương hôm nay. Mai có nhiệm vụ mới.' : 'Xong cả 3 nhiệm vụ để mở rương, nhận 50 XP.')),
    ...(LESSONS ? [h('h2', null, 'Hành trình của bạn'), h('p', { class: 'zonehint' }, 'Chạm vào đám mây để chọn cách học.'), journeyMap(zones, curId)]
      : [h('div', { class: 'card' }, h('b', null, 'Bài học theo sách, kèm từ vựng và ghi chú của cô'), h('p', { class: 'mute' }, 'Chưa mở khóa. Mở xong, bản đồ hành trình sẽ hiện ở đây.'), h('button', { onclick: () => go('lessons') }, 'Mở khóa bài học'))]),
    h('div', { class: 'tools' }, h('h2', null, 'Học thêm'),
      h('div', { class: 'card' },
        h('b', null, state.placed ? `Bộ từ chung, trình độ ${state.level}` : 'Bộ từ chung theo trình độ'),
        h('p', { class: 'mute' }, state.placed ? 'Muốn đo lại? Bài ngắn, 16 câu, khoảng 4 phút.' : 'Làm bài 16 câu (khoảng 4 phút) để app chọn bài vừa sức.'),
        h('div', { class: 'row grow' },
          h('button', { class: state.placed ? 'ghost' : 'acc', onclick: () => go('test') }, state.placed ? 'Đo lại trình độ' : 'Kiểm tra trình độ'),
          h('button', { class: 'ghost', onclick: () => { state.vgroup = state.level; save(); go('vocab'); } }, 'Học từ ' + state.level))),
      h('div', { class: 'grid2' }, h('button', { class: 'big', onclick: () => go('speak') }, '🎤 Nghe và nói'), h('button', { class: 'big', onclick: () => go('talk') }, '🧩 Hội thoại'))),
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
  return h('div', { class: 'card gram' }, h('b', null, s.t), s.b ? h('div', { class: 'mute' }, s.b) : null,
    ...(s.n || []).map(t => h('p', { class: 'gnote' }, t)),
    ...(s.ex || []).map(e => h('div', { class: 'listrow' }, h('div', { class: 't' }, e, ipaEl(e)), spk(e, false, 'Nghe'))));
}
function classView(n) {
  if (!LESSONS || !LESSONS.phatam) { needClassData(); return; }
  const u = LESSONS.units.find(x => x.n === +n); if (!u) { go('lessons'); return; }
  const g = 'U' + u.n; state.seen = state.seen || {}; state.seen[g] = 1; save();
  main.append(h('button', { class: 'ghost', onclick: () => go('unit/' + u.n) }, '← Bài ' + u.n),
    h('h1', null, `Ngữ pháp: Bài ${u.n} ${u.vi}`), h('p', { class: 'mute' }, 'Ghi chú rút từ các buổi học với giáo viên, gom theo bài sách.'));
  if (!u.gram.length) main.append(h('p', { class: 'mute' }, 'Bài này chưa có ghi chú ngữ pháp từ buổi học với cô.'));
  u.gram.forEach(x => main.append(gramCard(x)));
}
function grammarView() {
  if (!LESSONS || !LESSONS.phatam) { needClassData(); return; }
  const list = h('div'); const q = h('input', { type: 'search', placeholder: 'Tìm trong ngữ pháp, ví dụ: wish, prefer, would rather', 'aria-label': 'Tìm trong ngữ pháp' });
  const lowTxt = s => (s.t + ' ' + (s.n || []).join(' ') + ' ' + (s.ex || []).join(' ')).toLowerCase();
  function paint() {
    const key = q.value.trim().toLowerCase(); list.replaceChildren(); let total = 0;
    const secs = LESSONS.units.filter(u => u.gram.length).map(u => [`Bài ${u.n}: ${u.vi}`, u.gram]);
    secs.push(['Phát âm và bảng IPA (buổi 1 đến 8)', LESSONS.phatam]);
    secs.forEach(([name, all]) => {
      const gs = key ? all.filter(x => lowTxt(x).includes(key)) : all; if (!gs.length) return; total += gs.length;
      const d = h('details', { class: 'gsec' }, h('summary', null, name, h('span', { class: 'mute' }, `  (${gs.length})`)), ...gs.map(gramCard));
      if (key) d.open = true; list.append(d);
    });
    if (!total) list.append(h('p', { class: 'mute' }, 'Không thấy mục nào khớp.'));
  }
  q.addEventListener('input', paint); paint();
  main.append(h('h1', null, 'Ngữ pháp'), h('p', { class: 'mute' }, 'Ghi chú rút từ các buổi học với giáo viên, gom theo bài sách. Bấm tên bài để mở. Bấm loa để nghe ví dụ.'), h('div', { style: 'margin:8px 0' }, q), list);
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
  if (LESSONS.phatam) main.append(h('a', { href: '#/grammar', class: 'card unitcard' }, h('b', null, '📝 Ghi chú ngữ pháp và phát âm'), h('div', { class: 'mute' }, 'Tất cả ghi chú của cô, gom theo bài, có tìm kiếm.')));
  else main.append(h('div', { class: 'card' }, h('p', null, 'Có nội dung mới: bài học đã gom theo sách. Nhập mật khẩu một lần để cập nhật.'), lockCard()));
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

/* ---------- Nghe và bài tập trong sách ---------- */
function listenView(n) {
  if (!LESSONS) { go('lessons'); return; }
  if (!n) {
    main.append(h('h1', null, '🎧 Listening practice'), h('p', { class: 'mute' }, 'Audio plays straight from Google Drive. You need to be signed in to the Google account that has access to the audio folder.'));
    const us = LESSONS.units.filter(x => x.listen);
    if (!us.length) main.append(h('p', { class: 'mute' }, 'No units yet. Enter the password once to update.'));
    us.forEach(x => main.append(h('a', { href: '#/listen/' + x.n, class: 'card unitcard' }, h('b', null, `Unit ${x.n}: ${x.en || x.vi}`), h('div', { class: 'mute' }, `${x.listen.parts.length} exercises`))));
    return;
  }
  const u = LESSONS.units.find(x => x.n === +n); if (!u || !u.listen) { go('listen'); return; }
  const g = 'U' + u.n; state.lis = state.lis || {}; const L = state.lis[g] = state.lis[g] || {};
  const norm = t => String(t).toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  main.append(h('button', { class: 'ghost', onclick: () => go(state.flow && state.flow.g === g ? 'path/' + g : 'quiz') }, '← Back'),
    h('h1', null, `🎧 Unit ${u.n}: ${u.en || u.vi}`),
    h('p', { class: 'mute' }, 'Press play, do the exercise, then press “Check answers”. The script appears after you check. Your answers are saved automatically, so you can leave and come back.'));
  u.listen.parts.forEach(pt => {
    const card = h('div', { class: 'card lis' });
    card.append(h('b', null, pt.t), h('div', { class: 'mute' }, `Page ${pt.page}${pt.tn ? ' · ' + pt.tn : ''}`), h('p', null, pt.ins));
    if (pt.track) {
      const slot = h('div', { class: 'audioslot' });
      // Khung nghe của Drive đôi khi không dừng được: nút Stop gỡ hẳn khung, mở lại là nghe từ đầu
      const close = () => slot.replaceChildren(h('button', { class: 'acc', onclick: open }, '▶ Play audio'));
      const open = () => {
        main.querySelectorAll('.stopaudio').forEach(b => b.click()); // mỗi lúc chỉ một bài phát
        slot.replaceChildren(h('iframe', { class: 'lisaudio', src: 'https://drive.google.com/file/d/' + pt.track + '/preview', allow: 'autoplay', title: 'Audio ' + pt.t }),
          h('button', { class: 'ghost stopaudio', onclick: close }, '⏹ Stop audio'));
      };
      close();
      card.append(slot, h('a', { class: 'mute', href: 'https://drive.google.com/file/d/' + pt.track + '/view', target: '_blank', rel: 'noopener' }, 'Can’t hear it? Open the audio on Drive'));
    }
    const out = h('div', { 'aria-live': 'polite' });
    let check = null; const sel = []; let snap = null, load = null;
    state.lisd = state.lisd || {}; const SD = (state.lisd[g] = state.lisd[g] || {}); let ptm = null;
    const persist = () => { clearTimeout(ptm); ptm = setTimeout(() => { if (snap) { SD[pt.k] = snap(); save(); } }, 300); };
    // Bảng như trong sách: mỗi nhóm một khung, mỗi dòng tích/điền theo cột
    const tbl = pt.tbl || (pt.kind === 'choice' && pt.items.every(it => /^Person \d+: /.test(it.q)) ? pt.items.map(it => { const [p, a] = it.q.split(': '); return [p.replace('Person ', '') + '.', a]; }) : null);
    const tmpl = c => c < 4 ? `minmax(0,1fr) repeat(${c},4.6em)` : `minmax(5.5em,1.4fr) repeat(${c},minmax(0,1fr))`;
    let box = null, boxKey = null;
    const tableRow = (title, cols, label, cells) => {
      const key = title + '|' + cols.join('|');
      if (key !== boxKey) { boxKey = key; box = h('div', { class: 'ptable' + (cols.length > 3 ? ' many' : '') }, h('div', { class: 'prow phead', style: 'grid-template-columns:' + tmpl(cols.length) }, h('b', null, title), ...cols.map(c => h('span', null, c)))); card.append(box); }
      box.append(h('div', { class: 'lq prow', style: 'grid-template-columns:' + tmpl(cols.length) }, h('div', null, label), ...cells));
    };
    if (pt.kind === 'match' && pt.num) {
      // Như sách: ghi số thứ tự đoạn hội thoại vào từng hình
      const picks = pt.pics.map(pc => h('select', { 'aria-label': 'Number for picture ' + pc.l, onchange: e => { const v = e.target.value; if (v) picks.forEach(x => { if (x !== e.target && x.value === v) x.value = ''; }); persist(); } }, h('option', { value: '' }, '...'), ...pt.items.map((it, i) => h('option', { value: String(i + 1) }, String(i + 1)))));
      card.append(h('div', { class: 'picgrid numgrid' }, ...pt.pics.map((pc, j) => h('figure', null, h('img', { src: pc.img, alt: 'Picture ' + pc.l }), h('figcaption', null, pc.l + '. ', picks[j])))));
      pt.items.forEach((it, i) => { sel[i] = { get value() { const j = picks.findIndex(x => x.value === String(i + 1)); return j < 0 ? '' : pt.pics[j].l; } }; });
      snap = () => sel.map(x => x.value); load = v => v.forEach((x, i) => { const j = pt.pics.findIndex(pc => pc.l === x); if (j >= 0 && i < pt.items.length) picks[j].value = String(i + 1); });
      check = () => pt.items.map((it, i) => ({ ok: sel[i].value === it.a, ans: 'picture ' + it.a, got: sel[i].value && 'picture ' + sel[i].value }));
    } else if (pt.kind === 'match') {
      if (pt.img) card.append(h('figure', { class: 'bigfig' }, h('img', { src: pt.img, alt: 'Picture' })));
      if (pt.pics) card.append(h('div', { class: 'picgrid' }, ...pt.pics.map(pc => h('figure', null, h('img', { src: pc.img, alt: 'Picture ' + pc.l }), h('figcaption', null, pc.l)))));
      else if (!pt.letters) card.append(h('div', { class: 'optlist' }, ...pt.opts.map(o => h('div', null, o))));
      const letters = pt.letters ? pt.letters.split('') : pt.pics ? pt.pics.map(pc => pc.l) : pt.opts.map(o => o.split('.')[0].trim());
      pt.items.forEach((it, i) => {
        const sl = h('select', { 'aria-label': it.q, onchange: persist }, h('option', { value: '' }, '...'), ...letters.map(l => h('option', { value: l }, l)));
        sel[i] = sl; card.append(h('div', { class: 'listrow' }, h('div', { class: 't' }, `${i + 1}. ${it.q}`), sl));
      });
      snap = () => sel.map(x => x.value); load = v => v.forEach((x, i) => { if (sel[i]) sel[i].value = x; });
      check = () => pt.items.map((it, i) => ({ ok: [it.a, ...(it.alt || [])].some(a => a.toLowerCase() === sel[i].value.toLowerCase()), ans: [it.a, ...(it.alt || [])].join(' / '), got: sel[i].value }));
    } else if (pt.kind === 'choice') {
      const BS = [];
      // Sách chỉ đánh số, không in chữ (in ra là lộ đáp án âm đuôi)
      const numOnly = u.n === 22 && pt.k === 'pr2';
      pt.items.forEach((it, i) => {
        if (tbl) {
          const [title, label] = tbl[i];
          sel[i] = -1; const bs = []; BS[i] = bs;
          it.o.forEach((o, k) => bs.push(h('button', { class: 'ghost opt tick', 'aria-label': `${title} ${label}: ${o}`, onclick: () => { sel[i] = k; bs.forEach((x, j) => x.classList.toggle('pick', j === k)); persist(); } })));
          tableRow(title, it.o, label, bs);
          return;
        }
        sel[i] = -1; const row = h('div', { class: 'lq' }, h('div', null, numOnly ? `${i + 1}.` : `${i + 1}. ${it.q}`)); const bs = []; BS[i] = bs;
        const pw = h('div', { class: it.pics ? 'picopts' : '' }); it.o.forEach((o, k) => { const b = h('button', { class: 'ghost opt' + (it.pics ? ' picopt' : ''), onclick: () => { sel[i] = k; bs.forEach((x, j) => x.classList.toggle('pick', j === k)); persist(); } }, it.pics ? [h('img', { src: it.pics[k], alt: o }), String.fromCharCode(97 + k) + '. ' + o] : String.fromCharCode(97 + k) + '. ' + o); bs.push(b); pw.append(b); }); row.append(pw);
        card.append(row);
      });
      snap = () => sel.slice(); load = v => v.forEach((k, i) => { if (k >= 0 && BS[i]) { sel[i] = k; BS[i].forEach((x, j) => x.classList.toggle('pick', j === k)); } });
      check = () => pt.items.map((it, i) => ({ ok: sel[i] === it.a, ans: String.fromCharCode(97 + it.a) + '. ' + it.o[it.a], got: sel[i] >= 0 ? String.fromCharCode(97 + sel[i]) : '' }));
    } else if (pt.kind === 'write') {
      if (pt.opts) card.append(h('div', { class: 'optlist' }, ...pt.opts.map(o => h('div', null, o))));
      const inp = (it, ph) => h('input', { type: 'text', 'aria-label': it.q, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: ph, oninput: persist });
      let grp = null;
      if (pt.wt) pt.wt.rows.forEach(([label, ...ix]) => tableRow('', pt.wt.head, label, ix.map(i => (sel[i] = inp(pt.items[i], '')))));
      else pt.items.forEach((it, i) => {
        let text = it.q; sel[i] = inp(it, pt.ph || 'Name');
        if (pt.grp) { const [g1, ...rest] = it.q.split(': '); text = rest.join(': '); if (g1 !== grp) { grp = g1; card.append(h('p', { class: 'grphead' }, g1)); } }
        card.append(h('div', { class: 'listrow' }, pt.pics ? h('img', { class: 'faceimg', src: pt.pics[i].img, alt: it.q }) : null, h('div', { class: 't' }, text), sel[i]));
      });
      snap = () => sel.map(x => x.value); load = v => v.forEach((x, i) => { if (sel[i]) sel[i].value = x; });
      check = () => pt.items.map((it, i) => ({ ok: it.a.some(a => norm(a) === norm(sel[i].value)), ans: it.a[0], got: sel[i].value }));
    } else if (pt.kind === 'blank') {
      let k = 0;
      pt.lines.forEach(ln => { const parts = ln.split('{}'); const row = h('p', { class: 'blankline' }); parts.forEach((tx, j) => { row.append(tx); if (j < parts.length - 1) { const inp = h('input', { type: 'text', class: 'blank', 'aria-label': 'Blank ' + (k + 1), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: persist }); sel[k++] = inp; row.append(inp); } }); card.append(row); });
      snap = () => sel.map(x => x.value); load = v => v.forEach((x, i) => { if (sel[i]) sel[i].value = x; });
      check = () => pt.ans.map((a, i) => ({ ok: [].concat(a).some(x => norm(x) === norm(sel[i].value)), ans: [].concat(a)[0], got: sel[i].value }));
    } else if (pt.kind === 'multi') {
      pt.items.forEach((it, i) => {
        const cl = it.cols || pt.cols;
        sel[i] = cl.map(c => h('input', { type: 'checkbox', 'aria-label': `${it.q}: ${c}`, onchange: persist }));
        if (tbl) { tableRow(tbl[i][0], cl, tbl[i][1], sel[i].map(cb => h('label', { class: 'cell' }, cb))); return; }
        card.append(h('div', { class: 'lq' }, h('div', null, `${i + 1}. ${it.q}`), h('div', { class: 'cbrow' }, ...sel[i].map((cb, k) => h('label', { class: 'cbx' }, cb, ' ' + cl[k])))));
      });
      snap = () => sel.map(r => r.map(c => c.checked)); load = v => v.forEach((r, i) => r.forEach((c, k) => { if (sel[i] && sel[i][k]) sel[i][k].checked = c; }));
      check = () => pt.items.map((it, i) => { const got = sel[i].map((cb, k) => cb.checked ? k : -1).filter(k => k >= 0); return { ok: got.join() === it.a.slice().sort().join(), ans: it.a.map(k => (it.cols || pt.cols)[k]).join(', ') || '(none)', got: got.map(k => (it.cols || pt.cols)[k]).join(', ') }; });
    } else if (pt.kind === 'repeat') {
      pt.items.forEach(t => card.append(h('div', { class: 'listrow' }, h('div', { class: 't' }, t, ipaEl(t)), spk(t, false, 'Listen'))));
      pt.items.forEach(t => card.append(h('div', { class: 'lq' }, h('div', { class: 'mute' }, t), sayCheck(t, true))));
      if (pt.note) card.append(h('details', null, h('summary', null, pt.nt || 'Linking tips'), ...pt.note.map(x => h('p', { class: 'gnote' }, x))));
    }
    if (pt.mig && SD[pt.k] && SD[pt.k].length === pt.mig.n) {
      // Đề vừa được bổ sung câu theo sách: dời câu trả lời cũ về đúng vị trí mới
      const v = []; pt.mig.map.forEach((to, from) => { if (to >= 0) v[to] = SD[pt.k][from]; });
      const size = pt.kind === 'blank' ? pt.ans.length : pt.items.length;
      SD[pt.k] = Array.from({ length: size }, (x, i) => v[i] !== undefined ? v[i] : pt.kind === 'choice' ? -1 : ''); save();
    }
    if (load && SD[pt.k]) { try { load(SD[pt.k]); } catch (e) { /* bỏ qua */ } }
    if (check) {
      const paint = on => { if (pt.kind === 'choice') card.querySelectorAll('.lq').forEach((row, i) => row.querySelectorAll('.opt').forEach((b, k) => { b.classList.remove('right', 'wrong'); if (on && k === pt.items[i].a) b.classList.add('right'); else if (on && k === sel[i]) b.classList.add('wrong'); })); };
      let shown = false;
      const setShown = on => { shown = on; out.hidden = !on; paint(on); hideBtn.textContent = on ? '🙈 Hide answers & explanation' : '👁 Show answers & explanation'; };
      const hideBtn = h('button', { class: 'ghost', hidden: true, onclick: () => setShown(!shown) });
      card.append(h('button', { class: 'big', onclick: () => {
        const r = check(); const okn = r.filter(x => x.ok).length;
        const first = L[pt.k] === undefined; L[pt.k] = okn; if (first) { addXP(5); addQuest('right'); } save(); mark();
        out.replaceChildren(h('p', { class: 'center' }, h('b', null, `${okn}/${r.length} correct`)),
          ...r.map((x, i) => h('div', { class: 'listrow' }, h('div', { class: 't' }, tbl ? `${tbl[i][0]} ${tbl[i][1]} · `.trim() + ' ' : pt.wt || pt.grp ? pt.items[i].q + ' · ' : `${i + 1}. `, x.ok ? '✔ Correct' : `✘ Your answer: ${x.got || '(none)'}. Correct answer: ${x.ans}`))));
        if (pt.script) out.append(h('details', { open: true }, h('summary', null, 'Script'), ...pt.script.map(cv => h('div', { class: 'card' }, h('b', null, cv[0]), ...cv.slice(1).map(l => h('div', { class: 'listrow' }, h('div', { class: 't' }, l, ipaEl(l.replace(/^[AB]:\s*/, ''))), spk(l.replace(/^[AB]:\s*/, ''), false, 'Listen')))))));
        hideBtn.hidden = false; setShown(true);
      } }, 'Check answers'), hideBtn, h('button', { class: 'ghost', onclick: () => { delete SD[pt.k]; save(); route(); } }, '↺ Start over'), out);
      if (L[pt.k] !== undefined) card.append(h('p', { class: 'mute' }, `Last time: ${L[pt.k]}/${pt.items ? pt.items.length : pt.ans.length} correct`));
    } else card.append(out);
    main.append(card);
  });
}
/* ---------- Từ vựng ---------- */
const spk = (text, slow, label) => h('button', { class: 'icon ghost', 'aria-label': label || 'Nghe', onclick: () => speak(text, slow) }, '🔊');
let sayRecog = null;
// Nút "đọc to cả câu" dùng chung: máy nghe, so với câu mẫu, tô đỏ từ chưa nghe ra
function sayCheck(text, en) {
  const T = en ? { btn: '🎤 Read aloud', wait: 'Listening. Stop speaking for 3 seconds, or press the button below to get your score.', start: 'Take your time. Read when you are ready...', done: '✔ Done, score me', none: 'I heard nothing. Try again.', red: 'Red words were not heard. Listen to the model and try again.', mic: 'Microphone problem. Allow microphone access and try again.' } : { btn: '🎤 Đọc to cả câu', wait: 'Đang nghe. Máy chờ cậu đọc xong, im khoảng 3 giây hoặc bấm nút dưới để chấm.', start: 'Cứ thong thả, đọc khi cậu sẵn sàng...', done: '✔ Xong, chấm điểm', none: 'Chưa nghe được gì. Bấm thử lại.', red: 'Từ đỏ là chỗ máy chưa nghe ra, hãy nghe mẫu rồi thử lại.', mic: null };
  const out = h('div', { 'aria-live': 'polite' });
  const btn = h('button', { class: 'ghost', disabled: !SR }, T.btn);
  btn.onclick = () => {
    const r = new SR(); sayRecog = r;
    r.lang = state.accent; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    let finals = '', interim = '', timer = null, hard = null, ended = false, failed = false;
    const live = h('p', { class: 'mute center' });
    const done = h('button', { class: 'ok' }, T.done);
    const show = () => { live.textContent = (finals + interim).trim() ? '“' + (finals + interim).trim() + '”' : T.start; };
    const finish = () => { try { r.stop(); } catch (e) { /* bỏ qua */ } };
    const rearm = () => { clearTimeout(timer); timer = setTimeout(finish, 3200); };
    out.replaceChildren(h('p', { class: 'mute center' }, T.wait), live, h('div', { class: 'center' }, done));
    show(); btn.disabled = true; done.onclick = finish;
    hard = setTimeout(finish, 45000); timer = setTimeout(finish, 12000);
    r.onresult = e => {
      interim = ''; finals = '';
      for (let i = 0; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) finals += t + ' '; else interim += t; }
      show(); rearm();
    };
    r.onerror = e => { failed = true; clearTimeout(timer); clearTimeout(hard); btn.disabled = false; if (e.error !== 'no-speech' && e.error !== 'aborted') out.replaceChildren(h('p', { class: 'note' }, micMsg(e.error, en))); else if (e.error === 'no-speech') out.replaceChildren(h('p', { class: 'note' }, micMsg('no-speech', en))); };
    r.onend = () => {
      if (ended) return; ended = true; clearTimeout(timer); clearTimeout(hard); btn.disabled = false;
      const heard = (finals + interim).trim();
      if (failed) return;
      if (!heard) { out.replaceChildren(h('p', { class: 'mute' }, T.none)); return; }
      const res = compare(text, heard); mark();
      out.replaceChildren(h('p', { class: 'center' }, h('b', null, res.pct + '% '), res.marks.map(([w, ok]) => [h('span', { class: ok ? 'hit' : 'miss' }, w), ' '])),
        trEl(text), h('p', { class: 'mute center' }, T.red));
    };
    try { r.start(); } catch (e) { btn.disabled = false; out.replaceChildren(h('p', { class: 'note' }, micMsg('start', en))); }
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
      isU(gid) ? h('button', { class: 'icon ghost admcorner', 'aria-label': 'Quản lý từ vựng (admin)', title: 'Quản lý từ vựng', onclick: () => admin('') }, '🛠') : null,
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
  const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const hitRe = w => { const f = [w[0], w[4]].filter(Boolean).map(x => esc(x.toLowerCase())); return new RegExp('(^|[^a-z])(' + f.join('|') + ')([^a-z]|$)'); };
  function admin(q0) {
    const u = unitOf(gid); if (!u) { menu(); return; }
    const all = u.v, gone = delW(gid);
    const q = h('input', { type: 'search', placeholder: 'Tìm từ để xem hoặc xóa', value: q0 || '', 'aria-label': 'Tìm từ' });
    const box = h('div');
    const del = w => {
      const re = hitRe(w); const rel = sents(gid).filter(x => re.test(x.toLowerCase()));
      const msg = `Xóa từ "${w[0]}"?\n\nSẽ xóa luôn câu ví dụ của từ này và ${rel.length} câu luyện nói có chứa từ này` + (rel.length ? ':\n- ' + rel.slice(0, 3).join('\n- ') + (rel.length > 3 ? '\n- ...' : '') : '.') + '\n\nCó thể khôi phục ở cuối trang này.';
      if (!confirm(msg)) return;
      state.del = state.del || { w: {}, s: {} }; state.del.w = state.del.w || {}; state.del.s = state.del.s || {};
      (state.del.w[gid] = state.del.w[gid] || []).push(w[0]);
      (state.del.s[gid] = state.del.s[gid] || []).push(...rel);
      delete state.srs[sk(gid, w)]; save(); toast('Đã xóa "' + w[0] + '"'); admin(q.value);
    };
    const restore = v => { state.del.w[gid] = state.del.w[gid].filter(x => x !== v.w); save(); admin(q.value); };
    function paint() {
      const k = q.value.trim().toLowerCase(); box.replaceChildren();
      const cur = words(gid).filter(w => !k || (w[0] + ' ' + w[1]).toLowerCase().includes(k));
      box.append(h('p', { class: 'mute' }, `${cur.length} từ${k ? ' khớp' : ''}. Bấm 🗑 để xóa từ và các câu luyện có liên quan.`));
      const c = h('div', { class: 'card' });
      cur.forEach(w => c.append(h('div', { class: 'listrow' }, h('div', { class: 't' }, h('b', null, w[0]), w[1], w[2] ? h('div', { class: 'mute' }, w[2]) : null, srcTag(w)),
        h('button', { class: 'icon ghost', 'aria-label': 'Xóa từ ' + w[0], onclick: () => del(w) }, '🗑'))));
      if (!cur.length) c.append(h('p', { class: 'mute' }, 'Không có từ nào.'));
      box.append(c);
    }
    q.addEventListener('input', paint);
    root.replaceChildren(h('h1', null, 'Từ vựng (admin)'),
      srcSelect(gid, id => { gid = id; state.vgroup = id; save(); admin(''); }),
      h('button', { class: 'ghost', onclick: menu }, '← Quay lại học từ'),
      h('p', { class: 'mute' }, 'Quản lý: ' + groupName(gid)), h('div', { style: 'margin:8px 0' }, q), box);
    paint();
    const back = all.filter(v => gone.includes(v.w));
    if (back.length) root.append(h('h2', null, `Đã xóa (${back.length})`), h('div', { class: 'card' }, ...back.map(v => h('div', { class: 'listrow' }, h('div', { class: 't' }, h('b', null, v.w), v.vi), h('button', { class: 'ghost', onclick: () => restore(v) }, 'Khôi phục')))));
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
        state.srs[key] = s; queue.shift(); done++; if (ok) addXP(2); addQuest('cards'); mark(); show();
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
/* ---------- Chép chính tả: nghe từng câu, gõ lại ---------- */
const dkey = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean);
function dictDiff(target, typed) {
  const tw = target.split(/\s+/).filter(Boolean); const tk = tw.map(w => dkey(w).join(''));
  const yw = typed.split(/\s+/).filter(Boolean).map(w => dkey(w).join('')).filter(Boolean);
  const n = tk.length, m = yw.length; const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = tk[i] === yw[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0, hit = 0;
  while (i < n || j < m) {
    if (i < n && j < m && tk[i] === yw[j]) { out.push({ w: tw[i], t: 'ok' }); i++; j++; hit++; }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { out.push({ w: yw[j], t: 'extra' }); j++; }
    else { out.push({ w: tw[i], t: 'miss' }); i++; }
  }
  return { parts: out, pct: n ? Math.round(100 * hit / n) : 0, hit, n };
}
function dictcView(n) {
  if (!LESSONS) { go('lessons'); return; }
  const u = LESSONS.units.find(x => x.n === +n); if (!u || !u.listen) { go('quiz'); return; }
  state.dict = state.dict || {};
  const cs = convsOf(u.n);
  main.append(h('button', { class: 'ghost', onclick: () => go('quiz') }, '← Bài tập'), h('h1', null, `✍️ Unit ${u.n}: dictate the conversations`),
    h('p', { class: 'mute' }, 'Pick a conversation. You hear one line at a time and type it. The app marks every word.'));
  cs.forEach((c, k) => { const g = `C${u.n}.${k}`; const pr = state.dict[g] || {}; const done = c.lines.filter((_, i) => (pr[i] || 0) >= 90).length;
    main.append(h('a', { href: '#/dict/' + g, class: 'card unitcard' }, h('b', null, c.t), h('div', { class: 'mute' }, `${done}/${c.lines.length} lines done`))); });
}
function dictView(arg) {
  let gid = arg || state.dgroup || state.sgroup || state.level; state.dgroup = gid; save();
  const root = h('div'); main.append(root);
  state.dict = state.dict || {};
  const prog = g => state.dict[g] || (state.dict[g] = {});
  function menu() {
    root.replaceChildren();
    const ss = sents(gid); const pr = prog(gid); const done = ss.filter((_, i) => (pr[i] || 0) >= 90).length;
    root.append(h('h1', null, '✍️ Nghe chép chính tả'), h('p', { class: 'mute' }, 'Nghe từng câu, gõ lại những gì nghe được. Máy chấm từng chữ và chỉ chỗ sai.'),
      isC(gid) ? h('button', { class: 'ghost', onclick: () => go('dictc/' + gid.slice(1).split('.')[0]) }, '← Chọn hội thoại khác') : srcSelect(gid, id => { gid = id; state.dgroup = id; save(); menu(); }, [...LEVELS, 'Mine']));
    if (!ss.length) { root.append(h('div', { class: 'card' }, h('p', null, 'Bài này chưa có câu để chép. Chọn bài khác nhé.'))); return; }
    const first = Math.max(0, ss.findIndex((_, i) => (pr[i] || 0) < 90));
    root.append(h('div', { class: 'card' },
      h('div', { class: 'qtxt' }, h('span', null, 'Tiến độ'), h('span', null, `${done}/${ss.length} câu đạt`)),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(100 * done / ss.length)}%` })),
      h('div', { class: 'row grow', style: 'margin-top:10px' },
        h('button', { class: 'acc big', onclick: () => practice(done === ss.length ? 0 : first) }, done === ss.length ? 'Chép lại từ đầu' : done ? 'Chép tiếp' : 'Bắt đầu chép'),
        h('button', { class: 'ghost big', onclick: transcript }, '📄 Xem toàn bộ lời'))));
    const lc = h('div', { class: 'card' });
    ss.forEach((_, i) => { const p = pr[i]; lc.append(h('div', { class: 'listrow' }, h('div', { class: 't' }, h('b', null, 'Câu ' + (i + 1)), h('span', { class: 'mute' }, p == null ? 'Chưa chép' : `Điểm cao nhất: ${p}%`)), h('button', { class: 'icon' + (p >= 90 ? ' ok' : ''), 'aria-label': 'Chép câu ' + (i + 1), onclick: () => practice(i) }, p >= 90 ? '✔' : '▶'))); });
    root.append(lc);
  }
  function transcript() {
    const ss = sents(gid);
    root.replaceChildren(h('button', { class: 'ghost', onclick: menu }, '← Quay lại'), h('h1', null, 'Toàn bộ lời'), h('p', { class: 'mute' }, groupName(gid)),
      h('div', { class: 'card' }, ss.map((s, i) => h('div', { class: 'listrow' }, h('div', { class: 't' }, h('span', { class: 'mute' }, 'Câu ' + (i + 1)), h('div', null, s), ipaEl(s)), spk(s, false, 'Nghe câu ' + (i + 1))))));
  }
  function practice(i) {
    const ss = sents(gid); const text = ss[i]; const pr = prog(gid);
    let rate = 0.9, hints = 0, checked = false;
    const words = text.split(/\s+/).filter(Boolean);
    const box = h('textarea', { placeholder: 'Gõ những gì cậu nghe được...', rows: 3, autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Gõ câu nghe được' });
    const out = h('div', { 'aria-live': 'polite' });
    const hint = h('p', { class: 'mute center' });
    const play = (r) => speak(text, r || rate);
    const rateBtn = h('button', { class: 'ghost', onclick: () => { rate = rate === 0.9 ? 0.6 : rate === 0.6 ? 1.1 : 0.9; rateBtn.textContent = rl(); play(); } });
    const rl = () => rate === 0.6 ? '🐢 Chậm' : rate === 1.1 ? '🐇 Nhanh' : '🚶 Vừa';
    rateBtn.textContent = rl();
    const checkBtn = h('button', { class: 'big' }, 'Kiểm tra');
    function nextStep() { if (i < ss.length - 1) practice(i + 1); else finishAll(); }
    function check() {
      const typed = box.value.trim();
      if (!typed) { toast('Cậu gõ vài chữ rồi hãy kiểm tra nhé.'); box.focus(); return; }
      checked = true; const r = dictDiff(text, typed); mark();
      const good = r.pct >= 90; const old = pr[i];
      if (old == null || r.pct > old) { pr[i] = r.pct; }
      if (good && !(old >= 90)) { addXP(hints ? 2 : 4); addQuest('right'); }
      save(); G.beep(good);
      const shown = h('p', { class: 'sentence', style: 'font-size:1.25rem' }, r.parts.map(p => [h('span', { class: p.t === 'ok' ? 'hit' : p.t === 'miss' ? 'miss' : '', style: p.t === 'extra' ? 'text-decoration:line-through;color:var(--mute)' : '' }, p.t === 'miss' ? '___ ' + p.w : p.w), ' ']));
      out.replaceChildren(h('div', { class: 'score' }, r.pct + '%'),
        h('p', { class: 'center' }, good ? (r.pct === 100 ? 'Chính xác hoàn toàn! 🎉' : 'Rất tốt, đạt rồi!') : 'Gần đúng rồi. Xem chỗ đỏ rồi nghe lại nhé.'),
        shown, h('p', { class: 'mute center' }, 'Xanh: đúng · Đỏ: thiếu hoặc sai · Gạch ngang: chữ thừa'),
        ipaEl(text, 'center'),
        h('div', { class: 'row grow' }, h('button', { class: 'ghost', onclick: () => { out.replaceChildren(); box.value = ''; checked = false; box.focus(); play(); } }, '↻ Làm lại câu này'), h('button', { onclick: nextStep }, i < ss.length - 1 ? 'Câu sau →' : 'Hoàn thành')));
      if (good) toast('+' + (hints ? 2 : 4) + ' XP');
      setTimeout(() => out.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
    }
    checkBtn.onclick = check;
    box.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!checked) check(); } });
    const hintBtn = h('button', { class: 'ghost', onclick: () => { if (hints >= words.length) return; hints++; hint.textContent = 'Gợi ý: ' + words.slice(0, hints).join(' ') + (hints < words.length ? ' ...' : ''); } }, '💡 Gợi ý');
    const showBtn = h('button', { class: 'bad', onclick: () => { out.replaceChildren(h('p', { class: 'sentence', style: 'font-size:1.25rem' }, text), ipaEl(text, 'center'), h('div', { class: 'row grow' }, h('button', { class: 'ghost', onclick: () => play() }, '🔊 Nghe lại'), h('button', { onclick: nextStep }, i < ss.length - 1 ? 'Câu sau →' : 'Hoàn thành'))); } }, '👁 Xem đáp án');
    const dots = h('div', { class: 'row', style: 'gap:5px;margin:6px 0' }, ss.map((_, k) => h('span', { style: `width:${k === i ? 18 : 9}px;height:9px;border-radius:9px;background:${(pr[k] || 0) >= 90 ? 'var(--ok)' : k === i ? 'var(--acc)' : 'var(--line)'}` })));
    root.replaceChildren(
      h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: menu }, '← Danh sách'), h('span', { class: 'mute' }, `Câu ${i + 1}/${ss.length}`)), dots,
      h('div', { class: 'card' },
        h('div', { class: 'center' }, h('button', { class: 'acc', style: 'width:96px;height:96px;border-radius:50%;font-size:2.4rem;padding:0', 'aria-label': 'Nghe câu', onclick: () => play() }, '🔊')),
        h('div', { class: 'row grow', style: 'margin-top:12px' }, rateBtn, hintBtn), hint,
        box, h('div', { style: 'margin-top:10px' }, checkBtn), h('div', { style: 'margin-top:8px' }, showBtn), out),
      h('div', { class: 'row grow' },
        h('button', { class: 'ghost', disabled: i === 0, onclick: () => practice(i - 1) }, '← Câu trước'),
        h('button', { class: 'ghost', disabled: i === ss.length - 1, onclick: () => practice(i + 1) }, 'Câu sau →')));
    setTimeout(() => play(), 250);
  }
  function finishAll() {
    const ss = sents(gid); const pr = prog(gid); const done = ss.filter((_, i) => (pr[i] || 0) >= 90).length;
    addXP(10); ME_quest(); G.confetti();
    root.replaceChildren(h('div', { class: 'card center' }, h('div', { class: 'bigemo' }, '🏆'), h('h1', null, 'Xong bài chép!'), h('p', null, `${done}/${ss.length} câu đạt từ 90% trở lên. Thưởng 10 XP.`),
      h('div', { class: 'row grow' }, h('button', { class: 'ghost', onclick: menu }, 'Về danh sách'), h('button', { onclick: () => go('home') }, 'Về bản đồ'))));
  }
  const ME_quest = () => addQuest('games');
  menu();
}
function speakView() {
  let lv = state.sgroup || state.level; const root = h('div'); main.append(root);
  let stream = null, mediaRec = null, recUrl = null, recog = null;
  cleanup = () => { try { if (recog) recog.abort(); } catch (e) {} stopStream(); if (recUrl) URL.revokeObjectURL(recUrl); };
  function stopStream() { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
  function menu() {
    root.replaceChildren(h('h1', null, 'Nghe và nói'), h('p', { class: 'mute' }, 'Nghe câu mẫu, nói theo, rồi nghe lại giọng mình để so sánh.'),
      srcSelect(lv, id => { lv = id; state.sgroup = id; save(); menu(); }, [...LEVELS, 'Mine']), h('button', { class: 'ghost cta', onclick: () => go('dict/' + lv) }, '✍️ Chép chính tả bộ này'));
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
          trEl(text),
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
  let recog = null; let autoDone = false; cleanup = () => { try { if (recog) recog.abort(); } catch (e) {} };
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
    if (list.length && list[0].ratio) root.append(h('div', { class: 'chips' }, ['read', 'free'].map(m => h('button', { class: 'chip', 'aria-pressed': String((state.talkMode || 'read') === m), onclick: () => { state.talkMode = m; save(); menu(); } }, m === 'read' ? '🎭 Đọc theo vai (dễ)' : '💬 Tự trả lời (khó)'))),
      h('p', { class: 'mute' }, (state.talkMode || 'read') === 'read' ? 'Người kia nói, cậu đọc to câu trả lời mẫu. Hợp để làm quen.' : 'Người kia nói, cậu tự nghĩ câu trả lời, không nhìn mẫu.'));
    if (!autoDone && state.flow && /^talk/.test(state.flow.key) && list.length && list[0].ratio) { autoDone = true; play(list[0]); return; }
    list.forEach(dl => root.append(h('div', { class: 'card' }, h('span', { class: 'tag' }, dl.level), h('b', null, dl.title),
      h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { onclick: () => play(dl) }, 'Bắt đầu')))));
  }
  function play(dl) {
    let i = 0, okCount = 0; const chat = h('div', { class: 'chat', 'aria-live': 'polite' }); const ctrl = h('div');
    root.replaceChildren(h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: menu }, '← Thoát'), h('b', null, dl.title)), chat, ctrl);
    function turn() {
      const readMode = dl.ratio && (state.talkMode || 'read') === 'read';
      if (i >= dl.turns.length && readMode) {
        ctrl.replaceChildren(h('div', { class: 'card center' }, h('div', { class: 'bigemo' }, '🎭'), h('h2', { style: 'margin:4px 0' }, 'Xong hội thoại!'), h('p', null, 'Cậu đã đọc hết các câu trả lời. Thử lại, hoặc tự trả lời không nhìn mẫu.'),
          h('div', { class: 'row grow' }, h('button', { class: 'ghost', onclick: () => play(dl) }, 'Đọc lại'), h('button', { onclick: () => { state.talkMode = 'free'; save(); play(dl); } }, 'Thử tự trả lời')), h('button', { class: 'ghost', style: 'margin-top:10px;width:100%', onclick: menu }, 'Chọn hội thoại khác'))); return;
      }
      if (i >= dl.turns.length) {
        ctrl.replaceChildren(h('div', { class: 'card center' }, h('div', { class: 'score' }, `${okCount}/${dl.turns.length}`), h('p', null, 'câu trả lời đúng ý. Thử lại để nói tự nhiên hơn.'),
          h('div', { class: 'row grow' }, h('button', { onclick: () => play(dl) }, 'Nói lại từ đầu'), h('button', { class: 'ghost', onclick: menu }, 'Chọn tình huống khác')))); return;
      }
      const t = dl.turns[i];
      chat.append(h('div', { class: 'bub them' }, t.p, ipaEl(t.p), h('div', null, spk(t.p, false, 'Nghe lại câu của đối phương'))));
      speak(t.p);
      if (readMode) {
        ctrl.replaceChildren(h('div', { class: 'card' }, h('p', { class: 'mute center' }, 'Đến lượt cậu. Đọc to câu này:'), h('div', { class: 'sentence' }, t.a), ipaEl(t.a, 'big'), trEl(t.a),
          h('div', { class: 'row grow' }, h('button', { class: 'ghost', onclick: () => speak(t.a) }, '🔊 Nghe mẫu'), h('button', { class: 'ghost', onclick: () => speak(t.a, true) }, '🐢 Nghe chậm')),
          h('div', { style: 'margin:10px 0' }, sayCheck(t.a)),
          h('button', { class: 'big', style: 'width:100%', onclick: () => { mark(); chat.append(h('div', { class: 'bub me' }, t.a)); i++; turn(); } }, i + 1 >= dl.turns.length ? 'Xong hội thoại' : 'Tiếp tục')));
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); return;
      }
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
    const lu = isU(gid) ? unitOf(gid) : null;
    root.replaceChildren(h('h1', null, 'Bài tập'),
      ...(lu && lu.listen ? [h('div', { class: 'card' }, h('b', null, '🎧 Nghe và bài tập trong sách'), h('p', { class: 'mute' }, `Bài ${lu.n}: nghe audio và làm ${lu.listen.parts.length} phần bài tập của sách, máy chấm đúng sai.`),
        h('button', { class: 'acc big', onclick: () => { state.vgroup = gid; save(); go('listen/' + lu.n); } }, 'Làm bài tập nghe'))] : []),
      h('div', { class: 'card' }, h('b', null, '✍️ Nghe chép chính tả'), h('p', { class: 'mute' }, lu && lu.listen ? 'Nghe từng câu và gõ lại, máy chấm từng chữ. Chọn chép các câu của bài, hoặc chép từng đoạn hội thoại trong bài.' : 'Nghe từng câu và gõ lại, máy chấm từng chữ.'),
        h('div', { class: 'row grow' }, h('button', { class: 'big', onclick: () => { state.dgroup = gid; save(); go('dict/' + gid); } }, 'Chép các câu của bài'),
          lu && lu.listen && isU(gid) && gid[0] === 'U' ? h('button', { class: 'acc big', onclick: () => go('dictc/' + lu.n) }, 'Chép hội thoại') : '')),
      isU(gid) ? h('h2', null, 'Ôn tập theo câu') : '',
      h('p', { class: 'mute' }, isU(gid) ? '10 câu lấy từ script của bài: điền từ vào chỗ trống, nghe câu chọn từ, rồi đọc to cả câu.' : '10 câu: chọn nghĩa, điền từ vào câu, và nghe rồi chọn từ.'),
      srcSelect(gid, id => { gid = id; state.vgroup = id; save(); menu(); }),
      h('div', { class: 'card' }, h('button', { class: 'big', disabled: n < 4, onclick: run }, 'Làm bài'), n < 4 ? h('p', { class: 'mute' }, 'Cần ít nhất 4 từ trong bộ này.') : ''));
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
        if (o === q.a) { right++; addXP(3); addQuest('right'); } else { btn.classList.add('wrong'); wrong.push(q.w); }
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
const ME = { h, quest: addQuest, ipaEl, ipaTxt, get state() { return state; }, save, speak, words, sents, srcSelect, shuffle, go, spk, sayCheck, addXP, mark, main, setCleanup: fn => { cleanup = fn; }, lessons: () => LESSONS };
const G = window.__games ? window.__games(ME) : {};
if (G.play) { VIEWS.play = G.play; VIEWS.story = G.story; }
paintBadge(); route();
refreshLessons();
try { if (navigator.storage && navigator.storage.persist && LESSONS) navigator.storage.persist(); } catch (e) {}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
