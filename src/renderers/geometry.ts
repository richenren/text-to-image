import type { Draft } from "../core/types";
import { hairLayers, shade } from "./portraitLayers";
const color = (v: unknown, f: string) =>
  typeof v === "string" && /^#[a-f0-9]{6}$/i.test(v) ? v : f;
const value = (d: Draft, id: string, f = 50) =>
  typeof d.selections[id] === "number"
    ? Math.max(0, Math.min(100, d.selections[id] as number))
    : f;
const shapeParams: Record<string, Record<string, number>> = {
  oval: { faceWidth: 50, faceLength: 50, jaw: 40 },
  round: { faceWidth: 75, faceLength: 25, jaw: 55 },
  square: { faceWidth: 65, faceLength: 45, jaw: 85 },
  heart: { faceWidth: 65, faceLength: 55, jaw: 15 },
  long: { faceWidth: 28, faceLength: 80, jaw: 45 },
};
const pick = (
  d: Draft,
  group: string,
  id: string,
  map: Record<string, number>,
  fallback = 50,
) => value(d, id, map[String(d.selections[group])] ?? fallback);
export function faceGeometry(d: Draft, side = false, handles = true) {
  const female = d.selections.gender === "woman",
    male = d.selections.gender === "man";
  const sp = shapeParams[String(d.selections.faceShape)] || {};
  const n = (id: string) => value(d, id, sp[id] ?? 50),
    f = value(d, "faceWidth", sp.faceWidth ?? (female ? 45 : male ? 57 : 50)),
    l = n("faceLength"),
    jaw = value(d, "jaw", sp.jaw ?? (female ? 30 : male ? 65 : 50)),
    eye = pick(d, "eyeShape", "eyeSize", {
      round: 78,
      phoenix: 38,
      hooded: 32,
    }),
    space = n("eyeSpacing"),
    fore = n("forehead"),
    cheek = n("cheek"),
    nose = pick(d, "noseShape", "noseWidth", {
      wide: 85,
      button: 25,
      upturned: 35,
    }),
    nl = n("noseLength"),
    bridge = pick(d, "noseShape", "noseBridge", { aquiline: 85, button: 28 }),
    tip = n("noseTip"),
    lip = pick(d, "mouthShape", "lipThick", { thin: 20, full: 82 }),
    mw = pick(d, "mouthShape", "mouthWidth", { wide: 85, small: 25 }),
    mc = n("mouthCorner"),
    ear = n("earSize"),
    ea = n("earAngle"),
    brow = n("browThick"),
    arc = pick(d, "browShape", "browArc", {
      straight: 12,
      arch: 86,
      sword: 65,
      soft: 45,
    });
  const skin = color(d.selections.skinColor, "#dcb99c"),
    hair = color(d.selections.hairColor, "#34343e"),
    iris = color(d.selections.eyeColor, "#556d69"),
    bc = color(d.selections.browColor, hair);
  const top = 54 - (fore - 50) * 0.2,
    chin = 223 + (l - 50) * 0.45,
    half = 46 + f * 0.3,
    jw = 22 + jaw * 0.34,
    ex = 31 + (space - 50) * 0.22,
    ey = 125,
    ew = 11 + eye * 0.09,
    eh = 3.4 + eye * 0.061,
    ny = 155 + (nl - 50) * 0.26,
    nw = 5 + nose * 0.14,
    my = ny + 29,
    ml = 10 + mw * 0.17;
  const shadows = shade(skin, -29),
    highlights = shade(skin, 26);
  const layers = hairLayers(
    d.selections.hair,
    d.selections.hairTexture,
    side,
    top,
    half,
    chin,
    hair,
  );
  const h = (id: string, x: number, y: number) =>
    handles
      ? `<circle data-handle="${id}" cx="${x}" cy="${y}" r="4" fill="#fbfaf4" stroke="#438276" stroke-width="1.5" style="cursor:ew-resize"/>`
      : "";
  const guides =
    '<g stroke="#708984" opacity=".25" stroke-dasharray="3 5"><path d="M150 25V268M45 126H255M45 184H255"/></g>';
  if (side) {
    const forehead = 180 + f * 0.15,
      nt = forehead + 12 + bridge * 0.22,
      chinX = 168 + jaw * 0.19,
      earX = 114 - ea * 0.1;
    return `<g>${guides}${layers.back}<path d="M103 218L109 265L175 265L171 223" fill="${skin}" stroke="#786853"/><path d="M95 113Q82 ${top} 143 ${top}Q${forehead} ${top + 2} ${forehead} 108L${forehead - 3} 126Q${forehead + bridge * 0.07} 139 ${nt} ${ny - 3}Q${nt + 3} ${ny + 3} ${forehead - 5} ${ny + 7}L${forehead - 3} ${my - 6}Q${forehead + lip * 0.12} ${my} ${forehead - 4} ${my + 5}Q${chinX + 7} ${chin - 8} ${chinX} ${chin}Q116 ${chin + 2} 101 175Z" fill="${skin}" stroke="#786853" stroke-width="1.8"/><ellipse cx="${earX}" cy="148" rx="${10 + ea * 0.05}" ry="${12 + ear * 0.14}" fill="${skin}" stroke="#8b735e"/><path d="M${forehead - 28} 119Q${forehead - 15} ${111 - arc * 0.06} ${forehead - 3} 119" fill="none" stroke="${bc}" stroke-width="${2 + brow * 0.04}"/><path d="M${forehead - 22} 129Q${forehead - 10} ${129 - eh} ${forehead - 4} 129Q${forehead - 10} ${129 + eh * 0.65} ${forehead - 22} 129Z" fill="#fff9ee" stroke="#765e4d"/><ellipse cx="${forehead - 9}" cy="129" rx="3" ry="${3 + eye * 0.035}" fill="${iris}"/><path d="M${forehead - 14} ${my}L${forehead + lip * 0.09} ${my}" stroke="#995e58" stroke-width="${1 + lip * 0.045}"/>${layers.front}<path d="M117 150Q112 139 105 145Q103 155 114 162" fill="none" stroke="${shadows}" stroke-width="1.4"/><path d="M${forehead - 11} 144Q${forehead - 30} 165 ${chinX - 20} ${chin - 25}" fill="none" stroke="${shadows}" stroke-width="1.4" opacity=".55"/>${h("noseBridge", nt, ny)}${h("jaw", chinX, chin)}${h("earSize", earX, 148)}${h("lipThick", forehead + 7, my)}${h("forehead", forehead, top + 10)}</g>`;
  }
  const earY = 145,
    earR = 11 + ear * 0.1,
    earX = half + ea * 0.07;
  const eyes = [150 - ex, 150 + ex]
    .map((x, i) => {
      const tilt =
        d.selections.eyeShape === "phoenix"
          ? i === 0
            ? -3
            : 3
          : d.selections.eyeShape === "down"
            ? i === 0
              ? 3
              : -3
            : 0;
      return `<path d="M${x - ew} ${ey + tilt} Q${x} ${ey - eh * 1.5} ${x + ew} ${ey - tilt} Q${x} ${ey + eh} ${x - ew} ${ey + tilt}Z" fill="#fff9ee" stroke="#735e50" stroke-width="1.0"/><path d="M${x - ew} ${ey + tilt}Q${x} ${ey - eh * 1.6} ${x + ew} ${ey - tilt}" stroke="${bc}" stroke-width="${female ? 2.3 : 1.7}" fill="none" stroke-linecap="round"/><path d="M${x - ew + 2} ${ey - 4}Q${x} ${ey - eh * 1.7 - 3} ${x + ew - 2} ${ey - 5}" stroke="${shadows}" stroke-width=".9" fill="none"/><circle cx="${x}" cy="${ey - 1}" r="${4 + eye * 0.046}" fill="${iris}"/><circle cx="${x}" cy="${ey - 1}" r="${2 + eye * 0.021}" fill="#242a2a"/><circle cx="${x - 2}" cy="${ey - 3}" r="1.7" fill="#fff"/><path d="M${x - ew - 2} 108Q${x} ${107 - arc * 0.16} ${x + ew + 2} 108" stroke="${bc}" stroke-width="${2 + brow * 0.055}" fill="none" stroke-linecap="round"/>`;
    })
    .join("");
  const ears = [-1, 1]
    .map(
      (s) =>
        `<g transform="translate(${150 + s * earX} ${earY}) scale(${s} 1)"><path d="${d.selections.earShape === "pointed" ? `M-6 -10Q10 -15 15 -29Q17 0 5 ${earR}Q-10 10 -6 -10Z` : d.selections.earShape === "flat" ? `M-6 -${earR}Q8 -${earR * 0.8} 6 0Q6 ${earR} -6 ${earR}Z` : `M-6 -${earR}C15 -${earR} 15 ${earR} -6 ${earR}Z`}" fill="${skin}" stroke="${shadows}" stroke-width="1.3"/><path d="M-2 -9Q7 -7 3 8" fill="none" stroke="${shadows}" stroke-width="1.2"/></g>`,
    )
    .join("");
  return `<g>${guides}${layers.back}<path d="M122 ${chin - 5}L118 258Q90 264 80 278H220Q210 264 182 258L178 ${chin - 5}" fill="${skin}" stroke="#a08770"/><path d="M126 ${chin}Q150 ${chin + 22} 175 ${chin}L172 247Q150 252 128 242Z" fill="${shadows}" opacity=".42"/><path d="M80 278Q102 266 118 258Q150 291 182 258Q198 266 220 278V296H80Z" fill="#677e89" stroke="#506772" stroke-width="1.1"/>${ears}<path d="M${150 - half} 110 Q${150 - half - 5} ${top} 150 ${top} Q${150 + half + 5} ${top} ${150 + half} 110 Q${150 + half + (cheek - 50) * 0.15} 163 ${150 + jw} ${chin - 20} Q150 ${chin + 13} ${150 - jw} ${chin - 20}Q${150 - half - (cheek - 50) * 0.15} 163 ${150 - half} 110Z" fill="${skin}" stroke="#8c705d" stroke-width="1.6"/><path d="M${150 - half + 5} 112Q${150 - half + 4} 168 ${150 - jw} ${chin - 20}Q150 ${chin + 6} ${150 + jw} ${chin - 20}Q${150 + half - 5} 168 ${150 + half - 5} 112Q${150 + half - 15} 175 ${150 + jw - 4} ${chin - 28}Q150 ${chin - 1} ${150 - jw + 4} ${chin - 28}Q${150 - half + 15} 175 ${150 - half + 5} 112Z" fill="${shadows}" opacity=".35"/><ellipse cx="150" cy="100" rx="${half * 0.54}" ry="26" fill="${highlights}" opacity=".22"/><ellipse cx="112" cy="157" rx="17" ry="10" fill="#bd786a" opacity=".07"/><ellipse cx="188" cy="157" rx="17" ry="10" fill="#bd786a" opacity=".07"/>${layers.front}${eyes}<path d="M147 132Q142 149 ${150 - nw} ${ny}Q150 ${ny + 7} 154 ${ny - 3}Q149 149 153 132Z" fill="${shadows}" opacity=".25"/><path d="M150 132Q${150 - nw * 0.6} ${ny - 13} ${150 - nw} ${ny} Q150 ${ny + 6 + (tip - 50) * 0.07} ${150 + nw} ${ny}" fill="none" stroke="${shadows}" stroke-width="1.2"/><ellipse cx="150" cy="${ny - 3}" rx="4.5" ry="2" fill="${highlights}" opacity=".55"/><path d="M${150 - ml} ${my - (mc - 50) * 0.08} Q140 ${my - lip * 0.12} 150 ${my - 2} Q160 ${my - lip * 0.12} ${150 + ml} ${my - (mc - 50) * 0.08}Q150 ${my + lip * 0.2} ${150 - ml} ${my - (mc - 50) * 0.08}Z" fill="#ad746c" stroke="#94645d"/><path d="M${150 - ml} ${my}Q150 ${my + 1} ${150 + ml} ${my}" fill="none" stroke="#88534d"/>${h("faceWidth", 150 + half, 120)}${h("faceLength", 150, chin)}${h("jaw", 150 + jw, chin - 20)}${h("eyeSize", 150 + ex + ew, ey)}${h("eyeSpacing", 150 + ex, ey + 12)}${h("noseWidth", 150 + nw, ny)}${h("mouthWidth", 150 + ml, my)}${h("earSize", 150 + earX, earY)}${h("browArc", 150 + ex, 102)}</g>`;
}
export function bodyGeometry(d: Draft, handles = true) {
  const female = d.selections.gender === "woman",
    male = d.selections.gender === "man";
  const n = (id: string) => value(d, id),
    height = n("heightScale"),
    head = n("headRatio"),
    shoulder = value(d, "shoulder", female ? 39 : male ? 62 : 50),
    torso = n("torso"),
    chest = n("chestWidth"),
    waist = value(d, "waist", female ? 38 : male ? 52 : 50),
    hip = value(d, "hip", female ? 62 : male ? 45 : 50),
    arm = n("armLength"),
    leg = n("legLength");
  const adult = ["adult", "middle", "senior"].includes(
      String(d.selections.age),
    ),
    bust = adult ? n("chestSize") : 50,
    contour = adult ? String(d.selections.chestShape) : "",
    build =
      (
        {
          slim: -8,
          average: 0,
          athletic: 4,
          muscular: 11,
          stocky: 14,
          full: 11,
        } as Record<string, number>
      )[String(d.selections.build)] ?? 0;
  const top = 18 + (100 - height) * 0.29,
    hr = 12 + head * 0.072,
    neck = top + hr * 2 + 3,
    sy = neck + 13,
    wy = sy + 33 + torso * 0.32,
    hy = Math.min(wy + 24, 205),
    foot = 270 - (100 - leg) * 0.18,
    sw = 19 + shoulder * 0.26 + build * 0.4,
    cw = 16 + chest * 0.22 + build * 0.5 + (bust - 50) * 0.08,
    ww = 13 + waist * 0.21 + build * 0.55,
    hw = 16 + hip * 0.24 + build * 0.4,
    handY = Math.min(foot - 30, sy + 78 + arm * 0.48),
    skin = color(d.selections.skinColor, "#dcb99c"),
    shirt = color(d.selections.outfitColor, "#718e88");
  const hair = color(d.selections.hairColor, "#34343e"),
    shadeShirt = shade(shirt, -30);
  const h = (id: string, x: number, y: number) =>
    handles
      ? `<circle data-handle="${id}" cx="${x}" cy="${y}" r="4" fill="#fff" stroke="#438276" stroke-width="1.5" style="cursor:ew-resize"/>`
      : "";
  const limb = [-1, 1]
    .map(
      (s) =>
        `<path d="M${150 + s * sw} ${sy} Q${150 + s * (sw + 15)} ${sy + 25} ${150 + s * (sw + 13)} ${handY}L${150 + s * (sw + 3)} ${handY + 6} L${150 + s * (sw - 6)} ${sy + 40}Z" fill="${shirt}" stroke="#415b59"/><ellipse cx="${150 + s * (sw + 8)}" cy="${handY + 8}" rx="6" ry="9" fill="${skin}" stroke="#8e7666"/><path d="M${150 + s * (hw - 2)} ${hy - 2} Q${150 + s * (hw - 4)} ${(hy + foot) / 2} ${150 + s * 23} ${foot} L${150 + s * 7} ${foot} L${150 + s * 5} ${(hy + foot) / 2} L150 ${hy + 7}Z" fill="#52626b" stroke="#394a51"/><path d="M${150 + s * 23} ${foot - 1}L${150 + s * 29} ${foot + 8}L${150 + s * 7} ${foot + 8}L${150 + s * 7} ${foot - 1}Z" fill="#394a51"/>`,
    )
    .join("");
  const bulge = contour === "round" ? 8 : contour === "sloped" ? 2 : 5;
  const hs = String(d.selections.hair ?? "short");
  const hairBack = ["long", "wave", "braid"].includes(hs)
    ? `<path d="M${150 - hr * 0.85} ${top + hr * 0.55}Q${150 - hr - 8} ${top + hr * 2.5} ${150 - hr - 5} ${sy + 22}L${150 + hr + 4} ${sy + 22}Q${150 + hr + 8} ${top + hr * 2.5} ${150 + hr * 0.85} ${top + hr * 0.55}Z" fill="${hair}" stroke="${shade(hair, -18)}"/>`
    : hs === "ponytail"
      ? `<path d="M${150 + hr * 0.55} ${top + 5}Q${150 + hr + 20} ${top + 2} ${150 + hr + 14} ${top + hr * 2.5}Q${150 + hr + 6} ${top + hr * 3.2} ${150 + hr + 4} ${sy + 9}L${150 + hr - 3} ${top + hr * 2}Z" fill="${hair}"/>`
      : hs === "bun"
        ? `<circle cx="150" cy="${top - 3}" r="${hr * 0.45}" fill="${hair}"/>`
        : "";
  return `<g><g stroke="#748d84" opacity=".3" stroke-dasharray="4 5"><path d="M150 18V284M55 ${sy}H245M55 ${wy}H245M55 ${hy}H245M55 ${foot}H245"/></g>${limb}${hairBack}<path d="M${150 - hr * 0.78} ${top + hr * 0.7}Q${150 - hr} ${top - 2} 150 ${top}Q${150 + hr} ${top - 2} ${150 + hr * 0.78} ${top + hr * 0.7}L${150 + hr * 0.64} ${top + hr * 1.58}Q150 ${top + hr * 2.18} ${150 - hr * 0.64} ${top + hr * 1.58}Z" fill="${skin}" stroke="#877365"/>${d.selections.hair === "bald" ? "" : `<path d="M${150 - hr * 0.79} ${top + hr}Q${150 - hr} ${top - 7} 150 ${top - 3}Q${150 + hr} ${top - 3} ${150 + hr * 0.79} ${top + hr}Q150 ${top + hr * 0.35} ${150 - hr * 0.79} ${top + hr}Z" fill="${hair}"/>`}<path d="M${150 - hr * 0.5} ${top + hr * 1.1}h${hr * 0.26}M${150 + hr * 0.23} ${top + hr * 1.1}h${hr * 0.26}" stroke="#63554a" stroke-width=".8"/><path d="M147 ${top + hr * 1.65}Q150 ${top + hr * 1.7} 153 ${top + hr * 1.65}" stroke="#9d7168" stroke-width=".8" fill="none"/><path d="M142 ${neck - 6}V${sy}H158V${neck - 6}" fill="${skin}"/><path d="M142 ${sy - 6}Q${150 - sw + 10} ${sy - 9} ${150 - sw} ${sy}Q${150 - cw} ${sy + bulge + 24} ${150 - ww} ${wy}Q${150 - hw} ${hy - 8} ${150 - hw} ${hy}Q150 ${hy + 10} ${150 + hw} ${hy}Q${150 + hw} ${hy - 8} ${150 + ww} ${wy}Q${150 + cw} ${sy + bulge + 24} ${150 + sw} ${sy}Q${150 + sw - 10} ${sy - 9} 158 ${sy - 6}Q150 ${sy + 6} 142 ${sy - 6}Z" fill="${shirt}" stroke="#415b59" stroke-width="1.3"/><path d="M${150 - sw + 4} ${sy + 4}Q${150 - cw + 7} ${sy + 28} ${150 - ww + 4} ${wy}L${150 - hw + 5} ${hy}L${150 - hw} ${hy}Q${150 - ww} ${wy} ${150 - sw} ${sy}Z" fill="${shadeShirt}" opacity=".55"/><path d="M150 ${sy + 8}V${hy - 3}M${150 - ww} ${wy}Q150 ${wy + 5} ${150 + ww} ${wy}" stroke="${shadeShirt}" opacity=".55" fill="none"/>${h("headRatio", 150 + hr, top + hr)}${h("heightScale", 150, top)}${h("shoulder", 150 + sw, sy)}${h("chestWidth", 150 + cw, sy + 25)}${h("waist", 150 + ww, wy)}${h("hip", 150 + hw, hy)}${h("torso", 150, wy)}${h("armLength", 150 + sw + 8, handY)}${h("legLength", 150 + 23, foot)}</g>`;
}
export function svgDocument(content: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="900" height="900"><rect width="300" height="300" fill="#f4f0e5"/>${content}</svg>`;
}
export async function pngBlob(svg: string): Promise<Blob> {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    img.src = url;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = 900;
    c.height = 900;
    c.getContext("2d")!.drawImage(img, 0, 0, 900, 900);
    return await new Promise<Blob>((res, rej) =>
      c.toBlob((b) => (b ? res(b) : rej(Error("PNG 导出失败"))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
