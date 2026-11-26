import { t, localeFor } from './i18n.js';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function certDate(stamp, lang = 'tr') {
  if (!stamp) return '—';
  return new Date(stamp * 1000).toLocaleDateString(localeFor(lang), {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

export function certificateMarkup(cert, lang = 'tr') {
  const category = t(`cert.cat.${cert.category}`, lang);
  const permanent = cert.source === 'program' || cert.validityMonths === 0;
  const level = t('cert.levelValue', lang, { level: cert.level || 1 });
  const validity = permanent
    ? t('cert.noExpiry', lang)
    : t('cert.months', lang, { months: cert.validityMonths || 12 });
  return `<article class="cert-sheet">
  <div class="cert-border">
    <div class="cert-inner">
      <span class="cert-watermark" aria-hidden="true">P</span>
      <header class="cert-head">
        <div class="cert-brand">
          <span class="cert-monogram" aria-hidden="true">P</span>
          <span class="cert-brand-text">
            <strong>PROFESÖR</strong>
            <small>${esc(t('cert.brand', lang))}</small>
          </span>
        </div>
        <div class="cert-serial">
          <span>${esc(t('cert.serial', lang))}</span>
          <strong>${esc(cert.serial)}</strong>
        </div>
      </header>
      <div class="cert-rule" aria-hidden="true"><span></span></div>
      <section class="cert-main">
        <p class="cert-eyebrow">${esc(t('cert.eyebrow', lang))}</p>
        <h1>${esc(t('cert.title', lang))}</h1>
        <p class="cert-text">${esc(t('cert.lead', lang))}</p>
        <p class="cert-name">${esc(cert.staffName)}</p>
        <p class="cert-text cert-text--tight">${esc(t('cert.confirm', lang))}</p>
        <p class="cert-skill">${esc(cert.title)}</p>
        <div class="cert-meta">
          <div><span>${esc(t('cert.category', lang))}</span><strong>${esc(category)}</strong></div>
          ${
            permanent
              ? ''
              : `<div><span>${esc(t('cert.level', lang))}</span><strong>${esc(level)}</strong></div>`
          }
          <div><span>${esc(t('cert.validity', lang))}</span><strong>${esc(validity)}</strong></div>
          <div><span>${esc(t('cert.issued', lang))}</span><strong>${esc(certDate(cert.issuedAt, lang))}</strong></div>
          <div><span>${esc(t('cert.expires', lang))}</span><strong>${
            permanent ? esc(t('cert.noExpiry', lang)) : esc(certDate(cert.expiresAt, lang))
          }</strong></div>
        </div>
      </section>
      <footer class="cert-foot">
        <div class="cert-sign">
          <span class="cert-sign-line"></span>
          <strong>${esc(t('cert.signUnit', lang))}</strong>
          <small>${esc(t('cert.signHint', lang))}</small>
        </div>
        <p class="cert-disclaimer">${esc(t('cert.disclaimer', lang))}</p>
        <div class="cert-sign">
          <span class="cert-sign-line"></span>
          <strong>${esc(t('cert.signCompany', lang))}</strong>
          <small>${esc(t('cert.signHint', lang))}</small>
        </div>
      </footer>
    </div>
  </div>
</article>`;
}

export function renderCertificate(container, cert, lang = 'tr') {
  if (!container) return;
  container.innerHTML = cert ? certificateMarkup(cert, lang) : '';
}

export function printCertificate(cert, lang = 'tr') {
  const host = document.getElementById('certPrint');
  if (!host || !cert) return false;
  host.innerHTML = certificateMarkup(cert, lang);
  document.body.classList.add('is-printing-cert');
  const cleanup = () => {
    document.body.classList.remove('is-printing-cert');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  setTimeout(cleanup, 120000);
  return true;
}
