import { ref } from 'vue';

import { claimStamp, halfwayPageIndex } from '@/lib/stamp.js';

/**
 * Stempel di survei: BERES sekali setelah halaman tengah, TUNTAS setelah jawaban terkirim.
 * `stamp` berisi properti untuk StampOverlay atau null; `dismiss` menutupnya.
 */
export function useSurveyStamp() {
  const stamp = ref(null);
  let after = null;

  function show(props, then = null) {
    after = then;
    stamp.value = props;
  }

  function dismiss() {
    const then = after;
    after = null;
    stamp.value = null;
    then?.();
  }

  /** Dipanggil setelah pindah dari halaman `fromIndex` ke halaman berikutnya. */
  function pageFinished(fromIndex, pageCount, respondentKey) {
    if (fromIndex !== halfwayPageIndex(pageCount)) return;
    if (!claimStamp(`beres:${respondentKey}`)) return;
    show({ word: 'Beres', message: 'Setengah jalan. Teruskan, ya.' });
  }

  function submitted(then) {
    show({ word: 'Tuntas', message: 'Terima kasih, semua soal terjawab.' }, then);
  }

  return { stamp, dismiss, pageFinished, submitted };
}
