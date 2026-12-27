'use strict';
// How the game looks. The land's data says where and what; a style says how it is painted.
// Each style is one file that calls Style.add(name, {...}). What it may define is listed in notes/STYLE.md.
const Style = {
  list: {},
  now: null,
  name: '',
  add(name, def) {
    this.list[name] = { res: 1, smooth: false, ...def };
  },
  // Picks a style without repainting anything. glade.style(name) does both.
  use(name) {
    if (!this.list[name]) return false;
    this.name = name;
    this.now = this.list[name];
    return true;
  },
  // The style to start with: from the address, the player's choice, or CONFIG.style.
  first() {
    const m = /[?&#](?:style=)?([a-z]+)/.exec(location.search) || /#(?:style=)?([a-z]+)/.exec(location.hash);
    return (m && this.list[m[1]] && m[1]) || (this.list[G.save.style] ? G.save.style : CONFIG.style);
  },
  // A painting (Paint) as a picture. what: far, mid, ground, deep, thing, glow, sprite, ruin.
  picture(p, what = 'sprite', habitat = '') {
    return this.now.picture ? this.now.picture(p, what, habitat) : p.canvas();
  },
  // Pictures may hold more than one pixel per art pixel: canvas.q says how many. These give the size in art pixels.
  w: c => c.width / (c.q || 1),
  h: c => c.height / (c.q || 1),
  // An empty picture of w by h art pixels.
  sheet(w, h, q = Style.now.res) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * q);
    c.height = Math.ceil(h * q);
    c.q = q;
    return c;
  },
  // The pen of a canvas, working in art pixels whatever its real size.
  pen(c) {
    const g = c.getContext('2d'),
      q = c.q || 1;
    if (g.artPen) return g;
    g.artPen = true;
    const plain = g.drawImage.bind(g);
    g.drawImage = (s, ...a) => {
      const k = s.q || 1;
      if (a.length === 2) return plain(s, a[0], a[1], s.width / k, s.height / k);
      if (a.length === 8 && k !== 1) return plain(s, a[0] * k, a[1] * k, a[2] * k, a[3] * k, a[4], a[5], a[6], a[7]);
      return plain(s, ...a);
    };
    if (q !== 1) g.setTransform(q, 0, 0, q, 0, 0);
    if (Style.now.roundDots) {
      const rect = g.fillRect.bind(g); // single pixels become small round touches of the brush
      g.fillRect = (x, y, w, h) => {
        if (h > 9 || w > 20 || w * h > 50) return rect(x, y, w, h);
        g.beginPath();
        g.ellipse(x + w / 2, y + h / 2, w / 2 + 0.15, h / 2 + 0.15, 0, 0, 6.3);
        g.fill();
      };
    }
    return g;
  },
};
Style.add('pixel', { label: 'pixel art' });
