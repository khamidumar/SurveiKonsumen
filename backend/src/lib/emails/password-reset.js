const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

/** Link halaman reset di frontend; token sudah base64url, tetap di-encode untuk aman. */
export function buildResetUrl(appUrl, token) {
  const url = new URL('/admin/reset-password', appUrl);
  url.searchParams.set('token', token);
  return url.toString();
}

/** Isi email lupa password (teks + HTML sederhana). Fungsi murni. */
export function buildPasswordResetEmail({ resetUrl, expiresInMinutes }) {
  const subject = 'Buat password baru untuk admin Survei Konsumen';
  const text = [
    'Halo,',
    '',
    'Ada permintaan untuk membuat password baru akun admin Survei Konsumen.',
    `Buka link ini dalam ${expiresInMinutes} menit:`,
    '',
    resetUrl,
    '',
    'Link hanya bisa dipakai sekali. Kalau Anda tidak memintanya, abaikan email ini;',
    'password Anda tidak berubah.',
  ].join('\n');
  const href = escapeHtml(resetUrl);
  const html = `<!doctype html>
<html lang="id"><body style="font-family:Arial,sans-serif;color:#1a1a1a;line-height:1.5">
<p>Halo,</p>
<p>Ada permintaan untuk membuat password baru akun admin Survei Konsumen.
Buka link di bawah dalam ${expiresInMinutes} menit.</p>
<p><a href="${href}" style="display:inline-block;padding:10px 16px;background:#1a1a1a;color:#ffffff;text-decoration:none;border-radius:6px">Buat password baru</a></p>
<p style="font-size:13px;color:#555">Kalau tombol tidak bisa diklik, salin link ini:<br>${href}</p>
<p style="font-size:13px;color:#555">Link hanya bisa dipakai sekali. Kalau Anda tidak memintanya, abaikan email ini; password Anda tidak berubah.</p>
</body></html>`;
  return { subject, text, html };
}
