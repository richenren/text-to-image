import { defineStore } from "pinia";
import { ref, computed, watch } from "vue";
import {
  newId,
  emptyDraft,
  clone,
  type Draft,
  type UserAttribute,
  type UserSection,
  type Saved,
  type Value,
  type Pair,
} from "../core/types";
import {
  domainOf,
  randomize,
  normalizeDraft,
  validateDomain,
} from "../core/engine";
import { readState, writeState } from "../storage/db";
export const useWorkspace = defineStore("workspace", () => {
  const domainId = ref("character"),
    drafts = ref<Record<string, Draft>>({
      character: emptyDraft(),
      monster: emptyDraft(),
    }),
    attributes = ref<UserAttribute[]>([]),
    sections = ref<UserSection[]>([]),
    saved = ref<Saved[]>([]);
  const domain = computed(() =>
    domainOf(domainId.value, attributes.value, sections.value),
  );
  const draft = computed(() => drafts.value[domainId.value]!);
  const history = ref<Record<string, Draft[]>>({ character: [], monster: [] }),
    future = ref<Record<string, Draft[]>>({ character: [], monster: [] });
  const status = ref("正在读取本地数据"),
    ready = ref(false);
  function snapshot() {
    return {
      schemaVersion: 1,
      drafts: clone(drafts.value),
      attributes: clone(attributes.value),
      sections: clone(sections.value),
      saved: clone(saved.value),
    };
  }
  function record() {
    const list = history.value[domainId.value]!;
    list.push(clone(draft.value));
    if (list.length > 60) list.shift();
    future.value[domainId.value] = [];
  }
  function change(fn: (d: Draft) => void, track = true) {
    if (track) record();
    fn(draft.value);
  }
  function set(id: string, value: Value, track = true) {
    change((d) => {
      if (value === null) delete d.selections[id];
      else d.selections[id] = value;
      delete d.custom[id];
      const params = domain.value.attributes
        .find((a) => a.id === id)
        ?.options?.find((o) => o.id === value)?.parameterValues;
      if (params)
        for (const [k, v] of Object.entries(params)) {
          d.selections[k] = v;
          delete d.custom[k];
        }
    }, track);
  }
  function setCustom(id: string, p: Pair) {
    change((d) => {
      if (!p.zh && !p.en) delete d.custom[id];
      else d.custom[id] = p;
    });
  }
  function undo() {
    const last = history.value[domainId.value]!.pop();
    if (last) {
      future.value[domainId.value]!.push(clone(draft.value));
      drafts.value[domainId.value] = last;
    }
  }
  function redo() {
    const next = future.value[domainId.value]!.pop();
    if (next) {
      history.value[domainId.value]!.push(clone(draft.value));
      drafts.value[domainId.value] = next;
    }
  }
  function apply(values: Record<string, Value>) {
    record();
    const d = emptyDraft();
    for (const a of domain.value.attributes)
      for (const o of a.options ?? [])
        if (values[a.id] === o.id)
          Object.assign(d.selections, o.parameterValues ?? {});
    Object.assign(d.selections, clone(values));
    drafts.value[domainId.value] = d;
  }
  function applyLocal(values: Record<string, Value>, section: string) {
    change((d) => {
      for (const a of domain.value.attributes) {
        if (
          a.sectionId !== section ||
          !(a.id in values) ||
          d.lockedIds.includes(a.id)
        )
          continue;
        const v = values[a.id];
        d.selections[a.id] = clone(v);
        delete d.custom[a.id];
        const params = a.options?.find((o) => o.id === v)?.parameterValues;
        for (const [id, n] of Object.entries(params ?? {})) {
          if (
            domain.value.attributes.some(
              (x) => x.id === id && x.sectionId === section,
            ) &&
            !d.lockedIds.includes(id)
          ) {
            d.selections[id] = n;
            delete d.custom[id];
          }
        }
      }
    });
  }
  function random(section?: string | string[]) {
    record();
    drafts.value[domainId.value] = randomize(
      domain.value,
      draft.value,
      section,
    );
  }
  function save(name: string) {
    saved.value.push({
      id: newId(),
      domainId: domainId.value,
      draft: { ...clone(draft.value), name },
      updated: Date.now(),
    });
  }
  function load(s: Saved) {
    domainId.value = s.domainId;
    record();
    drafts.value[s.domainId] = normalizeDraft(s.draft, domain.value);
  }
  function lock(id: string) {
    change((d) => {
      d.lockedIds = d.lockedIds.includes(id)
        ? d.lockedIds.filter((x) => x !== id)
        : [...d.lockedIds, id];
    });
  }
  function replaceLibrary(a: UserAttribute[], s: UserSection[]) {
    for (const id of ["character", "monster"])
      validateDomain(domainOf(id, a, s));
    attributes.value = clone(a);
    sections.value = clone(s);
  }
  let timer: ReturnType<typeof setTimeout>;
  watch(
    [drafts, attributes, sections, saved],
    () => {
      if (!ready.value) return;
      status.value = "保存中…";
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          await writeState(snapshot());
          status.value = "已保存在本地";
        } catch {
          status.value = "保存失败，请导出备份";
        }
      }, 150);
    },
    { deep: true },
  );
  async function init() {
    try {
      const r = (await readState()) as ReturnType<typeof snapshot> | undefined;
      if (r?.schemaVersion === 1) {
        replaceLibrary(r.attributes || [], r.sections || []);
        for (const id of ["character", "monster"])
          drafts.value[id] = normalizeDraft(
            r.drafts[id],
            domainOf(id, attributes.value, sections.value),
          );
        saved.value = r.saved || [];
      }
      status.value = "已保存在本地";
    } catch {
      status.value = "读取失败，当前为临时草稿";
    } finally {
      ready.value = true;
    }
  }
  return {
    domainId,
    drafts,
    attributes,
    sections,
    saved,
    domain,
    draft,
    history,
    future,
    status,
    ready,
    snapshot,
    record,
    change,
    set,
    setCustom,
    undo,
    redo,
    apply,
    applyLocal,
    random,
    save,
    load,
    lock,
    replaceLibrary,
    init,
  };
});
