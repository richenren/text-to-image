<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from "vue";
import { useWorkspace } from "./stores/workspace";
import {
  compile,
  visible,
  warnings,
  present,
  type PromptFormat,
} from "./core/engine";
import { emptyDraft, clone, type Lang } from "./core/types";
import { download, readImage } from "./storage/db";
import AttributeEditor from "./components/AttributeEditor.vue";
import Reference from "./components/Reference.vue";
import OptionArt from "./components/OptionArt.vue";
import Library from "./components/Library.vue";
import Projects from "./components/Projects.vue";
import { templates, styleTemplates, type Template } from "./core/presets";
const s = useWorkspace(),
  page = ref("workbench"),
  section = ref(""),
  search = ref(""),
  lang = ref<Lang>("zh"),
  message = ref(""),
  saveName = ref(""),
  saving = ref(false),
  mode = ref<"quick" | "pro">("quick"),
  format = ref<PromptFormat>("natural"),
  theme = ref<"light" | "dark">("light"),
  showTemplates = ref(false),
  showSelected = ref(false);
try {
  theme.value =
    localStorage.getItem("studio-theme") === "dark" ? "dark" : "light";
  mode.value = localStorage.getItem("studio-mode") === "pro" ? "pro" : "quick";
} catch {}
watch(
  theme,
  (t) => {
    document.documentElement.dataset.theme = t;
    try {
      localStorage.setItem("studio-theme", t);
    } catch {}
  },
  { immediate: true },
);
watch(mode, (m) => {
  try {
    localStorage.setItem("studio-mode", m);
  } catch {}
});
const allTemplates = computed(() => [
  ...(templates[s.domainId] ?? []),
  ...styleTemplates,
]);
const localTemplates = computed(() =>
  allTemplates.value.filter((t) => t.scope && members.value.includes(t.scope)),
);
const globalTemplates = computed(() =>
  allTemplates.value.filter((t) => !t.scope),
);
function useTemplate(t: Template) {
  if (t.scope) {
    s.applyLocal(t.values, t.scope);
    notify("已应用局部模板：" + t.label.zh);
  } else if (
    (!chosen.value.length &&
      !s.draft.resultImage &&
      !s.draft.negative.zh &&
      !s.draft.negative.en &&
      !Object.keys(s.draft.manualPrompt).length) ||
    confirm("应用整套模板将替换当前草稿，可撤销。继续？")
  ) {
    s.apply(t.values);
    showTemplates.value = false;
    notify("已应用模板：" + t.label.zh);
  }
}
async function uploadResult(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file)
    try {
      const src = await readImage(file);
      s.change((d) => {
        d.resultImage = src;
      });
      notify("成图已回填，保存方案即可归档");
    } catch (e) {
      notify(String(e));
    }
  input.value = "";
}

const labels: Record<string, string> = { character: "人物", monster: "怪物" };
const activeAttrs = computed(() =>
  s.domain.attributes.filter((a) => visible(a, s.draft, s.domain)),
);
const stageSets: Record<
  string,
  { id: string; label: { zh: string; en: string }; members: string[] }[]
> = {
  character: [
    {
      id: "identity",
      label: { zh: "01 主体与体型", en: "Subject" },
      members: ["identity", "body"],
    },
    {
      id: "face",
      label: { zh: "02 外貌与五官", en: "Appearance" },
      members: [
        "face",
        "eyes",
        "brows",
        "nose",
        "mouth",
        "ears",
        "hair",
        "skin",
      ],
    },
    {
      id: "outfit",
      label: { zh: "03 服饰与气质", en: "Clothing and pose" },
      members: ["outfit", "pose"],
    },
  ],
  monster: [
    {
      id: "species",
      label: { zh: "01 原型与体态", en: "Archetype" },
      members: ["species", "structure"],
    },
    {
      id: "head",
      label: { zh: "02 器官与构造", en: "Anatomy" },
      members: ["head", "limbs", "appendages"],
    },
    {
      id: "surface",
      label: { zh: "03 材质与气质", en: "Surface" },
      members: ["surface", "behavior"],
    },
  ],
};
const stageGroups = computed(() => [
  ...(stageSets[s.domainId] ?? []),
  {
    id: "visual",
    label: { zh: "04 美术风格", en: "Art direction" },
    members: ["visual"],
  },
  {
    id: "output",
    label: { zh: "05 构图与输出", en: "Composition" },
    members: ["output"],
  },
  ...s.domain.sections
    .filter(
      (g) =>
        !(stageSets[s.domainId] ?? []).some((x) => x.members.includes(g.id)) &&
        !["visual", "output"].includes(g.id),
    )
    .map((g) => ({ ...g, members: [g.id] })),
]);
const stageFor = (id: string) =>
  stageGroups.value.find((g) => g.members.includes(id));
const members = computed(() =>
  mode.value === "quick"
    ? (stageFor(section.value)?.members ?? [section.value])
    : [section.value],
);
const displaySections = computed(() =>
  mode.value === "pro"
    ? s.domain.sections
    : stageGroups.value.filter((g) =>
        activeAttrs.value.some(
          (a) =>
            g.members.includes(a.sectionId) &&
            (a.quick || a.id.startsWith("user_")),
        ),
      ),
);
const selectedSection = computed(() =>
  mode.value === "quick"
    ? (stageFor(section.value)?.id ?? section.value)
    : section.value,
);
const sectionTitle = computed(
  () =>
    displaySections.value.find((g) => g.id === selectedSection.value)?.label
      .zh || "属性",
);
watch(
  () => s.domain.sections,
  (ss) => {
    if (!ss.some((g) => g.id === section.value))
      section.value = ss[0]?.id ?? "";
  },
);
const filtered = computed(() =>
  activeAttrs.value
    .filter((a) =>
      search.value.trim()
        ? [
            a.label.zh,
            a.label.en,
            ...(a.keywords || []),
            ...(a.options || []).flatMap((o) => [o.label.zh, o.label.en]),
          ].some((x) =>
            x.toLowerCase().includes(search.value.trim().toLowerCase()),
          )
        : members.value.includes(a.sectionId) &&
          (mode.value === "pro" || a.quick || a.id.startsWith("user_")),
    )
    .sort((a, b) =>
      mode.value === "quick" && !search.value
        ? members.value.indexOf(a.sectionId) -
            members.value.indexOf(b.sectionId) || a.order - b.order
        : a.order - b.order,
    ),
);
const chosen = computed(() =>
  activeAttrs.value.filter(
    (a) =>
      present(s.draft.selections[a.id]) ||
      present(s.draft.custom[a.id]?.zh) ||
      present(s.draft.custom[a.id]?.en),
  ),
);
const automatic = computed(() =>
  compile(s.domain, s.draft, lang.value, format.value),
);
const output = computed(
  () => s.draft.manualPrompt[lang.value] ?? automatic.value.text,
);
const notes = computed(() => warnings(s.domain, s.draft));
const monsterArt = computed(() => {
  const a = s.domain.attributes.find((x) => x.id === "species");
  return a?.options?.find((o) => o.id === s.draft.selections.species);
});
watch(
  () => s.domainId,
  () => {
    section.value = s.domain.sections[0]?.id || "";
    search.value = "";
    message.value = "";
  },
  { immediate: true },
);
watch(
  () => s.domain.sections,
  (ss) => {
    if (!ss.some((x) => x.id === section.value))
      section.value = ss[0]?.id || "";
  },
);
function goSection(id: string) {
  section.value = id;
  search.value = "";
  document.querySelector(".editor")?.scrollTo({ top: 0 });
}
function jumpOutput() {
  document
    .getElementById("prompt-panel")
    ?.scrollIntoView({ block: "start", behavior: "smooth" });
}
function navigate(id: string) {
  if (id === "character" || id === "monster") {
    s.domainId = id;
    page.value = "workbench";
  } else page.value = id;
  message.value = "";
  showTemplates.value = false;
}
function sectionCount(id: string) {
  const m = mode.value === "quick" ? (stageFor(id)?.members ?? [id]) : [id];
  return chosen.value.filter((a) => m.includes(a.sectionId)).length;
}
function reset() {
  if (confirm("清空当前草稿？可通过撤销恢复。"))
    s.change((d) => Object.assign(d, emptyDraft()));
}
function notify(text: string) {
  message.value = text;
}
async function copy(text: string) {
  if (!text) {
    notify("暂无可复制的提示词");
    return;
  }
  try {
    if (navigator.clipboard && window.isSecureContext)
      await navigator.clipboard.writeText(text);
    else {
      const el = document.createElement("textarea");
      el.value = text;
      document.body.append(el);
      el.select();
      const result = document.execCommand("copy");
      el.remove();
      if (!result) throw Error("copy");
    }
    notify("已复制到剪贴板");
  } catch {
    notify("复制失败，可手动选中文本复制");
  }
}
function txt() {
  const p = (l: Lang) =>
    s.draft.manualPrompt[l] ?? compile(s.domain, s.draft, l, format.value).text;
  download(
    (s.draft.name || labels[s.domainId]) + "-prompt.txt",
    `中文提示词\n${p("zh")}\n\nEnglish prompt\n${p("en")}\n\n中文负面提示词\n${s.draft.negative.zh}\n\nNegative prompt\n${s.draft.negative.en}\n`,
    "text/plain;charset=utf-8",
  );
}
function json() {
  download(
    (s.draft.name || labels[s.domainId]) + "-design.json",
    JSON.stringify(
      {
        schemaVersion: 1,
        kind: "project",
        project: {
          id: "export",
          domainId: s.domainId,
          draft: clone(s.draft),
          updated: Date.now(),
        },
        attributes: s.attributes,
        sections: s.sections,
      },
      null,
      2,
    ),
  );
}
function save() {
  if (!saveName.value.trim()) return;
  s.save(saveName.value.trim().slice(0, 100));
  saving.value = false;
  notify("方案已保存，可在「我的方案」中查看");
}
function manual() {
  s.change((d) => {
    if (d.manualPrompt[lang.value] !== undefined)
      delete d.manualPrompt[lang.value];
    else d.manualPrompt[lang.value] = automatic.value.text;
  });
}
function clearManual() {
  s.change((d) => {
    delete d.manualPrompt[lang.value];
  });
}
function key(e: KeyboardEvent) {
  if (
    page.value !== "workbench" ||
    ["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName)
  )
    return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    e.shiftKey ? s.redo() : s.undo();
  }
}
onMounted(() => {
  s.init();
  window.addEventListener("keydown", key);
});
onUnmounted(() => window.removeEventListener("keydown", key));
</script>
<template>
  <header class="topbar">
    <div class="brand">
      <div class="brandmark">◈</div>
      <div>Prompt Studio <small>提示词工作室</small></div>
    </div>
    <nav aria-label="主导航">
      <button
        v-for="[id, label] in [
          ['character', '人物设计'],
          ['monster', '怪物设计'],
          ['library', '属性库'],
          ['projects', '我的方案'],
        ]"
        :key="id"
        :class="{
          active: page === 'workbench' ? s.domainId === id : page === id,
        }"
        @click="navigate(id)"
      >
        {{ label }}
      </button>
    </nav>
    <div class="header-right">
      <span class="local-status"><i></i>{{ s.status }}</span
      ><button
        class="theme-toggle"
        :aria-label="theme === 'light' ? '切换深色主题' : '切换浅色主题'"
        @click="theme = theme === 'light' ? 'dark' : 'light'"
      >
        {{ theme === "light" ? "◐" : "☀" }}
      </button>
    </div>
  </header>
  <Library v-if="page === 'library'" /><Projects
    v-else-if="page === 'projects'"
    @open="page = 'workbench'"
  />
  <main v-else class="workbench">
    <aside class="sidebar">
      <div class="side-intro">
        <span class="eyebrow">WORKSPACE / 0.2</span>
        <h2>{{ labels[s.domainId] }}设计</h2>
        <p>从灵感到可复用的提示词。</p>
      </div>
      <label class="search-box"
        ><span>⌕</span
        ><input aria-label="搜索属性" placeholder="搜索属性…" v-model="search"
      /></label>
      <div class="mode-switch">
        <button :class="{ selected: mode === 'quick' }" @click="mode = 'quick'">
          快速创作</button
        ><button :class="{ selected: mode === 'pro' }" @click="mode = 'pro'">
          专业创作
        </button>
      </div>
      <span class="eyebrow side-label">属性分类</span>
      <button
        v-for="g in displaySections"
        :key="g.id"
        class="section-nav"
        :class="{ active: selectedSection === g.id && !search }"
        @click="goSection(g.id)"
      >
        <span>{{ g.label.zh }}</span
        ><small>{{ sectionCount(g.id) || "·" }}</small>
      </button>
      <div class="side-foot">
        <div class="progress-label">
          <span>已配置属性</span
          ><b
            >{{ chosen.length
            }}<template v-if="mode === 'pro'">
              / {{ activeAttrs.length }}</template
            ></b
          >
        </div>
        <div v-if="mode === 'pro'" class="progress-track">
          <div
            :style="{
              width:
                (chosen.length / Math.max(1, activeAttrs.length)) * 100 + '%',
            }"
          ></div>
        </div>
        <button
          class="section-nav selection-link"
          @click="showSelected = !showSelected"
        >
          已选属性总览 <small>{{ showSelected ? "−" : "+" }}</small>
        </button>
        <div v-if="showSelected" class="selected-list">
          <button
            v-for="a in chosen"
            :key="a.id"
            @click="
              mode = 'pro';
              section = a.sectionId;
              search = a.label.zh;
            "
          >
            {{ a.label.zh }}
          </button>
        </div>
        <p>本地创作 · 无 AI API</p>
      </div>
    </aside>
    <section class="editor">
      <div class="editor-top">
        <div class="editor-header">
          <div>
            <span class="eyebrow">{{ s.domainId.toUpperCase() }} / DESIGN</span>
            <h1>
              {{ search ? "搜索结果" : sectionTitle }}
            </h1>
            <p>
              {{
                search
                  ? "搜索提示词属性或选项"
                  : "选择图卡、调整参数，或添加专属描述。"
              }}
            </p>
          </div>
          <div class="actions editor-actions">
            <button
              :disabled="!s.history[s.domainId]?.length"
              @click="s.undo()"
              title="撤销"
            >
              ↶ 撤销</button
            ><button
              :disabled="!s.future[s.domainId]?.length"
              @click="s.redo()"
              title="重做"
            >
              ↷</button
            ><button @click="reset" title="清空草稿">清空</button
            ><button class="primary" @click="showTemplates = !showTemplates">
              模板库</button
            ><button class="jump-output" @click="jumpOutput">
              查看提示词 ↓
            </button>
          </div>
        </div>
        <div class="toolbar">
          <label class="preset"
            ><span>预设</span
            ><select
              aria-label="预设"
              :value="''"
              @change="
                (e) => {
                  const el = e.target as HTMLSelectElement,
                    p = s.domain.presets.find((x) => x.id === el.value);
                  if (p) s.apply(p.values);
                  el.value = '';
                }
              "
            >
              <option value="">选择设计预设</option>
              <option v-for="p in s.domain.presets" :key="p.id" :value="p.id">
                {{ p.label.zh }}
              </option>
            </select></label
          >
          <div class="actions">
            <button @click="s.random(members)">⤨ 随机本组</button
            ><button @click="s.random()">随机全部</button>
          </div>
        </div>
      </div>
      <div
        v-if="!chosen.length && !showTemplates && !search"
        class="starter-banner"
      >
        <div>
          <b>从一套模板开始，或自由选择属性</b>
          <p>快速构建角色原型，再按需要微调。</p>
        </div>
        <button class="primary small" @click="showTemplates = true">
          浏览模板 →
        </button>
      </div>
      <div v-if="showTemplates" class="template-board">
        <div class="panel-heading">
          <div>
            <h3>从创作模板开始</h3>
            <p class="muted">选择一个角色，再按需要修改。整套模板可撤销。</p>
          </div>
          <button class="small" @click="showTemplates = false">关闭</button>
        </div>
        <div class="template-grid">
          <button
            v-for="(t, i) in globalTemplates"
            :key="t.id"
            class="template-card"
            @click="useTemplate(t)"
          >
            <OptionArt
              :field="s.domainId === 'character' ? 'outfit' : 'species'"
              :id="
                String(
                  t.values[s.domainId === 'character' ? 'outfit' : 'species'],
                )
              "
              :label="t.label.zh"
            />
            <b>{{ t.label.zh }}</b
            ><small>{{ t.description }}</small>
          </button>
        </div>
      </div>
      <div v-if="localTemplates.length && !search" class="local-templates">
        <span>局部模板 · 仅修改当前分类</span
        ><button
          v-for="t in localTemplates"
          :key="t.id"
          :title="t.description"
          @click="useTemplate(t)"
        >
          {{ t.label.zh }}
        </button>
      </div>
      <div v-if="notes.length" class="notice warning" role="status">
        <div v-for="n in notes" :key="n">{{ n }}</div>
      </div>
      <div v-if="!filtered.length" class="empty-state">
        <h3>暂无符合条件的属性</h3>
        <p>试试其他关键词，或先选择基础属性。</p>
      </div>
      <template v-for="(a, i) in filtered" :key="s.domainId + ':' + a.id">
        <div
          v-if="
            mode === 'quick' &&
            !search &&
            (i === 0 || filtered[i - 1]?.sectionId !== a.sectionId)
          "
          class="quick-group-title"
        >
          {{ s.domain.sections.find((g) => g.id === a.sectionId)?.label.zh }}
        </div>
        <AttributeEditor :attribute="a" />
      </template>
    </section>
    <aside class="output-sidebar">
      <Reference v-if="s.domainId === 'character'" :section="section" />
      <section v-else class="reference">
        <div class="panel-heading">
          <div>
            <span class="eyebrow">CREATURE STUDY</span>
            <h3>原型参考</h3>
          </div>
          <span class="tiny">独立图卡</span>
        </div>
        <div class="reference-stage monster-stage">
          <OptionArt
            v-if="monsterArt"
            field="species"
            :id="monsterArt.id"
            :label="monsterArt.label.zh"
            :preview="monsterArt.preview"
          />
          <div v-else class="monster-empty">
            <span>◇</span>
            <p>选择怪物原型</p>
          </div>
          <span class="stage-label"
            >{{ monsterArt?.label.zh || "原型" }} · 示意图，非实时拼装</span
          >
        </div>
        <p class="hint">
          其他结构、器官、材质将组合为提示词，不生成完整怪物图片。
        </p>
      </section>
      <section class="prompt-panel" id="prompt-panel">
        <div class="panel-heading">
          <div>
            <span class="eyebrow">PROMPT OUTPUT</span>
            <h3>提示词</h3>
          </div>
          <button class="primary small" @click="copy(output)">
            复制提示词
          </button>
        </div>
        <div class="view-tabs">
          <button :class="{ selected: lang === 'zh' }" @click="lang = 'zh'">
            中文</button
          ><button :class="{ selected: lang === 'en' }" @click="lang = 'en'">
            English
          </button>
        </div>
        <div class="format-tabs" aria-label="提示词格式">
          <button
            v-for="[id, label] in [
              ['natural', '自然语言'],
              ['keywords', '关键词'],
              ['structured', '结构化'],
            ]"
            :key="id"
            :disabled="s.draft.manualPrompt[lang] !== undefined"
            :class="{ selected: format === id }"
            @click="format = id as PromptFormat"
          >
            {{ label }}
          </button>
        </div>
        <div class="prompt-meta">
          <span>{{
            s.draft.manualPrompt[lang] === undefined ? "自动组合" : "手动覆盖"
          }}</span
          ><button class="text-link" @click="manual">
            {{
              s.draft.manualPrompt[lang] === undefined ? "手动编辑" : "恢复自动"
            }}
          </button>
        </div>
        <textarea
          aria-label="生成的提示词"
          class="prompt-text"
          :readonly="s.draft.manualPrompt[lang] === undefined"
          :value="output"
          placeholder="选择属性后，提示词将出现在这里…"
          @change="
            (e) =>
              s.change((d) => {
                d.manualPrompt[lang] = (e.target as HTMLTextAreaElement).value;
              })
          "
        ></textarea>
        <p v-if="s.draft.manualPrompt[lang] !== undefined" class="hint">
          属性仍可编辑；恢复自动后将使用当前属性。
        </p>
        <p v-if="automatic.missing.length" class="warning hint">
          部分描述缺少对应语言：{{ automatic.missing.join("、") }}
        </p>
        <div class="prompt-meta">
          <b>负面提示词</b
          ><button class="text-link" @click="copy(s.draft.negative[lang])">
            复制
          </button>
        </div>
        <textarea
          aria-label="负面提示词"
          class="negative-text"
          :value="s.draft.negative[lang]"
          placeholder="可选：不希望出现的内容…"
          @change="
            (e) =>
              s.change((d) => {
                d.negative[lang] = (e.target as HTMLTextAreaElement).value;
              })
          "
        ></textarea>
        <div class="export-row">
          <button @click="txt">↓ TXT</button
          ><button @click="json">↓ JSON</button
          ><button
            class="primary"
            @click="
              saveName = s.draft.name || labels[s.domainId] + '设计';
              saving = true;
            "
          >
            保存方案
          </button>
        </div>
        <form v-if="saving" class="save-form" @submit.prevent="save">
          <label
            >方案名称<input
              v-model="saveName"
              maxlength="100"
              required
              autofocus
          /></label>
          <div class="actions">
            <button class="primary" type="submit">保存</button
            ><button type="button" @click="saving = false">取消</button>
          </div>
        </form>
        <details class="result-panel" :open="!!s.draft.resultImage">
          <summary>外部成图回填 <span class="tiny">本地</span></summary>
          <p class="hint">在外部生图后导入结果，与提示词一起存档。</p>
          <img
            v-if="s.draft.resultImage"
            :src="s.draft.resultImage"
            alt="外部生成结果"
            class="result-image"
          />
          <div class="actions">
            <label class="button small"
              >↑ {{ s.draft.resultImage ? "替换" : "导入" }}成图<input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                @change="uploadResult" /></label
            ><button
              v-if="s.draft.resultImage"
              class="small"
              @click="
                s.change((d) => {
                  delete d.resultImage;
                })
              "
            >
              移除
            </button>
          </div>
        </details>
        <p v-if="message" class="notice" role="status">{{ message }}</p>
      </section>
    </aside>
  </main>
</template>
