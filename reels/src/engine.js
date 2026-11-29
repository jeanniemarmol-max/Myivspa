// Tiny deterministic keyframe engine. Every element with data-k gets
// keyframes: [[timeSec, {o, x, y, s, r, sx, blur}], ...]. seek(t) renders frame t.
(function () {
  const ease = (p) => 1 - Math.pow(1 - p, 3); // easeOutCubic
  const back = (p) => { const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
  const D = { o: 1, x: 0, y: 0, s: 1, r: 0, sx: 1, blur: 0 };
  const els = () => Array.from(document.querySelectorAll('[data-k]'));
  const parsed = new Map();

  function valAt(keys, prop, t) {
    const ks = keys.filter((k) => prop in k[1]);
    if (!ks.length) return D[prop];
    if (t <= ks[0][0]) return ks[0][1][prop];
    for (let i = 0; i < ks.length - 1; i++) {
      const [t0, a] = ks[i], [t1, b] = ks[i + 1];
      if (t >= t0 && t <= t1) {
        let p = t1 === t0 ? 1 : (t - t0) / (t1 - t0);
        p = b.e === 'back' ? back(p) : b.e === 'lin' ? p : ease(p);
        return a[prop] + (b[prop] - a[prop]) * p;
      }
    }
    return ks[ks.length - 1][1][prop];
  }

  window.seek = function (t) {
    for (const el of els()) {
      if (!parsed.has(el)) parsed.set(el, JSON.parse(el.dataset.k));
      const k = parsed.get(el);
      const v = {};
      for (const p of Object.keys(D)) v[p] = valAt(k, p, t);
      el.style.opacity = v.o;
      el.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.s}) rotate(${v.r}deg) scaleX(${v.sx})`;
      el.style.filter = v.blur ? `blur(${v.blur}px)` : 'none';
    }
    if (window.onSeek) window.onSeek(t);
  };

  // Helpers for authoring: pop in at t, optional out at t2.
  window.K = {
    pop: (t, t2, from = { y: 60 }) => {
      const a = [[t, Object.assign({ o: 0, s: 0.92, y: 0 }, from)], [t + 0.45, { o: 1, s: 1, y: 0, x: 0, e: 'back' }]];
      if (t2 != null) a.push([t2, { o: 1, y: 0 }], [t2 + 0.3, { o: 0, y: -40 }]);
      return JSON.stringify(a);
    },
  };
})();

// Shorthand: data-pop="in[,out[,fromY]]" and data-slam="in[,out]" (big scale-down slam).
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-pop]').forEach((el) => {
    const [a, b, y] = el.dataset.pop.split(',').map((s) => (s === '' ? null : parseFloat(s)));
    el.dataset.k = K.pop(a, b, { y: y == null ? 60 : y });
  });
  document.querySelectorAll('[data-slam]').forEach((el) => {
    const [a, b] = el.dataset.slam.split(',').map(parseFloat);
    const k = [[a, { o: 0, s: 1.8, blur: 12 }], [a + 0.28, { o: 1, s: 1, blur: 0 }]];
    if (!isNaN(b)) k.push([b, { o: 1, s: 1 }], [b + 0.25, { o: 0, s: 0.85 }]);
    el.dataset.k = JSON.stringify(k);
  });
  document.querySelectorAll('[data-strike]').forEach((el) => {
    const a = parseFloat(el.dataset.strike);
    el.dataset.k = JSON.stringify([[a, { sx: 0, o: 1 }], [a + 0.3, { sx: 1, o: 1 }]]);
  });
  window.seek(0);
});
