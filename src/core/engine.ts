import type {
  Attribute,
  Domain,
  Draft,
  Condition,
  Value,
  Lang,
  UserAttribute,
  UserSection,
  Pair,
} from "./types";
import { clone, emptyDraft } from "./types";
import common from "../domains/common.json";
import character from "../domains/character.json";
import monster from "../domains/monster.json";
export const domains = [character, monster] as unknown as Domain[];
const shared = common as unknown as Domain;
export function domainOf(
  id: string,
  custom: UserAttribute[] = [],
  sections: UserSection[] = [],
): Domain {
  const d = domains.find((x) => x.id === id);
  if (!d) throw Error("未知领域");
  return {
    ...d,
    sections: [
      ...d.sections,
      ...shared.sections,
      ...sections.filter((x) => [id, "common"].includes(x.domainId)),
    ],
    attributes: [
      ...d.attributes,
      ...shared.attributes.map((a) => ({ ...a, order: a.order + 10000 })),
      ...custom.filter((x) => [id, "common"].includes(x.domainId)),
    ].sort((a, b) => a.order - b.order),
  };
}
export const present = (v: unknown) =>
  v !== undefined &&
  v !== null &&
  v !== "" &&
  (!Array.isArray(v) || v.length > 0);
export function condition(
  c: Condition | undefined,
  values: Record<string, Value>,
): boolean {
  if (!c) return true;
  if ("and" in c) return c.and.every((x) => condition(x, values));
  if ("or" in c) return c.or.some((x) => condition(x, values));
  if ("not" in c) return !condition(c.not, values);
  const v = values[c.field];
  if (c.exists !== undefined) return present(v) === c.exists;
  if (c.in) return c.in.some((x) => x === v);
  return v === c.equals;
}
export function visible(
  a: Attribute,
  draft: Draft,
  domain?: Domain,
  seen = new Set<string>(),
): boolean {
  if (
    a.adultOnly &&
    !["adult", "middle", "senior"].includes(String(draft.selections.age))
  )
    return false;
  if (!domain) return condition(a.visibleWhen, draft.selections);
  if (seen.has(a.id)) return false;
  const next = new Set(seen).add(a.id);
  const refs = references(a.visibleWhen),
    values = { ...draft.selections };
  for (const id of refs) {
    const dep = domain.attributes.find((x) => x.id === id);
    if (dep && dep !== a && !visible(dep, draft, domain, next))
      delete values[id];
  }
  return condition(a.visibleWhen, values);
}
export function references(c?: Condition): string[] {
  if (!c) return [];
  if ("and" in c) return c.and.flatMap(references);
  if ("or" in c) return c.or.flatMap(references);
  if ("not" in c) return references(c.not);
  return [c.field];
}
export function sliderWord(a: Attribute, n: number, lang: Lang) {
  const r = a.range || { min: 0, max: 100 };
  const pct = ((n - r.min) / (r.max - r.min)) * 100;
  return (
    a.words?.[
      pct < 15 ? 0 : pct < 38 ? 1 : pct <= 62 ? 2 : pct <= 85 ? 3 : 4
    ]?.[lang] ?? ""
  );
}
export function compile(domain: Domain, draft: Draft, lang: Lang) {
  const fragments: string[] = [],
    missing: string[] = [];
  const word = (p: Pair, label: string) => {
    if (!p[lang] && p[lang === "zh" ? "en" : "zh"]) missing.push(label);
    return p[lang] || p[lang === "zh" ? "en" : "zh"] || "";
  };
  for (const a of domain.attributes) {
    if (!visible(a, draft, domain)) continue;
    const v = draft.selections[a.id],
      custom = draft.custom[a.id];
    const own = custom && word(custom, a.label[lang]);
    if (own && a.type !== "multi") {
      fragments.push(own);
      continue;
    }
    if (present(v)) {
      if (a.type === "single" || a.type === "multi") {
        const ids = Array.isArray(v) ? v : [v];
        for (const opt of a.options || [])
          if (ids.includes(opt.id)) {
            const w = word(opt.prompt, a.label[lang]);
            if (w) fragments.push(w);
          }
      } else if (a.type === "slider" && typeof v === "number") {
        const w = sliderWord(a, v, lang);
        if (w) fragments.push(w);
      } else if (a.type === "number" || a.type === "color")
        fragments.push(
          lang === "zh" ? `${a.label.zh}：${v}` : `${a.label.en}: ${v}`,
        );
      else if (a.type === "text" && typeof v === "string") {
        fragments.push(v);
        missing.push(a.label[lang]);
      }
    }
    if (own) fragments.push(own);
  }
  return {
    text: [...new Set(fragments)].join(lang === "zh" ? "，" : ", "),
    missing: [...new Set(missing)],
  };
}
export function warnings(domain: Domain, draft: Draft, lang: Lang = "zh") {
  return domain.attributes
    .filter((a) => visible(a, draft, domain))
    .flatMap((a) =>
      (a.conflicts || [])
        .filter((c) => condition(c.when, draft.selections))
        .map((c) => c.message[lang]),
    );
}
export function randomize(
  domain: Domain,
  draft: Draft,
  section?: string,
  rng = Math.random,
): Draft {
  const out = clone(draft);
  for (const a of domain.attributes) {
    if (
      (section && a.sectionId !== section) ||
      draft.lockedIds.includes(a.id) ||
      a.randomizable === false ||
      !visible(a, out, domain) ||
      !a.options?.length
    )
      continue;
    const snapshot = clone(out);
    const before = warnings(domain, out);
    const opt = a.options[Math.floor(rng() * a.options.length)]!;
    out.selections[a.id] = a.type === "multi" ? [opt.id] : opt.id;
    delete out.custom[a.id];
    for (const [id, v] of Object.entries(opt.parameterValues ?? {}))
      if (!out.lockedIds.includes(id)) {
        out.selections[id] = v;
        delete out.custom[id];
      }
    if (warnings(domain, out).some((w) => !before.includes(w))) {
      out.selections = snapshot.selections;
      out.custom = snapshot.custom;
    }
  }
  return out;
}
export function normalizeDraft(raw: unknown, domain: Domain): Draft {
  if (!raw || typeof raw !== "object") throw Error("方案格式错误");
  const r = raw as Draft;
  const d = emptyDraft();
  if (
    !r.selections ||
    typeof r.selections !== "object" ||
    Array.isArray(r.selections)
  )
    throw Error("缺少属性数据");
  for (const a of domain.attributes) {
    const v = r.selections[a.id];
    if (v === undefined || v === null) continue;
    if (
      a.type === "single" &&
      typeof v === "string" &&
      a.options?.some((o) => o.id === v)
    )
      d.selections[a.id] = v;
    else if (a.type === "multi" && Array.isArray(v))
      d.selections[a.id] = [
        ...new Set(
          v.filter(
            (x) => typeof x === "string" && a.options?.some((o) => o.id === x),
          ),
        ),
      ];
    else if (
      ["slider", "number"].includes(a.type) &&
      typeof v === "number" &&
      Number.isFinite(v) &&
      v >= (a.range?.min ?? 0) &&
      v <= (a.range?.max ?? 100)
    )
      d.selections[a.id] = v;
    else if (
      a.type === "color" &&
      typeof v === "string" &&
      /^#[0-9a-f]{6}$/i.test(v)
    )
      d.selections[a.id] = v;
    else if (a.type === "text" && typeof v === "string")
      d.selections[a.id] = v.slice(0, 2000);
    if (r.custom?.[a.id]) d.custom[a.id] = safePair(r.custom[a.id]);
  }
  for (const a of domain.attributes)
    if (r.custom?.[a.id]) d.custom[a.id] = safePair(r.custom[a.id]);
  d.lockedIds = Array.isArray(r.lockedIds)
    ? r.lockedIds.filter((x) => domain.attributes.some((a) => a.id === x))
    : [];
  d.name = typeof r.name === "string" ? r.name.slice(0, 100) : "";
  d.negative = safePair(r.negative);
  for (const l of ["zh", "en"] as const)
    if (typeof r.manualPrompt?.[l] === "string")
      d.manualPrompt[l] = r.manualPrompt[l]!.slice(0, 20000);
  return d;
}
export function safePair(v: unknown): Pair {
  const x = v as Pair | undefined;
  return {
    zh: typeof x?.zh === "string" ? x.zh.slice(0, 2000) : "",
    en: typeof x?.en === "string" ? x.en.slice(0, 2000) : "",
  };
}
export function validateDomain(d: Domain) {
  const ids = new Set<string>(),
    sec = new Set(d.sections.map((s) => s.id));
  for (const a of d.attributes) {
    if (ids.has(a.id) || !sec.has(a.sectionId))
      throw Error("重复属性或未知分类: " + a.id);
    ids.add(a.id);
    if (a.range && (!(a.range.max > a.range.min) || a.range.step <= 0))
      throw Error("无效范围");
    if (
      a.options &&
      new Set(a.options.map((o) => o.id)).size !== a.options.length
    )
      throw Error("重复选项");
  }
  const visit = (id: string, stack: string[]) => {
    if (stack.includes(id)) throw Error("循环依赖");
    const a = d.attributes.find((x) => x.id === id)!;
    for (const ref of references(a.visibleWhen)) {
      if (!ids.has(ref)) throw Error("未知条件引用");
      visit(ref, [...stack, id]);
    }
  };
  for (const id of ids) visit(id, []);
}
