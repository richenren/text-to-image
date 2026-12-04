// Original, local-only illustration atlas. All dynamic inputs are looked up in fixed maps.
// Unillustrated options return nothing; the editor uses a compact text control instead.
const frame = (content: string, bg = "#e9e7e0") =>
  `<rect x="0" y="0" width="120" height="80" rx="5" fill="${bg}"/>${content}`;
const line = (d: string, stroke = "#3d4b55", w = 1.5) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const tree = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 3L-17 29H-7L-25 52H-5V62H5V52H25L7 29H17Z" fill="#416b58"/><path d="M0 3V52H-25L-7 29H-17Z" fill="#759784" opacity=".65"/></g>`;
const mountain =
  '<path d="M0 62L26 23L49 58L77 13L120 65V80H0Z" fill="#729286"/><path d="M16 38L26 23 36 40 26 36Z M61 34L77 13 92 36 77 29Z" fill="#f2f0e7"/><path d="M0 66L40 53 80 69 120 51V80H0Z" fill="#426c63"/>';
const backgrounds: Record<string, string> = {
  plain: frame(
    '<rect x="8" y="8" width="104" height="64" rx="3" fill="#a8b2b9"/><ellipse cx="60" cy="65" rx="24" ry="4" fill="#8d9ba4"/>',
    "#d7e0e4",
  ),
  transparent: frame(
    Array.from(
      { length: 60 },
      (_, i) =>
        `<rect x="${(i % 10) * 12}" y="${Math.floor(i / 10) * 14}" width="12" height="14" fill="${((i % 10) + Math.floor(i / 10)) % 2 ? "#a4b2b1" : "#f2f3f0"}"/>`,
    ).join(""),
  ),
  forest: frame(
    '<path d="M0 0H120V80H0Z" fill="#bcd2bf"/><path d="M0 45L43 31 80 47 120 24V80H0Z" fill="#87a58e"/>' +
      tree(18, 16, 0.85) +
      tree(46, 22, 0.65) +
      tree(91, 7, 1.1) +
      tree(112, 32, 0.65) +
      '<path d="M0 69Q60 51 120 70V80H0Z" fill="#687c57"/>',
  ),
  city: frame(
    '<rect width="120" height="80" fill="#bbcad0"/><circle cx="98" cy="16" r="8" fill="#f4d5a5"/>' +
      [0, 18, 38, 59, 81, 102]
        .map(
          (x, i) =>
            `<g><rect x="${x}" y="${22 + ((i * 11) % 27)}" width="16" height="60" fill="${i % 2 ? "#596f83" : "#829ba5"}"/>${[0, 1, 2].map((j) => `<path d="M${x + 4} ${51 + j * 8}h8" stroke="#f0d6a3" stroke-width="3"/>`).join("")}</g>`,
        )
        .join("") +
      '<path d="M0 74H120V80H0Z" fill="#455767"/>',
  ),
  studio: frame(
    '<rect width="120" height="80" fill="#c6c2c4"/><path d="M33 8H87V58L100 72H20L33 58Z" fill="#f4efea"/><ellipse cx="60" cy="67" rx="29" ry="5" fill="#b9b5b3"/><path d="M12 18L31 11 36 28 17 35ZM108 18L89 11 84 28 103 35Z" fill="#637079"/>' +
      line("M24 33V68M16 73L24 68 32 73M96 33V68M88 73L96 68 104 73"),
  ),
};
const ratio: Record<string, [number, number]> = {
  square: [52, 52],
  portrait: [42, 56],
  wide: [86, 48],
};
const bust =
  '<circle cx="60" cy="25" r="13" fill="#d9b49d" stroke="#58636a"/><path d="M41 65V52Q45 39 60 39Q75 39 79 52V65Z" fill="#607f8e" stroke="#58636a"/>';
const silhouette =
  '<circle cx="60" cy="13" r="7" fill="#d9b49d"/><path d="M51 23H69L76 43 70 46 66 31 67 53 65 73H59L58 54 55 73H49L52 53 53 31 48 46 42 43Z" fill="#607f8e" stroke="#485a61" stroke-width=".8"/>';
const framing: Record<string, string> = {
  close: '<g transform="translate(-45 -16) scale(1.75)">' + bust + "</g>",
  half: bust,
  full: silhouette,
  sheet:
    '<g transform="translate(-18 0) scale(.85)">' +
    silhouette +
    '</g><g transform="translate(36 0) scale(.85)">' +
    silhouette +
    "</g>",
};
const palettes: Record<string, string[]> = {
  warm: ["#b64e33", "#e7a45f", "#f3d6a0", "#76523b"],
  cold: ["#263e6c", "#64899a", "#a9d0d8", "#e1e7e9"],
  mono: ["#292d32", "#656a70", "#a7aaaf", "#e5e6e6"],
  muted: ["#7f8a83", "#aa9488", "#9ba9bc", "#ddd1be"],
  vivid: ["#dc4e6a", "#e9b443", "#348a9b", "#6951a3"],
};
const style: Record<string, string> = {
  real: frame(
    '<rect width="120" height="80" fill="#b8cbd0"/><circle cx="89" cy="16" r="9" fill="#f6e0ad"/>' +
      mountain +
      '<path d="M0 75Q45 55 55 80M70 80Q90 63 120 73" fill="#c5c7a3" opacity=".8"/>',
  ),
  anime: frame(
    '<rect width="120" height="80" fill="#abbcde"/><circle cx="88" cy="19" r="10" fill="#f6de9b"/><path d="M26 72Q27 53 46 50L45 26Q46 6 65 7Q86 7 87 31L80 53 91 72" fill="#5e536e"/><path d="M49 30Q66 22 79 30L76 45Q65 56 54 43Z" fill="#f7d4bd"/><ellipse cx="57" cy="34" rx="5" ry="7" fill="#456294"/><ellipse cx="73" cy="34" rx="5" ry="7" fill="#456294"/><path d="M46 28L56 12 80 15 84 30 71 22 55 29Z" fill="#5e536e"/>',
  ),
  ink: frame(
    '<path d="M2 66L30 17 45 55 69 6 119 69" fill="#5f6b6a" opacity=".4"/><path d="M0 80L24 37 39 58 74 24 120 74V80Z" fill="#34494a" opacity=".78"/><circle cx="100" cy="14" r="7" fill="#ad6151"/>' +
      line("M6 71Q46 60 118 72", "#82928a", 1),
    "#efece1",
  ),
  pixel: frame(
    '<rect width="120" height="80" fill="#a7c9d8"/><rect x="90" y="8" width="16" height="16" fill="#f6d387"/><path d="M0 64H12V52H24V40H36V28H48V40H60V52H72V28H84V16H96V28H108V40H120V80H0Z" fill="#4e8375"/><path d="M0 68H24V58H48V68H72V55H96V65H120V80H0Z" fill="#325c55"/>',
  ),
  oil: frame(
    '<rect width="120" height="80" fill="#b7c3c5"/>' +
      mountain +
      Array.from(
        { length: 18 },
        (_, i) =>
          `<path d="M${i * 7 - 8} ${39 + (i % 4) * 8}l12 -6" stroke="${["#9ea9a1", "#c9ba87", "#6a8c79"][i % 3]}" stroke-width="5" stroke-linecap="round" opacity=".75"/>`,
      ).join(""),
  ),
  "3d": frame(
    '<ellipse cx="60" cy="63" rx="35" ry="8" fill="#aaa9a0" opacity=".6"/><path d="M26 28L60 9 94 28 94 61 60 77 26 61Z" fill="#8da9b3"/><path d="M26 28L60 45 60 77 26 61Z" fill="#5e7d91"/><path d="M60 45L94 28V61L60 77Z" fill="#a9bac3"/><path d="M26 28L60 9 94 28 60 45Z" fill="#d0dbdb"/>',
  ),
  comic: frame(
    '<path d="M15 72L33 35 60 5 105 34 95 75Z" fill="#e3ad59" stroke="#222d32" stroke-width="3"/><path d="M44 36L72 36 66 50 53 50Z" fill="#f0e9da" stroke="#222d32" stroke-width="2"/>' +
      line("M11 12L30 29M103 7L84 24M4 42L27 43", "#29323a", 2),
  ),
  concept: frame(
    '<path d="M0 70L30 21 48 44 77 8 119 70Z" fill="#667a86" opacity=".75"/><path d="M0 74L29 49 69 61 95 40 120 65V80H0Z" fill="#333f4d"/><circle cx="97" cy="20" r="14" fill="#d4b879"/>' +
      line("M14 74L75 45 106 74", "#a3b4ad", 0.8),
  ),
};
const outfit: Record<string, string> = {
  robe: '<path d="M47 12L73 12 92 25 105 56 89 63 79 42 87 75H33L41 42 31 63 15 56 28 25Z" fill="#778d99" stroke="#405664" stroke-width="1.5"/><path d="M46 13L65 39 74 13M40 45H80M60 42L53 72" stroke="#d8c8aa" stroke-width="5" fill="none"/>',
  armor:
    '<path d="M41 13L79 13 93 25 82 43 75 39 80 70H40L45 39 38 43 27 25Z" fill="#738294" stroke="#343e4b" stroke-width="2"/><path d="M42 14L60 26 78 14 77 40 60 54 43 40Z" fill="#c1c9ce" stroke="#596674" stroke-width="2"/><path d="M42 55H78M42 61H78" stroke="#c5a25d" stroke-width="3"/>',
  casual:
    '<path d="M44 13L76 13 97 28 82 43 77 37V69H43V37L38 43 23 28Z" fill="#8ba786" stroke="#52695c" stroke-width="1.8"/><path d="M46 13Q60 34 74 13" fill="none" stroke="#e6e8d9" stroke-width="4"/>',
  suit: '<path d="M43 13H77L92 24 83 70H37L28 24Z" fill="#445569"/><path d="M47 13L60 56 73 13Z" fill="#e9e4db"/><path d="M60 23L65 29 60 46 55 29Z" fill="#a7615d"/><path d="M43 13L38 31 49 38 44 43 60 67M77 13L82 31 71 38 76 43 60 67" fill="none" stroke="#8394a1" stroke-width="2"/>',
  sport:
    '<path d="M45 13H75L90 22 84 42 75 36V70H45V36L36 42 30 22Z" fill="#568c92" stroke="#3c6571"/><path d="M45 18L40 39M75 18L80 39M45 63H75" stroke="#eee4d2" stroke-width="3"/><path d="M60 17V69" stroke="#abcdd0"/>',
  cyber:
    '<path d="M43 13H77L91 28 81 44 75 36 81 71H39L45 36 39 44 29 28Z" fill="#454c66" stroke="#27364d"/><path d="M43 25H77L70 49H50Z" fill="#667c99"/><path d="M42 25L50 49 44 68M78 25L70 49 76 68M60 22V55" stroke="#74d9d7" stroke-width="2" fill="none"/>',
};
export function illustration(field: string, id: string): string {
  if (field === "background") return backgrounds[id] ?? "";
  if (field === "style") return style[id] ?? "";
  if (field === "outfit" && outfit[id]) return frame(outfit[id]);
  if (field === "ratio" && ratio[id]) {
    const [w, h] = ratio[id];
    return frame(
      `<rect x="${60 - w / 2}" y="${40 - h / 2}" width="${w}" height="${h}" rx="3" fill="#b8c8c5" stroke="#3d7166" stroke-width="2"/>` +
        line(
          `M${60 - w / 2 + 5} 40H${60 + w / 2 - 5}M60 ${40 - h / 2 + 5}V${40 + h / 2 - 5}`,
          "#fafbf4",
          1,
        ),
    );
  }
  if (field === "framing" && framing[id])
    return frame(
      framing[id] +
        '<rect x="10" y="6" width="100" height="68" rx="3" fill="none" stroke="#78958b" stroke-dasharray="4 3"/>',
    );
  if (field === "palette" && palettes[id])
    return frame(
      palettes[id]
        .map(
          (c, i) =>
            `<rect x="${12 + i * 24}" y="18" width="21" height="44" rx="4" fill="${c}"/>`,
        )
        .join(""),
    );
  if (field === "view") {
    const v: Record<string, string> = {
      front: "M38 23L82 23 82 59H38Z",
      side: "M49 23L71 23 71 59H49Z",
      back: "M38 23L82 23 82 59H38Z",
      three: "M40 23L76 15 88 50 51 59Z",
      iso: "M25 37L60 17 95 37 60 57Z",
      top: "M33 22H87V58H33Z",
    };
    if (v[id])
      return frame(
        `<path d="${v[id]}" fill="#809fa5" stroke="#4e6975" stroke-width="2"/><path d="M19 69H101" stroke="#a4b1af" stroke-dasharray="3 3"/>` +
          (id === "front"
            ? '<circle cx="50" cy="33" r="3" fill="#334d57"/><circle cx="70" cy="33" r="3" fill="#334d57"/>'
            : id === "back"
              ? line("M43 30H77M43 38H77", "#d5e1df", 2)
              : ""),
      );
  }
  return "";
}
