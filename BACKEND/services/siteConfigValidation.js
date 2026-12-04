const unsafeKeys = new Set(['__proto__', 'prototype', 'constructor']);
const assetFields = new Set(['src', 'url', 'navLogo', 'footerLogo', 'logoUrl', 'footerLogoUrl', 'faviconUrl', 'featureDesktop', 'featureMobile', 'ogImage']);
const listFields = {
  heroDesktop: ['src','url','alt','title','body','description','cta','href','eyebrow','kicker'],
  heroMobile: ['src','url','alt','title','body','description','cta','href','eyebrow','kicker'],
  promoDesktop: ['src','url','alt','title','body','description','cta','href','kicker'],
  promoMobile: ['src','url','alt','title','body','description','cta','href','kicker'],
  steps: ['src','url','alt','title','body','description','icon','cta'],
  sponsors: ['src','url','alt','title','body','cta'],
  reasons: ['key','icon','titleBold','titleMuted','body'],
  faqs: ['q','a'], testimonials: ['name','body'],
};
function invalid(message) { const error = new Error(message); error.status = 400; throw error; }
function safeUrl(value) {
  if (!value) return true;
  if (/^\/(?!\/)[^\\\s]*$/.test(value)) return true;
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password; } catch { return false; }
}
function validateConfig(config, defaults) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) invalid('Configuración inválida');
  if (Buffer.byteLength(JSON.stringify(config)) > 256 * 1024) invalid('Configuración demasiado grande');
  function walk(value, template, key = '', path = '') {
    if (Array.isArray(template)) {
      if (!Array.isArray(value) || value.length > 30) invalid(`${path}: máximo 30 bloques`);
      return value.map(item => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) invalid(`${path}: bloque inválido`);
        const result = {};
        for (const [field, text] of Object.entries(item)) {
          if (!listFields[key]?.includes(field)) invalid(`${path}: campo no permitido`);
          result[field] = walk(text, '', field, `${path}.${field}`);
        }
        return result;
      });
    }
    if (template && typeof template === 'object') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) invalid(`${path}: objeto requerido`);
      const result = {};
      for (const [field, entry] of Object.entries(value)) {
        if (unsafeKeys.has(field) || !Object.hasOwn(template, field)) invalid(`${path}: campo no permitido`);
        result[field] = walk(entry, template[field], field, `${path}.${field}`);
      }
      return result;
    }
    if (typeof value !== 'string' || value.length > 6000) invalid(`${path}: texto inválido o demasiado largo`);
    if (path.startsWith('.colors.') && !/^#[a-f\d]{6}$/i.test(value)) invalid(`${path}: usa un color hexadecimal de seis dígitos`);
    if ((assetFields.has(key) || ['instagram','facebook','href'].includes(key)) && !safeUrl(value)) invalid(`${path}: URL inválida; usa HTTP, HTTPS o una ruta local`);
    if (path.startsWith('.typography.') && !/^[\w ,'-]{1,120}$/.test(value)) invalid('Fuente inválida');
    return value;
  }
  return walk(config, defaults);
}
module.exports = { validateConfig, safeUrl };
