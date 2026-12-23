type Weights = readonly number[] | `${number}..${number}`;

type GoogleFontFaces = {
  normal?: Weights;
  italic?: Weights;
  opticalSize?: `${number}..${number}`;
};

const serifFonts = {
  Alegreya: { normal: "400..900", italic: "400..900" },
  Alice: {},
  Baskervville: { normal: "400..700", italic: "400..700" },
  "Bodoni Moda": { normal: "400..900", italic: "400..900" },
  Cardo: { normal: [400, 700], italic: [400] },
  Cinzel: { normal: "400..900" },
  "Cinzel Decorative": { normal: [400, 700, 900] },
  Cormorant: { normal: "300..700", italic: "300..700" },
  "Cormorant Garamond": { normal: "300..700", italic: "300..700" },
  "Cormorant Infant": { normal: "300..700", italic: "300..700" },
  "Cormorant SC": { normal: [300, 400, 500, 600, 700] },
  "Crimson Pro": { normal: "200..900", italic: "200..900" },
  "Crimson Text": { normal: [400, 600, 700], italic: [400, 600, 700] },
  "DM Serif Display": { normal: [400], italic: [400] },
  "DM Serif Text": { normal: [400], italic: [400] },
  "EB Garamond": { normal: "400..800", italic: "400..800" },
  Fraunces: { normal: "100..900", italic: "100..900" },
  "GFS Didot": {},
  "Gentium Book Plus": { normal: [400, 700], italic: [400, 700] },
  Gloock: {},
  "Instrument Serif": { italic: [400] },
  Italiana: {},
  "Libre Baskerville": { normal: "400..700", italic: "400..700" },
  "Libre Caslon Display": {},
  Lora: { normal: "400..700", italic: "400..700" },
  Lustria: {},
  Marcellus: {},
  "Marcellus SC": {},
  Merriweather: {
    normal: "300..900",
    italic: "300..900",
    opticalSize: "18..144",
  },
  Newsreader: { normal: "200..800", italic: "200..800" },
  "Old Standard TT": { normal: [400, 700], italic: [400] },
  "Playfair Display": { normal: "400..900", italic: "400..900" },
  Prata: {},
  Spectral: {
    normal: [200, 300, 400, 500, 600, 700, 800],
    italic: [200, 300, 400, 500, 600, 700, 800],
  },
  Vidaloka: {},
} as const satisfies Record<string, GoogleFontFaces>;

const scriptFonts = {
  "Alex Brush": {},
  Allura: {},
  Ballet: {},
  Calligraffitti: {},
  "Fleur De Leah": {},
  "Great Vibes": {},
  "Homemade Apple": {},
  Italianno: {},
  "Mea Culpa": {},
  "Monsieur La Doulaise": {},
  "Mrs Saint Delafield": {},
  Parisienne: {},
  "Pinyon Script": {},
  Sacramento: {},
  Tangerine: { normal: [400, 700] },
  Whisper: {},
  WindSong: { normal: [400, 500] },
} as const satisfies Record<string, GoogleFontFaces>;

const sansFonts = {
  "Amatic SC": { normal: [400, 700] },
  "DM Sans": { normal: "100..1000", italic: "100..1000" },
  "Josefin Sans": { normal: "100..700", italic: "100..700" },
  Jost: { normal: "100..900", italic: "100..900" },
  "League Spartan": { normal: "100..900" },
  Manrope: { normal: "200..800" },
  Oswald: { normal: "200..700" },
  Outfit: { normal: "100..900" },
  Raleway: { normal: "100..900", italic: "100..900" },
} as const satisfies Record<string, GoogleFontFaces>;

const arabicFonts = {
  Amiri: { normal: [400, 700], italic: [400] },
  "Aref Ruqaa": { normal: [400, 700] },
  "Scheherazade New": { normal: [400, 500, 600, 700] },
  Katibeh: {},
  Lateef: { normal: [200, 300, 400, 500, 600, 700, 800] },
  "Noto Kufi Arabic": { normal: "100..900" },
  "Noto Naskh Arabic": { normal: "400..700" },
  "Noto Sans Arabic": { normal: "100..900" },
  "Reem Kufi": { normal: "400..700" },
} as const satisfies Record<string, GoogleFontFaces>;

export const SERIF_FONT_FAMILIES = Object.keys(serifFonts);
export const SCRIPT_FONT_FAMILIES = Object.keys(scriptFonts);
export const SANS_FONT_FAMILIES = Object.keys(sansFonts);
export const ARABIC_FONT_FAMILIES = Object.keys(arabicFonts);

export const CANVAS_GOOGLE_FONTS: ReadonlyMap<string, GoogleFontFaces> =
  new Map(
    Object.entries({
      ...serifFonts,
      ...scriptFonts,
      ...sansFonts,
      ...arabicFonts,
    }),
  );

export const EDITOR_FONT_FAMILIES = [...CANVAS_GOOGLE_FONTS.keys()];

export function isEditorFontFamily(value: string): boolean {
  return CANVAS_GOOGLE_FONTS.has(value);
}

const ARABIC_TEXT_PATTERN =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

export function containsArabic(text: string | undefined): boolean {
  return !!text && ARABIC_TEXT_PATTERN.test(text);
}

export function isArabicFont(fontFamily: string | undefined): boolean {
  return !!fontFamily && ARABIC_FONT_FAMILIES.some((f) => f === fontFamily);
}
