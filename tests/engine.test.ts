import { describe, it, expect } from "vitest";
import {
  compile,
  domainOf,
  visible,
  randomize,
  normalizeDraft,
  validateDomain,
  warnings,
} from "../src/core/engine";
import { illustration } from "../src/renderers/optionIllustration";
import { creatureArt } from "../src/renderers/creatureArt";
import { emptyDraft, type Domain } from "../src/core/types";
import {
  sanitizeLibrary,
  parseFile,
  mergeLibrary,
  validateSaved,
} from "../src/core/imports";
import {
  faceGeometry,
  bodyGeometry,
  svgDocument,
} from "../src/renderers/geometry";
const char = domainOf("character"),
  monster = domainOf("monster");
describe("configuration and compiler", () => {
  it("validates both domains and all presets, supports third-domain fixture", () => {
    for (const d of [char, monster]) {
      expect(() => validateDomain(d)).not.toThrow();
      for (const p of d.presets) {
        const draft = normalizeDraft(
          { ...emptyDraft(), selections: p.values },
          d,
        );
        expect(compile(d, draft, "zh").text).not.toBe("");
        expect(compile(d, draft, "en").text).not.toBe("");
      }
    }
    const fixture: Domain = {
      id: "scene",
      label: { zh: "场景", en: "Scene" },
      version: 1,
      sections: [{ id: "scene", label: { zh: "场景", en: "Scene" } }],
      attributes: [
        {
          id: "weather",
          sectionId: "scene",
          type: "single",
          label: { zh: "天气", en: "Weather" },
          order: 1,
          options: [
            {
              id: "rain",
              label: { zh: "雨", en: "Rain" },
              prompt: { zh: "细雨", en: "drizzle" },
            },
          ],
        },
      ],
      presets: [],
    };
    validateDomain(fixture);
    expect(
      compile(
        fixture,
        { ...emptyDraft(), selections: { weather: "rain" } },
        "en",
      ).text,
    ).toBe("drizzle");
  });
  it("starts blank and distinguishes implicit unset from explicit none", () => {
    const d = emptyDraft();
    expect(compile(monster, d, "zh").text).toBe("");
    d.selections.wingShape = "none";
    expect(compile(monster, d, "en").text).toBeTruthy();
    delete d.selections.wingShape;
    expect(compile(monster, d, "en").text).toBe("");
  });
  it("suppresses hidden fields and restores values", () => {
    const d = {
      ...emptyDraft(),
      selections: {
        species: "dragon",
        wingShape: "bat",
        structure: "biped",
        limbCount: 3,
      },
    };
    expect(warnings(monster, d)).toHaveLength(1);
    const before = compile(monster, d, "en").text;
    d.selections.species = "amorphous";
    expect(compile(monster, d, "en").text).not.toContain("bat");
    expect(warnings(monster, d)).toHaveLength(0);
    d.selections.species = "dragon";
    expect(compile(monster, d, "en").text).toBe(before);
  });
  it("suppresses adult-only attributes for absent or non-adult age even on import", () => {
    const d = normalizeDraft(
      {
        ...emptyDraft(),
        selections: { chestSize: 90, chestShape: "round", age: "teen" },
      },
      char,
    );
    const a = char.attributes.find((x) => x.id === "chestSize")!;
    expect(visible(a, d, char)).toBe(false);
    const teen = compile(char, d, "en").text;
    expect(teen).not.toContain("chest");
    const before = bodyGeometry(d);
    d.selections.chestSize = 10;
    expect(bodyGeometry(d)).toBe(before);
    d.selections.age = "adult";
    expect(visible(a, d, char)).toBe(true);
    expect(compile(char, d, "en").text).not.toBe(teen);
  });
  it("falls back to source language without pretending translation", () => {
    const d = emptyDraft();
    d.custom.faceShape = { zh: "原创《<test>》", en: "" };
    expect(compile(char, d, "en")).toEqual({
      text: "原创《<test>》",
      missing: ["Face shape"],
    });
  });
  it("random selection respects lock and hidden fields", () => {
    const d = {
      ...emptyDraft(),
      selections: { species: "amorphous" },
      lockedIds: ["species"],
    };
    const next = randomize(monster, d, undefined, () => 0.5);
    expect(next.selections.species).toBe("amorphous");
    expect(next.selections.wingShape).toBeUndefined();
    expect(warnings(monster, next)).toHaveLength(0);
  });
  it("rejects cycles and unknown sections", () => {
    const bad = {
      ...char,
      attributes: [
        {
          ...char.attributes[0]!,
          visibleWhen: { field: char.attributes[0]!.id, exists: true },
        },
      ],
    };
    expect(() => validateDomain(bad)).toThrow();
  });
});
describe("import and geometry safety", () => {
  it("validates schema version, unsafe images, built-in collision", () => {
    expect(() => parseFile('{"schemaVersion":2}')).toThrow();
    const attr = {
      id: "user_test",
      domainId: "character",
      sectionId: "face",
      type: "single",
      label: { zh: "测试", en: "Test" },
      order: 2,
      options: [
        {
          id: "opt",
          label: { zh: "甲", en: "A" },
          prompt: { zh: "甲", en: "A" },
        },
      ],
    };
    const lib = sanitizeLibrary({ attributes: [attr], sections: [] });
    expect(lib.attributes).toHaveLength(1);
    expect(() =>
      sanitizeLibrary({ attributes: [{ ...attr, id: "faceShape" }] }),
    ).toThrow();
    expect(() =>
      sanitizeLibrary({
        attributes: [
          {
            ...attr,
            options: [{ ...attr.options[0], preview: "javascript:alert(1)" }],
          },
        ],
      }),
    ).toThrow();
    expect(mergeLibrary(lib, lib).attributes).toHaveLength(1);
    const saved = validateSaved(
      {
        domainId: "character",
        draft: {
          ...emptyDraft(),
          selections: { user_test: "opt", faceWidth: 999 },
        },
      },
      lib,
    );
    expect(saved.draft.selections).toEqual({ user_test: "opt" });
  });
  it("generates finite original SVG at extremes and responds to adjustments", () => {
    for (const n of [0, 100]) {
      const d = {
        ...emptyDraft(),
        selections: Object.fromEntries(
          char.attributes
            .filter((a) => a.type === "slider")
            .map((a) => [a.id, n]),
        ),
      };
      for (const svg of [
        faceGeometry(d),
        faceGeometry(d, true),
        bodyGeometry(d),
      ]) {
        expect(svgDocument(svg)).not.toMatch(/NaN|Infinity|undefined/);
        expect(svg).toContain("data-handle");
      }
    }
    expect(
      faceGeometry({ ...emptyDraft(), selections: { faceWidth: 100 } }),
    ).not.toBe(faceGeometry(emptyDraft()));
  });
});

describe("V0.2 product workflow", () => {
  it("formats natural and structured prompts without hidden or invented values", () => {
    const d = {
      ...emptyDraft(),
      selections: {
        gender: "woman",
        age: "adult",
        faceShape: "oval",
        style: "real",
        background: "forest",
      },
    };
    const natural = compile(char, d, "zh", "natural").text;
    expect(natural).toContain("设计一位成年女性");
    expect(natural).toContain("鹅蛋脸");
    expect(natural).not.toContain("身高");
    const structured = JSON.parse(compile(char, d, "en", "structured").text);
    expect(
      structured.groups.flatMap((g: any) => g.attributes).map((a: any) => a.id),
    ).toEqual(["gender", "age", "faceShape", "style", "background"]);
    expect(compile(char, emptyDraft(), "zh", "structured").text).toBe("");
  });
  it("warns on conflicting framing without deleting user choices", () => {
    const d = {
      ...emptyDraft(),
      selections: { framing: "close", purpose: "sprite" },
    };
    expect(warnings(char, d)).toHaveLength(1);
    expect(d.selections.framing).toBe("close");
  });
  it("rejects unsafe result images while preserving V0.1 drafts", () => {
    expect(normalizeDraft(emptyDraft(), char).resultImage).toBeUndefined();
    expect(() =>
      normalizeDraft(
        { ...emptyDraft(), resultImage: "data:image/svg+xml;base64,AAAA" },
        char,
      ),
    ).toThrow();
    expect(
      normalizeDraft(
        { ...emptyDraft(), resultImage: "data:image/png;base64,AAAA" },
        char,
      ).resultImage,
    ).toBe("data:image/png;base64,AAAA");
  });
  it("uses distinct hair layers and gender silhouettes", () => {
    const d = {
      ...emptyDraft(),
      selections: { gender: "woman", hair: "long" },
    };
    expect(faceGeometry(d)).not.toBe(
      faceGeometry({ ...d, selections: { ...d.selections, hair: "ponytail" } }),
    );
    expect(faceGeometry(d, true)).not.toBe(
      faceGeometry(
        { ...d, selections: { ...d.selections, hair: "bald" } },
        true,
      ),
    );
    expect(bodyGeometry(d)).not.toBe(
      bodyGeometry({ ...d, selections: { ...d.selections, gender: "man" } }),
    );
  });
});

it("illustrates distinct backgrounds and ratios, with no generic fallback", () => {
  expect(illustration("background", "forest")).not.toBe(
    illustration("background", "city"),
  );
  expect(illustration("ratio", "wide")).not.toBe(
    illustration("ratio", "square"),
  );
  expect(illustration("purpose", "sprite")).toBe("");
  expect(creatureArt("species", "dragon")).not.toBe(
    creatureArt("species", "beast"),
  );
});
