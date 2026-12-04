import type {
  UserAttribute,
  UserSection,
  Saved,
  Kind,
  Pair,
  Option,
} from "./types";
import { newId, clone } from "./types";
import { domainOf, normalizeDraft, safePair, validateDomain } from "./engine";
const idPattern = /^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/;
const kinds: Kind[] = ["single", "multi", "slider", "number", "color", "text"];
const domainIds = ["character", "monster", "common"];
const id = (s: unknown) => {
  if (
    typeof s !== "string" ||
    !idPattern.test(s) ||
    ["__proto__", "constructor", "prototype"].includes(s)
  )
    throw Error("非法 ID");
  return s;
};
const list = (s: unknown, max: number) => {
  if (!Array.isArray(s) || s.length > max) throw Error("列表格式或数量超限");
  return s;
};
const label = (x: unknown): Pair => {
  const p = safePair(x);
  if (!p.zh.trim() && !p.en.trim()) throw Error("名称不能为空");
  return p;
};
const domainId = (s: unknown) => {
  if (typeof s !== "string" || !domainIds.includes(s)) throw Error("未知领域");
  return s;
};
const image = (s: unknown) => {
  if (s === undefined || s === "") return undefined;
  if (
    typeof s !== "string" ||
    s.length > 2_800_000 ||
    !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s)
  )
    throw Error("仅允许本地 PNG/JPEG/WebP 图像");
  return s;
};
export function sanitizeLibrary(raw: unknown) {
  const r = raw as { attributes: UserAttribute[]; sections: UserSection[] };
  if (!r || typeof r !== "object") throw Error("词库格式错误");
  const sections = list(r.sections ?? [], 100).map((s) => ({
    id: id(s.id),
    domainId: domainId(s.domainId),
    label: label(s.label),
  }));
  const attributes = list(r.attributes ?? [], 300).map((a): UserAttribute => {
    if (!kinds.includes(a.type)) throw Error("不支持的属性类型");
    const result: UserAttribute = {
      id: id(a.id),
      sectionId: id(a.sectionId),
      domainId: domainId(a.domainId),
      type: a.type,
      label: label(a.label),
      order:
        typeof a.order === "number" && Number.isFinite(a.order)
          ? Math.max(0, Math.min(20000, a.order))
          : 20000,
      customizable: true,
    };
    if (["single", "multi"].includes(a.type)) {
      result.options = list(a.options, 100).map(
        (o): Option => ({
          id: id(o.id),
          label: label(o.label),
          prompt: safePair(o.prompt),
          preview: image(o.preview),
        }),
      );
      if (!result.options.length) throw Error("至少添加一个选项");
    }
    if (["number", "slider"].includes(a.type)) {
      const { min, max, step } = a.range ?? { min: 0, max: 100, step: 1 };
      if (
        ![min, max, step].every(Number.isFinite) ||
        max <= min ||
        step <= 0 ||
        max - min > 100000
      )
        throw Error("非法参数范围");
      result.range = { min, max, step };
      if (a.type === "slider") {
        result.words = list(a.words, 5).map(safePair);
        if (result.words.length !== 5) throw Error("滑块需五段语义");
      }
    }
    return result;
  });
  for (const d of ["character", "monster"]) {
    const merged = domainOf(d, attributes, sections);
    if (
      new Set(merged.sections.map((s) => s.id)).size !== merged.sections.length
    )
      throw Error("重复分组");
    validateDomain(merged);
  }
  return { attributes, sections };
}
export async function verifyImages(attrs: UserAttribute[]) {
  for (const a of attrs)
    for (const o of a.options ?? [])
      if (o.preview) {
        const img = new Image();
        img.src = o.preview;
        await img.decode();
        if (img.width > 4096 || img.height > 4096) throw Error("图片尺寸过大");
      }
}
export function parseFile(text: string) {
  if (text.length > 30_000_000) throw Error("文件超过 30 MB");
  const r = JSON.parse(text);
  if (r.schemaVersion !== 1) throw Error("不支持的配置版本");
  return r;
}
export function mergeLibrary(
  current: { attributes: UserAttribute[]; sections: UserSection[] },
  incoming: ReturnType<typeof sanitizeLibrary>,
  replace = false,
) {
  const merged = clone(current);
  for (const key of ["sections", "attributes"] as const) {
    for (const item of incoming[key]) {
      const arr = merged[key] as (UserAttribute | UserSection)[];
      const i = arr.findIndex(
        (x) => x.id === item.id && x.domainId === item.domainId,
      );
      if (i < 0) arr.push(item);
      else if (replace) arr[i] = item;
    }
  }
  return sanitizeLibrary(merged);
}
export function validateSaved(
  raw: unknown,
  library: ReturnType<typeof sanitizeLibrary>,
): Saved {
  const s = raw as Saved;
  if (
    !s ||
    typeof s !== "object" ||
    !["character", "monster"].includes(s.domainId)
  )
    throw Error("未知方案领域");
  return {
    id: typeof s.id === "string" ? s.id.slice(0, 100) : newId(),
    domainId: s.domainId,
    draft: normalizeDraft(
      s.draft,
      domainOf(s.domainId, library.attributes, library.sections),
    ),
    updated:
      typeof s.updated === "number" && Number.isFinite(s.updated)
        ? s.updated
        : Date.now(),
  };
}
