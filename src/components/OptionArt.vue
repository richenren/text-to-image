<script setup lang="ts">
import { computed } from "vue";
import { faceGeometry, bodyGeometry } from "../renderers/geometry";
import { creatureArt } from "../renderers/creatureArt";
import { illustration } from "../renderers/optionIllustration";
import { emptyDraft } from "../core/types";
const props = defineProps<{
  field: string;
  id: string;
  label: string;
  preview?: string;
}>();
const faceFields = [
  "faceShape",
  "eyeShape",
  "browShape",
  "noseShape",
  "mouthShape",
  "earShape",
  "hair",
];
const svg = computed(() => {
  const d = emptyDraft();
  d.selections[props.field] = props.id;
  return faceFields.includes(props.field)
    ? faceGeometry(d, false, false)
    : props.field === "build"
      ? bodyGeometry(d, false)
      : "";
});
const viewBox = computed(
  () =>
    (
      ({
        eyeShape: "60 98 180 49",
        browShape: "60 85 180 45",
        noseShape: "113 119 74 60",
        mouthShape: "110 170 80 42",
        earShape: "65 100 170 70",
      }) as Record<string, string>
    )[props.field] || "0 0 300 300",
);
const illustrated = computed(
  () =>
    illustration(props.field, props.id) || creatureArt(props.field, props.id),
);
const animal = computed(
  () =>
    [
      "dragon",
      "beast",
      "insect",
      "humanoid",
      "plant",
      "undead",
      "elemental",
      "amorphous",
    ].includes(props.id) && props.field === "species",
);
const palette = computed(
  () =>
    ["#739b89", "#b1875f", "#8f9ab9", "#aa847d", "#8a9872"][
      [...props.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 5
    ],
);
</script>
<template>
  <div class="option-art">
    <img
      v-if="preview && /^data:image\/(png|jpeg|webp);base64,/.test(preview)"
      :src="preview"
      :alt="label"
      loading="lazy"
    />
    <svg
      v-else-if="illustrated"
      viewBox="0 0 120 80"
      aria-hidden="true"
      v-html="illustrated"
    />
    <svg v-else-if="svg" :viewBox="viewBox" aria-hidden="true" v-html="svg" />
    <svg
      v-else-if="
        animal ||
        ['wingShape', 'surface', 'weapon', 'horn', 'tail'].includes(field)
      "
      viewBox="0 0 120 80"
      aria-hidden="true"
      :style="{ color: palette }"
    >
      <g
        fill="currentColor"
        stroke="#4f625d"
        stroke-width="1.4"
        stroke-linejoin="round"
      >
        <template v-if="animal">
          <path
            v-if="id === 'dragon'"
            d="M25 59L45 47 47 30 21 8 57 24 62 39 80 27 96 35 86 43 76 43 79 58 104 54 93 64 61 64 47 58 37 70 28 70Z"
          />
          <path
            v-else-if="id === 'beast'"
            d="M20 46L35 29 47 33 55 40 84 37 102 29 95 43 86 47 85 68 76 68 71 54 48 54 36 68 29 68 29 49 14 51Z"
          />
          <g v-else-if="id === 'insect'">
            <ellipse cx="60" cy="42" rx="14" ry="23" />
            <circle cx="60" cy="19" r="10" />
            <path
              d="M47 30L23 16 13 23 36 43 16 61 27 66 48 51M73 30L97 16 107 23 84 43 104 61 93 66 72 51"
            />
          </g>
          <g v-else-if="id === 'plant'">
            <path
              d="M56 15L66 26 63 36 81 24 96 28 76 44 69 55 79 72 62 67 52 72 51 56 37 46 17 34 26 26 43 37 47 24Z"
            />
            <path d="M60 7Q83 0 79 16Q62 20 60 7Z" fill="#a2b68d" />
          </g>
          <path
            v-else-if="id === 'amorphous'"
            d="M19 60Q3 42 25 30Q34 12 49 23Q63 7 76 23Q111 19 101 46Q124 65 86 69L39 70Z"
          />
          <g v-else>
            <circle cx="60" cy="15" r="11" />
            <path
              d="M40 27L80 27 96 51 83 55 76 42 75 56 84 73 66 73 60 59 54 73 36 73 45 56 44 42 37 55 24 51Z"
            />
            <path
              v-if="id === 'elemental'"
              fill="#c8dbd0"
              d="M60 32L69 44 60 55 51 44Z"
            />
            <path
              v-if="id === 'undead'"
              fill="#eff0e2"
              d="M47 11Q60 1 73 11L69 23 63 26 57 26 51 23Z"
            />
            <g fill="#283b36" stroke="none">
              <circle cx="56" cy="15" r="2" />
              <circle cx="64" cy="15" r="2" />
            </g>
          </g>
        </template>
        <template v-else-if="field === 'wingShape'">
          <path
            v-if="id === 'bat'"
            d="M60 55Q30 55 9 22L16 8 42 19 60 43 78 19 104 8 111 22Q90 55 60 55Z"
          />
          <path
            v-else-if="id === 'feather'"
            d="M60 60Q18 55 12 10L29 22 32 12 42 31 46 23 60 48 74 23 78 31 88 12 91 22 108 10Q102 55 60 60Z"
          />
          <path
            v-else-if="id !== 'none'"
            d="M60 58Q8 42 15 16Q36 5 60 38Q84 5 105 16Q112 42 60 58Z"
            opacity=".6"
          />
          <path v-else d="M35 22L85 62M85 22L35 62" stroke-width="4" />
        </template>
        <template v-else-if="field === 'surface'">
          <rect x="19" y="10" width="82" height="60" rx="9" />
          <g fill="none" stroke="#e0e5d8" stroke-width="2">
            <path
              v-if="id === 'scale'"
              d="M20 23Q30 39 40 23Q50 39 60 23Q70 39 80 23Q90 39 100 23M20 43Q30 59 40 43Q50 59 60 43Q70 59 80 43Q90 59 100 43"
            />
            <path
              v-else-if="id === 'fur' || id === 'bark'"
              d="M28 13Q20 34 33 68M45 13Q33 34 48 68M63 13Q45 34 66 68M80 13Q68 34 84 68M95 13Q83 34 96 68"
            />
            <path
              v-else
              d="M20 29L46 20 70 42 100 25M20 55L44 46 70 62 99 52M46 20L44 46M70 42L70 62"
            />
          </g>
        </template>
        <template v-else-if="field === 'hair'">
          <ellipse cx="60" cy="37" rx="21" ry="26" fill="#dcb99c" />
          <path
            v-if="id !== 'bald'"
            :d="
              id === 'long' || id === 'wave' || id === 'braid'
                ? 'M35 32Q25 1 60 4Q95 3 86 32L91 73 74 73 76 28Q60 17 44 28L44 73 29 73Z'
                : 'M35 32Q25 2 60 4Q95 3 86 32L78 24 65 16 43 27Z'
            "
            fill="currentColor"
          />
          <circle
            v-if="id === 'bun' || id === 'ponytail'"
            cx="77"
            cy="9"
            r="10"
          />
        </template>
        <template v-else-if="field === 'outfit'">
          <path
            :d="
              id === 'robe'
                ? 'M46 12L74 12 94 30 82 42 75 32 93 70H27L45 32 38 42 26 30Z'
                : 'M45 12L75 12 99 25 87 42 78 34 78 69 42 69 42 34 33 42 21 25Z'
            "
          />
          <path d="M46 12L60 30 74 12M60 30V69" fill="none" stroke="#d9dfd1" />
        </template>
        <template v-else-if="field === 'weapon'">
          <path
            v-if="id === 'sword'"
            d="M27 62L86 8 100 6 97 20 39 70 33 65 24 75 17 68 26 60Z"
          />
          <path
            v-else-if="id === 'bow'"
            d="M25 15Q103 40 25 65L63 40Z"
            fill="none"
            stroke-width="4"
          />
          <circle v-else-if="id === 'shield'" cx="60" cy="40" r="29" />
          <path v-else d="M43 66L75 13" stroke-width="7" />
        </template>
        <template v-else-if="field === 'style'">
          <rect x="12" y="12" width="96" height="56" rx="5" fill="#e8eee4" />
          <circle cx="82" cy="27" r="10" fill="#d6b782" />
          <path
            d="M12 65L47 23 66 48 81 32 108 65Z"
            :stroke-dasharray="id === 'pixel' ? '3 2' : undefined"
          />
          <path d="M20 65L43 47 55 65" fill="#8ba697" />
        </template>
        <template v-else-if="field === 'horn'">
          <path
            v-if="id !== 'none'"
            d="M42 66Q17 43 24 9Q33 29 55 45L59 66ZM78 66Q103 43 96 9Q87 29 65 45L61 66Z"
          />
          <path v-else d="M35 22L85 62M85 22L35 62" stroke-width="4" />
        </template>
        <template v-else-if="field === 'tail'">
          <path
            v-if="id !== 'none'"
            d="M31 61Q95 62 83 20Q91 39 66 33Q45 26 31 61Z"
          />
          <path v-else d="M35 22L85 62M85 22L35 62" stroke-width="4" />
        </template>
        <template v-else>
          <rect
            x="27"
            y="16"
            width="66"
            height="48"
            rx="11"
            fill="none"
            stroke="currentColor"
            stroke-dasharray="4 3"
          />
          <path d="M38 48L52 35 62 44 76 25 84 48Z" opacity=".5" />
        </template>
      </g>
    </svg>
    <span v-else class="muted">暂无参考图</span>
  </div>
</template>
