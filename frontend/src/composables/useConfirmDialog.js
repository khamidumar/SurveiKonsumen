import { reactive } from 'vue';

/**
 * Pengganti window.confirm berbasis AlertDialog: `await confirm({ title, description })`
 * menghasilkan true/false. Pasangkan `state` ke <ConfirmDialog>.
 */
export function useConfirmDialog() {
  const state = reactive({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Lanjutkan',
    destructive: false,
  });
  let resolver = null;

  function confirm(options) {
    Object.assign(state, {
      confirmLabel: 'Lanjutkan',
      destructive: false,
      description: '',
      ...options,
      open: true,
    });
    return new Promise((resolve) => {
      resolver = resolve;
    });
  }

  function settle(value) {
    state.open = false;
    resolver?.(value);
    resolver = null;
  }

  return { state, confirm, settle };
}
