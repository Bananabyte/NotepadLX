export type GoogleFontCategory = 'sans-serif' | 'serif' | 'monospace' | 'cursive';

export interface GoogleFontEntry {
  family: string;
  category: GoogleFontCategory;
}

export const TOP_GOOGLE_FONTS: GoogleFontEntry[] = [
  { family: 'Roboto', category: 'sans-serif' },
  { family: 'Open Sans', category: 'sans-serif' },
  { family: 'Inter', category: 'sans-serif' },
  { family: 'Lato', category: 'sans-serif' },
  { family: 'Montserrat', category: 'sans-serif' },
  { family: 'Poppins', category: 'sans-serif' },
  { family: 'Roboto Condensed', category: 'sans-serif' },
  { family: 'Source Sans 3', category: 'sans-serif' },
  { family: 'Oswald', category: 'sans-serif' },
  { family: 'Noto Sans', category: 'sans-serif' },
  { family: 'Raleway', category: 'sans-serif' },
  { family: 'Nunito', category: 'sans-serif' },
  { family: 'Ubuntu', category: 'sans-serif' },
  { family: 'PT Sans', category: 'sans-serif' },
  { family: 'Merriweather', category: 'serif' },
  { family: 'Playfair Display', category: 'serif' },
  { family: 'Rubik', category: 'sans-serif' },
  { family: 'Work Sans', category: 'sans-serif' },
  { family: 'Lora', category: 'serif' },
  { family: 'Fira Sans', category: 'sans-serif' },
  { family: 'DM Sans', category: 'sans-serif' },
  { family: 'Manrope', category: 'sans-serif' },
  { family: 'Plus Jakarta Sans', category: 'sans-serif' },
  { family: 'Mulish', category: 'sans-serif' },
  { family: 'Quicksand', category: 'sans-serif' },
  { family: 'Kanit', category: 'sans-serif' },
  { family: 'Barlow', category: 'sans-serif' },
  { family: 'Josefin Sans', category: 'sans-serif' },
  { family: 'Karla', category: 'sans-serif' },
  { family: 'Heebo', category: 'sans-serif' },
  { family: 'IBM Plex Sans', category: 'sans-serif' },
  { family: 'Inconsolata', category: 'monospace' },
  { family: 'JetBrains Mono', category: 'monospace' },
  { family: 'Fira Code', category: 'monospace' },
  { family: 'Source Code Pro', category: 'monospace' },
  { family: 'Roboto Mono', category: 'monospace' },
  { family: 'Space Mono', category: 'monospace' },
  { family: 'Space Grotesk', category: 'sans-serif' },
  { family: 'Outfit', category: 'sans-serif' },
  { family: 'Sora', category: 'sans-serif' },
  { family: 'Bebas Neue', category: 'sans-serif' },
  { family: 'Anton', category: 'sans-serif' },
  { family: 'Libre Baskerville', category: 'serif' },
  { family: 'PT Serif', category: 'serif' },
  { family: 'Crimson Text', category: 'serif' },
  { family: 'Bitter', category: 'serif' },
  { family: 'Arimo', category: 'sans-serif' },
  { family: 'Cabin', category: 'sans-serif' },
  { family: 'Dancing Script', category: 'cursive' },
  { family: 'Pacifico', category: 'cursive' },
];

export const TOP_GOOGLE_FONT_NAMES: string[] = TOP_GOOGLE_FONTS.map((f) => f.family);

export function getGoogleFontCategory(family: string): GoogleFontCategory {
  const match = TOP_GOOGLE_FONTS.find(
    (f) => f.family.toLowerCase() === family.trim().toLowerCase()
  );
  return match?.category ?? 'sans-serif';
}

export function encodeGoogleFontQuery(family: string): string {
  return encodeURIComponent(family.trim()).replace(/%20/g, '+');
}

const injectedLinks = new Set<string>();

function injectStylesheet(id: string, href: string): void {
  if (typeof document === 'undefined' || injectedLinks.has(id)) return;
  if (document.getElementById(id)) {
    injectedLinks.add(id);
    return;
  }
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
  injectedLinks.add(id);
}

/**
 * Loads the 50 popular Google Fonts in two compact batches so the dropdown
 * picker can render each option in its own typeface.
 */
export function ensureGoogleFontsPreviewLoaded(): void {
  const mid = Math.ceil(TOP_GOOGLE_FONTS.length / 2);
  const batches = [TOP_GOOGLE_FONTS.slice(0, mid), TOP_GOOGLE_FONTS.slice(mid)];
  batches.forEach((batch, idx) => {
    const families = batch.map((f) => `family=${encodeGoogleFontQuery(f.family)}`).join('&');
    injectStylesheet(
      `npp-gfonts-preview-${idx}`,
      `https://fonts.googleapis.com/css2?${families}&display=swap`
    );
  });
}

/**
 * Ensures a single custom or selected font family is loaded for the live preview box.
 */
export function ensureGoogleFontLoaded(family: string): void {
  const clean = family.trim();
  if (!clean) return;
  const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  injectStylesheet(
    `npp-gfont-${slug}`,
    `https://fonts.googleapis.com/css2?family=${encodeGoogleFontQuery(clean)}&display=swap`
  );
}
