// Fireworks over the page, drawn on one canvas fixed to the viewport.
//
// Rockets rise from the bottom edge and burst in the upper half. On top of
// the menu bar a fuse burns from left to right and starts a golden rocket.
// Only thin streaks, never a flash of the whole screen: text stays readable
// and nobody gets a flicker.

// Bright on the dark design, deeper on the light one so they show on white.
const COLORS = {
  dark: ["#ff6b5e", "#ffd166", "#7cc4ff", "#8fe3a8", "#e3a5ff"],
  light: ["#d3261f", "#d48800", "#1f74c9", "#23905a", "#9440bd"],
};
const GOLD = 1;

const GRAVITY = 420; // px/s², for rockets
const FIRST = 0.8; // s until the first rocket
const PAUSE = [1.8, 4]; // s between two rockets
const FINALE = 25; // s of extra rockets right after midnight
const FINALE_PAUSE = [0.4, 0.9];

const FUSE_FIRST = 6; // s
const FUSE_EVERY = 40; // s
const FUSE_SPEED = 150; // px/s

const random = (min, max) => min + Math.random() * (max - min);

export class FireworksEngine {
  // sky: canvas; fuse/cord/rocket: the fuse on the menu bar;
  // midnight: time stamp of the finale.
  constructor({ sky, fuse, cord, rocket, midnight }) {
    Object.assign(this, { sky, fuse, cord, rocket, midnight });
    this.ctx = sky.getContext("2d");
    this.rockets = [];
    this.bursts = [];
    this.sparks = [];
    this.launchIn = FIRST;
    this.fuseIn = FUSE_FIRST;
    this.burnt = null; // px of the cord, null while it does not burn
    this.onResize = () => this.resize();
    this.frame = (now) => {
      this.step(now);
      this.handle = requestAnimationFrame(this.frame);
    };
  }

  start() {
    window.addEventListener("resize", this.onResize);
    this.resize();
    this.handle = requestAnimationFrame(this.frame);
  }

  stop() {
    cancelAnimationFrame(this.handle);
    window.removeEventListener("resize", this.onResize);
  }

  resize() {
    this.ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = document.documentElement.clientWidth;
    this.height = window.innerHeight;
    this.sky.width = Math.round(this.width * this.ratio);
    this.sky.height = Math.round(this.height * this.ratio);
    // Smaller bursts on a phone.
    this.scale = Math.min(1, Math.max(0.6, this.width / 1200));
  }

  step(now) {
    // Long pauses (hidden tab) count as one short frame.
    const dt = Math.min(0.05, Math.max(0, (now - (this.last ?? now)) / 1000));
    this.last = now;

    this.launchIn -= dt;
    if (this.launchIn <= 0) {
      this.launch();
      const since = (Date.now() - this.midnight) / 1000;
      const finale = since >= 0 && since < FINALE;
      this.launchIn = random(...(finale ? FINALE_PAUSE : PAUSE));
    }
    this.moveFuse(dt);
    this.moveRockets(dt);
    this.moveBursts(dt);
    this.moveSparks(dt);
    this.draw();
  }

  launch() {
    const rise = this.height * random(0.55, 0.88);
    this.rockets.push({
      x: this.width * random(0.08, 0.92),
      y: this.height + 10,
      vx: random(-35, 35),
      vy: -Math.sqrt(2 * GRAVITY * rise),
      color: Math.floor(random(0, COLORS.dark.length)),
      kind: Math.random() < 0.3 ? "ring" : "ball",
    });
  }

  moveRockets(dt) {
    this.rockets = this.rockets.filter((rocket) => {
      rocket.vy += GRAVITY * dt;
      rocket.x += rocket.vx * dt;
      rocket.y += rocket.vy * dt;
      this.spark(rocket.x, rocket.y, random(-14, 14), random(20, 70), 0.45);
      if (rocket.vy < -50) return true;
      this.burst(rocket);
      return false;
    });
  }

  burst({ x, y, color, kind }) {
    const willow = kind === "willow";
    const count = kind === "ring" ? 44 : willow ? 120 : 95;
    const speed = (willow ? 330 : random(270, 350)) * this.scale;
    const tilt = random(0.35, 1);
    const turn = random(0, 3.14);
    const parts = Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * 6.283;
      let vx = Math.cos(angle);
      let vy = Math.sin(angle);
      if (kind === "ring") {
        // A tilted circle
        const flat = vy * tilt;
        vy = vx * Math.sin(turn) + flat * Math.cos(turn);
        vx = vx * Math.cos(turn) - flat * Math.sin(turn);
      } else {
        const reach = Math.sqrt(random(0.06, 1));
        vx *= reach;
        vy *= reach;
      }
      return { x, y, vx: vx * speed, vy: vy * speed };
    });
    this.bursts.push({
      parts,
      color,
      age: 0,
      life: willow ? 3 : 2.1,
      drag: willow ? 1.5 : 2,
      fall: willow ? 85 : 60,
      tail: willow ? 0.16 : 0.09,
    });
  }

  moveBursts(dt) {
    this.bursts = this.bursts.filter((burst) => {
      burst.age += dt;
      const slow = Math.exp(-burst.drag * dt);
      burst.parts.forEach((part) => {
        part.vx *= slow;
        part.vy = part.vy * slow + burst.fall * dt;
        part.x += part.vx * dt;
        part.y += part.vy * dt;
      });
      return burst.age < burst.life;
    });
  }

  spark(x, y, vx, vy, life) {
    this.sparks.push({ x, y, vx, vy, life, age: 0 });
  }

  moveSparks(dt) {
    this.sparks = this.sparks.filter((spark) => {
      spark.age += dt;
      spark.vy += 260 * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      return spark.age < spark.life;
    });
  }

  moveFuse(dt) {
    if (!this.nav?.isConnected) {
      this.nav = document.querySelector(".nav__bar");
      if (!this.nav) return;
    }
    const rect = this.nav.getBoundingClientRect();
    const origin = this.fuse.parentElement.getBoundingClientRect();
    const left = rect.left - origin.left;
    const top = rect.top - origin.top;
    if (left !== this.left || top !== this.top || rect.width !== this.span) {
      Object.assign(this, { left, top, span: rect.width });
      this.fuse.style.width = `${rect.width}px`;
      this.fuse.style.transform = `translate(${left}px, ${top}px)`;
    }

    if (this.burnt === null) {
      this.fuseIn -= dt;
      // A new fuse is laid a few seconds before it is lit.
      if (this.fuseIn < FUSE_FIRST - 1 && !this.laid) {
        this.laid = true;
        this.cord.style.clipPath = "";
        this.fuse.style.opacity = 1;
      }
      // Wait until the menu is in view.
      if (this.fuseIn > 0 || rect.top < 30) return;
      this.burnt = 0;
    }

    this.burnt += FUSE_SPEED * dt;
    this.cord.style.clipPath = `inset(0 0 0 ${this.burnt}px)`;
    const x = rect.left + 10 + this.burnt;
    for (let i = 0; i < 2; i++) {
      this.spark(x, rect.top - 2, random(-90, 50), random(-130, -10), 0.4);
    }
    if (this.burnt < rect.width - 27) return;

    // The rocket takes off to the upper left and bursts above the menu.
    this.burnt = null;
    this.laid = false;
    this.fuseIn = FUSE_EVERY;
    this.fuse.style.transition = "none";
    this.fuse.style.opacity = 0;
    this.fuse.getBoundingClientRect(); // applies it before the fade returns
    this.fuse.style.transition = "";
    const rise = Math.max(20, Math.min(rect.top - 40, 150));
    this.rockets.push({
      x: rect.right - 17,
      y: rect.top - 26,
      vx: -rect.width * 0.45,
      vy: -Math.sqrt(2 * GRAVITY * rise),
      color: GOLD,
      kind: "willow",
    });
  }

  draw() {
    const { ctx } = this;
    const busy =
      this.bursts.length || this.rockets.length || this.sparks.length;
    if (!busy && this.blank) return;
    this.blank = !busy;
    const dark = document.documentElement.dataset.theme === "dark";
    const colors = dark ? COLORS.dark : COLORS.light;
    ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.lineCap = "round";

    // One path per burst: all its streaks share colour and opacity.
    this.bursts.forEach(({ parts, color, age, life, tail }) => {
      const left = 1 - age / life;
      ctx.globalAlpha = 0.9 * Math.min(1, left * 1.6);
      ctx.strokeStyle = colors[color];
      ctx.lineWidth = 1.4 + 1.6 * left;
      ctx.beginPath();
      parts.forEach(({ x, y, vx, vy }) => {
        // At least 4px, so slow embers do not shrink to nothing.
        const speed = Math.hypot(vx, vy) || 1;
        const length = Math.min(age, Math.max(tail, 4 / speed));
        ctx.moveTo(x - vx * length, y - vy * length);
        ctx.lineTo(x, y);
      });
      ctx.stroke();
    });

    ctx.strokeStyle = colors[GOLD];
    ctx.lineWidth = 1.6;
    // Sparks in three steps of opacity instead of one path each.
    [0.9, 0.6, 0.3].forEach((alpha, step) => {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      this.sparks.forEach(({ x, y, vx, vy, age, life }) => {
        if (Math.floor((age / life) * 3) !== step) return;
        ctx.moveTo(x - vx * 0.03, y - vy * 0.03);
        ctx.lineTo(x, y);
      });
      ctx.stroke();
    });

    ctx.globalAlpha = 1;
    this.rockets.forEach(({ x, y, vx, vy, color }) => {
      const speed = Math.hypot(vx, vy) || 1;
      ctx.strokeStyle = colors[color];
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - (vx / speed) * 9, y - (vy / speed) * 9);
      ctx.lineTo(x, y);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }
}
