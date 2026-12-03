/**
 * COMPAT LAYER — восстанавливает кастомные функции исходной таблицы 10X-OZON:
 * KEYSQUERY, BY_SKUS, SQL_DATE, CL_QUERY, PRINDEX
 * Семантика восстановлена по формулам листов (РНП, Чек-лист, Сводный Чек-Лист, cards, rnp_tech, svodn_tech).
 */

function normRow_(row) {
  return row === undefined || row === null ? [] : row;
}

function colIndex_(cols, name) {
  if (cols[name] !== undefined) return cols[name];
  var m = String(name).match(/^Col(\d+)$/i);
  if (m) return parseInt(m[1], 10) - 1; // Col<N> — 1-based позиция в шапке (формулы РНП)
  return undefined;
}

function numOrVal_(v) {
  if (v === '' || v === null || v === undefined) return v;
  var n = Number(v);
  return isNaN(n) ? v : n;
}

// --- Парсер мини-SQL: SELECT ... [WHERE ...] [GROUP BY ...] [ORDER BY ...] [LABEL ...] ---
function parseKeysQuery_(query) {
  var q = String(query);
  var labelIdx = q.search(/LABEL\b/i);
  if (labelIdx >= 0) q = q.slice(0, labelIdx);

  var parts = {};
  var whereIdx = q.search(/WHERE\b/i);
  var groupIdx = q.search(/GROUP BY\b/i);
  var orderIdx = q.search(/ORDER BY\b/i);

  var selectPart = whereIdx >= 0 ? q.slice(7, whereIdx) : (groupIdx >= 0 ? q.slice(7, groupIdx) : (orderIdx >= 0 ? q.slice(7, orderIdx) : q.slice(7)));
  parts.select = selectPart.split(',').map(function (s) { return s.trim(); }).filter(function (s) { return s.length; })
    .map(function (s) {
      var m = s.match(/^(SUM|AVG|MIN|MAX|COUNT)\(([^)]+)\)$/i);
      if (m) return { agg: m[1].toUpperCase(), col: m[2].trim() };
      if (s === '1') return { const: 1 };
      return { name: s };
    });

  if (whereIdx >= 0) {
    var end = groupIdx >= 0 ? groupIdx : (orderIdx >= 0 ? orderIdx : q.length);
    parts.where = q.slice(whereIdx + 5, end);
  }
  if (groupIdx >= 0) {
    var endG = orderIdx >= 0 ? orderIdx : (labelIdx >= 0 ? labelIdx : q.length);
    var gs = q.slice(groupIdx + 8, endG);
    parts.groupBy = gs.split(',').map(function (s) { return s.trim(); });
  }
  if (orderIdx >= 0) {
    var endO = labelIdx >= 0 ? labelIdx : q.length;
    var os = q.slice(orderIdx + 8, endO);
    parts.orderBy = os.split(',').map(function (s) { return s.trim(); });
  }
  return parts;
}

function splitWhere_(s) {
  // split by AND/OR respecting single quotes
  var tokens = [], buf = '', inQ = false, curOp = null;
  var ops = [];
  for (var i = 0; i < s.length; i++) {
    var ch = s[i];
    if (ch === "'" ) { inQ = !inQ; buf += ch; continue; }
    if (!inQ) {
      var rest = s.slice(i).toUpperCase();
      if (rest.indexOf(' AND ') === 0) { tokens.push(buf.trim()); ops.push('AND'); buf = ''; i += 4; continue; }
      if (rest.indexOf(' OR ') === 0) { tokens.push(buf.trim()); ops.push('OR'); buf = ''; i += 3; continue; }
    }
    buf += ch;
  }
  tokens.push(buf.trim());
  return { tokens: tokens.filter(function (t) { return t.length; }), ops: ops };
}

function evalCond_(cond, row, cols) {
  var m = cond.match(/^([^<>=!]+?)\s*(>=|<=|!=|=|>|<|\bcontains\b)\s*(.+)$/i);
  if (!m) return true;
  var field = m[1].trim();
  var op = m[2].trim().toLowerCase();
  var rawVal = m[3].trim();
  var ci = colIndex_(cols, field);
  if (ci === undefined || ci < 0 || ci >= row.length) return false;
  var cell = numOrVal_(row[ci]);

  var val;
  var strVal = rawVal;
  if (rawVal.charAt(0) === "'") { strVal = rawVal.slice(1, -1); val = strVal; }
  else { var n = Number(rawVal); val = isNaN(n) ? rawVal : n; }

  var cn = Number(cell), vn = Number(val);
  var bothNum = !isNaN(cn) && !isNaN(vn) && rawVal.charAt(0) !== "'";
  var a = bothNum ? cn : (cell === undefined ? '' : String(cell));
  var b = bothNum ? vn : String(val);

  switch (op) {
    case '=': return bothNum ? cn === vn : String(cell) === String(val);
    case '!=': return bothNum ? cn !== vn : String(cell) !== String(val);
    case '>': return a > b;
    case '<': return a < b;
    case '>=': return a >= b;
    case '<=': return a <= b;
    case 'contains': return String(cell).indexOf(strVal) !== -1;
  }
  return true;
}

function evalWhere_(where, row, cols) {
  if (!where) return true;
  var parts = splitWhere_(where);
  var result = evalCond_(parts.tokens[0], row, cols);
  for (var i = 1; i < parts.tokens.length; i++) {
    var v = evalCond_(parts.tokens[i], row, cols);
    result = parts.ops[i - 1] === 'OR' ? (result || v) : (result && v);
  }
  return result;
}

function aggVal_(rows, ci, fn) {
  var vals = rows.map(function (r) { return Number(r[ci]); }).filter(function (n) { return !isNaN(n); });
  if (!vals.length) return 0;
  switch (fn) {
    case 'SUM': return vals.reduce(function (a, b) { return a + b; }, 0);
    case 'AVG': return vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
    case 'MIN': return Math.min.apply(null, vals);
    case 'MAX': return Math.max.apply(null, vals);
    case 'COUNT': return vals.length;
  }
  return 0;
}

/**
 * KEYSQUERY(headers, data, query, opt)
 * Мини-SQL над матрицей. GROUP BY: ключи идут в порядке SELECT.
 */
function KEYSQUERY(headers, data, query, opt) {
  var h = [];
  normRow_(headers).forEach(function (r) { if (Array.isArray(r)) h = h.concat(r.map(String)); else h.push(String(r)); });
  var cols = {};
  h.forEach(function (name, i) { if (cols[name] === undefined) cols[name] = i; });

  var rows = (data || []).map(normRow_).filter(function (r) { return r.length; });
  var p = parseKeysQuery_(query);

  var matched = rows.filter(function (r) { return evalWhere_(p.where, r, cols); });

  var out;
  if (p.groupBy && p.groupBy.length) {
    var groups = {}, order = [];
    matched.forEach(function (r) {
      var k = p.groupBy.map(function (n) { return String(cols[n] === undefined ? '' : r[cols[n]]); }).join('\u0001');
      if (!groups[k]) { groups[k] = []; order.push(k); }
      groups[k].push(r);
    });
    if (p.orderBy && p.orderBy.length) {
      var oc = cols[p.orderBy[0]];
      order.sort(function (a, b) {
        var va = numOrVal_(groups[a][0][oc]), vb = numOrVal_(groups[b][0][oc]);
        return va > vb ? 1 : va < vb ? -1 : 0;
      });
    }
    out = order.map(function (k) {
      return p.select.map(function (item) {
        if (item.const !== undefined) return item.const;
        if (item.agg) {
          var ci = colIndex_(cols, item.col);
          return ci === undefined ? 0 : aggVal_(groups[k], ci, item.agg);
        }
        var ci2 = colIndex_(cols, item.name);
        return ci2 === undefined ? '' : numOrVal_(groups[k][0][ci2]);
      });
    });
  } else {
    if (p.orderBy && p.orderBy.length) {
      var oc2 = cols[p.orderBy[0]];
      if (oc2 !== undefined) matched = matched.slice().sort(function (a, b) {
        var va = numOrVal_(a[oc2]), vb = numOrVal_(b[oc2]);
        return va > vb ? 1 : va < vb ? -1 : 0;
      });
    }
    out = matched.map(function (r) {
      return p.select.map(function (item) {
        if (item.const !== undefined) return item.const;
        if (item.agg) return aggVal_([r], colIndex_(cols, item.col), item.agg);
        var ci = colIndex_(cols, item.name);
        return ci === undefined ? '' : numOrVal_(r[ci]);
      });
    });
  }
  return out;
}

/**
 * BY_SKUS(skus, fn) — мапит LAMBDA по SKU-колонке, сохраняя выравнивание строк.
 */
function BY_SKUS(skus, fn) {
  return (skus || []).map(function (r) {
    var sku = Array.isArray(r) ? r[0] : r;
    if (sku === '' || sku === null || sku === undefined) return [''];
    var v = fn(sku);
    if (v === undefined || v === null || v === '') return [''];
    if (Array.isArray(v)) {
      if (Array.isArray(v[0])) return v[0].length !== undefined ? v[0] : [''];
      return v;
    }
    return [v];
  });
}

/** SQL_DATE(v) — дата/серийник -> число-серийник для WHERE-сравнений */
function SQL_DATE(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return Math.round(v.getTime() / 86400000) + 25569;
  if (typeof v === 'string' && v.indexOf('-') > 0) {
    var dt = new Date(v + 'T00:00:00Z');
    if (!isNaN(dt.getTime())) return Math.round(dt.getTime() / 86400000) + 25569;
  }
  return Math.round(Number(v));
}

/** CL_QUERY(query, opt) — KEYSQUERY над листом 'checklist' (шапка строка 1, данные с строки 3) */
function CL_QUERY(query, opt) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('checklist');
  if (!sh) return [];
  var lc = sh.getLastColumn();
  var headers = sh.getRange(1, 1, 1, lc).getValues();
  var lr = sh.getLastRow();
  var data = lr >= 3 ? sh.getRange(3, 1, lr - 2, lc).getValues() : [];
  return KEYSQUERY(headers, data, query, opt);
}

/** PRINDEX(v) — заглушка: возвращает значение как есть (уточнить по оригиналу) */
function PRINDEX(v) {
  return v;
}

/** Стабильный ключ строки ежедневной метрики. */
function HASHDATESKU(date, sku) {
  if (date === '' || date === null || date === undefined || sku === '' || sku === null || sku === undefined) return '';
  var d = date;
  if (Object.prototype.toString.call(date) === '[object Date]') d = Utilities.formatDate(date, 'UTC', 'yyyy-MM-dd');
  return String(d).slice(0, 10) + '_' + String(sku);
}
