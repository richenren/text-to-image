import type { Draft } from "../core/types";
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
  const sp = shapeParams[String(d.selections.faceShape)] || {};
  const n = (id: string) => value(d, id, sp[id] ?? 50),
    f = n("faceWidth"),
    l = n("faceLength"),
    jaw = n("jaw"),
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
    hair = color(d.selections.hairColor, "#45433f"),
    iris = color(d.selections.eyeColor, "#556d69"),
    bc = color(d.selections.browColor, hair);
  const top = 54 - (fore - 50) * 0.2,
    chin = 223 + (l - 50) * 0.45,
    half = 53 + f * 0.31,
    jw = 25 + jaw * 0.38,
    ex = 31 + (space - 50) * 0.22,
    ey = 126,
    ew = 12 + eye * 0.11,
    eh = 4 + eye * 0.085,
    ny = 155 + (nl - 50) * 0.26,
    nw = 5 + nose * 0.14,
    my = ny + 29,
    ml = 10 + mw * 0.17;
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
    return `<g>${guides}<path d="M103 218L109 265L175 265L171 223" fill="${skin}" stroke="#786853"/><path d="M95 113Q82 ${top} 143 ${top}Q${forehead} ${top + 2} ${forehead} 108L${forehead - 3} 126Q${forehead + bridge * 0.07} 139 ${nt} ${ny - 3}Q${nt + 3} ${ny + 3} ${forehead - 5} ${ny + 7}L${forehead - 3} ${my - 6}Q${forehead + lip * 0.12} ${my} ${forehead - 4} ${my + 5}Q${chinX + 7} ${chin - 8} ${chinX} ${chin}Q116 ${chin + 2} 101 175Z" fill="${skin}" stroke="#786853" stroke-width="1.8"/><ellipse cx="${earX}" cy="148" rx="${10 + ea * 0.05}" ry="${12 + ear * 0.14}" fill="${skin}" stroke="#8b735e"/><path d="M${forehead - 28} 119Q${forehead - 15} ${111 - arc * 0.06} ${forehead - 3} 119" fill="none" stroke="${bc}" stroke-width="${2 + brow * 0.04}"/><path d="M${forehead - 22} 129Q${forehead - 10} ${129 - eh} ${forehead - 4} 129Q${forehead - 10} ${129 + eh * 0.65} ${forehead - 22} 129Z" fill="#fff9ee" stroke="#765e4d"/><ellipse cx="${forehead - 9}" cy="129" rx="3" ry="${3 + eye * 0.035}" fill="${iris}"/><path d="M${forehead - 14} ${my}L${forehead + lip * 0.09} ${my}" stroke="#995e58" stroke-width="${1 + lip * 0.045}"/>${d.selections.hair === "bald" ? "" : `<path d="M91 127Q71 38 144 ${top - 10}Q190 44 ${forehead} 103Q164 93 141 81Q122 102 114 132Z" fill="${hair}"/>`}${h("noseBridge", nt, ny)}${h("jaw", chinX, chin)}${h("earSize", earX, 148)}${h("lipThick", forehead + 7, my)}${h("forehead", forehead, top + 10)}</g>`;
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
      return `<path d="M${x - ew} ${ey + tilt} Q${x} ${ey - eh * 1.5} ${x + ew} ${ey - tilt} Q${x} ${ey + eh} ${x - ew} ${ey + tilt}Z" fill="#fff9ee" stroke="#735e50" stroke-width="1.3"/><circle cx="${x}" cy="${ey - 1}" r="${4 + eye * 0.046}" fill="${iris}"/><circle cx="${x}" cy="${ey - 1}" r="${2 + eye * 0.021}" fill="#242a2a"/><circle cx="${x - 2}" cy="${ey - 3}" r="1.7" fill="#fff"/><path d="M${x - ew - 2} 108Q${x} ${107 - arc * 0.16} ${x + ew + 2} 108" stroke="${bc}" stroke-width="${2 + brow * 0.055}" fill="none" stroke-linecap="round"/>`;
    })
    .join("");
  const ears = [-1, 1]
    .map(
      (s) =>
        `<ellipse cx="${150 + s * earX}" cy="${earY}" rx="${earR * 0.6}" ry="${earR}" fill="${skin}" stroke="#9d7e67"/>`,
    )
    .join("");
  return `<g>${guides}<path d="M122 ${chin - 5}L118 258Q90 264 80 278H220Q210 264 182 258L178 ${chin - 5}" fill="${skin}" stroke="#a08770"/>${ears}<path d="M${150 - half} 110 Q${150 - half - 5} ${top} 150 ${top} Q${150 + half + 5} ${top} ${150 + half} 110 Q${150 + half + (cheek - 50) * 0.15} 163 ${150 + jw} ${chin - 20} Q150 ${chin + 13} ${150 - jw} ${chin - 20}Q${150 - half - (cheek - 50) * 0.15} 163 ${150 - half} 110Z" fill="${skin}" stroke="#8c705d" stroke-width="1.6"/>${d.selections.hair === "bald" ? "" : `<path d="M${150 - half - 2} 116Q${150 - half - 15} ${top - 16} 150 ${top - 14}Q${150 + half + 15} ${top - 16} ${150 + half + 2} 116Q184 ${top + 28} 157 ${top + 32}Q118 ${top + 40} ${150 - half - 2} 116Z" fill="${hair}"/>`}${eyes}<path d="M150 132Q${150 - nw * 0.6} ${ny - 13} ${150 - nw} ${ny} Q150 ${ny + 6 + (tip - 50) * 0.07} ${150 + nw} ${ny}" fill="none" stroke="#9c785c" stroke-width="1.8"/><path d="M${150 - ml} ${my - (mc - 50) * 0.08} Q140 ${my - lip * 0.12} 150 ${my - 2} Q160 ${my - lip * 0.12} ${150 + ml} ${my - (mc - 50) * 0.08}Q150 ${my + lip * 0.2} ${150 - ml} ${my - (mc - 50) * 0.08}Z" fill="#ad746c" stroke="#94645d"/><path d="M${150 - ml} ${my}Q150 ${my + 1} ${150 + ml} ${my}" fill="none" stroke="#88534d"/>${h("faceWidth", 150 + half, 120)}${h("faceLength", 150, chin)}${h("jaw", 150 + jw, chin - 20)}${h("eyeSize", 150 + ex + ew, ey)}${h("eyeSpacing", 150 + ex, ey + 12)}${h("noseWidth", 150 + nw, ny)}${h("mouthWidth", 150 + ml, my)}${h("earSize", 150 + earX, earY)}${h("browArc", 150 + ex, 102)}</g>`;
}
export function bodyGeometry(d: Draft, handles = true) {
  const n = (id: string) => value(d, id),
    height = n("heightScale"),
    head = n("headRatio"),
    shoulder = n("shoulder"),
    torso = n("torso"),
    chest = n("chestWidth"),
    waist = n("waist"),
    hip = n("hip"),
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
  const top = 25 + (100 - height) * 0.29,
    hr = 12 + head * 0.095,
    neck = top + hr * 2 + 3,
    sy = neck + 13,
    wy = sy + 45 + torso * 0.5,
    hy = wy + 25,
    foot = 270 - (100 - leg) * 0.18,
    sw = 24 + shoulder * 0.31 + build * 0.45,
    cw = 20 + chest * 0.24 + build * 0.5 + (bust - 50) * 0.08,
    ww = 18 + waist * 0.23 + build * 0.55,
    hw = 21 + hip * 0.25 + build * 0.4,
    handY = Math.min(foot - 30, sy + 78 + arm * 0.48),
    skin = color(d.selections.skinColor, "#dcb99c"),
    shirt = color(d.selections.outfitColor, "#718e88");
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
  return `<g><g stroke="#748d84" opacity=".3" stroke-dasharray="4 5"><path d="M150 18V284M55 ${sy}H245M55 ${wy}H245M55 ${hy}H245M55 ${foot}H245"/></g>${limb}<ellipse cx="150" cy="${top + hr}" rx="${hr * 0.82}" ry="${hr}" fill="${skin}" stroke="#877365"/><path d="M142 ${neck - 6}V${sy}H158V${neck - 6}" fill="${skin}"/><path d="M142 ${sy - 6}Q${150 - sw + 10} ${sy - 9} ${150 - sw} ${sy}Q${150 - cw} ${sy + bulge + 24} ${150 - ww} ${wy}Q${150 - hw} ${hy - 8} ${150 - hw} ${hy}Q150 ${hy + 10} ${150 + hw} ${hy}Q${150 + hw} ${hy - 8} ${150 + ww} ${wy}Q${150 + cw} ${sy + bulge + 24} ${150 + sw} ${sy}Q${150 + sw - 10} ${sy - 9} 158 ${sy - 6}Q150 ${sy + 6} 142 ${sy - 6}Z" fill="${shirt}" stroke="#415b59" stroke-width="1.3"/><path d="M150 ${sy + 5}V${hy}" stroke="#96b0a8" opacity=".5"/>${h("headRatio", 150 + hr, top + hr)}${h("heightScale", 150, top)}${h("shoulder", 150 + sw, sy)}${h("chestWidth", 150 + cw, sy + 25)}${h("waist", 150 + ww, wy)}${h("hip", 150 + hw, hy)}${h("torso", 150, wy)}${h("armLength", 150 + sw + 8, handY)}${h("legLength", 150 + 23, foot)}</g>`;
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
