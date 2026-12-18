// GitHub girişindən qayıdış: kodu tokenə dəyişir və admin panelə ötürür.
// Vercel-də OAUTH_GITHUB_CLIENT_ID və OAUTH_GITHUB_CLIENT_SECRET olmalıdır.
function page(status, payload) {
  const msg = JSON.stringify(`authorization:github:${status}:${JSON.stringify(payload)}`);
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex"></head><body>
<p style="font-family:sans-serif">${status === 'success' ? 'Giriş uğurludur, pəncərə bağlanır…' : 'Giriş alınmadı.'}</p>
<script>
(function () {
  function receive(e) {
    if (e.origin !== window.location.origin) return;
    window.opener.postMessage(${msg}, e.origin);
    window.removeEventListener('message', receive, false);
  }
  window.addEventListener('message', receive, false);
  window.opener && window.opener.postMessage('authorizing:github', window.location.origin);
})();
</script></body></html>`;
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const url = new URL(req.url, 'https://x');
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookie = (req.headers.cookie || '').match(/(?:^|;\s*)oauth_state=([a-f0-9]+)/);
  if (!code || !state || !cookie || cookie[1] !== state) {
    res.statusCode = 400;
    return res.end(page('error', { message: 'Yanlış və ya köhnəlmiş giriş sorğusu. Yenidən cəhd edin.' }));
  }
  try {
    const r = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: process.env.OAUTH_GITHUB_CLIENT_ID,
        client_secret: process.env.OAUTH_GITHUB_CLIENT_SECRET,
        code,
      }),
    });
    const data = await r.json();
    if (!data.access_token) throw new Error(data.error_description || data.error || 'token alınmadı');
    res.setHeader('Set-Cookie', 'oauth_state=; Path=/api; Max-Age=0');
    res.end(page('success', { token: data.access_token, provider: 'github' }));
  } catch (e) {
    res.statusCode = 500;
    res.end(page('error', { message: String(e.message || e) }));
  }
};
