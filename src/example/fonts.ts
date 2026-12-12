// The example's font switch. Each font's values live in styles/fonts/<font>.css, written
// as the :root block a project copies; the switch puts that same text on the page, so
// what is seen here is what a project gets.
import notoSansThai from './styles/fonts/noto-sans-thai.css?raw';
import anuphan from './styles/fonts/anuphan.css?raw';

export type FontKey = 'default' | 'noto-sans-thai' | 'anuphan';

type FontEntry = { label: string; family?: string; css?: string; href?: string };

export const FONTS: Record<FontKey, FontEntry> = {
  default: { label: 'Example default (Inter)' },
  'noto-sans-thai': {
    label: 'Noto Sans Thai',
    family: '"Noto Sans Thai", sans-serif',
    css: notoSansThai,
  },
  anuphan: {
    label: 'Anuphan (not tried yet)',
    family: '"Anuphan", sans-serif',
    css: anuphan,
    href: 'https://fonts.googleapis.com/css2?family=Anuphan:wght@100..700&display=swap',
  },
};

const STORE = 'example-font';

export function storedFont(): FontKey {
  const fromUrl = new URLSearchParams(window.location.search).get('font');
  const key = fromUrl ?? localStorage.getItem(STORE) ?? 'default';
  return key in FONTS ? (key as FontKey) : 'default';
}

// At start: apply the font, then drop ?font= from the address, so a font picked in the
// menu afterwards is not undone by the next reload.
export function initFont() {
  applyFont(storedFont());
  const url = new URL(window.location.href);
  if (url.searchParams.has('font')) {
    url.searchParams.delete('font');
    window.history.replaceState(null, '', url);
  }
}

export function applyFont(key: FontKey) {
  const font = FONTS[key];
  localStorage.setItem(STORE, key);
  document.documentElement.setAttribute('data-font', key);

  if (font.href && !document.querySelector(`link[data-font-link="${key}"]`)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = font.href;
    link.setAttribute('data-font-link', key);
    document.head.appendChild(link);
  }

  let style = document.getElementById('example-font') as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement('style');
    style.id = 'example-font';
    document.head.appendChild(style);
  }
  style.textContent = font.family ? `${font.css ?? ''}\nbody { font-family: ${font.family}; }` : '';
}
