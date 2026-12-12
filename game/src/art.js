// art.js — original inline-SVG creatures: brass, glass and clockwork, drawn
// from primitives so the game ships no image files at all.

function gear(cx, cy, r, teeth, fill, opacity = 1) {
  let path = "";
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const a2 = a + Math.PI / teeth;
    const x1 = cx + Math.cos(a) * r, y1 = cy + Math.sin(a) * r;
    const x2 = cx + Math.cos(a + 0.18) * r * 1.22, y2 = cy + Math.sin(a + 0.18) * r * 1.22;
    const x3 = cx + Math.cos(a2 - 0.18) * r * 1.22, y3 = cy + Math.sin(a2 - 0.18) * r * 1.22;
    const x4 = cx + Math.cos(a2) * r, y4 = cy + Math.sin(a2) * r;
    path += `${i === 0 ? "M" : "L"}${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)} L${x3.toFixed(1)},${y3.toFixed(1)} L${x4.toFixed(1)},${y4.toFixed(1)} `;
  }
  return `<path d="${path}Z" fill="${fill}" opacity="${opacity}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.42}" fill="#1b2436"/><circle cx="${cx}" cy="${cy}" r="${r * 0.2}" fill="${fill}"/>`;
}

export function keeperSvg(size = 190) {
  return `<svg viewBox="0 0 200 220" width="${size}" height="${size * 1.1}" aria-label="The Keeper">
    <ellipse cx="100" cy="206" rx="58" ry="10" fill="#000" opacity="0.35"/>
    <path d="M62 208 L78 96 Q100 82 122 96 L138 208 Q100 196 62 208Z" fill="#274b63"/>
    <path d="M78 96 Q100 82 122 96 L128 150 Q100 140 72 150Z" fill="#2f6076"/>
    <path d="M72 150 Q100 140 128 150 L132 182 Q100 172 68 182Z" fill="#c9973f"/>
    <circle cx="100" cy="66" r="30" fill="#e8c39a"/>
    <path d="M66 62 Q70 26 100 24 Q132 26 134 62 Q118 44 100 46 Q82 44 66 62Z" fill="#3a2c4f"/>
    <circle cx="89" cy="66" r="3.4" fill="#1b2436"/><circle cx="111" cy="66" r="3.4" fill="#1b2436"/>
    <path d="M92 80 Q100 86 108 80" stroke="#8a5a3b" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M58 44 Q100 8 142 44 L132 54 Q100 28 68 54Z" fill="#c9973f"/>
    ${gear(100, 30, 13, 8, "#e3b356")}
    <path d="M128 104 Q158 92 166 66" stroke="#274b63" stroke-width="15" fill="none" stroke-linecap="round"/>
    <path d="M72 104 Q46 120 44 148" stroke="#274b63" stroke-width="15" fill="none" stroke-linecap="round"/>
    <g transform="translate(166,52)">
      <ellipse cx="0" cy="8" rx="17" ry="12" fill="#e3b356"/>
      <circle cx="13" cy="-3" r="8" fill="#f0c877"/>
      <path d="M20 -3 L31 0 L20 4Z" fill="#d96f32"/>
      <circle cx="15" cy="-5" r="2" fill="#1b2436"/>
      <path d="M-6 2 Q-24 -12 -34 -4 Q-20 8 -8 10Z" fill="#2f8f83"/>
      <path d="M-15 12 L-30 24 L-12 20Z" fill="#2f8f83"/>
    </g>
    ${gear(100, 122, 17, 9, "#e3b356")}
  </svg>`;
}

const SHAPES = {
  wasp: (c, d) => `
    <ellipse cx="100" cy="118" rx="34" ry="46" fill="${c}"/>
    <path d="M68 104 Q100 92 132 104 L130 122 Q100 110 70 122Z" fill="${d}"/>
    <path d="M70 136 Q100 124 130 136 L126 152 Q100 142 74 152Z" fill="${d}"/>
    <path d="M100 164 L92 196 L108 196Z" fill="${d}"/>
    <circle cx="100" cy="62" r="26" fill="${c}"/>
    <circle cx="90" cy="60" r="7" fill="#ffdf6b"/><circle cx="110" cy="60" r="7" fill="#ffdf6b"/>
    <circle cx="90" cy="60" r="3" fill="#1b2436"/><circle cx="110" cy="60" r="3" fill="#1b2436"/>
    <ellipse cx="46" cy="86" rx="38" ry="14" fill="#bfe8ff" opacity="0.55" transform="rotate(-28 46 86)"/>
    <ellipse cx="154" cy="86" rx="38" ry="14" fill="#bfe8ff" opacity="0.55" transform="rotate(28 154 86)"/>
    ${gear(100, 118, 15, 8, "#ffe1a0")}`,
  hound: (c, d) => `
    <ellipse cx="98" cy="126" rx="58" ry="34" fill="${c}"/>
    <circle cx="152" cy="96" r="27" fill="${c}"/>
    <path d="M168 104 L196 112 L168 124Z" fill="${d}"/>
    <path d="M138 74 L128 42 L152 62Z" fill="${d}"/><path d="M160 72 L162 40 L176 66Z" fill="${d}"/>
    <circle cx="158" cy="94" r="5" fill="#ff5a4e"/>
    <path d="M176 116 l5 10 5-9M188 114 l4 9 5-8" stroke="#fff" stroke-width="3" fill="none"/>
    <rect x="56" y="146" width="15" height="46" rx="6" fill="${d}"/><rect x="122" y="146" width="15" height="46" rx="6" fill="${d}"/>
    <path d="M44 112 Q14 96 18 66" stroke="${d}" stroke-width="11" fill="none" stroke-linecap="round"/>
    ${gear(96, 126, 20, 9, "#ffd9a0")}`,
  toad: (c, d) => `
    <ellipse cx="100" cy="140" rx="66" ry="48" fill="${c}"/>
    <ellipse cx="100" cy="156" rx="42" ry="30" fill="#e8e3b8"/>
    <circle cx="66" cy="92" r="17" fill="${c}"/><circle cx="134" cy="92" r="17" fill="${c}"/>
    <circle cx="66" cy="92" r="8" fill="#ffdf6b"/><circle cx="134" cy="92" r="8" fill="#ffdf6b"/>
    <circle cx="66" cy="92" r="3.6" fill="#1b2436"/><circle cx="134" cy="92" r="3.6" fill="#1b2436"/>
    <path d="M64 140 Q100 162 136 140" stroke="${d}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <rect x="88" y="52" width="24" height="34" rx="5" fill="${d}"/>
    <circle cx="100" cy="44" r="11" fill="#dfe9f2" opacity="0.8"/><circle cx="122" cy="34" r="8" fill="#dfe9f2" opacity="0.6"/>
    <ellipse cx="38" cy="182" rx="24" ry="11" fill="${d}"/><ellipse cx="162" cy="182" rx="24" ry="11" fill="${d}"/>
    ${gear(100, 150, 14, 8, "#c9973f")}`,
  bird: (c, d) => `
    <ellipse cx="100" cy="128" rx="40" ry="52" fill="${c}"/>
    <ellipse cx="100" cy="140" rx="25" ry="36" fill="#eef4fb"/>
    <circle cx="100" cy="64" r="27" fill="${c}"/>
    <path d="M122 62 L152 72 L122 82Z" fill="#e3b356"/>
    <circle cx="108" cy="60" r="5" fill="#1b2436"/><circle cx="110" cy="58" r="1.8" fill="#fff"/>
    <path d="M64 108 Q22 128 30 172 Q56 158 68 136Z" fill="${d}"/>
    <path d="M136 108 Q178 128 170 172 Q144 158 132 136Z" fill="${d}"/>
    <path d="M84 176 L74 208 L92 196 L100 210 L110 196 L126 208 L116 176Z" fill="${d}"/>
    <path d="M84 40 Q100 14 118 38 Q100 30 84 40Z" fill="#7fd4c1"/>
    ${gear(100, 128, 14, 8, "#ffe1a0")}`,
  gargoyle: (c, d) => `
    <path d="M58 92 Q8 60 14 16 Q52 34 70 66Z" fill="${d}"/>
    <path d="M142 92 Q192 60 186 16 Q148 34 130 66Z" fill="${d}"/>
    <ellipse cx="100" cy="132" rx="44" ry="56" fill="${c}"/>
    <circle cx="100" cy="66" r="29" fill="${c}"/>
    <path d="M78 48 L64 16 L92 36Z" fill="${d}"/><path d="M122 48 L136 16 L108 36Z" fill="${d}"/>
    <circle cx="89" cy="64" r="5" fill="#ffdf6b"/><circle cx="111" cy="64" r="5" fill="#ffdf6b"/>
    <path d="M84 84 Q100 94 116 84" stroke="#1b2436" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M90 88 l4 10 4-9M104 89 l4 9 4-10" stroke="#fff" stroke-width="3" fill="none"/>
    <path d="M62 120 Q34 150 44 186" stroke="${c}" stroke-width="17" fill="none" stroke-linecap="round"/>
    <path d="M138 120 Q166 150 156 186" stroke="${c}" stroke-width="17" fill="none" stroke-linecap="round"/>
    ${gear(100, 130, 19, 9, "#e3b356")}`,
  spider: (c, d) => `
    ${[0, 1, 2, 3].map((i) => `<path d="M64 ${104 + i * 20} Q20 ${84 + i * 30} 14 ${150 + i * 16}" stroke="${d}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M136 ${104 + i * 20} Q180 ${84 + i * 30} 186 ${150 + i * 16}" stroke="${d}" stroke-width="9" fill="none" stroke-linecap="round"/>`).join("")}
    <ellipse cx="100" cy="140" rx="46" ry="52" fill="${c}"/>
    <circle cx="100" cy="82" r="27" fill="${c}"/>
    <circle cx="88" cy="78" r="6" fill="#ff5a4e"/><circle cx="112" cy="78" r="6" fill="#ff5a4e"/>
    <circle cx="79" cy="92" r="4" fill="#ff8a7a"/><circle cx="121" cy="92" r="4" fill="#ff8a7a"/>
    <path d="M88 98 l5 14 5-12M104 100 l5 12 5-14" stroke="#fff" stroke-width="3.4" fill="none"/>
    <path d="M62 128 Q100 112 138 128M60 152 Q100 136 140 152" stroke="${d}" stroke-width="6" fill="none"/>
    ${gear(100, 140, 15, 8, "#ffe1a0")}`,
  knight: (c, d) => `
    <path d="M64 208 L72 108 Q100 94 128 108 L136 208Z" fill="${c}"/>
    <path d="M72 108 Q100 94 128 108 L124 150 Q100 140 76 150Z" fill="${d}"/>
    <path d="M74 78 Q74 34 100 32 Q126 34 126 78 L118 96 L82 96Z" fill="${c}"/>
    <rect x="84" y="66" width="32" height="7" rx="3" fill="#ffb14e"/>
    <path d="M100 32 Q86 6 62 10 Q84 22 90 40Z" fill="#ff7a3c"/>
    <path d="M132 116 L176 60" stroke="#dfe9f2" stroke-width="9" stroke-linecap="round"/>
    <path d="M164 74 L188 50" stroke="#e3b356" stroke-width="7" stroke-linecap="round"/>
    <path d="M52 112 L28 150 L52 196 L76 150Z" fill="${d}"/>
    ${gear(52, 150, 13, 8, "#ffb14e")}
    <circle cx="100" cy="128" r="15" fill="#ff8a3c"/><circle cx="100" cy="128" r="8" fill="#ffdf6b"/>`,
  engine: (c, d) => `
    <rect x="48" y="88" width="104" height="96" rx="16" fill="${c}"/>
    <rect x="70" y="48" width="26" height="48" rx="6" fill="${d}"/>
    <rect x="108" y="36" width="20" height="60" rx="6" fill="${d}"/>
    <circle cx="83" cy="38" r="12" fill="#dfe9f2" opacity="0.75"/><circle cx="118" cy="26" r="9" fill="#dfe9f2" opacity="0.55"/>
    <circle cx="82" cy="126" r="13" fill="#ffdf6b"/><circle cx="118" cy="126" r="13" fill="#ffdf6b"/>
    <circle cx="82" cy="126" r="5.4" fill="#1b2436"/><circle cx="118" cy="126" r="5.4" fill="#1b2436"/>
    <path d="M72 160 L86 148 L100 160 L114 148 L128 160" stroke="#1b2436" stroke-width="6" fill="none" stroke-linejoin="round"/>
    <path d="M48 118 Q12 128 16 168" stroke="${d}" stroke-width="14" fill="none" stroke-linecap="round"/>
    <path d="M152 118 Q188 128 184 168" stroke="${d}" stroke-width="14" fill="none" stroke-linecap="round"/>
    ${gear(100, 184, 16, 9, "#ffe1a0")}`,
  owl: (c, d) => `
    <path d="M52 96 Q6 110 16 168 Q46 146 60 124Z" fill="${d}"/>
    <path d="M148 96 Q194 110 184 168 Q154 146 140 124Z" fill="${d}"/>
    <ellipse cx="100" cy="128" rx="52" ry="66" fill="${c}"/>
    <ellipse cx="100" cy="146" rx="33" ry="44" fill="#e8eef7"/>
    <circle cx="100" cy="62" r="40" fill="${c}"/>
    <path d="M68 38 L56 8 L86 28Z" fill="${d}"/><path d="M132 38 L144 8 L114 28Z" fill="${d}"/>
    <circle cx="83" cy="60" r="16" fill="#fff"/><circle cx="117" cy="60" r="16" fill="#fff"/>
    <circle cx="83" cy="60" r="7.5" fill="#1b2436"/><circle cx="117" cy="60" r="7.5" fill="#1b2436"/>
    <path d="M83 48 L83 60 L90 65M117 48 L117 60 L110 65" stroke="#c9973f" stroke-width="3" fill="none"/>
    <path d="M92 76 L108 76 L100 90Z" fill="#e3b356"/>
    ${gear(100, 140, 24, 10, "#e3b356")}
    <path d="M78 192 l-6 14M100 196 l0 14M122 192 l6 14" stroke="#e3b356" stroke-width="6" stroke-linecap="round"/>`,
};

export function enemySvg(enemy, size = 190) {
  const c = `hsl(${enemy.hue} 52% 52%)`;
  const d = `hsl(${enemy.hue} 58% 34%)`;
  const body = (SHAPES[enemy.shape] || SHAPES.bird)(c, d);
  return `<svg viewBox="0 0 200 220" width="${size}" height="${size * 1.1}" aria-label="${enemy.name}">
    <ellipse cx="100" cy="208" rx="56" ry="9" fill="#000" opacity="0.35"/>${body}</svg>`;
}

export function towerSvg() {
  return `<svg viewBox="0 0 320 420" class="tower-art" aria-hidden="true">
    ${gear(46, 60, 30, 10, "#c9973f", 0.5)}${gear(282, 110, 22, 9, "#2f8f83", 0.55)}${gear(268, 330, 34, 10, "#c9973f", 0.4)}
    <path d="M118 420 L132 150 L188 150 L202 420Z" fill="#22334d"/>
    <path d="M132 150 L160 84 L188 150Z" fill="#2f6076"/>
    <path d="M160 84 L160 44" stroke="#e3b356" stroke-width="5"/>
    <circle cx="160" cy="38" r="12" fill="#ffdf6b"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${146 + (i % 2) * 18}" y="${176 + i * 38}" width="12" height="17" rx="6" fill="#ffca6a" opacity="${0.95 - i * 0.09}"/>`).join("")}
    <path d="M96 420 Q104 300 132 240 L146 420Z" fill="#1b2a40"/>
    <path d="M224 420 Q216 300 188 240 L174 420Z" fill="#1b2a40"/>
    <path d="M40 120 q10-12 22 0 q12-12 22 0M228 70 q9-10 19 0 q10-10 19 0M52 250 q8-9 17 0 q9-9 17 0" stroke="#9fd8cf" stroke-width="3.4" fill="none" stroke-linecap="round"/>
  </svg>`;
}
