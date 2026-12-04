// Hand-drawn vector layers, no dependencies or third party assets.
export const shade = (hex: string, amount: number) =>
  "#" +
  [1, 3, 5]
    .map((i) =>
      Math.min(
        255,
        Math.max(0, Math.round(parseInt(hex.slice(i, i + 2), 16) + amount)),
      )
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
export function hairLayers(
  style: unknown,
  texture: unknown,
  side: boolean,
  top: number,
  half: number,
  chin: number,
  hair: string,
) {
  const s = String(style ?? "short");
  if (s === "bald") return { back: "", front: "" };
  const dark = shade(hair, -23),
    light = shade(hair, 38),
    x = 150 - half,
    r = 150 + half;
  const path = (d: string, fill = hair) =>
    `<path d="${d}" fill="${fill}" stroke="${dark}" stroke-width="1.2" stroke-linejoin="round"/>`;
  const stroke = (d: string, w = 1.4) =>
    `<path d="${d}" fill="none" stroke="${light}" opacity=".65" stroke-width="${w}" stroke-linecap="round"/>`;
  if (side) {
    const cap = path(
      `M91 146C65 104 78 ${top - 23} 143 ${top - 20}C194 ${top - 20} 213 70 206 106Q180 86 158 86Q124 92 117 146Q104 160 91 146Z`,
    );
    const back =
      s === "long" || s === "wave"
        ? path(`M101 89Q65 89 65 164Q58 224 78 266L114 266Q90 222 110 155Z`)
        : s === "ponytail"
          ? path(
              "M91 81Q38 74 47 135Q57 178 38 224Q73 219 82 185Q91 149 78 112Z",
            )
          : s === "bun"
            ? `<ellipse cx="83" cy="${top + 13}" rx="27" ry="24" fill="${hair}" stroke="${dark}"/>`
            : s === "braid"
              ? path(
                  "M91 111Q62 122 73 152L62 173 73 193 63 216 82 246 95 231 87 205 97 183 85 160 97 133Z",
                )
              : "";
    return {
      back,
      front:
        cap +
        stroke(`M90 106Q92 ${top - 9} 147 ${top - 7}Q182 ${top - 6} 198 87`) +
        stroke(`M98 131Q108 92 154 72`),
    };
  }
  let back = "";
  if (s === "long" || s === "wave" || s === "braid")
    back =
      path(
        `M${x + 8} 91Q${x - 20} 130 ${x - 14} 198Q${x - 19} 238 ${x + 4} 276L${r - 5} 276Q${r + 24} 240 ${r + 12} 192Q${r + 20} 128 ${r - 5} 86Z`,
      ) +
      stroke(
        `M${x - 2} 139Q${x - 13} 211 ${x + 7} 266M${r + 1} 137Q${r + 13} 218 ${r - 6} 266`,
      );
  if (s === "ponytail")
    back =
      path(`M199 56Q253 50 249 105Q259 165 218 228Q226 180 211 141L194 95Z`) +
      stroke("M222 72Q247 117 226 194");
  if (s === "bun")
    back =
      `<ellipse cx="150" cy="${top - 17}" rx="28" ry="22" fill="${hair}" stroke="${dark}"/>` +
      stroke(`M129 ${top - 21}Q151 ${top - 43} 171 ${top - 21}`);
  let front =
    s === "short"
      ? path(
          `M${x - 3} 115Q${x - 13} 76 ${x + 10} ${top + 2}Q124 ${top - 25} 151 ${top - 18}Q${r + 10} ${top - 21} ${r + 5} 112L${r - 5} 104Q189 72 164 79Q130 105 ${x + 8} 105Z`,
        )
      : path(
          `M${x - 5} 124Q${x - 16} 70 ${x + 10} ${top - 3}Q149 ${top - 29} ${r - 10} ${top - 3}Q${r + 16} 70 ${r + 5} 124L${r - 8} 105Q180 91 152 66Q128 94 ${x + 8} 109Z`,
        );
  front +=
    stroke(
      `M${x + 3} 94Q${x + 12} ${top - 12} 150 ${top - 5}Q177 ${top - 12} ${r - 2} 88`,
      2,
    ) +
    stroke(
      `M${x + 12} 96Q99 66 133 ${top + 2}M165 ${top + 4}Q193 72 ${r - 8} 99`,
    );
  if (s === "wave")
    front += stroke(
      `M${x - 2} 116Q${x + 17} 155 ${x - 5} 183T${x + 9} 250M${r + 1} 118Q${r - 16} 157 ${r + 6} 185T${r - 9} 251`,
      3,
    );
  if (s === "braid")
    front += Array.from(
      { length: 6 },
      (_, i) =>
        `<ellipse cx="${r - 2 + (i % 2 ? 4 : 0)}" cy="${130 + i * 19}" rx="${11 - i * 0.6}" ry="13" fill="${i % 2 ? dark : hair}" stroke="${light}" stroke-width=".8" transform="rotate(${i % 2 ? 24 : -24} ${r} ${130 + i * 19})"/>`,
    ).join("");
  if (texture === "curly")
    front += Array.from(
      { length: 7 },
      (_, i) =>
        `<circle cx="${x + 12 + (i * (half * 2 - 24)) / 6}" cy="${top + 4 - Math.sin((i / 6) * Math.PI) * 14}" r="11" fill="${hair}" stroke="${light}" stroke-width=".7"/>`,
    ).join("");
  return { back, front };
}
