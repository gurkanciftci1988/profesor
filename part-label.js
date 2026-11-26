import { t, localeFor } from './i18n.js';
import { svg as qrSvg } from './qrcode.js';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function labelDate(ts, lang) {
  if (!ts) return '—';
  return new Date(ts * 1000).toLocaleDateString(localeFor(lang), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function labelRows(part, lang) {
  return [
    [t('admin.workorders.part.design', lang), part.designNo],
    [t('admin.workorders.part.workCenter', lang), part.workCenter],
    [t('admin.workorders.part.sas', lang), part.sasNo],
    [t('admin.workorders.part.power', lang), part.powerW ? `${part.powerW} W` : ''],
    [t('admin.workorders.part.in', lang), part.inVoltage],
    [t('admin.workorders.part.out', lang), part.outVoltage],
    [t('admin.workorders.part.connection', lang), part.connectionType],
    [t('admin.workorders.label.date', lang), labelDate(part.createdAt, lang)]
  ];
}

export function labelMarkup(part, lang = 'tr') {
  const serial = part?.serial || '—';
  const payload = part?.qr || JSON.stringify({ type: 'profesor.part.v1', serial });
  const facts = labelRows(part || {}, lang)
    .map(
      ([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value || '—')}</dd></div>`
    )
    .join('');
  return `<article class="part-label">
    <div class="part-label__qr">${qrSvg(payload)}</div>
    <div class="part-label__body">
      <div class="part-label__head">
        <span class="part-label__mark" aria-hidden="true">P</span>
        <span class="part-label__brand">PROFESÖR</span>
        <span class="part-label__kind">${esc(t('admin.workorders.label.kind', lang))}</span>
      </div>
      <div class="part-label__serial">${esc(serial)}</div>
      <dl class="part-label__grid">${facts}</dl>
    </div>
  </article>`;
}

export function printLabel(part, lang = 'tr') {
  const host = document.getElementById('partPrint');
  if (!host || !part) return false;
  host.innerHTML = labelMarkup(part, lang);
  document.body.classList.add('is-printing-part');
  const cleanup = () => {
    document.body.classList.remove('is-printing-part');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  setTimeout(cleanup, 120000);
  return true;
}
