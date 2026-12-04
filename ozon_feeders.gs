/**
 * FEEDERS — заполнение tech-листов из Seller API (безопасный поднабор).
 * Принцип: запись ТОЛЬКО в колонки, чьи имена есть в шапке листа,
 * и только если данные получены. Непроверенные метрики остаются пустыми.
 * Запускать по одному из меню 🧪 (не входят в «Загрузить ВСЁ»).
 */

function feedSheet_(name, header, rows, minRows) {
  if (!rows || rows.length < (minRows || 1)) return 0;
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) return 0;
  var realHeader = sh.getRange(1, 1, 1, Math.min(header.length, sh.getLastColumn())).getValues()[0];
  var out = rows.map(function (r) {
    return realHeader.map(function (h) {
      var i = header.indexOf(h);
      return i === -1 ? '' : r[i];
    });
  });
  var lastRow = Math.max(sh.getLastRow(), 2);
  sh.getRange(3, 1, lastRow - 2, out[0].length).clearContent();
  sh.getRange(3, 1, out.length, out[0].length).setValues(out);
  return out.length;
}

// ---------- Справочный лист nmID: автозаполнение sku/артикул/модель из API ----------
function fillReferenceSheet() {
  var items = apiLoadProductsToMemory_();
  if (!items.length) throw new Error('Нет товаров');
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Справочный лист nmID');
  if (!sh) throw new Error('Нет листа Справочный лист nmID');

  // sku (fbo_sku) + name из product/info/list
  var info = {};
  for (var page = 0; page < 15; page++) {
    var chunk = items.slice(page * 500, (page + 1) * 500).map(function (x) { return x.product_id; });
    if (!chunk.length) break;
    var j = ozonApi_('/v3/product/info/list', { product_id: chunk });
    (j.items || []).forEach(function (it) {
      info[it.sku || it.product_id] = it;
    });
  }

  // существующие SKU не трогаем
  var lastRow = sh.getLastRow();
  var existing = {};
  if (lastRow >= 3) {
    sh.getRange(3, 1, lastRow - 2, 2).getValues().forEach(function (r) {
      if (r[0] !== '') existing[String(r[0])] = true;
    });
  }

  var rows = [];
  Object.keys(info).forEach(function (sku) {
    if (existing[sku]) return;
    var it = info[sku];
    var offer = it.offer_id || '';
    // модель = первое слово артикула (черновик — проверить вручную)
    var model = offer.split(/[_ ]/)[0] || '';
    rows.push([sku, offer, '', '', model]);
  });

  if (!rows.length) return 0;
  var startRow = Math.max(lastRow + 1, 3);
  sh.getRange(startRow, 1, rows.length, 5).setValues(rows);
  return rows.length;
}

// ---------- Справочный лист: ЗАМЕНИТЬ всё на товары текущего кабинета ----------
function replaceReferenceSheet() {
  var ui = SpreadsheetApp.getUi();
  var ans = ui.alert('Замена справочника', 'Удалить ВСЕ текущие SKU из «Справочный лист nmID» и записать товары кабинета (' + getConfig().clientId + ')?', ui.ButtonSet.YES_NO);
  if (ans !== ui.Button.YES) return;

  var items = apiLoadProductsToMemory_();
  if (!items.length) throw new Error('Нет товаров');

  var info = {};
  for (var page = 0; page < 15; page++) {
    var chunk = items.slice(page * 500, (page + 1) * 500).map(function (x) { return x.product_id; });
    if (!chunk.length) break;
    var j = ozonApi_('/v3/product/info/list', { product_id: chunk });
    (j.items || []).forEach(function (it) { info[it.sku || it.product_id] = it; });
  }

  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Справочный лист nmID');
  if (!sh) throw new Error('Нет листа Справочный лист nmID');
  var lastRow = sh.getLastRow();
  if (lastRow >= 3) sh.getRange(3, 1, lastRow - 2, sh.getLastColumn()).clearContent();

  var rows = [];
  Object.keys(info).forEach(function (sku) {
    var it = info[sku];
    var offer = it.offer_id || '';
    var model = offer.split(/[\s_]+/)[0] || '';
    rows.push([sku, offer, '', '', model]);
  });
  sh.getRange(3, 1, rows.length, 5).setValues(rows);
  ui.alert('Справочник заменён: ' + rows.length + ' SKU. Проверь «Склейка», «Размер», «Модель», «Теги» — они влияют на группировку РНП.');
}

// Non-interactive counterpart used by the new-cabinet rebuild. It intentionally
// replaces the whole SKU registry: keeping rows from another seller would make
// RNP, plans and UNIT mix two cabinets.
function replaceReferenceSheetFromApi_() {
  var items = apiLoadProductsToMemory_();
  if (!items.length) throw new Error('Нет товаров в кабинете');
  var rows = [], byId = {};
  for (var i = 0; i < items.length; i++) byId[String(items[i].product_id)] = items[i];
  for (var p = 0; p < items.length; p += 500) {
    var ids = items.slice(p, p + 500).map(function (x) { return x.product_id; });
    var j = ozonApi_('/v3/product/info/list', { product_id: ids });
    (j.items || []).forEach(function (it) {
      var source = (it.sources || [])[0] || {};
      var sku = it.sku || source.sku;
      if (!sku) return;
      var offer = it.offer_id || '';
      rows.push([sku, offer, '', '', (offer.split(/[\s_]+/)[0] || '')]);
    });
  }
  rows.sort(function (a, b) { return String(a[0]).localeCompare(String(b[0])); });
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Справочный лист nmID');
  if (!sh) throw new Error('Нет листа Справочный лист nmID');
  var n = Math.max(sh.getLastRow() - 2, rows.length);
  if (n > 0) sh.getRange(3, 1, n, Math.max(5, sh.getLastColumn())).clearContent();
  if (rows.length) sh.getRange(3, 1, rows.length, 5).setValues(rows);
  return rows.length;
}

// Rebuilds the UNIT source data for the active cabinet. Seller API has no
// purchase cost/marking fields, so only those manually entered values survive
// when their SKU exists in the new cabinet. All API-derived amounts are updated.
function feedUnitFromApi_() {
  var items = apiLoadProductsToMemory_();
  if (!items.length) throw new Error('Нет товаров в кабинете');
  var infos = [], pids = items.map(function (x) { return x.product_id; });
  for (var i = 0; i < pids.length; i += 500) {
    var ji = ozonApi_('/v3/product/info/list', { product_id: pids.slice(i, i + 500) });
    infos = infos.concat(ji.items || []);
  }
  var priceByProduct = {};
  for (var q = 0; q < pids.length; q += 1000) {
    var cursor = '';
    for (var page = 0; page < 30; page++) {
      var jp = ozonApi_('/v5/product/info/prices', { filter: { product_id: pids.slice(q, q + 1000), offer_id: [] }, limit: 1000, cursor: cursor });
      var pa = jp.items || (jp.result && jp.result.items) || [];
      pa.forEach(function (x) { priceByProduct[String(x.product_id)] = x; });
      cursor = jp.cursor || (jp.result && jp.result.cursor) || '';
      if (!pa.length || !cursor) break;
    }
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var unit = ss.getSheetByName('UNIT');
  var shdv = ss.getSheetByName('ШДВ');
  if (!unit || !shdv) throw new Error('Не найдены листы UNIT или ШДВ');

  // Keep purchase cost only for an identical SKU. Other manual finance inputs
  // deliberately start empty when the cabinet changes.
  var oldCosts = {};
  if (unit.getLastRow() >= 6) unit.getRange(6, 6, unit.getLastRow() - 5, 2).getValues().forEach(function (r) {
    if (r[0] !== '' && r[1] !== '') oldCosts[String(r[0])] = r[1];
  });

  var shdvRows = [], unitRows = [];
  infos.forEach(function (it) {
    var source = (it.sources || [])[0] || {};
    var productId = it.id || it.product_id;
    var sku = it.sku || source.sku;
    if (!sku) return;
    var p = priceByProduct[String(productId)] || {};
    var c = p.commissions || {}, pr = p.price || {};
    var barcodes = it.barcodes || it.barcode || [];
    var barcode = Array.isArray(barcodes) ? barcodes.join(', ') : String(barcodes || '');
    var price = num_(pr.marketing_seller_price || pr.price);
    var delivery = num_(c.fbo_direct_flow_trans_max_amount);
    var mpPercent = num_(c.sales_percent_fbo) / 100;
    shdvRows.push([
      productId || '', sku, barcode, it.offer_id || '', it.name || '',
      0, 0, 0, '', 0, '', '', 0, 1, delivery, mpPercent,
      it.brand || '', it.subject_name || '', num_(p.acquiring), '',
      price, 0, price, 0, ''
    ]);
    unitRows.push([sku, Object.prototype.hasOwnProperty.call(oldCosts, String(sku)) ? oldCosts[String(sku)] : '']);
  });
  shdvRows.sort(function (a, b) { return String(a[1]).localeCompare(String(b[1])); });
  unitRows.sort(function (a, b) { return String(a[0]).localeCompare(String(b[0])); });

  var clearShdv = Math.max(shdv.getLastRow() - 2, shdvRows.length);
  if (clearShdv > 0) shdv.getRange(3, 1, clearShdv, 25).clearContent();
  if (shdvRows.length) shdv.getRange(3, 1, shdvRows.length, 25).setValues(shdvRows);
  var clearUnit = Math.max(unit.getLastRow() - 5, unitRows.length);
  if (clearUnit > 0) unit.getRange(6, 6, clearUnit, 2).clearContent();
  if (unitRows.length) unit.getRange(6, 6, unitRows.length, 2).setValues(unitRows);
  return unitRows.length;
}

// ---------- opi: id, name, offer_id, barcode, sku, primary_image, seller_client_id ----------
function feedOpi() {
  var items = apiLoadProductsToMemory_();
  if (!items.length) throw new Error('Нет товаров: сначала «Товары»');
  var H = ['id', 'name', 'offer_id', 'barcode', 'sku', 'primary_image', 'seller_client_id', 'status_state_updated_at'];
  var rows = [];
  for (var page = 0; page < 15; page++) {
    var chunk = items.slice(page * 500, (page + 1) * 500).map(function (x) { return x.product_id; });
    if (!chunk.length) break;
    var j = ozonApi_('/v3/product/info/list', { product_id: chunk });
    var arr = (j.items) || [];
    for (var i = 0; i < arr.length; i++) {
      var it = arr[i];
      var pics = '';
      rows.push([
        it.product_id || it.id || '', it.name || '', it.offer_id || '',
        Array.isArray(it.barcode) ? it.barcode.join(', ') : (it.barcode || ''),
        it.sku || it.fbo_sku || '', pics, cfgClientId_(), ''
      ]);
    }
  }
  return feedSheet_('opi', H, rows);
}

function cfgClientId_() { return getConfig().clientId; }

function apiLoadProductsToMemory_() {
  var items = [], lastId = '';
  for (var page = 0; page < 30; page++) {
    var j = ozonApi_('/v3/product/list', { filter: { visibility: 'ALL' }, limit: 1000, last_id: lastId });
    var arr = (j.result && j.result.items) || [];
    items = items.concat(arr);
    lastId = (j.result && j.result.last_id) || '';
    if (!arr.length || !lastId) break;
  }
  return items;
}

// ---------- ШДВ: габариты/штрихкоды из product/info/list ----------
function feedShdv() {
  var items = apiLoadProductsToMemory_();
  var H = ['product_id', 'sku', 'barcode', 'offer_id', 'name', 'height', 'depth', 'width', 'dimension_unit', 'weight', 'weight_unit', 'brand', 'subject_name'];
  var rows = [];
  for (var page = 0; page < 15; page++) {
    var chunk = items.slice(page * 500, (page + 1) * 500).map(function (x) { return x.product_id; });
    if (!chunk.length) break;
    var j = ozonApi_('/v3/product/info/list', { product_id: chunk });
    var arr = (j.items) || [];
    for (var i = 0; i < arr.length; i++) {
      var it = arr[i];
      var dim = it.dimensions || {};
      rows.push([
        it.product_id || it.id || '', it.sku || it.fbo_sku || '',
        Array.isArray(it.barcode) ? it.barcode.join(', ') : (it.barcode || ''),
        it.offer_id || '', it.name || '',
        num_(dim.height), num_(dim.depth), num_(dim.width), dim.unit || '', num_(dim.weight), dim.weight_unit || '',
        it.brand || '', it.subject_name || ''
      ]);
    }
  }
  return feedSheet_('ШДВ', H, rows);
}

// ---------- checklist (безопасный поднабор из FBO-заказов + начислений) ----------
function feedChecklist() {
  var DAYS = 30;
  var byKey = {}; // date_sku -> {date, sku, id, orders_sum_rub, orders_count, buyouts_sum_rub, buyouts_count, adv_sum, stocks}
  function acc(d, sku, field, v) {
    var k = d + '_' + sku;
    if (!byKey[k]) byKey[k] = { date: d, sku: sku, id: '', orders_sum_rub: 0, orders_count: 0, buyouts_sum_rub: 0, buyouts_count: 0, adv_sum: 0, stocks: '' };
    if (field === 'id') { byKey[k].id = v; return; }
    if (field === 'stocks') { byKey[k].stocks = v; return; }
    byKey[k][field] += num_(v);
  }

  // FBO заказы
  var to = new Date(), from = new Date(to.getTime() - DAYS * 24 * 3600 * 1000);
  var lastId = '';
  for (var page = 0; page < 200; page++) {
    var j = ozonApi_('/v3/posting/fbo/list', {
      dir: 'asc', filter: { since: from.toISOString(), to: to.toISOString() }, limit: 100
    });
    var arr = (j.result && j.result.postings) || [];
    for (var i = 0; i < arr.length; i++) {
      var p = arr[i];
      var d = (p.in_process_at || '').slice(0, 10);
      var prods = p.products || [];
      for (var k = 0; k < prods.length; k++) {
        var pr = prods[k];
        var isCancel = String(p.status || '').toLowerCase().indexOf('cancel') !== -1;
        acc(d, pr.sku, isCancel ? 'x' : 'orders_sum_rub', 0); // ensure entry
        if (isCancel) {
          byKey[d + '_' + pr.sku]['orders_sum_rub'] -= 0;
        } else {
          acc(d, pr.sku, 'orders_sum_rub', num_(pr.price) * num_(pr.quantity));
          acc(d, pr.sku, 'orders_count', num_(pr.quantity));
        }
      }
    }
    lastId = (j.result && j.result.last_id) || '';
    if (!arr.length || !lastId) break;
  }

  // Начисления: adv_sum по sku/день (группа advertising)
  var ADV = ACCRUAL_GROUPS.advertising;
  for (var dd = DAYS; dd >= 0; dd--) {
    var dt = new Date(to.getTime() - dd * 24 * 3600 * 1000);
    var ds = Utilities.formatDate(dt, 'Europe/Moscow', 'yyyy-MM-dd');
    var lid = 0;
    for (var g = 0; g < 100; g++) {
      var body = { date: ds };
      if (lid) body.last_id = lid;
      var ja = ozonApi_('/v1/finance/accrual/by-day', body);
      var ac = ja.accruals || [];
      for (var a = 0; a < ac.length; a++) {
        var aa = ac[a];
        if (aa.item_fees && aa.item_fees.fees) {
          var fl = aa.item_fees.fees;
          for (var f1 = 0; f1 < fl.length; f1++) {
            var fs = fl[f1].fees || [];
            for (var f2 = 0; f2 < fs.length; f2++) {
              if (ADV.indexOf(fs[f2].type_id) !== -1) acc(ds, fl[f1].sku, 'adv_sum', num_(fs[f2].accrued && fs[f2].accrued.amount));
            }
          }
        }
      }
      lid = ja.last_id || 0;
      if (!ac.length || !lid) break;
    }
  }

  // stocks из API Цены и остатки
  var shP = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('API Цены и остатки');
  if (shP && shP.getLastRow() > 1) {
    var vals = shP.getRange(2, 1, shP.getLastRow() - 1, 7).getValues();
    var today = Utilities.formatDate(new Date(), 'Europe/Moscow', 'yyyy-MM-dd');
    for (var v = 0; v < vals.length; v++) {
      if (vals[v][5] !== '') acc(today, vals[v][0], 'stocks', vals[v][5]);
    }
  }

  var H = ['date', 'sku', 'id', 'orders_sum_rub', 'orders_count', 'buyouts_sum_rub', 'buyouts_count', 'adv_sum', 'adv_percent', 'stocks'];
  var rows = Object.keys(byKey).map(function (key) {
    var e = byKey[key];
    e.adv_percent = e.orders_sum_rub ? Math.round(e.adv_sum / e.orders_sum_rub * 10000) / 100 : '';
    return [e.date, e.sku, e.id, e.orders_sum_rub, e.orders_count, e.buyouts_sum_rub, e.buyouts_count, e.adv_sum, e.adv_percent, e.stocks];
  });
  return feedSheet_('checklist', H, rows);
}

// ---------- checklist_cross: куб sku x метрика x даты из checklist ----------
function buildChecklistCross() {
  // РНП formulas require a strict layout (text ISO dates in row 1, metric-major
  // aligned SKU blocks). The interactive writer kept breaking that layout, so
  // checklist_cross is now maintained exclusively by the server-side sync.
  SpreadsheetApp.getUi().alert('Лист checklist_cross заполняется серверной синхронизацией автоматически. Этот пункт отключён, чтобы не ломать формат РНП.');
  return 0;
}

function buildChecklistCrossLegacy() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('checklist');
  if (!sh || sh.getLastRow() < 3) throw new Error('checklist пуст — сначала «🧪 checklist»');
  var lc = sh.getLastColumn();
  var header = sh.getRange(1, 1, 1, lc).getValues()[0];
  var data = sh.getRange(3, 1, sh.getLastRow() - 2, lc).getValues();

  var iDate = header.indexOf('date'), iSku = header.indexOf('sku');
  var metrics = ['orders_sum_rub', 'orders_count', 'buyouts_sum_rub', 'buyouts_count', 'adv_sum', 'adv_percent', 'stocks'];
  var dates = {};
  data.forEach(function (r) { if (r[iDate]) dates[r[iDate]] = true; });
  var dateList = Object.keys(dates).sort();
  var skuList = {};
  data.forEach(function (r) { if (r[iSku] !== '') skuList[r[iSku]] = true; });
  var skus = Object.keys(skuList);

  var bySkuMetric = {};
  data.forEach(function (r) {
    skus.forEach(function () {});
    var dIdx = dateList.indexOf(r[iDate]);
    if (dIdx === -1) return;
    metrics.forEach(function (m) {
      var mi = header.indexOf(m);
      if (mi === -1 || r[mi] === '') return;
      var k = r[iSku] + '|' + m;
      if (!bySkuMetric[k]) bySkuMetric[k] = new Array(dateList.length);
      bySkuMetric[k][dIdx] = r[mi];
    });
  });

  var out = [];
  skus.forEach(function (sku) {
    metrics.forEach(function (m) {
      var k = sku + '|' + m;
      if (bySkuMetric[k]) out.push([sku, m].concat(bySkuMetric[k]));
    });
  });

  var cross = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('checklist_cross');
  if (!cross) throw new Error('Нет листа checklist_cross');
  var newHeader = ['sku', 'key'].concat(dateList);
  cross.getRange(1, 1, 1, newHeader.length).setValues([newHeader]);
  var lastRow = Math.max(cross.getLastRow(), 3);
  cross.getRange(3, 1, lastRow - 2, Math.max(cross.getLastColumn(), newHeader.length)).clearContent();
  cross.getRange(3, 1, out.length, newHeader.length).setValues(out);
  return out.length;
}

// ---------- ozon_finreport: отчёт о реализации v2, агрегат per sku ----------
function feedFinreport() {
  var now = new Date();
  var months = [];
  for (var back = 2; back >= 0; back--) {
    var d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    months.push(Utilities.formatDate(d, 'Europe/Moscow', 'yyyy-MM'));
  }
  var cfg = getConfig();
  var agg = {}; // sku -> {row}
  var H = ['seller_client_id', 'date', 'sku', 'buyout_sum_rub', 'buyout_count', 'cancel_sum_rub', 'cancel_count', 'log_sum_rub', 'acquiring_sum_rub', 'commission', 'total_to_pay'];
  var fetched = [];
  months.forEach(function (ym) {
    var pageNum = 0;
    for (var page = 0; page < 60; page++) {
      var j = ozonApi_('/v2/finance/realization', { date: ym, page: page + 1, page_size: 1000 });
      var rows = (j.result && j.result.rows) || [];
      if (!rows.length) break;
      rows.forEach(function (row) {
        var sku = (row.item && (row.item.sku || row.item.offer_id)) || '';
        if (sku === '') return;
        var dc = row.delivery_commission || {};
        var rc = row.return_commission || {};
        if (!agg[sku]) agg[sku] = { buyout_sum: 0, buyout_cnt: 0, cancel_sum: 0, cancel_cnt: 0 };
        agg[sku].buyout_sum += num_(dc.amount !== undefined ? dc.amount : dc.total);
        agg[sku].buyout_cnt += num_(dc.quantity);
        agg[sku].cancel_sum += num_(rc.amount !== undefined ? rc.amount : rc.total);
        agg[sku].cancel_cnt += num_(rc.quantity);
      });
      fetched.push(ym + ':' + rows.length);
    }
  });

  var out = Object.keys(agg).map(function (sku) {
    var e = agg[sku];
    return [cfg.clientId, months[months.length - 1] + '-01', sku, Math.round(e.buyout_sum * 100) / 100, e.buyout_cnt, Math.round(e.cancel_sum * 100) / 100, e.cancel_cnt, '', '', '', ''];
  });
  var n = feedSheet_('ozon_finreport', H, out);
  if (n === 0) throw new Error('Realization пуст: отчёты за ' + months.join(', ') + ' не сформированы или магазин без продаж. Ответы: ' + fetched.join(', '));
  return n + ' (месяцы: ' + months.join(', ') + ')';
}

// ---------- ozac: акции + товары в акциях ----------
function feedOzac() {
  var lst = ozonApiGet_('/v1/actions');
  var promos = (lst.result && lst.result.promotions) || [];
  var rows = [];
  for (var i = 0; i < Math.min(promos.length, 20); i++) {
    var p = promos[i];
    try {
      var jc = ozonApi_('/v1/actions/candidates', { action_id: p.promotion_id, limit: 1000 });
      var carr = (jc.result && jc.result.products) || [];
      for (var c = 0; c < carr.length; c++) {
        var it = carr[c];
        rows.push([p.promotion_id, p.title || '', (p.title || '').slice(0, 20), (p.date_start || '').slice(0, 10), (p.date_end || '').slice(0, 10), it.sku || it.product_id || '', num_(it.price), num_(it.max_action_price || it.old_price), '']);
      }
      var jp = ozonApi_('/v1/actions/products', { action_id: p.promotion_id, limit: 1000 });
      var parr = (jp.result && jp.result.products) || [];
      for (var c2 = 0; c2 < parr.length; c2++) {
        var it2 = parr[c2];
        rows.push([p.promotion_id, p.title || '', (p.title || '').slice(0, 20), (p.date_start || '').slice(0, 10), (p.date_end || '').slice(0, 10), it2.sku || it2.product_id || '', num_(it2.price), num_(it2.max_action_price || it2.old_price), 'да']);
      }
    } catch (e) { /* акция без кандидатов — пропускаем */ }
  }
  var H = ['action_id', 'action_title', 'action_title_short', 'action_date_from', 'action_date_to', 'sku', 'action_price', 'max_action_price', 'is_candidate'];
  return feedSheet_('ozac', H, rows);
}

// ---------- plan_actual: месяц x sku из API Начисления+заказы (приближение) ----------
function feedPlanActual() {
  var shA = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('API Заказы FBO');
  if (!shA || shA.getLastRow() < 2) throw new Error('Нет API Заказы FBO — сначала «Заказы FBO»');
  var rows = shA.getRange(2, 1, shA.getLastRow() - 1, 5).getValues();
  var bySkuMonth = {};
  rows.forEach(function (r) {
    var d = String(r[2] || '').slice(0, 7);
    if (!d) return;
    var skus = String(r[4] || '').split(', ');
    skus.forEach(function (part) {
      var m = part.match(/^(\d+) x(\d+)$/);
      if (!m) return;
      var k = m[1] + '|' + d;
      if (!bySkuMonth[k]) bySkuMonth[k] = { sku: m[1], month: d, orders: 0, count: 0 };
      bySkuMonth[k].orders += num_(r[3]) / skus.length;
      bySkuMonth[k].count += parseInt(m[2], 10);
    });
  });
  var H = ['sku', 'date_month', 'orders_sum_fact', 'adv_sum_fact', 'drr_fact', 'promo_total_cost_fact', 'orders_without_promos_fact', 'profit_with_adv_fact'];
  var out = Object.keys(bySkuMonth).map(function (k) {
    var e = bySkuMonth[k];
    return [e.sku, e.month, Math.round(e.orders), '', '', '', Math.round(e.orders), ''];
  });
  return feedSheet_('plan_actual', H, out);
}
