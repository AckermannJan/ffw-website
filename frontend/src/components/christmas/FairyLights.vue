<template>
  <div class="lights" aria-hidden="true">
    <svg class="lights__layer" :width="width" height="30">
      <path :d="cable" class="lights__cable" />
      <rect
        v-for="(bulb, index) in bulbs"
        :key="index"
        :x="bulb.x - 1.5"
        :y="bulb.y - 1"
        width="3"
        height="3.5"
        class="lights__socket"
      />
    </svg>
    <!-- Bulbs that glow together share one layer: the browser can fade five
         layers on the GPU, but not 36 single bulbs inside an SVG. -->
    <svg
      v-for="group in groups"
      :key="group"
      class="lights__layer lights__layer--glow"
      :width="width"
      height="30"
      :style="{ animationDelay: `${-group * 1.7}s` }"
    >
      <g
        v-for="bulb in bulbs.filter((_, i) => i % groups.length === group)"
        :key="bulb.x"
        :fill="bulb.color"
      >
        <circle :cx="bulb.x" :cy="bulb.y + 6" r="9" opacity="0.2" />
        <ellipse :cx="bulb.x" :cy="bulb.y + 6" rx="3" ry="4.2" />
      </g>
    </svg>
  </div>
</template>

<script>
const COLORS = ["#f4bf4f", "#e0564f", "#f4bf4f", "#4f9d6b"];
const SWAG = 130; // px between two hooks
const SAG = 11;
const PER_SWAG = 4;

// Fairy lights under the menu bar; hangs in the bar itself (Header.vue).
export default {
  name: "FairyLights",
  data: () => ({ width: 0, groups: [0, 1, 2, 3, 4] }),
  computed: {
    swags() {
      return Math.max(2, Math.round(this.width / SWAG));
    },
    cable() {
      const step = this.width / this.swags;
      let path = "M0 0";
      for (let i = 0; i < this.swags; i++) {
        path += `Q${(i + 0.5) * step} ${SAG * 2} ${(i + 1) * step} 0`;
      }
      return path;
    },
    bulbs() {
      const step = this.width / this.swags;
      return Array.from({ length: this.swags * PER_SWAG }, (_, i) => {
        const t = ((i % PER_SWAG) + 0.5) / PER_SWAG;
        return {
          x: (Math.floor(i / PER_SWAG) + t) * step,
          y: 4 * SAG * t * (1 - t),
          color: COLORS[i % COLORS.length],
        };
      });
    },
  },
  mounted() {
    this.observer = new ResizeObserver(([entry]) => {
      this.width = Math.round(entry.contentRect.width);
    });
    this.observer.observe(this.$el.parentElement);
  },
  beforeUnmount() {
    this.observer.disconnect();
  },
};
</script>

<style scoped lang="scss">
.lights {
  position: absolute;
  top: 100%;
  left: 0;
  pointer-events: none;

  &__layer {
    position: absolute;
    top: 0;
    left: 0;
    overflow: visible;

    // Slow and soft: the lights glow, they do not flash.
    &--glow {
      animation: glow 4s ease-in-out infinite;
      will-change: opacity;
    }
  }

  &__cable {
    fill: none;
    stroke: #3d5a49;
    stroke-width: 1.5;
  }

  &__socket {
    fill: #3d5a49;
  }

  @media (prefers-reduced-motion: reduce) {
    &__layer--glow {
      animation: none;
    }
  }
}

@keyframes glow {
  50% {
    opacity: 0.5;
  }
}
</style>
