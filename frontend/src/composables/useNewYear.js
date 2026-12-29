import { computed, ref } from "vue";
import { useRoute } from "vue-router";

const STORAGE_KEY = "ffw-fireworks";

// The New Year theme ends by itself after the last day (local time, included),
// without a new deploy. For another New Year only these dates change.
const FIRST_DAY = new Date(2026, 11, 27);
const LAST_DAY = new Date(2027, 0, 3);
export const MIDNIGHT = new Date(2027, 0, 1);

function isSeason(now = new Date()) {
  const end = new Date(LAST_DAY);
  end.setDate(end.getDate() + 1);
  return now >= FIRST_DAY && now < end;
}

function readEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch (e) {
    return true;
  }
}

const inSeason = isSeason();
// Reduced motion: no fireworks at all, so no button for them either.
const canAnimate = !window.matchMedia?.("(prefers-reduced-motion: reduce)")
  .matches;
const enabled = ref(readEnabled());

export function useNewYear() {
  const route = useRoute();
  // Never on the page of a single alarm: accidents and fireworks do not go
  // together.
  const canToggleFireworks = computed(
    () =>
      inSeason &&
      canAnimate &&
      !route.path.startsWith("/einsatzabteilung/einsatze/"),
  );
  const hasFireworks = computed(
    () => canToggleFireworks.value && enabled.value,
  );

  function toggleFireworks() {
    enabled.value = !enabled.value;
    try {
      if (enabled.value) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, "off");
    } catch (e) {
      // Not persisted; the choice still applies for this visit.
    }
  }

  return { canToggleFireworks, hasFireworks, toggleFireworks };
}
