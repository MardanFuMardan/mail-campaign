const fs = require('fs');
const path = require('path');
const {
  getAuthConfig,
  verifyToken,
  parseCookies,
  applySecurityHeaders
} = require('./_lib/auth-core');

const LOGO_PATH = path.join(__dirname, '_private', 'noon-logo.png');
let _cachedLogo = null;

module.exports = async function handler(req, res) {
  applySecurityHeaders(res);

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ success: false, error: 'Method Not Allowed' });
    return;
  }

  const cfg = getAuthConfig();
  if (!cfg.configured) {
    res.status(503).json({
      success: false,
      error: 'لم يتم تهيئة كلمات مرور المنصة على الخادم (SITE_PASSWORD / ADMIN_PASSWORD).'
    });
    return;
  }

  const cookies = parseCookies(req);
  const isSite = verifyToken(cookies.noon_site, 'site', cfg.signingKey);
  if (!isSite) {
    res.status(401).json({ success: false, error: 'غير مصرح — يرجى تسجيل الدخول أولاً' });
    return;
  }

  try {
    if (_cachedLogo === null) {
      _cachedLogo = fs.readFileSync(LOGO_PATH);
    }
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    if (req.method === 'HEAD') {
      res.status(200).end();
      return;
    }
    res.status(200).send(_cachedLogo);
  } catch (err) {
    res.status(500).json({ success: false, error: 'Unable to load brand logo asset' });
  }
};
