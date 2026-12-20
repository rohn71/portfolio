// 3D colours read from the CSS tokens, so there is one source of truth.
// Getters read live values, so a theme switch is picked up on the next render.
const read = (name, fallback) => {
  if (typeof window === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
};

export const palette = {
  get bg() { return read('--c-bg', '#F5F2EA'); },
  get surface() { return read('--c-surface', '#FFFDF7'); },
  get surface2() { return read('--c-surface-2', '#ECE7DA'); },
  get text() { return read('--c-ink', '#17181C'); },
  get text2() { return read('--c-ink-2', '#57585D'); },
  get rule() { return read('--c-rule', '#DAD4C5'); },
  get logoBg() { return read('--c-logo-bg', '#17181C'); },
  get plastic() { return read('--m-plastic', '#ECE7DA'); },
  get ink() { return read('--m-ink', '#1D1E22'); },
  get metal() { return read('--m-metal', '#A4A29C'); },
  get yellow() { return read('--m-yellow', '#FFD84D'); },
  get clay() { return read('--m-clay', '#D9602F'); },
  get teal() { return read('--m-teal', '#2C8A80'); },
  get warm() { return read('--m-light-warm', '#FFF4E0'); },
  get cool() { return read('--m-light-cool', '#CFE6EE'); },
};
