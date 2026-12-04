/* match.js: what every newer two-phone game shares: the list, a challenge, the live game and its end.
   Each page passes its rules R:
   g, icon, intro          game key, share icon, one line on how to play
   start()                 the game's own fields for a new match
   view(D, mine)           the board as html
   bind(act)               hooks taps on the board to act(input)
   move(d, input, me)      changes d inside a transaction (set d.turn, and d.done/d.winner at the end); returns false to refuse
   score(D)                [a's score, b's score], or null when the game has none
   status(D, mine)         optional text above the board while the game is on
   react(old, D)           optional sounds when the board changes */
function matchPage(R) {
  const g = R.g, id = new URLSearchParams(location.search).get('id');
  let D = null;
  const other = () => D.a === me() ? D.b : D.a, link = (x = id) => `${SITE}${g}.html?id=${x}`, tag = (x = id) => `${g}-${x}`;
  const myTurn = d => !d.done && (d.turn === me() || d.turn === '*');

  async function vList() {
    if (!cfg.code) { $('#app').innerHTML = '<p>هذا التلفون مو مربوط. افتح الصفحة الرئيسية أول.</p>'; return }
    await fastDraw('mh_going:' + cfg.code + ':' + me(), myGoing, drawList);
  }
  function drawList({ family, going: all }) {
    setFam(family || FAM);
    const going = all.filter(d => d.type === g).sort((x, y) => myTurn(y) - myTurn(x));
    const rivals = FAM.filter(p => p.n !== me());
    $('#app').innerHTML = `<p>${R.intro} كل واحد يلعب من تلفونه، وفي أي وقت.</p>
      ${going.length ? `<h2>المواجهات الجارية</h2><div class="opts">${going.map(d => {
        const o = d.a === me() ? d.b : d.a;
        return `<a class="btn${myTurn(d) ? ' main' : ''}" href="?id=${esc(d.id)}">ضد ${esc(whoTxt(o))}: ${myTurn(d) ? 'دورك' : 'مو دورك'}</a>`;
      }).join('')}</div>` : ''}
      <h2>تحدّى أحد</h2>
      ${rivals.length ? `<div class="pick">${rivals.map(p => `<button class="btn" data-n="${esc(p.n)}">${who(p.n)}</button>`).join('')}</div>` : '<p>ما في أحد ثاني مسجّل بعد.</p>'}`;
    document.querySelectorAll('[data-n]').forEach(b => b.onclick = () => create(b.dataset.n));
  }
  async function create(opp) {
    const nid = Date.now().toString(36), now = new Date().toISOString();
    const d = { id: nid, type: g, a: me(), b: opp, turn: me(), created: now, at: now, ...R.start(nid) };
    try { await (await dbReady).createDuel(d) } catch { return alert('ما قدرنا نبدأ المواجهة. تأكد من النت.') }
    await notify(opp, `${GAMES[g]} ${R.icon}`, `تحدي جديد من ${me()} 🔥`, link(nid), tag(nid));
    location.search = '?id=' + nid;
  }

  async function watch() {
    clearNotes(tag());
    const KD = 'mh_duel:' + id, last = JSON.parse(LS(KD) || 'null');
    if (last) { D = last; draw() } // the phone's last copy first, so the board shows at once
    const got = d => {
      LSset(KD, d && !d.done ? JSON.stringify(d) : null);
      if (!d) { $('#app').innerHTML = `<p>ما لقينا هذي المواجهة.</p><a class="btn" href="${g}.html">المواجهات</a>`; return }
      const old = D; D = d; draw();
      if (!old) return;
      if (!old.done && d.done) d.winner === me() ? FX.celebrate('فزت! 🏆', scoreLine()) : d.winner ? FX.lose() : FX.celebrate('تعادل!', scoreLine());
      else R.react?.(old, d);
      if (!myTurn(old) && myTurn(d)) { FX.pop(); if (document.hidden) document.title = `دورك! · ${GAMES[g]}` }
    };
    got(await read('duels/' + id)); // the quick way first (the move that brought you here), then live
    (await dbReady).watchDuel(id, got);
  }
  const scoreLine = () => { const s = R.score(D); return s ? `${AR(s[0])} - ${AR(s[1])}` : '' };
  function draw() {
    const mine = myTurn(D), s = R.score(D);
    const side = (p, k) => `<div class="p ${p === D.a ? 'a' : 'b'}${(D.turn === p || D.turn === '*') && !D.done ? ' on' : ''}">${who(p)}${s ? `<b>${AR(s[k])}</b>` : ''}</div>`;
    const status = D.done ? (D.winner ? (D.winner === me() ? 'فزت! 🏆' : `فاز ${who(D.winner)}`) : 'تعادل!') : R.status?.(D, mine) || (mine ? 'دورك' : `الدور عند ${esc(other())}. أول حركة بتطلع لك هني.`);
    $('#app').innerHTML = `<div class="score2">${side(D.a, 0)}<span class="muted">ضد</span>${side(D.b, 1)}</div>
      <p class="msg" id="msg" role="status">${status}</p>${R.view(D, mine)}<div id="after"></div>`;
    R.bind(act);
    const after = $('#after');
    if (D.done) {
      const text = `${GAMES[g]} ${R.icon} ${whoTxt(D.a)} ${scoreLine() || 'ضد'} ${whoTxt(D.b)}${D.winner ? ' 🏆 ' + D.winner : ''}\n${SITE}`;
      after.innerHTML = `<p class="row"><button class="btn main" id="sh">شارك النتيجة</button><button class="btn" id="re">مواجهة ثانية</button><a class="btn" href="./">الرئيسية</a></p><div id="fun"></div>`;
      $('#sh').onclick = () => shareText(text, $('#sh'));
      $('#re').onclick = () => create(other());
      askFun($('#fun'), g);
    } else if (!mine) {
      after.innerHTML = `<p><button class="btn wide" id="nudge">نبّه ${esc(other())}</button></p>`;
      $('#nudge').onclick = () => shareText(`دورك يا ${other()} في ${GAMES[g]} ${R.icon}\n${link()}`, $('#nudge'));
    }
  }
  // A transaction checks the move against the latest game, so a double tap or the other phone can't break it
  async function act(input) {
    if (!D || D.done) return;
    let passed = false, ended = false;
    const ok = await (await dbReady).moveDuel(id, d => {
      if (d.done || R.move(d, input, me()) === false) return;
      d.at = new Date().toISOString();
      if (d.done) Object.assign(d, { endAt: d.at, endDay: L.today() });
      ended = !!d.done; passed = ended || d.turn !== me();
      return d;
    }).catch(() => null);
    if (ok && passed) notify(other(), `${GAMES[g]} ${R.icon}`, ended ? `خلصت المواجهة ضد ${me()}. شوف النتيجة.` : `دورك ضد ${me()}`, link(), tag());
    if (ok === null) $('#msg').textContent = 'ما قدرنا نحفظ الحركة. تأكد من النت وجرّب مرة ثانية.';
  }
  addEventListener('visibilitychange', () => { if (!document.hidden) document.title = GAMES[g] + ' · ألعاب بيت أمي حنان' });
  (id ? watch() : vList()).catch(e => { $('#app').innerHTML = `<p class="err">${esc(e.message)}</p><button class="btn main" onclick="location.reload()">حاول مرة ثانية</button>` });
}
