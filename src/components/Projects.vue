<script setup lang="ts">
import { ref } from "vue";
import { useWorkspace } from "../stores/workspace";
import { newId, clone, type Saved } from "../core/types";
import { domainOf, normalizeDraft } from "../core/engine";
import { download } from "../storage/db";
import {
  sanitizeLibrary,
  parseFile,
  mergeLibrary,
  validateSaved,
  verifyImages,
} from "../core/imports";
const emit = defineEmits<{ open: [] }>(),
  s = useWorkspace(),
  message = ref("");
function open(p: Saved) {
  s.load(p);
  emit("open");
}
function rename(p: Saved) {
  const name = prompt("方案名称", p.draft.name);
  if (name?.trim()) {
    p.draft.name = name.trim().slice(0, 100);
    p.updated = Date.now();
  }
}
function duplicate(p: Saved) {
  s.saved.push({
    ...clone(p),
    id: newId(),
    draft: { ...clone(p.draft), name: p.draft.name + " 副本" },
    updated: Date.now(),
  });
}
function remove(p: Saved) {
  if (confirm("删除此方案？")) s.saved = s.saved.filter((x) => x.id !== p.id);
}
function exportProject(p: Saved) {
  download(
    (p.draft.name || "design") + ".json",
    JSON.stringify(
      {
        schemaVersion: 1,
        kind: "project",
        project: p,
        attributes: s.attributes,
        sections: s.sections,
      },
      null,
      2,
    ),
  );
}
async function verifyResult(src?: string) {
  if (!src) return;
  const img = new Image();
  img.src = src;
  await img.decode();
  if (img.width > 4096 || img.height > 4096) throw Error("成图尺寸过大");
}
async function importing(e: Event) {
  const el = e.target as HTMLInputElement,
    f = el.files?.[0];
  if (!f) return;
  try {
    const r = parseFile(await f.text());
    if (!["project", "backup"].includes(r.kind))
      throw Error("请选择方案或完整备份文件");
    const lib = sanitizeLibrary(r);
    await verifyImages(lib.attributes);
    const replace = confirm("导入的同 ID 属性是否覆盖？取消则保留现有属性。");
    const merged = mergeLibrary(
      { attributes: s.attributes, sections: s.sections },
      lib,
      replace,
    );
    if (r.kind === "project") {
      const p = validateSaved(r.project, merged);
      await verifyResult(p.draft.resultImage);
      s.replaceLibrary(merged.attributes, merged.sections);
      s.saved.push({ ...p, id: newId() });
      message.value = "方案已导入";
    } else {
      if (!Array.isArray(r.saved) || r.saved.length > 1000 || !r.drafts)
        throw Error("无效备份");
      const incoming = r.saved.map((x: unknown) => validateSaved(x, merged));
      const drafts = Object.fromEntries(
        ["character", "monster"].map((d) => [
          d,
          normalizeDraft(
            r.drafts[d],
            domainOf(d, merged.attributes, merged.sections),
          ),
        ]),
      );
      await Promise.all(
        [
          ...Object.values(drafts).map((d) => d.resultImage),
          ...incoming.map((p: Saved) => p.draft.resultImage),
        ].map(verifyResult),
      );
      if (!confirm("恢复备份将替换当前两域草稿，并合并档案。是否继续？"))
        return;
      s.replaceLibrary(merged.attributes, merged.sections);
      s.drafts = drafts;
      for (const p of incoming) s.saved.push({ ...p, id: newId() });
      message.value = "已恢复草稿与档案";
    }
  } catch (x) {
    message.value = String(x);
  } finally {
    el.value = "";
  }
}
</script>
<template>
  <main class="manage-page">
    <div class="manage-title">
      <div>
        <span class="eyebrow">MY DESIGNS / LOCAL</span>
        <h1>我的方案</h1>
        <p>
          随时重新打开、复制、导出设计方案。可下载完整备份以防浏览器数据被清除。
        </p>
      </div>
      <div class="actions">
        <label class="button"
          >↑ 导入 / 恢复<input
            type="file"
            accept=".json"
            hidden
            @change="importing" /></label
        ><button
          class="primary"
          @click="
            download(
              'prompt-studio-backup.json',
              JSON.stringify({ ...s.snapshot(), kind: 'backup' }, null, 2),
            )
          "
        >
          ↓ 完整备份
        </button>
      </div>
    </div>
    <p v-if="message" class="notice" role="status">{{ message }}</p>
    <div v-if="!s.saved.length" class="empty-state">
      <span>◇</span>
      <h2>还没有保存的方案</h2>
      <p>在工作台创建人物或怪物，然后点击保存方案。</p>
      <button class="primary" @click="emit('open')">返回工作台</button>
    </div>
    <div class="project-grid">
      <article
        v-for="p in [...s.saved].sort((a, b) => b.updated - a.updated)"
        :key="p.id"
        class="project-card"
      >
        <img
          v-if="p.draft.resultImage"
          class="project-result"
          :src="p.draft.resultImage"
          alt="方案成图"
          loading="lazy"
        />
        <span class="eyebrow">{{
          p.domainId === "character" ? "人物设计" : "怪物设计"
        }}</span>
        <h2>{{ p.draft.name || "未命名方案" }}</h2>
        <p>
          {{ Object.keys(p.draft.selections).length }} 项属性 ·
          {{ new Date(p.updated).toLocaleDateString("zh-CN") }}
        </p>
        <div class="actions">
          <button class="primary" @click="open(p)">打开</button
          ><button @click="rename(p)">重命名</button
          ><button @click="duplicate(p)">复制</button
          ><button @click="exportProject(p)">导出</button
          ><button @click="remove(p)">删除</button>
        </div>
      </article>
    </div>
  </main>
</template>
