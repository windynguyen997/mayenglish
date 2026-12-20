// Trò chơi và truyện của MayEnglish. Nạp trước app.js, app.js sẽ gọi window.__games(ME).
window.__games = function (ME) {
  'use strict';
  const { ipaEl, h, state, save, speak, words, sents, srcSelect, shuffle, go, spk, sayCheck, addXP, mark, main } = ME;

  /* ---------- hình minh họa: mỗi từ cụ thể một biểu tượng ---------- */
  const EMO = {
    hello: '👋', 'thank you': '🙏', family: '👨‍👩‍👧', friend: '🧑‍🤝‍🧑', morning: '🌅', happy: '😊', eat: '🍴', drink: '🥤', tomorrow: '📆',
    receipt: '🧾', travel: '✈️', healthy: '🥗', discount: '🏷️', price: '🏷️', schedule: '🗓️', weather: '⛅', tired: '😴',
    name: '🏷️', address: '🏠', 'phone number': '📞', reservation: '📝', register: '✍️', meet: '🤝', weekend: '🎉', brother: '👦', party: '🎉',
    tall: '📏', curly: '🌀', blonde: '👱', young: '🧒', glasses: '👓', describe: '🗣️', cute: '🥰',
    jacket: '🧥', tie: '👔', sneakers: '👟', pants: '👖', jeans: '👖', blouse: '👚', skirt: '👗', dress: '👗', sandals: '🩴', scarf: '🧣', boots: '🥾', earrings: '💎',
    breakfast: '🍳', dinner: '🍽️', midnight: '🌙', early: '🌅', late: '🌃', shower: '🚿', subway: '🚇', routine: '🔁',
    birthday: '🎂', month: '🗓️', flight: '✈️', airport: '🛫', appointment: '📅', vacation: '🏖️',
    lawyer: '⚖️', chef: '👨‍🍳', teacher: '👩‍🏫', architect: '📐', receptionist: '🛎️', salesperson: '🛒', bookstore: '📚', boring: '🥱',
    website: '🌐', song: '🎵', talent: '🌟', amazing: '🤩', voice: '🎤', videos: '🎬', celebrities: '🌟',
    sport: '⚽', exercise: '🏋️', tennis: '🎾', baseball: '⚾', volleyball: '🏐', swim: '🏊', gym: '🏋️', bike: '🚲', ski: '⛷️', pool: '🏊',
    sofa: '🛋️', window: '🪟', door: '🚪', wall: '🧱', bookshelf: '📚', desk: '🖥️', 'remote control': '📺', magazine: '📰', drawer: '🗄️', newspaper: '📰', keys: '🔑',
    parents: '👪', sister: '👧', daughter: '👧', son: '👦', grandmother: '👵', twins: '👯', cousin: '🧑‍🤝‍🧑', college: '🎓',
    movie: '🎬', game: '🎮', picnic: '🧺', swimming: '🏊', sunny: '☀️', dancing: '💃',
    hundred: '💯', dollars: '💵', expensive: '💸', buy: '🛍️', sale: '🏷️', cash: '💵', 'credit card': '💳',
    dessert: '🍰', salad: '🥗', vegetables: '🥦', steak: '🥩', soup: '🍲', seafood: '🦐', spicy: '🌶️', chicken: '🍗', sauce: '🥫', fresh: '🥬',
    pilot: '👨‍✈️', concert: '🎶', tickets: '🎟️', museum: '🏛️', trip: '🧳', beach: '🏖️', hotel: '🏨', rained: '🌧️', quiet: '🤫',
    apartment: '🏢', bedroom: '🛏️', kitchen: '🥘', bathroom: '🛁', furniture: '🪑', refrigerator: '🧊', stove: '🔥', mattress: '🛏️', 'living room': '🛋️',
    graduate: '🎓', summer: '🌞', famous: '🌟', actor: '🎭', exams: '📝', study: '📖', relax: '🧘', dream: '💭', medical: '🏥', luck: '🍀',
    hot: '🥵', cold: '🥶', windy: '🌬️', cloudy: '☁️', humid: '💧', wet: '💦', rain: '🌧️', snow: '❄️', degrees: '🌡️', forecast: '📡', temperature: '🌡️', warm: '🌤️', storm: '⛈️',
    size: '📏', cotton: '🧵', gift: '🎁', watch: '⌚', taxi: '🚕', wallet: '👛', sunglasses: '🕶️', handbag: '👜', plastic: '♻️',
    street: '🛣️', turn: '↪️', intersection: '🚦', 'traffic light': '🚦', supermarket: '🛒', 'post office': '📮', bank: '🏦', tourist: '🧳', map: '🗺️',
    funny: '😂', shy: '🙈', serious: '😐', friendly: '🙂', laugh: '😂', jokes: '😜', crazy: '🤪',
    city: '🌆', crowded: '👥', noisy: '📢', pollution: '🏭', safe: '🛡️', clean: '✨', nightlife: '🌃',
    doctor: '👩‍⚕️', hurt: '🤕', headache: '🤕', flu: '🤧', pills: '💊', vitamins: '💊', hospital: '🏥', 'x-rays': '🩻', cut: '🩹', rest: '🛌'
  };
  const EMO2 = {
    spell: '🔤', sometime: '🕰️', 'by the way': '💬', 'get together': '🧑‍🤝‍🧑', level: '📶',
    short: '📏', straight: '➡️', dark: '🌑', average: '⚖️', 'good-looking': '😎', lost: '🧭', twenties: '2️⃣0️⃣',
    tight: '🤏', pair: '👯', belt: '🥋',
    'get up': '⏰', 'go to bed': '🛏️', 'stay up': '🦉', 'morning person': '🐓', 'night shift': '🌃',
    arrive: '🛬', leave: '🚪', stay: '🏨', free: '🆓', planning: '🗺️', ago: '⏪', exactly: '🎯',
    quit: '🚫', interesting: '🤩', pay: '💳', instructor: '🧑‍🏫', uniform: '👔',
    favorite: '❤️', popular: '🌟', incredible: '🤯', creative: '🎨', hits: '🎵', professionally: '💼', probably: '🤔',
    shape: '🔷', tiring: '🥱', practice: '🏋️', often: '🔁',
    corner: '📐', behind: '🔙', 'next to': '↔️', 'in front of': '⏫',
    older: '👴', younger: '🧒', niece: '👧', nephew: '👦', oldest: '🧓', 'interested in': '🔍',
    sounds: '🔊', story: '📖', action: '🎬', perfect: '💯', afternoon: '🌤️', fine: '👌',
    cost: '💰', afford: '👛', change: '🔄', thousand: '1️⃣0️⃣0️⃣0️⃣', another: '➕', rich: '🤑', neighborhood: '🏘️',
    delicious: '😋', order: '🧾', main: '🍛', salty: '🧂',
    ages: '⌛', busy: '📅', lately: '🕐', sick: '🤒', airline: '🛫', soon: '⏳',
    wonderful: '🌈', terrible: '😖', awful: '🤢', fantastic: '🎆', disappointing: '😞', rented: '🔑', stayed: '🛌', visited: '🧳',
    cheap: '🪙', comfortable: '🛋️', floor: '🪜', huge: '🐘',
    hope: '🤞', someday: '🌠', spend: '💸', exciting: '🎢',
    machine: '⚙️', try: '🧪', design: '✏️', band: '🎸',
    leather: '👜', case: '💼', initials: '🔠', wide: '↔️', thin: '🧵', stripes: '🦓', frames: '🖼️', pocket: '👖', 'credit cards': '💳',
    block: '🧱', left: '⬅️', 'across from': '🔀', far: '🏔️',
    easygoing: '😌', outgoing: '🥳', kidding: '😜', loudly: '📢', neat: '🧹', gum: '🍬',
    polluted: '🏭', beautiful: '🌸', climate: '🌡️', transportation: '🚌', relaxing: '🧘', reasonable: '⚖️', museums: '🏛️',
    break: '💔', fell: '🍂', problem: '⚠️', sprain: '🩹', wrist: '⌚'
  };
  Object.keys(EMO2).forEach(k => { if (!EMO[k]) EMO[k] = EMO2[k]; });  const emo = w => EMO[String(w[0]).toLowerCase()] || '';

  /* ---------- hiệu ứng: âm thanh nhỏ và pháo giấy ---------- */
  let ac = null;
  function beep(ok) {
    if (state.sfx === false) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain(); o.connect(g); g.connect(ac.destination);
      const t = ac.currentTime; o.type = 'sine';
      o.frequency.setValueAtTime(ok ? 660 : 190, t); if (ok) o.frequency.setValueAtTime(880, t + 0.09);
      g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      o.start(t); o.stop(t + 0.27);
    } catch (e) { /* không có âm thanh thì thôi */ }
  }
  function confetti() {
    const box = h('div', { class: 'confetti', 'aria-hidden': 'true' }); const E = ['🎉', '⭐', '✨', '🎈', '💫', '🌟'];
    for (let i = 0; i < 28; i++) box.append(h('span', { style: `left:${Math.round(Math.random() * 100)}%;animation-delay:${(Math.random() * 0.7).toFixed(2)}s;font-size:${16 + Math.round(Math.random() * 18)}px` }, E[i % E.length]));
    document.body.append(box); setTimeout(() => box.remove(), 3400);
  }
  const starsTxt = n => '⭐'.repeat(n) + '☆'.repeat(3 - n);
  function setBest(key, val, lowerBetter) {
    state.best = state.best || {}; const old = state.best[key];
    const isNew = old == null || (lowerBetter ? val < old : val > old);
    if (isNew) { state.best[key] = val; save(); }
    return isNew;
  }

  /* ---------- màn Chơi ---------- */
  function playView() {
    let gid = state.pgroup || state.vgroup || state.level; const root = h('div'); main.append(root);
    let timer = null; ME.setCleanup(() => { if (timer) clearInterval(timer); });
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    const pool = () => {
      const s = []; words(gid).forEach(w => { if (w[2]) s.push(w[2]); }); sents(gid).forEach(x => s.push(x));
      return [...new Set(s)].filter(t => { const n = t.split(/\s+/).length; return n >= 4 && n <= 11; });
    };
    function gameCard(icon, title, desc, ok, fn, key) {
      const b = state.best && state.best[gid + '|' + key];
      const shown = b == null ? 'Chưa chơi' : key === 'match' ? `Kỷ lục: ${b} lượt lật` : `Kỷ lục: ${b} điểm`;
      return h('div', { class: 'card gamecard' }, h('div', { class: 'gicon', 'aria-hidden': 'true' }, icon),
        h('div', { class: 't' }, h('b', null, title), h('div', { class: 'mute' }, desc), h('div', { class: 'mute' }, shown)),
        h('button', { disabled: !ok, onclick: fn }, 'Chơi'));
    }
    function menu() {
      stop();
      const ws = words(gid);
      root.replaceChildren(h('h1', null, 'Chơi mà học'), h('p', { class: 'mute' }, 'Chơi để nhớ từ và câu. Thắng thì được sao và điểm kinh nghiệm (XP).'),
        srcSelect(gid, id => { gid = id; state.pgroup = id; save(); menu(); }),
        gameCard('🃏', 'Ghép thẻ', 'Lật thẻ, ghép từ tiếng Anh với nghĩa tiếng Việt.', ws.length >= 4, match, 'match'),
        gameCard('🧩', 'Xếp câu', 'Nghe câu, xếp các từ lộn xộn thành câu đúng.', pool().length >= 3, build, 'build'),
        gameCard('🚀', 'Chạy đua từ', '60 giây, trả lời đúng liên tiếp để nhân điểm.', ws.length >= 4, race, 'race'),
        h('p', { class: 'mute' }, ws.length < 4 ? 'Bộ này chưa đủ từ để chơi. Chọn bài khác ở ô phía trên.' : ''));
    }
    function endCard(title, big, lines, again, xp) {
      stop(); if (xp) addXP(xp); ME.quest('games'); confetti();
      root.replaceChildren(h('div', { class: 'card center' }, h('h1', null, title), h('div', { class: 'score' }, big),
        lines.map(l => h('p', null, l)), xp ? h('p', { class: 'good' }, `+${xp} XP`) : null,
        h('div', { class: 'row grow' }, h('button', { onclick: again }, 'Chơi lại'), h('button', { class: 'ghost', onclick: menu }, 'Về trò chơi'))));
    }

    /* 1. Ghép thẻ */
    function match() {
      const ws = shuffle(words(gid)).slice(0, 6); const n = ws.length;
      const tiles = shuffle(ws.flatMap(w => [{ t: 'en', w }, { t: 'vi', w }]));
      let open = [], lock = false, moves = 0, done = 0;
      const info = h('span', { class: 'mute', 'aria-live': 'polite' }, 'Lượt lật: 0');
      const grid = h('div', { class: 'mgrid' });
      const show = tl => {
        tl.el.classList.add('open'); tl.el.replaceChildren(...(tl.t === 'en' ? [h('span', { class: 'em' }, emo(tl.w)), h('b', null, tl.w[0])] : [h('span', { class: 'viw' }, tl.w[1])]));
        tl.el.setAttribute('aria-label', tl.t === 'en' ? tl.w[0] : tl.w[1]);
      };
      const hide = tl => { tl.el.classList.remove('open'); tl.el.replaceChildren(h('span', { class: 'back' }, '❓')); tl.el.setAttribute('aria-label', 'Thẻ úp'); tl.open = false; };
      tiles.forEach(tl => {
        tl.el = h('button', { class: 'tile', 'aria-label': 'Thẻ úp', onclick: () => flip(tl) }, h('span', { class: 'back' }, '❓')); grid.append(tl.el);
      });
      function flip(tl) {
        if (lock || tl.open || tl.done) return;
        tl.open = true; show(tl); if (tl.t === 'en') speak(tl.w[0]);
        open.push(tl); if (open.length < 2) return;
        moves++; info.textContent = 'Lượt lật: ' + moves;
        const [a, b] = open; open = [];
        if (a.w === b.w && a.t !== b.t) {
          a.done = b.done = true; a.el.classList.add('ok'); b.el.classList.add('ok'); beep(true); mark(); done++;
          if (done === n) {
            const st = moves <= n + 2 ? 3 : moves <= n + 6 ? 2 : 1; const nb = setBest(gid + '|match', moves, true);
            setTimeout(() => endCard('Ghép xong!', starsTxt(st), [`${moves} lượt lật.`, nb ? 'Kỷ lục mới!' : ''], match, n * 10 + st * 5), 500);
          }
        } else { lock = true; beep(false); setTimeout(() => { hide(a); hide(b); lock = false; }, 900); }
      }
      root.replaceChildren(h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: menu }, '← Thoát'), info), h('p', { class: 'mute' }, 'Lật hai thẻ: một thẻ tiếng Anh, một thẻ nghĩa tiếng Việt. Thẻ đúng sẽ ở lại.'), grid);
    }

    /* 2. Xếp câu */
    function build() {
      const qs = shuffle(pool()).slice(0, 5); let i = 0, hearts = 3, got = 0;
      function finish() {
        const nb = setBest(gid + '|build', got * 20, false);
        endCard(hearts > 0 ? 'Xong rồi!' : 'Hết tim', `${got}/${qs.length}`, ['câu xếp đúng.', nb && got ? 'Kỷ lục mới!' : ''], build, got * 12);
      }
      function ask() {
        if (i >= qs.length || hearts <= 0) { finish(); return; }
        const target = qs[i]; const toks = target.split(/\s+/);
        let bank = toks.map((t, k) => ({ t, k, used: false }));
        for (let z = 0; z < 8; z++) { bank = shuffle(bank); if (bank.map(c => c.k).join() !== toks.map((_, k) => k).join()) break; }
        let ans = [], tries = 0, solved = false;
        const ansBox = h('div', { class: 'ansbox', 'aria-label': 'Câu của bạn' }), bankBox = h('div', { class: 'bank' }), fb = h('div', { 'aria-live': 'polite' });
        const check = h('button', { class: 'big', disabled: true }, 'Kiểm tra');
        function paint() {
          ansBox.replaceChildren(...(ans.length ? ans.map(c => h('button', { class: 'wchip', onclick: () => { if (solved) return; ans = ans.filter(x => x !== c); c.used = false; paint(); } }, c.t)) : [h('span', { class: 'mute' }, 'Chạm vào các từ bên dưới để xếp câu')]));
          bankBox.replaceChildren(...bank.filter(c => !c.used).map(c => h('button', { class: 'wchip', onclick: () => { if (solved) return; c.used = true; ans.push(c); paint(); } }, c.t)));
          check.disabled = solved || ans.length !== toks.length;
        }
        const nextBtn = () => h('button', { class: 'big', onclick: () => { i++; ask(); } }, i + 1 >= qs.length || hearts <= 0 ? 'Xem kết quả' : 'Câu tiếp');
        check.onclick = () => {
          const ok = ans.map(c => c.t.toLowerCase()).join(' ') === toks.map(t => t.toLowerCase()).join(' ');
          if (ok) { solved = true; got++; beep(true); mark(); addXP(2); ME.quest('right'); speak(target); fb.replaceChildren(h('p', { class: 'good' }, 'Đúng rồi!'), ipaEl(target, 'center'), nextBtn()); check.disabled = true; return; }
          tries++; hearts--; beep(false); heartsEl.textContent = '❤️'.repeat(Math.max(hearts, 0)) || '💔';
          if (tries >= 2 || hearts <= 0) { solved = true; fb.replaceChildren(h('p', { class: 'miss' }, 'Đáp án: ' + target), nextBtn()); speak(target); check.disabled = true; }
          else fb.replaceChildren(h('p', { class: 'miss' }, 'Chưa đúng. Nghe lại rồi thử lần nữa.'));
        };
        const heartsEl = h('span', { 'aria-label': 'Số tim còn lại' }, '❤️'.repeat(hearts));
        root.replaceChildren(h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: menu }, '← Thoát'), h('span', { class: 'mute' }, `Câu ${i + 1}/${qs.length}`), heartsEl),
          h('div', { class: 'card' }, h('div', { class: 'center' }, h('button', { class: 'big', onclick: () => speak(target) }, '🔊 Nghe câu'), ' ', h('button', { class: 'ghost big', onclick: () => speak(target, true) }, '🐢 Chậm')),
            h('p', { class: 'mute center' }, 'Xếp các từ thành câu bạn vừa nghe.'), ansBox, bankBox, h('div', { style: 'margin-top:12px' }, check), fb));
        paint(); speak(target);
      }
      ask();
    }

    /* 3. Chạy đua từ */
    function race() {
      const ws = words(gid); let score = 0, combo = 0, lives = 3, t = 60, best = 0, busy = false;
      const barI = h('i', { style: 'width:100%' }); const bar = h('div', { class: 'bar' }, barI);
      const stat = h('div', { class: 'row', 'aria-live': 'polite' }); const body = h('div');
      function paintStat() { stat.replaceChildren(h('b', null, `${score} điểm`), h('span', { class: 'mute' }, `⏱ ${t}s`), h('span', null, '❤️'.repeat(Math.max(lives, 0))), combo >= 3 ? h('span', { class: 'tag' }, `Combo x${Math.min(3, 1 + Math.floor(combo / 3))}`) : null); }
      function over() {
        stop(); const nb = setBest(gid + '|race', score, false);
        endCard(lives <= 0 ? 'Hết tim' : 'Hết giờ', `${score}`, ['điểm.', `Chuỗi đúng dài nhất: ${best}`, nb && score ? 'Kỷ lục mới!' : ''], race, Math.round(score / 2));
      }
      function next() {
        if (t <= 0 || lives <= 0) { over(); return; }
        busy = false;
        const w = ws[Math.floor(Math.random() * ws.length)]; const toVi = Math.random() < 0.55;
        const wrong = shuffle(ws.filter(x => x !== w)).slice(0, 3);
        const correct = toVi ? w[1] : w[0]; const opts = shuffle([correct, ...wrong.map(x => (toVi ? x[1] : x[0]))]);
        const q = toVi ? h('div', null, h('div', { class: 'bigemo' }, emo(w)), h('div', { class: 'word' }, w[0]), ipaEl(w[0], 'big')) : h('div', null, h('div', { class: 'bigemo' }, emo(w)), h('div', { class: 'vi' }, w[1]));
        if (toVi) speak(w[0]);
        body.replaceChildren(h('div', { class: 'center' }, q), ...opts.map(o => h('button', {
          class: 'opt', onclick: e => {
            if (busy) return; busy = true; const ok = o === correct;
            if (ok) { combo++; best = Math.max(best, combo); score += 10 * Math.min(3, 1 + Math.floor(combo / 3)); beep(true); mark(); e.currentTarget.classList.add('right'); if (!toVi) speak(w[0]); }
            else { combo = 0; lives--; beep(false); e.currentTarget.classList.add('wrong'); [...body.querySelectorAll('.opt')].forEach(b => { if (b.textContent === correct) b.classList.add('right'); }); }
            paintStat(); setTimeout(next, ok ? 350 : 900);
          }
        }, o)));
      }
      timer = setInterval(() => { t--; barI.style.width = Math.max(0, t / 60 * 100) + '%'; paintStat(); if (t <= 0) over(); }, 1000);
      root.replaceChildren(h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: menu }, '← Thoát')), bar, stat, h('div', { class: 'card' }, body));
      paintStat(); next();
    }
    menu();
  }

  /* ---------- truyện từng chương ---------- */
  function storyView(n) {
    const L = ME.lessons(); const u = L && L.units.find(x => x.n === +n);
    if (!u || !u.story) { go('lessons'); return; }
    const st = u.story; const root = h('div'); main.append(root);
    const scenes = st.scenes.map(i => u.dialogs[i]).filter(Boolean);
    const turns = []; scenes.forEach((d, si) => d.turns.forEach((t, ti) => turns.push({ p: t.p, a: t.a, scene: si, first: ti === 0 })));
    const pool = []; u.dialogs.forEach(d => d.turns.forEach(t => pool.push(t.a)));
    let i = 0, mistakes = 0;
    const [c1, c2] = st.color.split(',');
    const hero = h('div', { class: 'hero', style: `background:linear-gradient(135deg,${c1},${c2})` }, h('div', { class: 'heroicon', 'aria-hidden': 'true' }, st.icon),
      h('div', null, h('div', { class: 'heroch' }, 'Chương ' + u.n), h('div', { class: 'herot' }, u.vi)));
    const chat = h('div', { class: 'chat', 'aria-live': 'polite' }), ctrl = h('div');
    const narr = txt => h('div', { class: 'narr' }, txt);
    root.append(h('button', { class: 'ghost', onclick: () => go('unit/' + u.n) }, '← Về bài ' + u.n), hero, chat, ctrl);
    chat.append(narr(st.intro));
    ctrl.append(h('button', { class: 'big', onclick: nextTurn }, 'Bắt đầu chương'));
    const scroll = () => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    function nextTurn() {
      if (i >= turns.length) { finish(); return; }
      const t = turns[i];
      if (t.first && t.scene > 0) chat.append(h('div', { class: 'divider' }, 'Cảnh tiếp theo'));
      chat.append(h('div', { class: 'msg them' }, h('span', { class: 'av', 'aria-hidden': 'true' }, st.buddy), h('div', { class: 'bub them' }, t.p, ipaEl(t.p), h('div', null, spk(t.p, false, 'Nghe lại')))));
      speak(t.p);
      const wrong = shuffle(pool.filter(x => x !== t.a)).slice(0, 2);
      const opts = shuffle([t.a, ...wrong]);
      const hint = h('p', { class: 'mute center' }, 'Bạn sẽ đáp lại thế nào?');
      const list = opts.map(o => h('button', { class: 'opt', onclick: e => pick(e.currentTarget, o) }, o, ipaEl(o)));
      function pick(btn, o) {
        if (o !== t.a) { mistakes++; beep(false); btn.classList.add('wrong'); btn.disabled = true; hint.textContent = 'Câu này chưa hợp lắm. Thử câu khác nhé.'; return; }
        beep(true); mark(); addXP(4); ME.quest('right'); list.forEach(b => { b.disabled = true; }); btn.classList.add('right');
        chat.append(h('div', { class: 'msg me' }, h('div', { class: 'bub me' }, t.a, ipaEl(t.a), h('div', null, spk(t.a, false, 'Nghe câu của bạn'))), h('span', { class: 'av', 'aria-hidden': 'true' }, '🙂')));
        i++; ctrl.replaceChildren(h('div', { style: 'margin-bottom:10px' }, sayCheck(t.a)), h('button', { class: 'big', onclick: nextTurn }, i >= turns.length ? 'Kết thúc chương' : 'Tiếp tục'));
        scroll();
      }
      ctrl.replaceChildren(hint, ...list); scroll();
    }
    function finish() {
      const s = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
      state.stories = state.stories || {}; if ((state.stories[u.n] || 0) < s) state.stories[u.n] = s; save();
      addXP(20 + s * 10); ME.quest('games'); beep(true); confetti();
      chat.append(narr(st.outro));
      ctrl.replaceChildren(h('div', { class: 'card center' }, h('div', { class: 'score' }, starsTxt(s)), h('p', null, mistakes ? `Bạn chọn nhầm ${mistakes} lần.` : 'Không nhầm lần nào.'), h('p', { class: 'good' }, `+${20 + s * 10} XP`),
        h('div', { class: 'row grow' }, h('button', { onclick: () => { state.pgroup = 'U' + u.n; save(); go('play'); } }, '🎮 Chơi game bài này'),
          u.n < 24 ? h('button', { class: 'ghost', onclick: () => go('story/' + (u.n + 1)) }, 'Chương tiếp theo →') : h('button', { class: 'ghost', onclick: () => go('lessons') }, 'Về danh sách bài'))));
      scroll();
    }
  }

  return { emo, play: playView, story: storyView, beep, confetti, starsTxt };
};
