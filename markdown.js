const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ESC[c]);
}

/* ---------- matematik gösterimi ---------- */
// Model bazen LaTeX üretiyor ($P_0$, \(I_0\), \frac{...}{...}). KaTeX yok;
// bu yüzden LaTeX'i okunur düz metne + <sub>/<sup> çeviriyoruz.

const MATH_SYMBOL = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', epsilon: 'ε', varepsilon: 'ε',
  zeta: 'ζ', eta: 'η', theta: 'θ', Theta: 'Θ', kappa: 'κ', lambda: 'λ', Lambda: 'Λ', mu: 'μ',
  nu: 'ν', xi: 'ξ', pi: 'π', Pi: 'Π', rho: 'ρ', sigma: 'σ', Sigma: 'Σ', tau: 'τ', phi: 'φ',
  varphi: 'φ', Phi: 'Φ', chi: 'χ', psi: 'ψ', Psi: 'Ψ', omega: 'ω', Omega: 'Ω',
  times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', approx: '≈', neq: '≠', ne: '≠',
  leq: '≤', le: '≤', geq: '≥', ge: '≥', ll: '≪', gg: '≫', propto: '∝', equiv: '≡',
  infty: '∞', partial: '∂', nabla: '∇', sum: 'Σ', prod: '∏', int: '∫', sqrt: '√',
  rightarrow: '→', to: '→', leftarrow: '←', Rightarrow: '⇒', leftrightarrow: '↔',
  uparrow: '↑', downarrow: '↓', degree: '°', circ: '°', deg: '°', angle: '∠',
  perp: '⊥', parallel: '∥', ldots: '…', dots: '…', cdots: '⋯', therefore: '∴',
  because: '∵', in: '∈', notin: '∉', subset: '⊂', cup: '∪', cap: '∩', forall: '∀',
  exists: '∃', sim: '∼', simeq: '≃', ast: '∗', star: '⋆', bullet: '•',
  quad: ' ', qquad: ' '
};

const MATH_DROP = new Set([
  'left', 'right', 'big', 'Big', 'bigg', 'Bigg', 'displaystyle', 'textstyle',
  'limits', 'nolimits', 'mathrm', 'text', 'textrm', 'operatorname'
]);

const TEX_NAMES = Object.keys(MATH_SYMBOL).sort((a, b) => b.length - a.length);
const BARE_TEX = new RegExp('\\\\(?:' + TEX_NAMES.join('|') + '|%|&|_)', 'g');

function fracToText(s) {
  for (let pass = 0; pass < 3; pass++) {
    const next = s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)');
    if (next === s) break;
    s = next;
  }
  return s;
}

function mathToHtml(raw) {
  let s = String(raw).trim();

  // Kaçışlı işaretler önce; sonra _ / ^ dönüşümü bunlara dokunmasın
  s = s.replace(/\\%/g, '%').replace(/\\_/g, '&#95;').replace(/\\&/g, '&amp;').replace(/\\#/g, '#');

  s = s.replace(/\\(?:text|textrm|textit|texttt|mathrm|mathit|mathbf|mathsf|mathtt|operatorname)\s*\{([^{}]*)\}/g, '$1');
  s = s.replace(/\\sqrt\s*\{([^{}]*)\}/g, '√($1)');
  s = s.replace(/\\sqrt\s*([A-Za-z0-9])/g, '√$1');

  // Alt/üst simgeler \frac'tan önce; böylece kesir argümanları sadeleşir
  s = s.replace(/_\{([^{}]*)\}/g, '<sub>$1</sub>');
  s = s.replace(/\^\{([^{}]*)\}/g, '<sup>$1</sup>');
  s = s.replace(/_([A-Za-z0-9])/g, '<sub>$1</sub>');
  s = s.replace(/\^([A-Za-z0-9+\-]+)/g, '<sup>$1</sup>');

  s = fracToText(s);

  s = s.replace(/\\[,;:! ]/g, ' ');
  s = s.replace(/\\\{/g, '{').replace(/\\\}/g, '}');
  s = s.replace(/\\([A-Za-z]+)(\s?)/g, (m, name, sp) => {
    if (MATH_DROP.has(name)) return '';
    const sym = MATH_SYMBOL[name];
    if (!sym) return name + sp;
    // \Delta P → ΔP (harf komutlarında LaTeX boşluğu yutulur)
    return /[\u0391-\u03c9]/.test(sym) ? sym : sym + sp;
  });
  s = s.replace(/\\(.)/g, '$1');
  s = s.replace(/[{}]/g, '');
  s = s.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
  s = s.replace(/[ \t]{2,}/g, ' ');
  return `<span class="math">${s}</span>`;
}

function inline(text) {
  const codes = [];
  const links = [];
  const maths = [];
  const stash = (body) => {
    maths.push(mathToHtml(body));
    return `\u0001${maths.length - 1}\u0001`;
  };
  let out = text.replace(/`([^`]+)`/g, (_, c) => {
    codes.push(c);
    return `\u0000${codes.length - 1}\u0000`;
  });
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => {
    links.push(`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`);
    return `\u0002${links.length - 1}\u0002`;
  });
  out = out.replace(/\$\$([\s\S]+?)\$\$/g, (_, body) => stash(body));
  out = out.replace(/\\\[([\s\S]+?)\\\]/g, (_, body) => stash(body));
  out = out.replace(/\\\(([\s\S]+?)\\\)/g, (_, body) => stash(body));
  // Tek $...$: para birimiyle ("$100 ile $200") karışmaması için matematik izi aranır
  out = out.replace(/\$([^$\n]+?)\$/g, (m, body) =>
    /[\\_^]/.test(body) || !/\s/.test(body) ? stash(body) : m
  );

  // dolar işareti olmadan gelen kalıntı LaTeX (file_name gibi adları bozmamak için dar kalıp)
  out = out.replace(/([A-Za-z0-9)\]])_\{([^{}\n]{1,6})\}/g, '$1<sub>$2</sub>');
  out = out.replace(/(^|[^A-Za-z0-9])([A-Za-z])_([A-Za-z0-9])(?![\w])/g, '$1$2<sub>$3</sub>');
  out = out.replace(/([A-Za-z0-9)\]])\^\{([^{}\n]{1,6})\}/g, '$1<sup>$2</sup>');
  out = out.replace(/(^|[^A-Za-z0-9])([A-Za-z0-9)]+)\^([A-Za-z0-9+\-]+)(?![\w])/g, '$1$2<sup>$3</sup>');
  out = fracToText(out);
  out = out.replace(BARE_TEX, (m, name) =>
    name === '%' ? '%' : name === '&' ? '&amp;' : name === '_' ? '_' : MATH_SYMBOL[name] || name
  );
  out = out.replace(/\\[,;:!]/g, ' ');
  out = out.replace(/\\[()[\]]/g, '');

  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[Number(i)]}</code>`);
  out = out.replace(/\u0001(\d+)\u0001/g, (_, i) => maths[Number(i)]);
  out = out.replace(/\u0002(\d+)\u0002/g, (_, i) => links[Number(i)]);
  return out;
}

function isTableSep(line) {
  return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line);
}

function splitRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  return s.split('|').map((c) => c.trim());
}

export function renderMarkdown(src) {
  const lines = String(src || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // kod bloğu
    if (/^\s*```/.test(line)) {
      const lang = line.replace(/^\s*```/, '').trim();
      const buf = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      i++;
      out.push(
        `<pre><code${lang ? ` class="lang-${esc(lang.split(/\s+/)[0])}"` : ''}>${esc(buf.join('\n'))}</code></pre>`
      );
      continue;
    }

    // başlık
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      out.push(`<h${level}>${inline(esc(h[2].trim()))}</h${level}>`);
      i++;
      continue;
    }

    // yatay çizgi
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      out.push('<hr />');
      i++;
      continue;
    }

    // alıntı
    if (/^\s*>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      out.push(`<blockquote>${inline(esc(buf.join(' ')))}</blockquote>`);
      continue;
    }

    // tablo
    if (line.includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      const head = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${head.map((c) => `<th>${inline(esc(c))}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map((r) => `<tr>${head.map((_, idx) => `<td>${inline(esc(r[idx] || ''))}</td>`).join('')}</tr>`)
        .join('')}</tbody>`;
      out.push(`<div class="table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // listeler
    const ul = line.match(/^\s*[-*+]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (ul || ol) {
      const ordered = Boolean(ol);
      const items = [];
      while (i < lines.length) {
        const m = ordered ? lines[i].match(/^\s*\d+[.)]\s+(.*)$/) : lines[i].match(/^\s*[-*+]\s+(.*)$/);
        if (m) {
          items.push(m[1]);
          i++;
        } else if (lines[i].trim() && /^\s{2,}\S/.test(lines[i]) && items.length) {
          items[items.length - 1] += ' ' + lines[i].trim();
          i++;
        } else {
          break;
        }
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.map((t) => `<li>${inline(esc(t))}</li>`).join('')}</${tag}>`);
      continue;
    }

    // paragraf
    const buf = [];
    while (i < lines.length) {
      const l = lines[i];
      if (!l.trim()) break;
      if (
        /^\s*```/.test(l) ||
        /^#{1,4}\s+/.test(l) ||
        /^\s*>\s?/.test(l) ||
        /^\s*[-*+]\s+/.test(l) ||
        /^\s*\d+[.)]\s+/.test(l) ||
        /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l) ||
        (l.includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1]))
      ) {
        break;
      }
      buf.push(l);
      i++;
    }
    if (buf.length) out.push(`<p>${inline(esc(buf.join('\n'))).replace(/\n/g, '<br />')}</p>`);
    else i++;
  }

  return out.join('\n');
}
