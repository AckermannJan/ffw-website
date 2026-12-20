// Falling snow that settles on the page.
//
// Flakes are drawn on one canvas fixed to the viewport. Snow that has landed
// belongs to a "ledge": the top edge of a box on the page, with its own small
// canvas that scrolls along with the page. Every ledge keeps a height per
// column, which landing flakes raise and the fire engine clears again.

const NAV_LEDGE = ".nav__bar";
const LEDGES = [
  NAV_LEDGE,
  // Start page and sidebar
  ".hero__img",
  ".hero .ffw-btn",
  ".facts-wrap .facts",
  ".alarm-card",
  ".join",
  ".feature",
  ".card",
  // Other pages
  ".layout__main article",
  ".abt .fact",
  ".stat",
  ".task",
  ".area",
  ".cta",
  ".vehicle",
  ".house",
  ".step",
  ".meet__item",
  ".next",
  ".hint",
  ".support",
  ".fest",
  ".member",
  ".donate",
  ".bank",
  ".cms-card",
].join(",");

const COLUMN = 4; // px per height value
const OVERLAP = 2; // px the snow reaches down over the edge
const SCAN_EVERY = 0.4; // s between two searches for new ledges
const SETTLE_TIME = 38; // s until a ledge has its basic cover
const LAND_CHANCE = 0.5; // the other flakes fall past, "behind" the box
const TRUCK_WIDTH = 78;
const TRUCK_SPEED = 130; // px/s
const TRUCK_FIRST = 14; // s
const TRUCK_EVERY = 55; // s

const random = (min, max) => min + Math.random() * (max - min);

class Ledge {
  constructor(el, layer) {
    this.el = el;
    this.isNav = el.matches(NAV_LEDGE);
    this.canvas = document.createElement("canvas");
    this.canvas.style.position = "absolute";
    this.heights = new Float32Array(0);
    this.seed = Math.random() * 100;
    this.wait = 0;
    layer.appendChild(this.canvas);
  }

  // Follows the box; returns false when it is no longer on the page.
  sync(filled) {
    if (!this.el.isConnected) return false;
    const rect = this.el.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 20) return false;
    this.rect = rect;
    if (Math.abs(rect.width - this.width) < 1) return true;

    this.width = rect.width;
    this.max = rect.height < 60 && !this.isNav ? 7 : 13;
    const count = Math.ceil(rect.width / COLUMN) + 1;
    const old = this.heights;
    this.heights = new Float32Array(count);
    this.limits = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const x = Math.min(i * COLUMN, rect.width);
      // Soft mounds, running out towards the rounded corners.
      const mound =
        0.72 +
        0.17 * Math.sin(x / 47 + this.seed) +
        0.11 * Math.sin(x / 19 + this.seed * 3);
      const edge = Math.min(x, rect.width - x);
      const taper = Math.sqrt(Math.min(1, Math.max(0, edge - 1) / 16));
      this.limits[i] = this.max * mound * taper;
      if (filled) this.heights[i] = this.limits[i] * 0.7;
      else if (old.length) {
        const from = Math.round((i / count) * (old.length - 1));
        this.heights[i] = Math.min(old[from], this.limits[i]);
      }
    }
    this.dirty = true;
    return true;
  }

  heightAt(x) {
    return this.heights[Math.round(x / COLUMN)] || 0;
  }

  land(x, size) {
    const center = x / COLUMN;
    const reach = 7;
    const first = Math.max(0, Math.floor(center - reach));
    const last = Math.min(this.heights.length - 1, Math.ceil(center + reach));
    for (let i = first; i <= last; i++) {
      if (!this.limits[i]) continue;
      const spread = Math.exp(-((i - center) ** 2) / 10);
      const room = Math.max(0, 1 - this.heights[i] / this.limits[i]);
      this.heights[i] += size * 0.75 * spread * room;
    }
    this.dirty = true;
  }

  // Thin even cover, so boxes further down the page are not bare.
  settle(dt) {
    const share = dt / SETTLE_TIME;
    for (let i = 0; i < this.heights.length; i++) {
      const target = this.limits[i] * 0.65;
      if (this.heights[i] < target) this.heights[i] += target * share;
    }
  }

  // Clears everything left of x; returns how much snow was moved.
  plough(x) {
    let moved = 0;
    const last = Math.min(this.heights.length - 1, Math.floor(x / COLUMN));
    for (let i = 0; i <= last; i++) {
      if (this.heights[i] > 1) {
        moved += this.heights[i] - 0.8;
        this.heights[i] = 0.8;
      }
    }
    if (moved) this.dirty = true;
    return moved;
  }

  place(origin) {
    const left = this.rect.left - origin.left;
    const top = this.rect.top - origin.top - this.max - 4;
    if (left === this.left && top === this.top) return;
    this.left = left;
    this.top = top;
    this.canvas.style.transform = `translate(${left}px, ${top}px)`;
  }

  draw(dark, ratio) {
    const height = this.max + 4 + OVERLAP + 1;
    const w = Math.round(this.width * ratio);
    const h = Math.round(height * ratio);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${height}px`;
    }
    const ctx = this.canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, this.width, height);

    const edge = this.max + 4;
    const last = this.heights.length - 1;
    const xAt = (i) => Math.min(i * COLUMN, this.width);
    const top = new Path2D();
    top.moveTo(0, edge);
    for (let i = 0; i < last; i++) {
      const y = edge - this.heights[i];
      const next = edge - this.heights[i + 1];
      top.quadraticCurveTo(
        xAt(i),
        y,
        (xAt(i) + xAt(i + 1)) / 2,
        (y + next) / 2,
      );
    }
    top.lineTo(this.width, edge - this.heights[last]);

    const body = new Path2D(top);
    for (let i = last; i >= 0; i--) {
      body.lineTo(xAt(i), edge + Math.min(OVERLAP, this.heights[i] * 0.4));
    }
    body.closePath();

    const fill = ctx.createLinearGradient(0, edge - this.max, 0, edge + 2);
    fill.addColorStop(0, "#ffffff");
    fill.addColorStop(1, dark ? "#bccbdd" : "#e8eff6");
    ctx.fillStyle = fill;
    if (!dark) {
      // White on white: a soft shadow and a fine outline show the mounds.
      ctx.shadowColor = "rgba(60, 85, 115, 0.4)";
      ctx.shadowBlur = 3 * ratio;
      ctx.shadowOffsetY = ratio;
    }
    ctx.fill(body);
    ctx.shadowColor = "transparent";
    if (!dark) {
      ctx.strokeStyle = "rgba(105, 132, 163, 0.7)";
      ctx.lineWidth = 1;
      ctx.stroke(top);
    }
    this.dirty = false;
  }
}

export class SnowEngine {
  // sky: canvas for the flakes; page/nav: layers for settled snow;
  // track/truck: the fire engine and the strip it drives on.
  constructor({ sky, page, nav, track, truck, still }) {
    Object.assign(this, { sky, page, nav, track, truck, still });
    this.ledges = new Map();
    this.flakes = [];
    this.spray = [];
    this.time = 0;
    this.scanIn = 0;
    this.truckIn = TRUCK_FIRST;
    this.truckX = null;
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
    this.ledges.forEach((ledge) => ledge.canvas.remove());
    this.ledges.clear();
  }

  resize() {
    this.ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = document.documentElement.clientWidth;
    this.height = window.innerHeight;
    this.sky.width = Math.round(this.width * this.ratio);
    this.sky.height = Math.round(this.height * this.ratio);
    this.ledges.forEach((ledge) => (ledge.dirty = true));
    if (this.still) return;
    const area = this.width * this.height;
    const count = Math.round(Math.min(130, Math.max(36, area / 9000)));
    while (this.flakes.length < count) this.flakes.push(this.newFlake(true));
    this.flakes.length = count;
  }

  newFlake(anywhere) {
    const size = random(1, 3.2);
    return {
      x: random(0, this.width),
      y: anywhere ? random(-this.height, this.height) : random(-40, -5),
      size,
      speed: 24 + size * 17 + random(0, 12),
      sway: random(6, 18),
      phase: random(0, 6.28),
      passed: new Set(),
    };
  }

  step(now) {
    // Long pauses (hidden tab) count as one short frame.
    const dt = Math.min(0.05, Math.max(0, (now - (this.last ?? now)) / 1000));
    this.last = now;
    this.time += dt;

    // Read the layout first, then write.
    this.scanIn -= dt || 0.02;
    if (this.scanIn <= 0) {
      this.scanIn = SCAN_EVERY;
      this.scan();
    }
    const origin = this.page.getBoundingClientRect();
    this.ledges.forEach((ledge, el) => {
      if (ledge.sync(this.still)) return;
      ledge.canvas.remove();
      this.ledges.delete(el);
    });

    if (!this.still) {
      this.ledges.forEach((ledge) => ledge.settle(dt));
      this.moveTruck(dt, origin);
      this.moveFlakes(dt);
    }
    this.draw(dt, origin);
  }

  scan() {
    document.querySelectorAll(LEDGES).forEach((el) => {
      if (this.ledges.has(el)) return;
      const layer = el.matches(NAV_LEDGE) ? this.nav : this.page;
      this.ledges.set(el, new Ledge(el, layer));
    });
  }

  moveFlakes(dt) {
    const wind = Math.sin(this.time / 9) * 12;
    const visible = [...this.ledges.values()].filter(
      ({ rect }) => rect.top > 0 && rect.top < this.height,
    );
    this.flakes.forEach((flake, index) => {
      const before = flake.y;
      flake.y += flake.speed * dt;
      flake.x +=
        (wind + Math.sin(this.time * 0.9 + flake.phase) * flake.sway) * dt;
      if (flake.x < -5) flake.x += this.width + 10;
      if (flake.x > this.width + 5) flake.x -= this.width + 10;

      for (const ledge of visible) {
        const { rect } = ledge;
        const x = flake.x - rect.left;
        if (x < 0 || x > rect.width || flake.passed.has(ledge)) continue;
        const surface = rect.top - ledge.heightAt(x);
        if (before > surface || flake.y < surface) continue;
        if (Math.random() < LAND_CHANCE) {
          ledge.land(x, flake.size);
          this.flakes[index] = this.newFlake(false);
          return;
        }
        flake.passed.add(ledge);
      }
      if (flake.y > this.height + 5) this.flakes[index] = this.newFlake(false);
    });
  }

  moveTruck(dt, origin) {
    const nav = [...this.ledges.values()].find((ledge) => ledge.isNav);
    if (!nav) return;
    const { rect } = nav;
    if (this.truckX === null) {
      this.truckIn -= dt;
      // Wait until the menu is in view.
      if (this.truckIn > 0 || rect.top < 30) return;
      this.truckX = -TRUCK_WIDTH;
      this.track.style.width = `${rect.width}px`;
      this.track.style.visibility = "visible";
    }
    this.truckX += TRUCK_SPEED * dt;
    const blade = this.truckX + TRUCK_WIDTH;
    const moved = nav.plough(blade);
    this.track.style.transform = `translate(${rect.left - origin.left}px, ${
      rect.top - origin.top
    }px)`;
    const bump = Math.sin(this.time * 17) * 0.4;
    this.truck.style.transform = `translate(${this.truckX}px, ${bump}px)`;

    if (moved && blade < rect.width) {
      for (let i = 0; i < Math.min(5, 1 + moved / 5); i++) {
        this.spray.push({
          x: rect.left + blade - 4,
          y: rect.top - random(1, 6),
          vx: TRUCK_SPEED + random(-10, 70),
          vy: random(-120, -35),
          size: random(0.8, 2.4),
          floor: rect.top,
        });
      }
    }
    if (this.truckX > rect.width) {
      this.truckX = null;
      this.truckIn = TRUCK_EVERY;
      this.track.style.visibility = "hidden";
    }
  }

  draw(dt, origin) {
    const dark = document.documentElement.dataset.theme === "dark";
    const themeChanged = dark !== this.dark;
    this.dark = dark;
    this.ledges.forEach((ledge) => {
      ledge.place(origin);
      ledge.wait -= dt;
      const { top } = ledge.rect;
      const near = top > -100 && top < this.height + 200;
      if (themeChanged) ledge.dirty = true;
      // Slow growth needs no 60 fps; the ploughed menu does.
      const due =
        ledge.wait <= 0 || (ledge.isNav && this.truckX !== null) || this.still;
      if (near && due && (ledge.dirty || !this.still)) {
        ledge.draw(dark, this.ratio);
        ledge.wait = 0.12;
      }
    });
    if (this.still) return;

    const ctx = this.sky.getContext("2d");
    ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    // See-through, so text stays readable behind a passing flake.
    ctx.fillStyle = `rgba(255, 255, 255, ${dark ? 0.7 : 0.8})`;
    const dot = ({ x, y, size }) => {
      ctx.moveTo(x + size, y);
      ctx.arc(x, y, size, 0, 6.284);
    };
    ctx.beginPath();
    this.flakes.forEach(dot);
    this.spray = this.spray.filter((bit) => {
      bit.vy += 420 * dt;
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      return bit.y < bit.floor;
    });
    this.spray.forEach(dot);
    if (!dark) {
      // Same trick as for the settled snow: outline and a little shadow.
      ctx.shadowColor = "rgba(60, 85, 115, 0.45)";
      ctx.shadowBlur = 2 * this.ratio;
      ctx.shadowOffsetY = this.ratio;
      ctx.strokeStyle = "rgba(105, 132, 163, 0.75)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.shadowColor = "transparent";
    }
    ctx.fill();
  }
}
