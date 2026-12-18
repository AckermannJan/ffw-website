<template>
  <section class="hero">
    <div :class="['ffw-wrap', 'hero__grid', { 'hero__grid--text': !hero }]">
      <div>
        <h1 class="hero__title">
          Unsere Freizeit für Ihre Sicherheit –
          <span class="hero__accent">seit {{ yearsInExistence }} Jahren</span>
        </h1>
        <p class="hero__lead">
          Wir freuen uns, dass Sie den Weg auf unsere Webseite gefunden haben.
          Schauen Sie sich um und entdecken Sie die Vielfalt der Feuerwehr
          Traisa.
        </p>
        <div class="hero__actions">
          <router-link to="/seite/verein" class="ffw-btn">
            Passives Mitglied werden
            <v-icon size="18">mdi-arrow-right</v-icon>
          </router-link>
          <router-link to="/kindergruppen" class="ffw-btn ffw-btn--outline">
            Mitmachen im Nachwuchs
          </router-link>
        </div>
      </div>
      <!-- Start-Bild of the private WordPress page "startseite" -->
      <router-link
        v-if="hero"
        to="/technik/feuerwehrhaus"
        class="ffw-img hero__img"
        title="3D-Rundgang durch das Feuerwehrhaus"
      >
        <img :src="hero.image" :alt="hero.imageAlt" />
      </router-link>
    </div>
  </section>

  <section class="ffw-wrap facts-wrap" aria-label="Zahlen">
    <ul class="facts">
      <li class="fact">
        <router-link to="/seite/verein" class="fact__link">
          <span class="fact__value">{{ yearsInExistence }} Jahre</span>
          <span class="fact__label">ehrenamtlich im Einsatz für Traisa</span>
        </router-link>
      </li>
      <li v-if="alarmCountThisYear !== undefined" class="fact">
        <router-link to="/einsatzabteilung/einsatze" class="fact__link">
          <span class="fact__value">{{ alarmCountThisYear }} Einsätze</span>
          <span class="fact__label">bisher im Jahr {{ currentYear }}</span>
        </router-link>
      </li>
      <li class="fact">
        <router-link to="/technik/feuerwehrhaus" class="fact__link">
          <span class="fact__value">3D-Rundgang</span>
          <span class="fact__label">Unser Feuerwehrhaus virtuell erkunden</span>
        </router-link>
      </li>
    </ul>
  </section>
</template>

<script>
import { mapState } from "pinia";
import { useSideBarStore } from "@/store/modules/sideBar";
import { FOUNDED_YEAR } from "@/utils/constants";

export default {
  name: "HomeHero",
  data: () => ({
    currentYear: new Date().getFullYear(),
  }),
  computed: {
    ...mapState(useSideBarStore, ["alarmCountThisYear", "hero"]),
    yearsInExistence() {
      return this.currentYear - FOUNDED_YEAR;
    },
  },
};
</script>

<style scoped lang="scss">
.hero {
  background: var(--ffw-surface);
  padding: 16px 0 56px;

  &__grid {
    display: grid;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
    gap: 40px;
    align-items: center;

    @media (max-width: 960px) {
      grid-template-columns: minmax(0, 1fr);
    }

    &--text {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  &__title {
    margin: 0;
    font-size: 2.875rem;
    font-weight: 800;
    font-style: italic;
    line-height: 1.1;
    letter-spacing: -0.015em;

    @media (max-width: 1120px) {
      font-size: 2.375rem;
    }
    @media (max-width: 640px) {
      font-size: 1.9375rem;
    }
  }

  // Always on its own line under the claim.
  &__accent {
    display: block;
    color: var(--ffw-red-text);
  }

  &__lead {
    margin: 20px 0 0;
    max-width: 52ch;
    font-size: 1.125rem;
    color: var(--ffw-muted);
  }

  // Both buttons share the row; when they wrap, each fills the full width
  // instead of leaving two ragged buttons of different length.
  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 28px;

    > a {
      flex: 1 1 auto;
      justify-content: center;

      // Narrow desktop column: tighter buttons so they stay side by side.
      @media (min-width: 961px) and (max-width: 1240px) {
        padding: 0 16px;
        font-size: 0.9375rem;
      }
    }
  }

  // Links to the Feuerwehrhaus page (3D-Rundgang).
  &__img {
    display: block;
    aspect-ratio: 16 / 10;
    border-radius: var(--ffw-radius);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);

    img {
      transition: transform 0.3s ease;
    }

    &:hover img {
      transform: scale(1.02);
    }

    &:focus-visible {
      outline: 2px solid var(--ffw-red);
      outline-offset: 4px;
    }
  }
}

.facts-wrap {
  position: relative;
  margin-top: -28px;
}

.facts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
  background: var(--ffw-panel);
  border-radius: var(--ffw-radius);
  overflow: hidden; // clips the hover tint to the rounded corners

  @media (max-width: 640px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.fact {
  & + & {
    border-left: 2px dotted var(--ffw-red);

    @media (max-width: 640px) {
      border-left: 0;
      border-top: 2px dotted var(--ffw-red);
    }
  }

  &__value {
    display: block;
    font-size: 2.125rem;
    font-weight: 800;
    line-height: 1.1;
    color: var(--ffw-red-text);
  }

  &__label {
    display: block;
    font-size: 0.9375rem;
    color: var(--ffw-muted);
  }

  // Each tile is a link as a whole.
  &__link {
    display: block;
    height: 100%;
    padding: 22px 28px;
    color: inherit;
    text-decoration: none;
    transition: background-color 0.15s;

    &:focus-visible {
      outline: 2px solid var(--ffw-red);
      outline-offset: -4px;
    }
  }

  // A light red tint that works on the light and the dark panel.
  &__link:hover {
    background: color-mix(in srgb, var(--ffw-red) 8%, transparent);
  }
}
</style>
