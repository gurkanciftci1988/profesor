/*
 * Profesör QR encoder — byte mode, error correction level M, versions 1–20.
 *
 * ISO/IEC 18004 veri yerleşimi, Reed–Solomon hata düzeltmesi ve maske
 * seçimini içerir. Etiket çıktısı için satır içi SVG üretir; harici servis
 * veya bağımlılık kullanmaz.
 */
'use strict';

  // [ECC codewords per block, group1 blocks, group1 data, group2 blocks, group2 data]
  var BLOCKS_M = [
    null,
    [10, 1, 16, 0, 0],
    [16, 1, 28, 0, 0],
    [26, 1, 44, 0, 0],
    [18, 2, 32, 0, 0],
    [24, 2, 43, 0, 0],
    [16, 4, 27, 0, 0],
    [18, 4, 31, 0, 0],
    [22, 2, 38, 2, 39],
    [22, 3, 36, 2, 37],
    [26, 4, 43, 1, 44],
    [30, 1, 50, 4, 51],
    [22, 6, 36, 2, 37],
    [22, 8, 37, 1, 38],
    [24, 4, 40, 5, 41],
    [24, 5, 41, 5, 42],
    [28, 7, 45, 3, 46],
    [28, 10, 46, 1, 47],
    [26, 9, 43, 4, 44],
    [26, 3, 44, 11, 45],
    [26, 3, 41, 13, 42]
  ];

  var ALIGN = [
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
    [6, 26, 48, 70],
    [6, 26, 50, 74],
    [6, 30, 54, 78],
    [6, 30, 56, 82],
    [6, 30, 58, 86],
    [6, 34, 62, 90]
  ];

  var EXP = new Uint8Array(512);
  var LOG = new Uint8Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i += 1) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j += 1) EXP[j] = EXP[j - 255];
  })();

  function gfMul(a, b) {
    if (!a || !b) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGenerator(degree) {
    var poly = [1];
    for (var i = 0; i < degree; i += 1) {
      var next = new Array(poly.length + 1).fill(0);
      for (var j = 0; j < poly.length; j += 1) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, gen) {
    var rem = new Array(gen.length - 1).fill(0);
    for (var i = 0; i < data.length; i += 1) {
      var factor = data[i] ^ rem[0];
      rem.shift();
      rem.push(0);
      for (var j = 0; j < rem.length; j += 1) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
    return rem;
  }

  function utf8Bytes(text) {
    if (typeof TextEncoder === 'function') {
      return Array.from(new TextEncoder().encode(text));
    }
    var out = [];
    for (var i = 0; i < text.length; i += 1) {
      var code = text.charCodeAt(i);
      if (code < 0x80) out.push(code);
      else if (code < 0x800) {
        out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      } else {
        out.push(
          0xe0 | (code >> 12),
          0x80 | ((code >> 6) & 0x3f),
          0x80 | (code & 0x3f)
        );
      }
    }
    return out;
  }

  function pickVersion(byteCount) {
    for (var v = 1; v <= 20; v += 1) {
      var info = BLOCKS_M[v];
      var totalData = info[1] * info[2] + info[3] * info[4];
      var countBits = v <= 9 ? 8 : 16;
      if (4 + countBits + byteCount * 8 <= totalData * 8) return v;
    }
    throw new Error('QR payload too large');
  }

  function codewordsFor(bytes, version) {
    var info = BLOCKS_M[version];
    var eccPer = info[0];
    var g1 = info[1];
    var g1d = info[2];
    var g2 = info[3];
    var g2d = info[4];
    var totalData = g1 * g1d + g2 * g2d;
    var bits = [];

    function put(value, length) {
      for (var i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
    }

    put(4, 4);
    put(bytes.length, version <= 9 ? 8 : 16);
    for (var i = 0; i < bytes.length; i += 1) put(bytes[i], 8);
    var capacity = totalData * 8;
    put(0, Math.min(4, Math.max(0, capacity - bits.length)));
    while (bits.length % 8 !== 0) bits.push(0);

    var data = [];
    for (var b = 0; b < bits.length; b += 8) {
      var byte = 0;
      for (var k = 0; k < 8; k += 1) byte = (byte << 1) | bits[b + k];
      data.push(byte);
    }
    for (var p = 0; data.length < totalData; p += 1) {
      data.push(p % 2 === 0 ? 0xec : 0x11);
    }

    var blocks = [];
    var offset = 0;
    for (var a = 0; a < g1; a += 1) {
      blocks.push(data.slice(offset, offset + g1d));
      offset += g1d;
    }
    for (var c = 0; c < g2; c += 1) {
      blocks.push(data.slice(offset, offset + g2d));
      offset += g2d;
    }

    var gen = rsGenerator(eccPer);
    var ecc = blocks.map(function (block) {
      return rsRemainder(block, gen);
    });

    var result = [];
    var maxData = blocks.reduce(function (max, block) {
      return Math.max(max, block.length);
    }, 0);
    for (var d = 0; d < maxData; d += 1) {
      for (var e = 0; e < blocks.length; e += 1) {
        if (d < blocks[e].length) result.push(blocks[e][d]);
      }
    }
    for (var f = 0; f < eccPer; f += 1) {
      for (var g = 0; g < ecc.length; g += 1) result.push(ecc[g][f]);
    }
    return result;
  }

  function alignmentPositions(version) {
    return ALIGN[version - 1] || [];
  }

  function makeBase(version) {
    var size = version * 4 + 17;
    var modules = [];
    var used = [];
    for (var r = 0; r < size; r += 1) {
      modules.push(new Array(size).fill(false));
      used.push(new Array(size).fill(false));
    }

    function setFn(row, col, dark) {
      if (row < 0 || row >= size || col < 0 || col >= size) return;
      modules[row][col] = !!dark;
      used[row][col] = true;
    }

    function finder(row0, col0) {
      for (var r = -1; r <= 7; r += 1) {
        for (var c = -1; c <= 7; c += 1) {
          if (r >= 0 && r <= 6 && c >= 0 && c <= 6) {
            var edge = Math.max(Math.abs(r - 3), Math.abs(c - 3));
            setFn(row0 + r, col0 + c, edge !== 2);
          } else {
            setFn(row0 + r, col0 + c, false);
          }
        }
      }
    }

    finder(0, 0);
    finder(0, size - 7);
    finder(size - 7, 0);

    for (var i = 8; i < size - 8; i += 1) {
      setFn(6, i, i % 2 === 0);
      setFn(i, 6, i % 2 === 0);
    }

    var pos = alignmentPositions(version);
    var last = pos[pos.length - 1];
    for (var a = 0; a < pos.length; a += 1) {
      for (var b = 0; b < pos.length; b += 1) {
        var row0 = pos[a];
        var col0 = pos[b];
        if (
          (row0 === 6 && col0 === 6) ||
          (row0 === 6 && col0 === last) ||
          (row0 === last && col0 === 6)
        ) {
          continue;
        }
        for (var dr = -2; dr <= 2; dr += 1) {
          for (var dc = -2; dc <= 2; dc += 1) {
            setFn(
              row0 + dr,
              col0 + dc,
              Math.max(Math.abs(dr), Math.abs(dc)) !== 1
            );
          }
        }
      }
    }

    setFn(size - 8, 8, true);

    for (var f1 = 0; f1 <= 5; f1 += 1) setFn(f1, 8, false);
    setFn(7, 8, false);
    setFn(8, 8, false);
    setFn(8, 7, false);
    for (var f2 = 9; f2 <= 14; f2 += 1) setFn(8, 14 - f2, false);
    for (var f3 = 0; f3 < 8; f3 += 1) setFn(8, size - 1 - f3, false);
    for (var f4 = 8; f4 <= 14; f4 += 1) setFn(size - 15 + f4, 8, false);

    if (version >= 7) {
      var rem = version;
      for (var v = 0; v < 12; v += 1) {
        rem = (rem << 1) ^ (((rem >>> 11) & 1) * 0x1f25);
      }
      var bits = (version << 12) | rem;
      for (var vi = 0; vi < 18; vi += 1) {
        var bit = (bits >>> vi) & 1;
        var high = size - 11 + (vi % 3);
        var low = Math.floor(vi / 3);
        setFn(low, high, bit);
        setFn(high, low, bit);
      }
    }

    return { size: size, modules: modules, used: used };
  }

  var MASKS = [
    function (r, c) {
      return (r + c) % 2 === 0;
    },
    function (r) {
      return r % 2 === 0;
    },
    function (r, c) {
      return c % 3 === 0;
    },
    function (r, c) {
      return (r + c) % 3 === 0;
    },
    function (r, c) {
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    },
    function (r, c) {
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    },
    function (r, c) {
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    },
    function (r, c) {
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  ];

  function fillData(modules, used, codewords, maskIndex) {
    var size = modules.length;
    var totalBits = codewords.length * 8;
    var mask = MASKS[maskIndex];
    var bit = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert += 1) {
        for (var j = 0; j < 2; j += 1) {
          var col = right - j;
          var upward = ((right + 1) & 2) === 0;
          var row = upward ? size - 1 - vert : vert;
          if (used[row][col]) continue;
          var value = 0;
          if (bit < totalBits) {
            value = (codewords[bit >> 3] >>> (7 - (bit & 7))) & 1;
          }
          var dark = (value === 1) !== mask(row, col);
          modules[row][col] = dark;
          bit += 1;
        }
      }
    }
  }

  function drawFormat(modules, maskIndex) {
    var size = modules.length;
    var data = (0 << 3) | maskIndex;
    var rem = data;
    for (var i = 0; i < 10; i += 1) {
      rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
    }
    var bits = ((data << 10) | rem) ^ 0x5412;

    function set(row, col, dark) {
      modules[row][col] = !!dark;
    }

    for (var a = 0; a <= 5; a += 1) set(a, 8, (bits >>> a) & 1);
    set(7, 8, (bits >>> 6) & 1);
    set(8, 8, (bits >>> 7) & 1);
    set(8, 7, (bits >>> 8) & 1);
    for (var b = 9; b <= 14; b += 1) set(8, 14 - b, (bits >>> b) & 1);
    for (var c = 0; c < 8; c += 1) set(8, size - 1 - c, (bits >>> c) & 1);
    for (var d = 8; d <= 14; d += 1) set(size - 15 + d, 8, (bits >>> d) & 1);
    set(size - 8, 8, true);
  }

  function penalty(modules) {
    var size = modules.length;
    var score = 0;

    function scanLine(get) {
      for (var a = 0; a < size; a += 1) {
        var runColor = get(a, 0);
        var run = 1;
        for (var b = 1; b < size; b += 1) {
          var value = get(a, b);
          if (value === runColor) run += 1;
          else {
            if (run >= 5) score += run - 2;
            runColor = value;
            run = 1;
          }
        }
        if (run >= 5) score += run - 2;
      }
    }

    scanLine(function (r, c) {
      return modules[r][c];
    });
    scanLine(function (r, c) {
      return modules[c][r];
    });

    for (var r = 0; r < size - 1; r += 1) {
      for (var c = 0; c < size - 1; c += 1) {
        var v = modules[r][c];
        if (
          v === modules[r][c + 1] &&
          v === modules[r + 1][c] &&
          v === modules[r + 1][c + 1]
        ) {
          score += 3;
        }
      }
    }

    var pattern = [true, false, true, true, true, false, true, false, false, false, false];
    function hasPattern(get, line) {
      var hits = 0;
      for (var start = 0; start + 11 <= size; start += 1) {
        var ok = true;
        for (var k = 0; k < 11; k += 1) {
          if (get(line, start + k) !== pattern[k]) {
            ok = false;
            break;
          }
        }
        if (ok) hits += 1;
        ok = true;
        for (var t = 0; t < 11; t += 1) {
          if (get(line, start + t) !== pattern[10 - t]) {
            ok = false;
            break;
          }
        }
        if (ok) hits += 1;
      }
      return hits;
    }

    for (var i = 0; i < size; i += 1) {
      score += 40 * hasPattern(function (line, col) {
        return modules[line][col];
      }, i);
      score += 40 * hasPattern(function (line, row) {
        return modules[row][line];
      }, i);
    }

    var dark = 0;
    for (var dr = 0; dr < size; dr += 1) {
      for (var dc = 0; dc < size; dc += 1) {
        if (modules[dr][dc]) dark += 1;
      }
    }
    var percent = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(percent - 50) / 5) * 10;
    return score;
  }

  function encode(text) {
    var bytes = utf8Bytes(String(text == null ? '' : text));
    var version = pickVersion(bytes.length);
    var codewords = codewordsFor(bytes, version);
    var base = makeBase(version);
    var best = null;
    var bestScore = Infinity;
    var bestMask = 0;
    for (var mask = 0; mask < 8; mask += 1) {
      var modules = base.modules.map(function (row) {
        return row.slice();
      });
      fillData(modules, base.used, codewords, mask);
      drawFormat(modules, mask);
      var score = penalty(modules);
      if (score < bestScore) {
        bestScore = score;
        best = modules;
        bestMask = mask;
      }
    }
    return { version: version, size: base.size, modules: best, mask: bestMask };
  }

  function svg(text, options) {
    var opts = options || {};
    var code = encode(text);
    var margin = opts.margin == null ? 4 : opts.margin;
    var extent = code.size + margin * 2;
    var path = '';
    for (var r = 0; r < code.size; r += 1) {
      for (var c = 0; c < code.size; c += 1) {
        if (code.modules[r][c]) {
          path += 'M' + (c + margin) + ' ' + (r + margin) + 'h1v1h-1z';
        }
      }
    }
    var dim = opts.size ? ' width="' + opts.size + '" height="' + opts.size + '"' : '';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
      extent +
      ' ' +
      extent +
      '"' +
      dim +
      ' role="img" aria-label="QR" shape-rendering="crispEdges">' +
      '<rect width="' +
      extent +
      '" height="' +
      extent +
      '" fill="#fff"/>' +
      '<path d="' +
      path +
      '" fill="#000"/></svg>'
    );
  }

export { encode, svg };
