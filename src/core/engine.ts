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
export type PromptFormat = "keywords" | "natural" | "structured";
export function compile(
  domain: Domain,
  draft: Draft,
  lang: Lang,
  format: PromptFormat = "keywords",
) {
  const fragments: string[] = [],
    missing: string[] = [];
  const entries: {
    id: string;
    section: string;
    label: string;
    description: string;
  }[] = [];
  let field: Attribute;
  const add = (description: string) => {
    fragments.push(description);
    entries.push({
      id: field.id,
      section: field.sectionId,
      label: field.label[lang],
      description,
    });
  };
  const word = (p: Pair, label: string) => {
    if (!p[lang] && p[lang === "zh" ? "en" : "zh"]) missing.push(label);
    return p[lang] || p[lang === "zh" ? "en" : "zh"] || "";
  };
  for (const a of domain.attributes) {
    if (!visible(a, draft, domain)) continue;
    field = a;
    const v = draft.selections[a.id],
      custom = draft.custom[a.id];
    const own = custom && word(custom, a.label[lang]);
    if (own && a.type !== "multi") {
      add(own);
      continue;
    }
    if (present(v)) {
      if (a.type === "single" || a.type === "multi") {
        const ids = Array.isArray(v) ? v : [v];
        for (const opt of a.options || [])
          if (ids.includes(opt.id)) {
            const w = word(opt.prompt, a.label[lang]);
            if (w) add(w);
          }
      } else if (a.type === "slider" && typeof v === "number") {
        const w = sliderWord(a, v, lang);
        if (w) add(w);
      } else if (a.type === "number" || a.type === "color")
        add(lang === "zh" ? `${a.label.zh}：${v}` : `${a.label.en}: ${v}`);
      else if (a.type === "text" && typeof v === "string") {
        add(v);
        missing.push(a.label[lang]);
      }
    }
    if (own) add(own);
  }
  const join = (words: string[]) =>
    [...new Set(words)].join(lang === "zh" ? "，" : ", ");
  let text = join(fragments);
  if (format === "structured" && entries.length) {
    const groups = domain.sections
      .map((section) => ({
        id: section.id,
        label: section.label[lang],
        attributes: entries
          .filter((e) => e.section === section.id)
          .map(({ id, label, description }) => ({ id, label, description })),
      }))
      .filter((g) => g.attributes.length);
    text = JSON.stringify(
      { domain: domain.id, language: lang, groups },
      null,
      2,
    );
  }
  if (format === "natural" && entries.length) {
    const buckets =
      domain.id === "character"
        ? [
            [["identity", "body"], "主体设定", "Subject"],
            [
              [
                "face",
                "eyes",
                "brows",
                "nose",
                "mouth",
                "ears",
                "hair",
                "skin",
              ],
              "外貌特征",
              "Appearance",
            ],
            [["outfit"], "服饰装备", "Clothing and equipment"],
            [["pose"], "神态与动作", "Expression and pose"],
          ]
        : [
            [["species", "structure"], "主体与形态", "Subject and silhouette"],
            [
              ["head", "limbs", "appendages"],
              "构造特征",
              "Anatomical features",
            ],
            [["surface", "behavior"], "材质与气质", "Surface and demeanor"],
          ];
    const all = [
      ...buckets,
      [["visual"], "视觉风格", "Art direction"],
      [["output"], "构图与场景", "Composition"],
    ];
    const used = new Set<string>();
    const lines: string[] = [];
    for (const [sections, zh, en] of all as [string[], string, string][]) {
      const e = entries.filter((x) => sections.includes(x.section));
      e.forEach((x) => used.add(x.section));
      if (!e.length) continue;
      const words = e.map((x) => {
        if (
          /^#[a-f0-9]{6}$/i.test(String(draft.selections[x.id])) &&
          !draft.custom[x.id]
        ) {
          const hex = String(draft.selections[x.id]);
          const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
          const colors: { rgb: number[]; zh: string; en: string }[] = [
            { rgb: [18, 18, 20], zh: "黑色", en: "black" },
            { rgb: [245, 245, 240], zh: "白色", en: "white" },
            { rgb: [135, 135, 135], zh: "灰色", en: "gray" },
            { rgb: [157, 74, 57], zh: "红棕色", en: "reddish brown" },
            { rgb: [100, 65, 42], zh: "深棕色", en: "dark brown" },
            { rgb: [225, 175, 135], zh: "浅暖色", en: "light warm tone" },
            { rgb: [174, 130, 96], zh: "棕褐色", en: "tan" },
            { rgb: [215, 180, 85], zh: "金黄色", en: "golden" },
            { rgb: [76, 108, 76], zh: "绿色", en: "green" },
            { rgb: [50, 85, 140], zh: "蓝色", en: "blue" },
            { rgb: [148, 92, 148], zh: "紫色", en: "purple" },
            { rgb: [190, 54, 55], zh: "红色", en: "red" },
            { rgb: [84, 150, 158], zh: "青色", en: "teal" },
          ];
          const distance = (c: (typeof colors)[number]) =>
            c.rgb.reduce((sum, v, i) => sum + (v - rgb[i]) ** 2, 0);
          const near = [...colors].sort((a, b) => distance(a) - distance(b))[0];
          return lang === "zh"
            ? x.label + "为" + near.zh + "（" + hex + "）"
            : x.label + ": " + near.en + " (" + hex + ")";
        }
        return x.description;
      });
      const description = join(words);
      if (zh === "主体设定" && domain.id === "character") {
        const find = (id: string) => e.find((x) => x.id === id)?.description;
        const gender = find("gender"),
          age = find("age"),
          build = find("build"),
          height = find("heightCm");
        const remainder = e
          .filter((x) => !["gender", "age", "build", "heightCm"].includes(x.id))
          .map((x) => x.description);
        if (lang === "zh") {
          const prefix =
            gender && age
              ? "设计一位" + (age === "成年人" ? "成年" : age) + gender
              : "设计一位人物";
          const parts = [
            ...(!gender || !age
              ? [age, gender].filter((x): x is string => !!x)
              : []),
            ...(height
              ? [
                  typeof draft.selections.heightCm === "number" &&
                  !draft.custom.heightCm
                    ? `身高约${draft.selections.heightCm}厘米`
                    : height,
                ]
              : []),
            ...(build ? ["身材" + build] : []),
            ...remainder,
          ];
          lines.push(prefix + (parts.length ? "，" + join(parts) : "") + "。");
        } else {
          const subject = gender && age ? age + " " + gender : "character";
          const parts = [
            ...(!gender || !age
              ? [age, gender].filter((x): x is string => !!x)
              : []),
            ...(height
              ? [
                  typeof draft.selections.heightCm === "number" &&
                  !draft.custom.heightCm
                    ? `${draft.selections.heightCm} cm tall`
                    : height,
                ]
              : []),
            ...(build ? [build] : []),
            ...remainder,
          ];
          lines.push(
            "Design " +
              (/^[aeiou]/i.test(subject) ? "an " : "a ") +
              subject +
              (parts.length ? " with " + join(parts) : "") +
              ".",
          );
        }
        continue;
      }
      if (lang === "zh") {
        const prefixes: Record<string, string> = {
          主体设定: "设计一位人物，主体设定为",
          外貌特征: "外貌呈现为",
          服饰装备: "服饰与装备采用",
          神态与动作: "神态与动作表现为",
          主体与形态: "设计一种生物，主体形态为",
          构造特征: "构造特征包括",
          材质与气质: "材质和整体气质为",
          视觉风格: "画面采用",
          构图与场景: "构图和场景设定为",
        };
        lines.push((prefixes[zh] ?? zh + "：") + description + "。");
      } else {
        const prefixes: Record<string, string> = {
          Subject: "Design a character with these attributes: ",
          Appearance: "Depict the following appearance: ",
          "Clothing and equipment":
            "Use the following clothing and equipment: ",
          "Expression and pose": "Show the following expression and pose: ",
          "Subject and silhouette": "Design a creature with this silhouette: ",
          "Anatomical features": "Include these anatomical features: ",
          "Surface and demeanor": "Depict the following surface and demeanor: ",
          "Art direction": "Use this art direction: ",
          Composition: "Compose the image with: ",
        };
        lines.push((prefixes[en] ?? en + ": ") + description + ".");
      }
    }
    for (const section of domain.sections) {
      if (used.has(section.id)) continue;
      const e = entries.filter((x) => x.section === section.id);
      if (e.length)
        lines.push(
          section.label[lang] +
            (lang === "zh" ? "：" : ": ") +
            join(e.map((x) => x.description)) +
            (lang === "zh" ? "。" : "."),
        );
    }
    text = lines.join("\n");
  }
  return {
    text,
    missing: [...new Set(missing)],
  };
}
export function warnings(domain: Domain, draft: Draft, lang: Lang = "zh") {
  const result = domain.attributes
    .filter((a) => visible(a, draft, domain))
    .flatMap((a) =>
      (a.conflicts || [])
        .filter((c) => condition(c.when, draft.selections))
        .map((c) => c.message[lang]),
    );
  const v = draft.selections;
  if (
    v.framing === "close" &&
    (v.purpose === "sprite" || v.purpose === "sheet")
  )
    result.push(
      lang === "zh"
        ? "近景特写可能不适合游戏素材或全身设定图，请确认构图。"
        : "A close-up may not suit sprites or full-body design sheets; check framing.",
    );
  if (v.framing === "close" && v.pose === "run")
    result.push(
      lang === "zh"
        ? "面部特写可能无法完整呈现奔跑动作。"
        : "A close-up may not show the running pose.",
    );
  return result;
}
export function randomize(
  domain: Domain,
  draft: Draft,
  section?: string | string[],
  rng = Math.random,
): Draft {
  const out = clone(draft);
  for (const a of domain.attributes) {
    if (
      (section &&
        !(Array.isArray(section) ? section : [section]).includes(
          a.sectionId,
        )) ||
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
  if (
    r.resultImage !== undefined &&
    (typeof r.resultImage !== "string" ||
      r.resultImage.length > 2_800_000 ||
      !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(
        r.resultImage,
      ))
  )
    throw Error("成图回填格式不合法");
  if (r.resultImage) d.resultImage = r.resultImage;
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
