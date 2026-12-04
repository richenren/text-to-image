export type Lang = "zh" | "en";
export type Pair = { zh: string; en: string };
export type Value = string | string[] | number | null;
export type Condition =
  | { field: string; equals?: Value; in?: Value[]; exists?: boolean }
  | { and: Condition[] }
  | { or: Condition[] }
  | { not: Condition };
export type Option = {
  id: string;
  label: Pair;
  prompt: Pair;
  preview?: string;
  parameterValues?: Record<string, number>;
};
export type Kind = "single" | "multi" | "slider" | "number" | "color" | "text";
export type Attribute = {
  id: string;
  sectionId: string;
  type: Kind;
  label: Pair;
  order: number;
  options?: Option[];
  range?: { min: number; max: number; step: number };
  words?: Pair[];
  visibleWhen?: Condition;
  conflicts?: { when: Condition; message: Pair }[];
  randomizable?: boolean;
  customizable?: boolean;
  adultOnly?: boolean;
  preview?: string;
  keywords?: string[];
  quick?: boolean;
  presentation?: "visual" | "text";
};
export type Section = { id: string; label: Pair };
export type Domain = {
  id: string;
  label: Pair;
  version: number;
  sections: Section[];
  attributes: Attribute[];
  presets: { id: string; label: Pair; values: Record<string, Value> }[];
};
export type Draft = {
  selections: Record<string, Value>;
  custom: Record<string, Pair>;
  lockedIds: string[];
  manualPrompt: Partial<Record<Lang, string>>;
  negative: Pair;
  name: string;
  resultImage?: string;
};
export type UserAttribute = Attribute & { domainId: string };
export type UserSection = Section & { domainId: string };
export type Saved = {
  id: string;
  domainId: string;
  draft: Draft;
  updated: number;
  attributes?: UserAttribute[];
  sections?: UserSection[];
};
export const pair = (zh = "", en = ""): Pair => ({ zh, en });
export const emptyDraft = (): Draft => ({
  selections: {},
  custom: {},
  lockedIds: [],
  manualPrompt: {},
  negative: pair(),
  name: "",
  resultImage: undefined,
});
export const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
