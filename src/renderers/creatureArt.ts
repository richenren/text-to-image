// Compact original concept sketches; independent option cards, not a creature renderer.
const outline = "#344650",
  highlight = "#b5c9c3";
const panel = (body: string, bg = "#e2e7e3") =>
  `<rect width="120" height="80" rx="5" fill="${bg}"/><path d="M9 70H111" stroke="#9babaa" stroke-dasharray="3 3" opacity=".7"/><g stroke="${outline}" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;
const creatures: Record<string, string> = {
  dragon: `<path d="M53 42Q29 23 12 7L33 12 28 1 61 21 71 38 95 13 88 31 114 17 97 45 74 52" fill="#889a9c"/><path d="M16 8L51 26 33 12M95 13L77 40 114 17M28 1L61 24" fill="none" stroke="#4c6470"/><path d="M10 65Q29 56 40 54Q48 46 48 39L62 35 71 43 81 37 91 19 99 17 104 8 105 22 114 27 108 35 97 35 91 55 80 60 82 65 91 67 83 72 65 70 61 60 49 64 46 71 33 72 31 67 37 61Q20 73 10 65Z" fill="#55796c"/><path d="M58 42L64 37 69 44 74 41M87 47L93 38 101 36M49 54L66 52 70 57" stroke="#bdc9a3" fill="none"/><circle cx="104" cy="28" r="2" fill="#f3d69a" stroke="none"/><path d="M108 35L111 32M84 69H88M37 69H41" stroke="#dee2c4"/>`,
  beast: `<path d="M19 30L20 12 31 23 42 17 47 34 68 31 91 37 108 28 108 34 95 48 91 63 95 70 83 70 81 52 54 53 43 68 31 70 29 64 37 49 26 49 11 43 9 36Z" fill="#778a97"/><path d="M44 34Q49 39 54 53L39 58 37 49M26 25L36 35 23 39 11 39M68 36L86 46 81 52" fill="#a9b5ba"/><path d="M42 24L47 34 54 39 49 47 58 49M24 50L32 42" fill="none" stroke="#4b626e"/><path d="M14 40L10 37 18 35" fill="#333d46"/><path d="M27 31L33 33" stroke="#f4d69d" stroke-width="2.5"/>`,
  insect: `<path d="M51 37L36 13 20 7 15 17 31 22 42 47 15 44 9 55 35 56 46 51 32 71 41 76 55 58M69 37L84 13 100 7 105 17 89 22 78 47 105 44 111 55 85 56 74 51 88 71 79 76 65 58" fill="#7c7770"/><path d="M60 24Q81 32 78 53Q74 74 60 72Q46 74 42 53Q39 32 60 24Z" fill="#5a8682"/><path d="M50 31L46 46 52 63M60 27V71M70 31L74 46 68 63" stroke="#d0d8b9" fill="none"/><path d="M46 22Q46 8 60 9Q74 8 74 22L69 32 60 27 51 32Z" fill="#6f9290"/><ellipse cx="52" cy="18" rx="6" ry="7" fill="#3f596c"/><ellipse cx="68" cy="18" rx="6" ry="7" fill="#3f596c"/><path d="M51 9L43 2M69 9L77 2M54 27L48 35M66 27L72 35" stroke="#50605e" fill="none"/>`,
  humanoid: `<path d="M49 13Q50 2 60 2Q70 2 71 13L68 22 60 26 52 22Z" fill="#b49c80"/><path d="M52 23L37 25 26 39 17 55 26 64 36 52 43 39 43 53 35 72 50 75 59 57 70 75 85 72 77 53 77 39 84 52 94 64 103 55 94 39 83 25 68 23Z" fill="#728388"/><path d="M43 26L59 31 77 26 74 43 59 52 46 43Z" fill="#aab9ba"/><path d="M38 26L27 41 39 44M82 26L93 41 81 44M45 54L76 54" fill="none" stroke="#d2d4be" stroke-width="2"/><path d="M54 13L58 15M66 13L62 15M58 20H62" stroke="#424c50"/>`,
  plant: `<path d="M59 10Q38 3 34 21Q48 26 57 20Q66 4 86 9Q91 25 69 27L75 38 95 24 112 31 92 42 76 49 79 58 94 70 79 74 66 63 57 76 41 76 47 59 36 48 11 36 16 24 41 35 48 24Z" fill="#6f916e"/><path d="M59 20L57 55 67 62M35 35L57 44 84 38M48 59L59 51" fill="none" stroke="#b4c293" stroke-width="3"/><path d="M56 10L37 12 44 23ZM66 14L82 10 75 23Z" fill="#93b284"/><path d="M52 29L55 33M65 29L62 33" stroke="#dee1ac" stroke-width="2"/>`,
  undead: `<path d="M48 10Q48 2 60 2Q72 2 72 10V21L68 28H52L48 21Z" fill="#e4e2d5"/><path d="M50 16L58 12 57 20H51ZM70 16L62 12 63 20H69ZM59 21L61 21 60 24Z" fill="#39414a"/><path d="M50 28L33 30 22 55 29 63 41 45 44 57 35 73 49 74 60 55 71 74 85 73 76 57 79 45 91 63 98 55 87 30 70 28Z" fill="#65727e"/><path d="M44 32Q60 27 76 32L73 50 60 57 47 50Z" fill="#b9bdb5"/><path d="M60 30V55M48 35L72 35M47 41L73 41M49 47L71 47" stroke="#5f6c70" stroke-width="2"/>`,
  elemental: `<path d="M60 4L72 17 69 26 83 28 98 42 89 52 82 46 75 56 86 72 67 73 60 61 53 73 34 72 45 56 38 46 31 52 22 42 37 28 51 26 48 17Z" fill="#8c9eaa"/><path d="M60 4L60 23 72 17M37 28L52 37 45 56M83 28L68 37 75 56M34 72L53 60M86 72L67 60" fill="none" stroke="#d3dde1" stroke-width="2"/><path d="M60 30L70 41 60 54 50 41Z" fill="#92e2d1" stroke="#4c858b"/><path d="M53 19L57 22M67 19L63 22" stroke="#d9fff2" stroke-width="2"/>`,
  amorphous: `<path d="M8 66Q3 57 17 48Q10 29 29 26Q30 10 45 20Q60 3 72 18Q89 11 99 28Q117 27 111 48Q127 69 96 74L27 74Q12 73 8 66Z" fill="#779c99"/><path d="M16 57Q35 46 41 58T69 55T106 57" stroke="#cfe1d1" stroke-width="2.8" fill="none" opacity=".8"/><ellipse cx="39" cy="34" rx="12" ry="7" fill="#b2cbc0" opacity=".7" stroke="none"/><ellipse cx="74" cy="36" rx="8" ry="9" fill="#456574"/><ellipse cx="72" cy="33" rx="2.5" ry="3" fill="#e9f3e6" stroke="none"/>`,
};
const head: Record<string, string> = {
  wolf: '<path d="M36 19L37 5 50 19 68 13 83 5 83 35 100 50 80 64 54 61 26 50 20 44Z" fill="#8298a0"/><path d="M36 19L50 34 28 43 53 55 74 54 94 49" fill="#c2ceca"/><path d="M47 34L58 38M75 35L85 39" stroke="#e7d59c" stroke-width="3"/><path d="M23 43L20 46 32 49" fill="#394650"/>',
  reptile:
    '<path d="M24 48L33 28 45 17 64 20 70 7 76 22 99 29 110 43 99 56 68 59 48 70 31 64Z" fill="#73958b"/><path d="M38 38L49 28 63 29M48 47L56 42 69 48M68 59L99 49" fill="none" stroke="#b8c7a9"/><ellipse cx="90" cy="36" rx="5" ry="4" fill="#e7c878"/><path d="M91 33V40M86 53L90 49 94 53 98 49" stroke="#36464c" fill="none"/>',
  skull:
    '<path d="M30 31Q30 8 60 8Q90 8 90 31L83 48 74 54 74 68H46V54L37 48Z" fill="#e4dfd1"/><ellipse cx="46" cy="36" rx="12" ry="10" fill="#47515a"/><ellipse cx="74" cy="36" rx="12" ry="10" fill="#47515a"/><path d="M60 42L54 51 66 51ZM49 57V67M56 57V67M64 57V67M71 57V67" fill="#47515a"/>',
  insect:
    '<path d="M43 15L32 3 48 12 60 8 72 12 88 3 77 15 89 32 77 53 65 65 60 52 55 65 43 53 31 32Z" fill="#7f9b96"/><ellipse cx="44" cy="31" rx="11" ry="15" fill="#485e71"/><ellipse cx="76" cy="31" rx="11" ry="15" fill="#485e71"/><path d="M57 23V49M63 23V49M43 53L35 64M77 53L85 64" fill="none" stroke="#c6d4c6"/>',
  human:
    '<path d="M37 29Q37 9 60 9Q83 9 83 29L81 48 70 64 60 69 50 64 39 48Z" fill="#d7b7a2"/><path d="M41 31Q44 15 60 14Q76 15 80 31L72 22 59 24 48 31Z" fill="#4f515a"/><path d="M43 39L54 38M66 38L77 39M60 40L57 49 62 50M54 56Q60 59 66 56" stroke="#685b55" fill="none"/>',
};
const horns: Record<string, string> = {
  none: "",
  curved:
    '<path d="M45 67Q11 57 22 22Q29 7 42 3Q29 29 55 48L65 67ZM75 67Q109 57 98 22Q91 7 78 3Q91 29 65 48L55 67Z" fill="#c8c0a5"/><path d="M27 25L35 27M24 36L39 36M96 25L86 27M96 36L81 36" fill="none"/>',
  straight:
    '<path d="M43 65L27 7 57 55 63 65ZM77 65L93 7 63 55 57 65Z" fill="#c8c0a5"/>',
  antler:
    '<path d="M51 66Q30 51 29 28L20 12M31 37L10 28M31 28L42 11M69 66Q90 51 91 28L100 12M89 37L110 28M89 28L78 11" stroke="#91866c" stroke-width="6" fill="none"/>',
};
const tails: Record<string, string> = {
  none: "",
  long: '<path d="M15 64Q90 73 87 28Q84 11 69 11Q104 3 108 30Q111 75 15 71Z" fill="#719b90"/>',
  spike:
    '<path d="M15 64Q72 71 88 19L101 8 106 27 94 35 99 45 87 44 88 56 77 55 72 64 64 62Q38 78 15 71Z" fill="#829997"/>',
  scorpion:
    '<path d="M15 62Q70 78 90 41Q106 11 74 13L65 25 56 17 72 7Q111 1 112 34Q109 78 15 71Z" fill="#a1967c"/><path d="M45 68L46 62M60 66L59 59M76 58L71 52M88 44L79 40M98 28L90 28" stroke="#e0d1b4" stroke-width="3"/>',
};
const no =
  '<path d="M44 24L76 56M76 24L44 56" stroke="#8e9a9e" stroke-width="4"/>';
export function creatureArt(field: string, id: string) {
  if (field === "species" && creatures[id]) return panel(creatures[id]);
  if (field === "headShape" && head[id]) return panel(head[id]);
  if (field === "horn" && id in horns) return panel(horns[id] || no);
  if (field === "tail" && id in tails) return panel(tails[id] || no);
  return "";
}
