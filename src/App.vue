<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from "vue";
import { useWorkspace } from "./stores/workspace";
import { compile, visible, warnings, present } from "./core/engine";
import { emptyDraft, clone, type Lang } from "./core/types";
import { download } from "./storage/db";
import AttributeEditor from "./components/AttributeEditor.vue";
import Reference from "./components/Reference.vue";
import OptionArt from "./components/OptionArt.vue";
import Library from "./components/Library.vue";
import Projects from "./components/Projects.vue";
const s = useWorkspace(),
  page = ref("workbench"),
  section = ref(""),
  search = ref(""),
  lang = ref<Lang>("zh"),
  message = ref(""),
  saveName = ref(""),
  saving = ref(false);
const labels: Record<string, string> = { character: "人物", monster: "怪物" };
const activeAttrs = computed(() =>
  s.domain.attributes.filter((a) => visible(a, s.draft, s.domain)),
);
const filtered = computed(() =>
  activeAttrs.value.filter((a) =>
    search.value.trim()
      ? [
          a.label.zh,
          a.label.en,
          ...(a.keywords || []),
          ...(a.options || []).flatMap((o) => [o.label.zh, o.label.en]),
        ].some((x) =>
          x.toLowerCase().includes(search.value.trim().toLowerCase()),
        )
      : a.sectionId === section.value,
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
const automatic = computed(() => compile(s.domain, s.draft, lang.value));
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
function navigate(id: string) {
  if (id === "character" || id === "monster") {
    s.domainId = id;
    page.value = "workbench";
  } else page.value = id;
  message.value = "";
}
function sectionCount(id: string) {
  return chosen.value.filter((a) => a.sectionId === id).length;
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
    s.draft.manualPrompt[l] ?? compile(s.domain, s.draft, l).text;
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
    <span class="local-status"><i></i>{{ s.status }}</span>
  </header>
  <Library v-if="page === 'library'" /><Projects
    v-else-if="page === 'projects'"
    @open="page = 'workbench'"
  />
  <main v-else class="workbench">
    <aside class="sidebar">
      <div class="side-intro">
        <span class="eyebrow">WORKSPACE / 0.1</span>
        <h2>{{ labels[s.domainId] }}设计</h2>
        <p>从灵感到可复用的提示词。</p>
      </div>
      <label class="search-box"
        ><span>⌕</span
        ><input aria-label="搜索属性" placeholder="搜索属性…" v-model="search"
      /></label>
      <span class="eyebrow side-label">属性分类</span>
      <button
        v-for="g in s.domain.sections"
        :key="g.id"
        class="section-nav"
        :class="{ active: section === g.id && !search }"
        @click="
          section = g.id;
          search = '';
        "
      >
        <span>{{ g.label.zh }}</span
        ><small>{{ sectionCount(g.id) || "·" }}</small>
      </button>
      <div class="side-foot">
        <div class="progress-label">
          <span>已配置属性</span
          ><b>{{ chosen.length }} / {{ activeAttrs.length }}</b>
        </div>
        <div class="progress-track">
          <div
            :style="{
              width:
                (chosen.length / Math.max(1, activeAttrs.length)) * 100 + '%',
            }"
          ></div>
        </div>
        <p>无需账户 · 无 AI API<br />所有编辑在本地完成</p>
      </div>
    </aside>
    <section class="editor">
      <div class="editor-header">
        <div>
          <span class="eyebrow">{{ s.domainId.toUpperCase() }} / DESIGN</span>
          <h1>
            {{
              search
                ? "搜索结果"
                : s.domain.sections.find((g) => g.id === section)?.label.zh ||
                  "属性"
            }}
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
          ><button @click="reset" title="清空草稿">清空</button>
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
          <button @click="s.random(section)">⤨ 随机本组</button
          ><button @click="s.random()">随机全部</button>
        </div>
      </div>
      <div v-if="notes.length" class="notice warning" role="status">
        <div v-for="n in notes" :key="n">{{ n }}</div>
      </div>
      <div v-if="!filtered.length" class="empty-state">
        <h3>暂无符合条件的属性</h3>
        <p>试试其他关键词，或先选择基础属性。</p>
      </div>
      <AttributeEditor
        v-for="a in filtered"
        :key="s.domainId + ':' + a.id"
        :attribute="a"
      />
    </section>
    <aside class="output-sidebar">
      <Reference v-if="s.domainId === 'character'" />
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
      <section class="prompt-panel">
        <div class="panel-heading">
          <div>
            <span class="eyebrow">PROMPT OUTPUT</span>
            <h3>提示词</h3>
          </div>
          <button class="small" @click="copy(output)">复制</button>
        </div>
        <div class="view-tabs">
          <button :class="{ selected: lang === 'zh' }" @click="lang = 'zh'">
            中文</button
          ><button :class="{ selected: lang === 'en' }" @click="lang = 'en'">
            English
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
        <p v-if="message" class="notice" role="status">{{ message }}</p>
      </section>
    </aside>
  </main>
</template>
