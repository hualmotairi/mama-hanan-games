/* fx.js: sounds, haptics and the win celebration. Sounds are made with Web Audio, so there are no files to load. */
const FX = (() => {
  let ctx = null, on = localStorage.getItem('mh_sound') !== '0';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ac = () => {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (C) ctx = new C() }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  addEventListener('pointerdown', ac, { once: true }); // iPhones only play sound after the first tap
  // one soft note: frequency, start delay, length, wave, volume, optional slide to another frequency
  const tone = (f, at, len, type = 'sine', vol = .14, to) => {
    const c = on && ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + len + .03);
  };
  const buzz = p => { try { navigator.vibrate?.(p) } catch {} };
  let confettiLib = null;
  async function confetti() {
    if (still) return;
    try { confettiLib ||= (await import('https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/+esm')).default } catch { return }
    const css = getComputedStyle(document.documentElement), col = ['--sadu', '--camel', '--indigo', '--camel-l'].map(v => css.getPropertyValue(v).trim()).filter(Boolean);
    const shot = (x, angle) => confettiLib({ particleCount: 70, spread: 70, angle, origin: { x, y: .75 }, colors: col.length ? col : undefined, disableForReducedMotion: true });
    shot(.1, 60); shot(.9, 120); setTimeout(() => confettiLib({ particleCount: 90, spread: 110, origin: { y: .35 }, colors: col }), 350);
  }
  const FX = {
    tap: () => tone(700, 0, .05, 'triangle', .05),
    pop: () => tone(480, 0, .09, 'triangle', .09, 820),
    good: () => { tone(660, 0, .12, 'sine', .13); tone(990, .08, .2, 'sine', .13); buzz(25) },
    bad: () => { tone(200, 0, .2, 'sawtooth', .05, 140); buzz([30, 40, 30]) },
    lose: () => { [392, 349, 311, 262].forEach((f, i) => tone(f, i * .16, .3, 'triangle', .1)) },
    win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .1, .32, 'triangle', .15)); tone(1319, .45, .6, 'sine', .11); buzz([40, 60, 40, 60, 140]) },
    // the reveal of a row in the word game: rising notes, one per tile
    steps: n => [...Array(n)].forEach((_, i) => tone(520 + i * 90, i * .18, .12, 'sine', .08)),
    // a big card with confetti and a fanfare; text is plain (escaped)
    celebrate(title, sub = '') {
      FX.win(); confetti();
      document.querySelector('.party')?.remove();
      const el = document.createElement('div');
      el.className = 'party'; el.setAttribute('role', 'status');
      el.innerHTML = '<div><p class="party-ic">🎉</p><p class="party-t"></p><p class="party-s"></p></div>';
      el.querySelector('.party-t').textContent = title; el.querySelector('.party-s').textContent = sub;
      el.onclick = () => el.remove();
      document.body.append(el);
      setTimeout(() => el.classList.add('out'), 2300); setTimeout(() => el.remove(), 2800);
    },
    // a CSS animation that can run again on the same element
    anim(el, name) { if (!el || still) return; el.classList.remove(name); void el.offsetWidth; el.classList.add(name) },
    get on() { return on },
    toggle() { on = !on; localStorage.setItem('mh_sound', on ? '1' : '0'); if (on) FX.good(); return on }
  };
  return FX;
})();
