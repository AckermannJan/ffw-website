<template>
  <div class="fireworks" aria-hidden="true">
    <!-- Fuse along the top of the menu bar, with a rocket at its end -->
    <div class="fireworks__layer">
      <div ref="fuse" class="fireworks__fuse">
        <div ref="cord" class="fireworks__cord" />
        <svg ref="rocket" class="fireworks__rocket" viewBox="0 0 14 26">
          <path d="M7 12v14" stroke="#a87b3f" stroke-width="1.6" />
          <path d="M3 7h8v11H3z" fill="#c8332c" />
          <path d="M3 10h8v2.500H3z" fill="#f4c95d" />
          <path d="M7 0l5 7.500H2z" fill="#f4c95d" />
        </svg>
      </div>
    </div>
    <canvas ref="sky" class="fireworks__sky" />
  </div>
</template>

<script>
import { FireworksEngine } from "./fireworksEngine";
import { MIDNIGHT } from "@/composables/useNewYear";

export default {
  name: "NewYearFireworks",
  mounted() {
    const { sky, fuse, cord, rocket } = this.$refs;
    this.engine = new FireworksEngine({
      sky,
      fuse,
      cord,
      rocket,
      midnight: MIDNIGHT.getTime(),
    });
    this.engine.start();
  },
  beforeUnmount() {
    this.engine.stop();
  },
};
</script>

<style scoped lang="scss">
.fireworks {
  pointer-events: none;

  // Zero-size layer at the top of the page, so the fuse scrolls with the menu
  // (.nav has z-index 10).
  &__layer {
    position: absolute;
    top: 0;
    left: 0;
    width: 0;
    height: 0;
    z-index: 11;
  }

  &__sky {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 12;
  }

  &__fuse {
    position: absolute;
    height: 0;
    opacity: 0;
    transition: opacity 0.6s;
  }

  &__cord {
    position: absolute;
    left: 10px;
    right: 17px;
    bottom: -1px;
    height: 6px;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='6'%3E%3Cpath d='M0 3q7-4 14 0t14 0' fill='none' stroke='%23b88a45' stroke-width='2'/%3E%3C/svg%3E")
      repeat-x;
  }

  &__rocket {
    position: absolute;
    right: 10px;
    bottom: 0;
    width: 14px;
    height: 26px;
  }
}
</style>
