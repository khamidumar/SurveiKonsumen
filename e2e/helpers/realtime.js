/** Aliran SSE admin tidak pernah selesai, jadi `networkidle` tidak tercapai selama ia terbuka. */
export async function muteRealtime(page) {
  await page.route('**/api/admin/stream', (route) => route.abort());
}
