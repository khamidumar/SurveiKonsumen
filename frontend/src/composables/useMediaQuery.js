import { onBeforeUnmount, ref } from 'vue';

/** `true` selama `query` (media query CSS) cocok; tanpa matchMedia (jsdom) dianggap tidak cocok. */
export function useMediaQuery(query) {
  const matches = ref(false);
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return matches;
  const list = window.matchMedia(query);
  matches.value = list.matches;
  const onChange = (event) => (matches.value = event.matches);
  list.addEventListener('change', onChange);
  onBeforeUnmount(() => list.removeEventListener('change', onChange));
  return matches;
}
