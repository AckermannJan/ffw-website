import { computed, ref } from "vue";
import { useRoute } from "vue-router";

const STORAGE_KEY = "ffw-christmas";

// First and last day of the Christmas theme (local time, both included).
// After that the site looks as usual without a new deploy; for another
// Christmas only these dates change.
const FIRST_DAY = new Date(2026, 11, 1);
const LAST_DAY = new Date(2027, 0, 6);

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
// Shared: the header button switches snow and lights together.
const enabled = ref(readEnabled());

export function useChristmas() {
  const route = useRoute();
  // Never on the page of a single alarm: accidents and cheerful lights do
  // not go together.
  const isAvailable = computed(
    () => inSeason && !route.path.startsWith("/einsatzabteilung/einsatze/"),
  );
  const isChristmas = computed(() => isAvailable.value && enabled.value);

  function toggleChristmas() {
    enabled.value = !enabled.value;
    try {
      if (enabled.value) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, "off");
    } catch (e) {
      // Not persisted; the choice still applies for this visit.
    }
  }

  return { isAvailable, isChristmas, toggleChristmas };
}
