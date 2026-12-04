<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useWorkspace } from "../stores/workspace";
import {
  faceGeometry,
  bodyGeometry,
  svgDocument,
  pngBlob,
} from "../renderers/geometry";
import { download } from "../storage/db";
const props = defineProps<{ section?: string }>();
const store = useWorkspace(),
  view = ref("front"),
  error = ref(""),
  zoom = ref(1),
  controls = ref(true);
watch(
  () => props.section,
  (section) => {
    if (section === "body" || section === "outfit") view.value = "body";
    else if (
      [
        "face",
        "eyes",
        "brows",
        "nose",
        "mouth",
        "ears",
        "hair",
        "skin",
      ].includes(section ?? "")
    )
      view.value = "front";
  },
);
const box = computed(() => {
  const size = 300 / zoom.value;
  return `${(300 - size) / 2} ${(300 - size) / 2} ${size} ${size}`;
});
const svg = computed(() =>
  view.value === "body"
    ? bodyGeometry(store.draft, controls.value)
    : faceGeometry(store.draft, view.value === "side", controls.value),
);
let drag: {
  id: string;
  x: number;
  y: number;
  value: number;
  scale: number;
} | null = null;
function onDown(e: PointerEvent) {
  const el = e.target as SVGElement,
    id = el.dataset.handle;
  if (!id) return;
  const svg = e.currentTarget as SVGSVGElement;
  svg.setPointerCapture(e.pointerId);
  store.record();
  drag = {
    id,
    x: e.clientX,
    y: e.clientY,
    value: Number(
      store.draft.selections[id] ??
        store.domain.attributes
          .flatMap(
            (a) =>
              a.options?.filter((o) => o.id === store.draft.selections[a.id]) ??
              [],
          )
          .find((o) => o.parameterValues?.[id] !== undefined)
          ?.parameterValues?.[id] ??
        50,
    ),
    scale:
      300 /
      zoom.value /
      Math.min(
        svg.getBoundingClientRect().width,
        svg.getBoundingClientRect().height,
      ),
  };
  e.preventDefault();
}
function endDrag() {
  drag = null;
}
function onMove(e: PointerEvent) {
  if (!drag) return;
  const vertical = [
    "faceLength",
    "forehead",
    "heightScale",
    "torso",
    "armLength",
    "legLength",
    "earSize",
  ].includes(drag.id);
  const delta =
    (vertical ? e.clientY - drag.y : e.clientX - drag.x) *
    drag.scale *
    (drag.id === "heightScale" ? -2 : 2);
  store.set(
    drag.id,
    Math.max(0, Math.min(100, Math.round(drag.value + delta))),
    false,
  );
}
async function exportPng() {
  try {
    download(
      "reference-" + view.value + ".png",
      await pngBlob(
        svgDocument(
          view.value === "body"
            ? bodyGeometry(store.draft, false)
            : faceGeometry(store.draft, view.value === "side", false),
        ),
      ),
      "image/png",
    );
  } catch (e) {
    error.value = String(e);
  }
}
</script>
<template>
  <section class="reference">
    <div class="panel-heading">
      <div>
        <span class="eyebrow">SHAPE STUDY</span>
        <h3>形态参考</h3>
      </div>
      <button class="small" @click="exportPng">↓ PNG</button>
    </div>
    <div class="reference-stage">
      <svg
        :viewBox="box"
        role="img"
        aria-label="人物二维形态参考图"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="endDrag"
        @pointercancel="endDrag"
        v-html="svg"
      ></svg
      ><span class="stage-label">参数化示意 · 非 AI 成图</span>
    </div>
    <div class="view-tabs">
      <button
        v-for="[id, label] in [
          ['front', '正面'],
          ['side', '侧面'],
          ['body', '全身'],
        ]"
        :key="id"
        :class="{ selected: view === id }"
        @click="view = id"
      >
        {{ label }}
      </button>
    </div>
    <div class="preview-controls">
      <button
        class="small"
        :disabled="zoom <= 0.8"
        @click="zoom = Math.max(0.8, zoom - 0.2)"
      >
        −</button
      ><button class="small" @click="zoom = 1">
        {{ Math.round(zoom * 100) }}%</button
      ><button
        class="small"
        :disabled="zoom >= 1.6"
        @click="zoom = Math.min(1.6, zoom + 0.2)"
      >
        ＋</button
      ><button
        class="small"
        :aria-pressed="controls"
        @click="controls = !controls"
      >
        {{ controls ? "隐藏控制点" : "显示控制点" }}
      </button>
    </div>
    <p class="hint">
      拖动绿色控制点，或在属性区调节滑块。服装、姿态等非几何属性仅影响提示词。
    </p>
    <p v-if="error" class="error">{{ error }}</p>
  </section>
</template>
