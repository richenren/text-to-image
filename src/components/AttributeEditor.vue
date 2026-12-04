<script setup lang="ts">
import { computed, ref } from "vue";
import { useWorkspace } from "../stores/workspace";
import { sliderWord } from "../core/engine";
import { newId, type Attribute, type Value } from "../core/types";
import OptionArt from "./OptionArt.vue";
const props = defineProps<{ attribute: Attribute }>();
const s = useWorkspace(),
  a = computed(() => props.attribute),
  v = computed(() => s.draft.selections[a.value.id]),
  own = computed(() => s.draft.custom[a.value.id]),
  showCustom = ref(false);
const visual = computed(
  () =>
    a.value.presentation === "visual" ||
    a.value.options?.some((o) => !!o.preview),
);
const selected = (id: string) =>
  Array.isArray(v.value) ? v.value.includes(id) : v.value === id;
function choose(id: string) {
  if (a.value.type === "multi") {
    const cur = Array.isArray(v.value) ? v.value : [];
    s.set(
      a.value.id,
      cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
    );
  } else s.set(a.value.id, selected(id) ? null : id);
}
function set(raw: Value, track = true) {
  s.set(a.value.id, raw, track);
}
function reuse() {
  const p = own.value;
  if (!p || (!p.zh && !p.en)) return;
  const id = "user_" + newId();
  s.replaceLibrary(
    [
      ...s.attributes,
      {
        id,
        domainId: s.domainId,
        sectionId: a.value.sectionId,
        type: "single",
        label: {
          zh: a.value.label.zh + " · 收藏",
          en: a.value.label.en + " · Saved",
        },
        order: 20000,
        options: [
          {
            id: "option_" + newId(),
            label: { zh: p.zh || p.en, en: p.en || p.zh },
            prompt: { ...p },
          },
        ],
      },
    ],
    s.sections,
  );
  showCustom.value = false;
}
let sliding = false;
function slide(e: Event) {
  if (!sliding) {
    s.record();
    sliding = true;
  }
  set(Number((e.target as HTMLInputElement).value), false);
}
function custom(lang: "zh" | "en", e: Event) {
  s.setCustom(a.value.id, {
    zh: own.value?.zh || "",
    en: own.value?.en || "",
    [lang]: (e.target as HTMLInputElement).value,
  });
}
</script>
<template>
  <section class="attribute" :data-attribute="a.id">
    <div class="attr-heading">
      <div>
        <h3>
          {{ a.label.zh }} <span v-if="a.adultOnly" class="tiny">成年</span>
        </h3>
        <span class="muted">{{ a.label.en }}</span>
      </div>
      <div class="attr-actions">
        <button
          class="icon-btn"
          :class="{ locked: s.draft.lockedIds.includes(a.id) }"
          :aria-label="'锁定 ' + a.label.zh"
          :title="
            s.draft.lockedIds.includes(a.id) ? '解除随机锁定' : '随机时锁定'
          "
          @click="s.lock(a.id)"
        >
          {{ s.draft.lockedIds.includes(a.id) ? "🔒" : "♧" }}</button
        ><button
          class="icon-btn"
          :aria-label="'清空 ' + a.label.zh"
          title="清空"
          @click="set(null)"
        >
          ×
        </button>
      </div>
    </div>
    <div
      v-if="a.options?.length"
      class="option-grid"
      :class="{ compact: a.options.length > 6, 'text-options': !visual }"
    >
      <button
        v-for="o in a.options"
        :key="o.id"
        class="option"
        :class="{ chosen: selected(o.id) }"
        :aria-pressed="selected(o.id)"
        :aria-label="o.label.zh || o.label.en"
        @click="choose(o.id)"
      >
        <OptionArt
          v-if="visual"
          :field="a.id"
          :id="o.id"
          :label="o.label.zh"
          :preview="o.preview"
        /><span>{{ o.label.zh }}</span
        ><i v-if="selected(o.id)">✓</i>
      </button>
    </div>
    <div v-else-if="a.type === 'slider'" class="range-wrap">
      <input
        :aria-label="a.label.zh"
        type="range"
        :min="a.range?.min ?? 0"
        :max="a.range?.max ?? 100"
        :step="a.range?.step ?? 1"
        :value="v ?? 50"
        @input="slide"
        @change="sliding = false"
        @pointerup="sliding = false"
        @keyup="sliding = false"
      /><output>{{ v ?? "未设置" }}</output
      ><small>{{
        v === undefined
          ? "拖动以设置"
          : sliderWord(a, Number(v), "zh") || "自然 / 中性"
      }}</small>
    </div>
    <input
      v-else-if="a.type === 'number'"
      :aria-label="a.label.zh"
      type="number"
      :min="a.range?.min"
      :max="a.range?.max"
      :value="v ?? ''"
      placeholder="未设置"
      @change="
        (e) => {
          const n = (e.target as HTMLInputElement).value;
          set(
            n === ''
              ? null
              : Math.max(
                  a.range?.min ?? 0,
                  Math.min(a.range?.max ?? 100, Number(n)),
                ),
          );
        }
      "
    />
    <div v-else-if="a.type === 'color'" class="color-line">
      <button
        v-for="c in a.id === 'skinColor'
          ? ['#f5dfcd', '#e5b99d', '#cf9e7b', '#ac785a', '#855339', '#593b30']
          : a.id.toLowerCase().includes('hair')
            ? ['#1f2429', '#563a2b', '#986a44', '#d5ac68', '#aaaeb8', '#6e5584']
            : [
                '#162b36',
                '#556d69',
                '#c49e72',
                '#e5d9c6',
                '#7e506b',
                '#344f9c',
              ]"
        :key="c"
        :style="{ background: c }"
        :aria-label="'选择颜色 ' + c"
        :aria-pressed="v === c"
        :class="{ swatch: true, chosen: v === c }"
        @click="set(c)"
      ></button>
      <input
        :aria-label="a.label.zh"
        type="color"
        :value="String(v ?? '#829b8c')"
        @change="(e) => set((e.target as HTMLInputElement).value)"
      /><span>{{ v ?? "未设置" }}</span>
    </div>
    <div v-else class="custom-fields">
      <input
        :aria-label="a.label.zh + ' (中文)'"
        :value="own?.zh ?? ''"
        placeholder="输入中文描述…"
        @change="(e) => custom('zh', e)"
      /><input
        :aria-label="a.label.zh + ' (English)'"
        :value="own?.en ?? ''"
        placeholder="English description…"
        @change="(e) => custom('en', e)"
      />
    </div>
    <button
      v-if="a.type !== 'text' && a.customizable !== false"
      class="text-link"
      @click="showCustom = !showCustom"
    >
      {{ showCustom ? "− 收起自定义" : "+ 自定义描述"
      }}<span v-if="own"> · 已填写</span>
    </button>
    <div v-if="a.type !== 'text' && (showCustom || own)" class="custom-fields">
      <input
        :aria-label="a.label.zh + ' 自定义中文'"
        :value="own?.zh ?? ''"
        placeholder="中文描述"
        @change="(e) => custom('zh', e)"
      /><input
        :aria-label="a.label.zh + ' 自定义英文'"
        :value="own?.en ?? ''"
        placeholder="English description"
        @change="(e) => custom('en', e)"
      />
    </div>
    <button
      v-if="!a.adultOnly && (own?.zh || own?.en)"
      class="text-link"
      @click="reuse"
    >
      ＋ 收藏当前描述到属性库
    </button>
  </section>
</template>
