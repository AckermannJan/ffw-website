<template>
  <div class="snow" aria-hidden="true">
    <div ref="page" class="snow__layer" />
    <div ref="nav" class="snow__layer snow__layer--nav" />
    <div class="snow__layer snow__layer--nav">
      <div ref="track" class="snow__track">
        <!-- Fire engine with a snow plough and a Christmas tree on the roof -->
        <svg ref="truck" class="snow__truck" viewBox="0 0 78 36">
          <path d="M18 9 24 1l6 8h-3l5 5H16l5-5z" fill="#2f6b47" />
          <circle cx="22" cy="10.5" r="1.2" fill="#f4c95d" />
          <circle cx="27" cy="12" r="1.2" fill="#f4c95d" />
          <circle cx="24.5" cy="6" r="1.1" fill="#e8706a" />
          <circle cx="24" cy="1.6" r="1.5" fill="#f4c95d" />
          <path d="M3 14h41v16H3z M45 10h14q3 0 4 3l3 8v9H45z" fill="#c8332c" />
          <path d="M49 13h8.5q1.5 0 2 1.500l2 6H49z" fill="#cfe4f3" />
          <path d="M3 24h63v2.5H3z" fill="#fff" />
          <path d="M7 17h9v5H7zm11 0h9v5h-9zm11 0h9v5h-9z" fill="#9d2520" />
          <path d="M3 14h41" stroke="#e9e2df" stroke-width="1.6" />
          <rect
            class="snow__beacon"
            x="50"
            y="7"
            width="7"
            height="3"
            rx="1"
            fill="#3f8cff"
          />
          <circle cx="65" cy="27.5" r="1.4" fill="#ffe9a8" />
          <g fill="#231f1f">
            <circle cx="14" cy="31" r="5" />
            <circle cx="54" cy="31" r="5" />
          </g>
          <g fill="#b9b2b0">
            <circle cx="14" cy="31" r="2" />
            <circle cx="54" cy="31" r="2" />
          </g>
          <path d="M66 29h5" stroke="#6d6664" stroke-width="2" />
          <path d="M70 21q-1 9 7 14.5h-7z" fill="#f2a93b" />
        </svg>
      </div>
    </div>
    <canvas ref="sky" class="snow__sky" />
  </div>
</template>

<script>
import { SnowEngine } from "./snowEngine";

export default {
  name: "ChristmasSnow",
  mounted() {
    const { sky, page, nav, track, truck } = this.$refs;
    // Reduced motion: snow lies on the boxes, nothing falls or drives.
    const still = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    this.engine = new SnowEngine({ sky, page, nav, track, truck, still });
    this.engine.start();
  },
  beforeUnmount() {
    this.engine.stop();
  },
};
</script>

<style scoped lang="scss">
.snow {
  pointer-events: none;

  // Zero-size layers at the top of the page. Snow on the content stays below
  // the open menu (.nav has z-index 10), snow on the menu bar above it.
  &__layer {
    position: absolute;
    top: 0;
    left: 0;
    width: 0;
    height: 0;
    z-index: 5;

    &--nav {
      z-index: 11;
    }
  }

  &__sky {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 12;
  }

  // Clips the fire engine left and right of the menu bar.
  &__track {
    position: absolute;
    top: -36px;
    height: 37px;
    overflow: hidden;
    visibility: hidden;
  }

  &__truck {
    position: absolute;
    left: 0;
    bottom: 0;
    width: 78px;
    height: 36px;
  }

  &__beacon {
    animation: beacon 1.4s ease-in-out infinite;
  }
}

@keyframes beacon {
  50% {
    opacity: 0.25;
  }
}
</style>
