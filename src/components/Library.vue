<script setup lang="ts">
import { ref, computed } from "vue";
import { useWorkspace } from "../stores/workspace";
import { domains, domainOf } from "../core/engine";
import {
  newId,
  pair,
  clone,
  type Attribute,
  type UserAttribute,
  type UserSection,
  type Kind,
  type Option,
} from "../core/types";
import { readImage, download } from "../storage/db";
import {
  sanitizeLibrary,
  mergeLibrary,
  parseFile,
  verifyImages,
} from "../core/imports";
const s = useWorkspace(),
  message = ref(""),
  domain = ref("character"),
  edit = ref<UserAttribute | null>(null),
  group = ref<UserSection | null>(null),
  editing = ref(false),
  groupEditing = ref(false);
const domainSections = computed(() =>
  domain.value === "common"
    ? domainOf("character", s.attributes, s.sections).sections.filter(
        (x) =>
          ["visual", "output"].includes(x.id) ||
          s.sections.some((y) => y.id === x.id && y.domainId === "common"),
      )
    : domainOf(domain.value, s.attributes, s.sections).sections,
);
const attrs = computed(() =>
  s.attributes.filter((a) => a.domainId === domain.value),
);
const groups = computed(() =>
  s.sections.filter((a) => a.domainId === domain.value),
);
const makeId = () => "user_" + newId().replaceAll("-", "");
function newAttr() {
  editing.value = false;
  edit.value = {
    id: makeId(),
    domainId: domain.value,
    sectionId: domainSections.value[0]?.id ?? "visual",
    type: "single",
    label: pair(),
    order: 20000,
    options: [{ id: makeId(), label: pair(), prompt: pair() }],
    range: { min: 0, max: 100, step: 1 },
    words: [pair(), pair(), pair(), pair(), pair()],
  };
}
function editAttr(a: UserAttribute) {
  editing.value = true;
  edit.value = clone(a);
  edit.value.options ??= [];
  edit.value.range ??= { min: 0, max: 100, step: 1 };
  edit.value.words ??= [pair(), pair(), pair(), pair(), pair()];
}
function derive(a: Attribute) {
  if (a.adultOnly) return;
  const copy = clone(a);
  editing.value = false;
  edit.value = {
    id: makeId(),
    domainId: domain.value,
    sectionId: a.sectionId,
    type: a.type,
    label: pair(a.label.zh + " · 副本", a.label.en + " copy"),
    order: 20000,
    options: copy.options?.map((o) => ({
      ...o,
      id: makeId(),
      parameterValues: undefined,
    })),
    range: copy.range ?? { min: 0, max: 100, step: 1 },
    words: copy.words ?? [pair(), pair(), pair(), pair(), pair()],
  };
}
function kindChange() {
  if (
    edit.value &&
    ["single", "multi"].includes(edit.value.type) &&
    !edit.value.options?.length
  )
    edit.value.options = [{ id: makeId(), label: pair(), prompt: pair() }];
}
function commit() {
  if (!edit.value) return;
  try {
    const a = [
      ...s.attributes.filter((x) => x.id !== edit.value!.id),
      clone(edit.value),
    ];
    const l = sanitizeLibrary({ attributes: a, sections: s.sections });
    s.replaceLibrary(l.attributes, l.sections);
    edit.value = null;
    message.value = "属性已保存";
  } catch (e) {
    message.value = String(e);
  }
}
function newGroup() {
  groupEditing.value = false;
  group.value = { id: makeId(), domainId: domain.value, label: pair() };
}
function saveGroup() {
  if (!group.value) return;
  try {
    const l = sanitizeLibrary({
      attributes: s.attributes,
      sections: [
        ...s.sections.filter((x) => x.id !== group.value!.id),
        group.value,
      ],
    });
    s.replaceLibrary(l.attributes, l.sections);
    group.value = null;
    message.value = "分类已保存";
  } catch (e) {
    message.value = String(e);
  }
}
function removeAttr(a: UserAttribute) {
  if (!confirm("删除属性 " + a.label.zh + "？已保存方案中的此属性将不再输出。"))
    return;
  s.replaceLibrary(
    s.attributes.filter((x) => x.id !== a.id),
    s.sections,
  );
  message.value = "属性已删除";
}
function removeGroup(g: UserSection) {
  if (!confirm("删除分类及其自定义属性？")) return;
  s.replaceLibrary(
    s.attributes.filter((x) => x.sectionId !== g.id),
    s.sections.filter((x) => x.id !== g.id),
  );
}
async function upload(o: Option, e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0];
  if (f)
    try {
      o.preview = await readImage(f);
    } catch (x) {
      message.value = String(x);
    }
}
async function importing(e: Event) {
  const el = e.target as HTMLInputElement;
  const file = el.files?.[0];
  if (!file) return;
  try {
    const r = parseFile(await file.text());
    if (r.kind !== "library") throw Error("请选择属性库文件");
    const lib = sanitizeLibrary(r);
    await verifyImages(lib.attributes);
    const replace = confirm(
      "导入词库：确定覆盖同 ID 的用户属性；取消则保留已有属性并导入其余项。",
    );
    const m = mergeLibrary(
      { attributes: s.attributes, sections: s.sections },
      lib,
      replace,
    );
    s.replaceLibrary(m.attributes, m.sections);
    message.value = "导入成功";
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
        <span class="eyebrow">LIBRARY / LOCAL</span>
        <h1>自定义属性库</h1>
        <p>扩展自己的双语描述与示例图，所有数据仅保存在当前浏览器。</p>
      </div>
      <div class="actions">
        <label class="button"
          >↑ 导入词库<input
            type="file"
            accept=".json"
            hidden
            @change="importing" /></label
        ><button
          @click="
            download(
              'attribute-library.json',
              JSON.stringify(
                {
                  schemaVersion: 1,
                  kind: 'library',
                  attributes: s.attributes,
                  sections: s.sections,
                },
                null,
                2,
              ),
            )
          "
        >
          ↓ 导出词库
        </button>
      </div>
    </div>
    <div class="library-controls">
      <select
        v-model="domain"
        aria-label="领域"
        @change="
          edit = null;
          group = null;
        "
      >
        <option value="character">人物</option>
        <option value="monster">怪物</option>
        <option value="common">公共</option></select
      ><button @click="newGroup">＋ 新建分类</button
      ><button class="primary" @click="newAttr">＋ 新建属性</button>
    </div>
    <p class="notice" v-if="message" role="status">{{ message }}</p>
    <section v-if="group" class="form-panel">
      <h3>{{ groupEditing ? "编辑" : "新建" }}分类</h3>
      <div class="form-grid">
        <label>中文名称<input v-model="group.label.zh" /></label
        ><label>英文名称<input v-model="group.label.en" /></label>
      </div>
      <button class="primary" @click="saveGroup">保存分类</button>
      <button @click="group = null">取消</button>
    </section>
    <section v-if="edit" class="form-panel">
      <h3>{{ editing ? "编辑" : "新建" }}属性</h3>
      <div class="form-grid">
        <label>中文名称<input v-model="edit.label.zh" /></label
        ><label>英文名称<input v-model="edit.label.en" /></label
        ><label
          >分类<select v-model="edit.sectionId">
            <option v-for="g in domainSections" :key="g.id" :value="g.id">
              {{ g.label.zh }}
            </option>
          </select></label
        ><label
          >控件类型<select v-model="edit.type" @change="kindChange">
            <option
              v-for="[k, l] in [
                ['single', '图卡单选'],
                ['multi', '图卡多选'],
                ['slider', '滑块'],
                ['number', '数值'],
                ['color', '颜色'],
                ['text', '文字'],
              ]"
              :key="k"
              :value="k"
            >
              {{ l }}
            </option>
          </select></label
        ><label>排序<input type="number" v-model.number="edit.order" /></label>
      </div>
      <div v-if="['single', 'multi'].includes(edit.type)">
        <h4>选项</h4>
        <div class="option-form" v-for="(o, i) in edit.options" :key="o.id">
          <div class="form-grid">
            <label>中文名称<input v-model="o.label.zh" /></label
            ><label>英文名称<input v-model="o.label.en" /></label
            ><label>中文提示片段<input v-model="o.prompt.zh" /></label
            ><label>英文提示片段<input v-model="o.prompt.en" /></label
            ><label
              >示例图<input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                @change="(e) => upload(o, e)" /></label
            ><img
              v-if="o.preview"
              :src="o.preview"
              alt="自定义示例"
              class="thumb"
            />
          </div>
          <button @click="edit.options!.splice(i, 1)">删除选项</button>
        </div>
        <button
          @click="
            edit.options!.push({ id: makeId(), label: pair(), prompt: pair() })
          "
        >
          ＋ 添加选项
        </button>
      </div>
      <div
        v-if="['slider', 'number'].includes(edit.type) && edit.range"
        class="form-grid"
      >
        <label
          >最小值<input type="number" v-model.number="edit.range.min" /></label
        ><label
          >最大值<input type="number" v-model.number="edit.range.max" /></label
        ><label
          >步长<input type="number" v-model.number="edit.range.step"
        /></label>
      </div>
      <div v-if="edit.type === 'slider'">
        <div v-for="(p, i) in edit.words" :key="i" class="form-grid">
          <label>第{{ i + 1 }}段中文<input v-model="p.zh" /></label
          ><label>第{{ i + 1 }}段英文<input v-model="p.en" /></label>
        </div>
      </div>
      <div class="actions">
        <button class="primary" @click="commit">保存属性</button
        ><button @click="edit = null">取消</button>
      </div>
    </section>
    <h3>
      自定义分类 <small>{{ groups.length }}</small>
    </h3>
    <div v-for="g in groups" :key="g.id" class="list-row">
      <b>{{ g.label.zh || g.label.en }}</b
      ><span>{{ g.label.en }}</span
      ><button
        @click="
          groupEditing = true;
          group = clone(g);
        "
      >
        编辑</button
      ><button @click="removeGroup(g)">删除</button>
    </div>
    <p v-if="!groups.length" class="muted">
      还没有自定义分类，可以直接在已有分类中添加属性。
    </p>
    <h3>
      自定义属性 <small>{{ attrs.length }}</small>
    </h3>
    <div v-for="a in attrs" :key="a.id" class="list-row">
      <b>{{ a.label.zh || a.label.en }}</b
      ><span>{{ a.type }} · {{ a.options?.length ?? 0 }} 个选项</span
      ><button @click="editAttr(a)">编辑</button
      ><button @click="removeAttr(a)">删除</button>
    </div>
    <p v-if="!attrs.length" class="muted">点击「新建属性」扩展描述库。</p>
    <details class="form-panel">
      <summary>内置属性（只读）</summary>
      <div class="tag-list">
        <button
          v-for="a in domainOf(
            domain === 'common' ? 'character' : domain,
          ).attributes.filter(
            (a) =>
              domain !== 'common' || ['visual', 'output'].includes(a.sectionId),
          )"
          :key="a.id"
          :disabled="!!a.adultOnly"
          title="复制为可编辑的自定义属性"
          @click="derive(a)"
        >
          {{ a.label.zh }} · 派生
        </button>
      </div>
    </details>
  </main>
</template>
