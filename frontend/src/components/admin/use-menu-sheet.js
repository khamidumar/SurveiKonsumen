import { onBeforeUnmount, ref, watch } from 'vue';

/** Tarik ke bawah lebih dari ini (px) untuk menutup sheet. */
const DRAG_CLOSE_PX = 70;

/**
 * Perilaku sheet menu HP: buka/tutup, latar dibuat `inert` selama terbuka (fokus keyboard dan
 * pembaca layar tetap di dalam sheet + tombolnya), Escape menutup, fokus kembali ke tombol, dan
 * tarik-ke-bawah pada pegangan. Latar = saudara elemen akar di induknya (isi #admin-root).
 */
export function useMenuSheet({ rootRef, buttonRef }) {
  const open = ref(false);
  const dragY = ref(0);
  const dragging = ref(false);
  let inerted = [];
  let startY = null;

  function setBackgroundInert(on) {
    if (!on) {
      inerted.forEach((el) => el.removeAttribute('inert'));
      inerted = [];
      return;
    }
    const root = rootRef.value;
    inerted = [...(root?.parentElement?.children ?? [])].filter(
      (el) => el !== root && !el.hasAttribute('inert'),
    );
    inerted.forEach((el) => el.setAttribute('inert', ''));
  }

  function onKeydown(e) {
    if (e.key === 'Escape') close();
  }

  function show() {
    open.value = true;
  }

  function close({ restoreFocus = true } = {}) {
    if (!open.value) return;
    open.value = false;
    if (restoreFocus) buttonRef.value?.focus();
  }

  function toggle() {
    if (open.value) close();
    else show();
  }

  watch(open, (isOpen) => {
    setBackgroundInert(isOpen);
    document.removeEventListener('keydown', onKeydown);
    if (isOpen) document.addEventListener('keydown', onKeydown);
    dragY.value = 0;
    dragging.value = false;
    startY = null;
  });

  onBeforeUnmount(() => {
    setBackgroundInert(false);
    document.removeEventListener('keydown', onKeydown);
  });

  const grab = {
    onPointerdown(e) {
      startY = e.clientY;
      dragging.value = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointermove(e) {
      if (startY === null) return;
      dragY.value = Math.max(0, e.clientY - startY);
    },
    onPointerup() {
      if (startY === null) return;
      const far = dragY.value > DRAG_CLOSE_PX;
      startY = null;
      dragging.value = false;
      if (far) close();
      else dragY.value = 0;
    },
  };

  return { open, show, close, toggle, dragY, dragging, grab };
}
