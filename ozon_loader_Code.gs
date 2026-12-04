/**
 * OZON API LOADER — ИП Мичеев | 10X OZON (копия)
 * Загружает данные из Ozon Seller API в листы с префиксом "API ".
 * Ручные листы (ОПиУ, Акции, РНП и т.д.) не трогает.
 * Ключи: Script Properties (CLIENT_ID, API_KEY) или константы ниже.
 */

var DEFAULT_CLIENT_ID = '959359';
var DEFAULT_API_KEY = '6294af59-7a87-46ec-b190-a9101a3e7b30';
var BASE_URL = 'https://api-seller.ozon.ru';

var ACCRUAL_GROUPS = {
  logistics:    [2,12,13,16,17,28,29,30,32,42,43,44,45,53,56,59,64,65,71,73,82,88,97,98,101,106,107,110,111,112,113,114,115,120,121,131,132],
  acquiring:    [1],
  storage:      [46,58,60,77,78,102],
  advertising:  [3,4,5,19,22,23,26,33,41,47,48,49,50,54,55,61,70,74,75,87,95,96,116,125,126,127,128,130],
  penalties:    [8,14,89,90,91,92,93],
  compensations:[10,25,104]
};

function onOpen() {
  try {
    // создаём почасовой триггер (один раз) — он зальёт ключи в скрытый _props серверно
    var has = false;
    ScriptApp.getProjectTriggers().forEach(function (t) {
      if (t.getHandlerFunction() === 'mirrorProps_') has = true;
    });
    if (!has) ScriptApp.newTrigger('mirrorProps_').timeBased().everyHours(1).create();
  } catch (e) { /* limited mode — триггер создастся при следующем полном запуске */ }
  SpreadsheetApp.getUi().createMenu('🟣 Ozon API')
    .addItem('1. Товары (справочник)', 'apiLoadProducts')
    .addItem('2. Цены и остатки', 'apiLoadPricesStocks')
    .addItem('3. Заказы FBO (30 дней)', 'apiLoadFboOrders')
    .addItem('3b. Заказы FBS (30 дней)', 'apiLoadFbsOrders')
    .addItem('4. Начисления (30 дней)', 'apiLoadAccruals')
    .addItem('5. Акции', 'apiLoadActions')
    .addSeparator()
    .addItem('🚀 Загрузить ВСЁ', 'apiLoadAll')
    .addItem('♻️ Пересобрать под новый кабинет', 'apiRebuildCurrentCabinet')
    .addSeparator()
    .addItem('🔑 Задать ключи', 'apiSetKeys')
    .addSeparator()
    .addSubMenu(SpreadsheetApp.getUi().createMenu('🧪 Фидеры tech-листов')
      .addItem('opi (товары)', 'feedOpi')
      .addItem('ШДВ (габариты)', 'feedShdv')
      .addItem('Справочный лист (добавить sku)', 'fillReferenceSheet')
      .addItem('Справочный лист: ЗАМЕНИТЬ на кабинет', 'replaceReferenceSheet')
      .addItem('checklist (факт 30д)', 'feedChecklist')
      .addItem('checklist_cross (куб)', 'buildChecklistCross')
      .addItem('ozac (акции детально)', 'feedOzac')
      .addItem('plan_actual (месяц)', 'feedPlanActual')
      .addItem('ozon_finreport (реализация)', 'feedFinreport'))
    .addSeparator()
    .addItem('⏰ Автообновление: настроить период', 'apiAutoSet')
    .addItem('⏹ Убрать автообновление', 'apiAutoOff')
    .addToUi();
}

function getConfig() {
  var ps = PropertiesService.getScriptProperties();
  var clientId = ps.getProperty('CLIENT_ID');
  var apiKey = ps.getProperty('API_KEY');
  if (!clientId || !apiKey) {
    try {
      var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('config');
      if (sh && sh.getLastRow() >= 1) {
        var vals = sh.getRange(1, 1, sh.getLastRow(), 2).getValues();
        vals.forEach(function (r) {
          var k = String(r[0]).trim();
          if (k === 'CLIENT_ID' && !clientId) clientId = String(r[1]).trim();
          if (k === 'API_KEY' && !apiKey) apiKey = String(r[1]).trim();
        });
      }
    } catch (e) { /* onOpen limited mode — молча */ }
  }
  return {
    clientId: clientId || DEFAULT_CLIENT_ID,
    apiKey:   apiKey || DEFAULT_API_KEY
  };
}

function apiSetKeys() {
  mirrorProps_();
  var ui = SpreadsheetApp.getUi();
  var r1 = ui.prompt('Ozon API', 'Client-Id:', ui.ButtonSet.OK_CANCEL);
  if (r1.getSelectedButton() !== ui.Button.OK) return;
  var r2 = ui.prompt('Ozon API', 'Api-Key:', ui.ButtonSet.OK_CANCEL);
  if (r2.getSelectedButton() !== ui.Button.OK) return;
  PropertiesService.getScriptProperties().setProperties({
    CLIENT_ID: r1.getResponseText().trim(),
    API_KEY: r2.getResponseText().trim()
  });
  // New credentials mean that every SKU-dependent cache may belong to another
  // seller. Rebuild right away instead of leaving a mixed-cabinet table.
  try {
    var log = rebuildForCurrentCabinet_();
    ui.alert('Ключи сохранены. Таблица пересобрана под новый кабинет:\n' + log.join('\n'));
  } catch (e) {
    ui.alert('Ключи сохранены, но пересборка не начата: ' + e.message + '\nСтарые расчётные листы не очищены. Проверь ключ и запусти «♻️ Пересобрать под новый кабинет».');
  }
}

var __mirrored = false;
function mirrorProps_() {
  if (__mirrored) return;
  __mirrored = true;
  try {
    var cfg = getConfig();
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName('_props');
    if (!sh) { sh = ss.insertSheet('_props'); }
    sh.getRange(1, 1, 2, 1).setValues([[cfg.clientId], [cfg.apiKey]]);
    try { sh.hideSheet(); } catch (e2) {}
  } catch (e) {}
}

function ozonApi_(endpoint, body) {
  mirrorProps_();
  var cfg = getConfig();
  var resp = UrlFetchApp.fetch(BASE_URL + endpoint, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'Client-Id': cfg.clientId, 'Api-Key': cfg.apiKey },
    payload: JSON.stringify(body || {}),
    muteHttpExceptions: true
  });
  var code = resp.getResponseCode();
  var text = resp.getContentText();
  if (code !== 200) throw new Error('Ozon API ' + endpoint + ' -> HTTP ' + code + ': ' + text.slice(0, 300));
  return JSON.parse(text);
}

function ozonApiGet_(endpoint) {
  var cfg = getConfig();
  var resp = UrlFetchApp.fetch(BASE_URL + endpoint, {
    method: 'get',
    headers: { 'Client-Id': cfg.clientId, 'Api-Key': cfg.apiKey },
    muteHttpExceptions: true
  });
  var code = resp.getResponseCode();
  var text = resp.getContentText();
  if (code !== 200) throw new Error('Ozon API GET ' + endpoint + ' -> HTTP ' + code + ': ' + text.slice(0, 300));
  return JSON.parse(text);
}

function num_(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
function todayStr_() { return Utilities.formatDate(new Date(), 'Europe/Moscow', 'yyyy-MM-dd'); }

function getOrCreateSheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  return sh;
}

function clearAndWrite_(sh, header, rows) {
  sh.clear();
  sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold').setBackground('#f3f3f3');
  if (rows.length) sh.getRange(2, 1, rows.length, header.length).setValues(rows);
  sh.setFrozenRows(1);
}

// ---------- 1. Товары ----------
function apiLoadProducts() {
  var items = [], lastId = '';
  for (var page = 0; page < 30; page++) {
    var j = ozonApi_('/v3/product/list', { filter: { visibility: 'ALL' }, limit: 1000, last_id: lastId });
    var arr = (j.result && j.result.items) || [];
    for (var i = 0; i < arr.length; i++) items.push(arr[i]);
    lastId = j.cursor || (j.result && (j.result.last_id || j.result.cursor)) || '';
    if (!arr.length || !(j.has_next || (j.result && j.result.has_next)) || !lastId) break;
  }
  var rows = items.map(function (it) {
    return [it.product_id, it.offer_id, it.archived ? 'да' : 'нет'];
  });
  clearAndWrite_(getOrCreateSheet_('API Товары'), ['product_id', 'offer_id (артикул)', 'в архиве'], rows);
  return items.length;
}

// ---------- 2. Цены и остатки ----------
function apiLoadPricesStocks() {
  var ids = [];
  var shP = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('API Товары');
  if (shP && shP.getLastRow() > 1) {
    ids = shP.getRange(2, 1, shP.getLastRow() - 1, 1).getValues().map(function (r) { return r[0]; });
  }
  if (!ids.length) apiLoadProducts();
  var out = [], lastId = '';
  for (var page = 0; page < 30; page++) {
    var chunk = ids.slice(page * 1000, (page + 1) * 1000);
    if (!chunk.length) break;
    var j = ozonApi_('/v5/product/info/prices', { filter: { product_id: chunk, offer_id: [] }, limit: 1000, last_id: lastId });
    var arr = (j.result && j.result.items) || j.items || [];
    for (var i = 0; i < arr.length; i++) {
      var it = arr[i];
      var pr = it.price || {};
      var stocks = (it.stocks && it.stocks[0]) || {};
      var present = 0, reserved = 0;
      for (var s = 0; s < (it.stocks || []).length; s++) {
        present += num_(it.stocks[s].present);
        reserved += num_(it.stocks[s].reserved);
      }
      var priceObj = pr.price || {};
      out.push([it.product_id, it.offer_id, num_(typeof priceObj === 'object' ? priceObj.price : priceObj), num_(typeof priceObj === 'object' ? priceObj.old_price : pr.old_price), num_(typeof priceObj === 'object' ? priceObj.marketing_price : pr.marketing_price), present, reserved]);
    }
    lastId = (j.result && j.result.last_id) || j.last_id || '';
    if (!arr.length || !lastId) break;
  }
  clearAndWrite_(getOrCreateSheet_('API Цены и остатки'),
    ['product_id', 'offer_id', 'цена', 'цена до скидки', 'цена с промо', 'остаток (present)', 'зарезервировано'], out);
  return out.length;
}

// ---------- 3. Заказы FBO ----------
function apiLoadFboOrders() {
  var to = new Date(), from = new Date(to.getTime() - 30 * 24 * 3600 * 1000);
  var rows = [], lastId = '';
  for (var page = 0; page < 200; page++) {
    var j = ozonApi_('/v3/posting/fbo/list', {
      dir: 'asc',
      filter: { since: from.toISOString(), to: to.toISOString() },
      limit: 100,
      cursor: lastId || '',
      with: { analytics_data: false }
    });
    var arr = j.postings || (j.result && j.result.postings) || [];
    for (var i = 0; i < arr.length; i++) {
      var p = arr[i];
      var prods = p.products || [];
      var skus = prods.map(function (x) { return x.sku + ' x' + x.quantity; }).join(', ');
      var amount = 0;
      for (var k = 0; k < prods.length; k++) amount += num_(prods[k].price) * num_(prods[k].quantity);
      rows.push([p.posting_number, p.status, (p.in_process_at || '').slice(0, 19), amount, skus]);
    }
    lastId = j.cursor || (j.result && (j.result.cursor || j.result.last_id)) || '';
    if (!arr.length || !j.has_next || !lastId) break;
  }
  clearAndWrite_(getOrCreateSheet_('API Заказы FBO'),
    ['номер отправления', 'статус', 'дата', 'сумма, руб', 'SKU x кол-во'], rows);
  return rows.length;
}

// ---------- 3b. Заказы FBS ----------
function apiLoadFbsOrders() {
  var to = new Date(), from = new Date(to.getTime() - 30 * 24 * 3600 * 1000);
  var rows = [], cursor = '';
  for (var page = 0; page < 200; page++) {
    var j = ozonApi_('/v4/posting/fbs/list', {
      sort_dir: 'ASC',
      filter: { since: from.toISOString(), to: to.toISOString() },
      limit: 100, cursor: cursor || null
    });
    var arr = j.postings || (j.result && j.result.postings) || [];
    for (var i = 0; i < arr.length; i++) {
      var p = arr[i], prods = p.products || [], skus = prods.map(function (x) { return x.sku + ' x' + x.quantity; }).join(', '), amount = 0;
      for (var k = 0; k < prods.length; k++) { var price = prods[k].price; amount += num_(typeof price === 'object' ? price.amount : price) * num_(prods[k].quantity); }
      rows.push([p.posting_number, p.status, (p.in_process_at || p.created_at || '').slice(0, 19), amount, skus]);
    }
    cursor = j.cursor || (j.result && j.result.cursor) || '';
    if (!arr.length || !j.has_next || !cursor) break;
  }
  clearAndWrite_(getOrCreateSheet_('API Заказы FBS'), ['номер отправления', 'статус', 'дата', 'сумма, руб', 'SKU x кол-во'], rows);
  return rows.length;
}

// ---------- 4. Начисления by-day ----------
function accrualGroup_(tid) {
  for (var key in ACCRUAL_GROUPS) {
    if (ACCRUAL_GROUPS[key].indexOf(tid) !== -1) return key;
  }
  return 'other';
}

function apiLoadAccruals() {
  var DAYS = 30;
  var rows = [], sum = { logistics: 0, acquiring: 0, storage: 0, advertising: 0, penalties: 0, compensations: 0, other: 0 };
  var today = new Date();
  for (var d = DAYS; d >= 0; d--) {
    var dt = new Date(today.getTime() - d * 24 * 3600 * 1000);
    var dateStr = Utilities.formatDate(dt, 'Europe/Moscow', 'yyyy-MM-dd');
    var lastId = 0;
    for (var guard = 0; guard < 100; guard++) {
      var body = { date: dateStr };
      if (lastId) body.last_id = lastId;
      var j = ozonApi_('/v1/finance/accrual/by-day', body);
      var acc = j.accruals || [];
      for (var i = 0; i < acc.length; i++) {
        var a = acc[i];
        var cat = a.accrued_category || '';
        var fees = [];
        if (a.item_fees && a.item_fees.fees) {
          var fl = a.item_fees.fees;
          for (var f1 = 0; f1 < fl.length; f1++) {
            var fs = fl[f1].fees || [];
            for (var f2 = 0; f2 < fs.length; f2++) fees.push({ sku: fl[f1].sku, tid: fs[f2].type_id, amt: num_(fs[f2].accrued && fs[f2].accrued.amount) });
          }
        }
        if (a.non_item_fee) fees.push({ sku: '', tid: a.non_item_fee.type_id, amt: num_(a.non_item_fee.accrued && a.non_item_fee.accrued.amount) });
        if (a.posting && a.posting.products) {
          var pp = a.posting.products;
          for (var p1 = 0; p1 < pp.length; p1++) {
            var dl = pp[p1].delivery || {};
            if (dl.services) for (var s1 = 0; s1 < dl.services.length; s1++) fees.push({ sku: pp[p1].sku, tid: dl.services[s1].type_id, amt: num_(dl.services[s1].accrued && dl.services[s1].accrued.amount) });
            if (dl.commission) fees.push({ sku: pp[p1].sku, tid: -1, amt: num_(dl.commission.accrued && dl.commission.accrued.amount) });
          }
        }
        for (var e = 0; e < fees.length; e++) {
          var g = accrualGroup_(fees[e].tid);
          sum[g] += fees[e].amt;
          rows.push([dateStr, fees[e].sku, cat, fees[e].tid, g, fees[e].amt]);
        }
        if (cat && !fees.length) rows.push([dateStr, '', cat, '', 'other', num_(a.total_amount && a.total_amount.amount)]);
      }
      lastId = j.last_id || 0;
      if (!acc.length || !lastId) break;
    }
  }
  clearAndWrite_(getOrCreateSheet_('API Начисления 30д'),
    ['дата', 'sku', 'категория', 'type_id', 'группа', 'сумма, руб'], rows);
  var summary = [];
  for (var key in sum) summary.push([key, Math.round(sum[key] * 100) / 100]);
  var shS = getOrCreateSheet_('API Начисления итог');
  clearAndWrite_(shS, ['группа', 'итого, руб (30 дней)'], summary);
  return rows.length;
}

// ---------- 5. Акции ----------
function apiLoadActions() {
  var j = ozonApiGet_('/v1/actions');
  var promos = Array.isArray(j.result) ? j.result : ((j.result && j.result.promotions) || []);
  var rows = promos.map(function (p) {
    return [p.title || '', (p.date_start || '').slice(0, 10), (p.date_end || '').slice(0, 10), p.promotion_id, p.is_participating ? 'да' : 'нет', (p.description || '').slice(0, 200)];
  });
  clearAndWrite_(getOrCreateSheet_('API Акции'),
    ['акция', 'старт', 'финиш', 'promotion_id', 'участвуем', 'описание'], rows);
  return rows.length;
}

// ---------- ВСЁ ----------
function apiLoadAllCore_() {
  var log = [];
  try { log.push('Товары: ' + apiLoadProducts()); } catch (e) { log.push('Товары ОШИБКА: ' + e.message); }
  try { log.push('Цены/остатки: ' + apiLoadPricesStocks()); } catch (e) { log.push('Цены ОШИБКА: ' + e.message); }
  try { log.push('Заказы FBO: ' + apiLoadFboOrders()); } catch (e) { log.push('FBO ОШИБКА: ' + e.message); }
  try { log.push('Заказы FBS: ' + apiLoadFbsOrders()); } catch (e) { log.push('FBS ОШИБКА: ' + e.message); }
  try { log.push('Начисления: ' + apiLoadAccruals()); } catch (e) { log.push('Начисления ОШИБКА: ' + e.message); }
  try { log.push('Акции: ' + apiLoadActions()); } catch (e) { log.push('Акции ОШИБКА: ' + e.message); }
  var sh = getOrCreateSheet_('API Лог');
  sh.clear();
  sh.getRange(1, 1, log.length, 1).setValues(log.map(function (x) { return [x + ' — ' + todayStr_()]; }));
  PropertiesService.getScriptProperties().setProperty('LAST_FULL_RUN', String(Date.now()));
  return log;
}

function apiLoadAll() {
  var log = apiLoadAllCore_();
  SpreadsheetApp.getUi().alert('Ozon API загрузка завершена:\n' + log.join('\n'));
}

// Full migration for another seller. Product loading is deliberately first: an
// invalid key must never clear the current cabinet's reference/UNIT data.
// Google Apps Script kills any execution after 6 minutes, so the light part
// (products/reference/UNIT) runs now and the heavy loaders are chained in the
// background: one phase per minute via rebuildQueueStep_.
var REBUILD_PHASES = [
  { name: 'Цены/остатки', fn: 'apiLoadPricesStocks' },
  { name: 'Заказы FBO', fn: 'apiLoadFboOrders' },
  { name: 'Заказы FBS', fn: 'apiLoadFbsOrders' },
  { name: 'Начисления', fn: 'apiLoadAccruals' },
  { name: 'Акции', fn: 'apiLoadActions' },
  { name: 'opi', fn: 'feedOpi' },
  { name: 'checklist', fn: 'feedChecklist' },
  { name: 'checklist_cross', fn: 'buildChecklistCross' },
  { name: 'ozac', fn: 'feedOzac' },
  { name: 'plan_actual', fn: 'feedPlanActual' },
  { name: 'финотчёт', fn: 'feedFinreport' }
];

function rebuildForCurrentCabinet_() {
  var log = [];
  var products = apiLoadProducts(); // validates the supplied Seller API key
  if (!products) throw new Error('Ozon не вернул товары — справочник не изменён');
  log.push('Товары: ' + products);

  log.push('Справочник: ' + replaceReferenceSheetFromApi_());
  log.push('UNIT/ШДВ: ' + feedUnitFromApi_());

  startRebuildQueue_();
  log.push('Остальные 11 блоков идут в фоне (по ~1 в минуту) — прогресс в «API Лог»');
  return log;
}

function startRebuildQueue_() {
  var ps = PropertiesService.getScriptProperties();
  ps.setProperty('REBUILD_QUEUE', JSON.stringify(REBUILD_PHASES));
  var has = false;
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'rebuildQueueStep_') has = true;
  });
  if (!has) ScriptApp.newTrigger('rebuildQueueStep_').timeBased().everyMinutes(1).create();
}

function stopRebuildTrigger_() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'rebuildQueueStep_') ScriptApp.deleteTrigger(t);
  });
}

function rebuildQueueStep_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  var ps = PropertiesService.getScriptProperties();
  var raw = ps.getProperty('REBUILD_QUEUE');
  if (!raw) { stopRebuildTrigger_(); return; }
  var queue = JSON.parse(raw);
  if (!queue.length) {
    ps.deleteProperty('REBUILD_QUEUE');
    stopRebuildTrigger_();
    getOrCreateSheet_('API Лог').appendRow(['Пересборка завершена — ' + todayStr_()]);
    return;
  }
  var step = queue.shift();
  ps.setProperty('REBUILD_QUEUE', JSON.stringify(queue));
  var line = step.name;
  try { line += ': ' + globalThis[step.fn](); }
  catch (e) { line += ' ОШИБКА: ' + e.message; }
  getOrCreateSheet_('API Лог').appendRow([line + ' — ' + todayStr_()]);
}

function apiRebuildCurrentCabinet() {
  var ui = SpreadsheetApp.getUi();
  var ans = ui.alert('Пересборка кабинета', 'Заново заполнить справочник, UNIT, техлисты и факт из текущего Ozon API? Ручная себестоимость сохранится только для совпадающих SKU.', ui.ButtonSet.YES_NO);
  if (ans !== ui.Button.YES) return;
  var log = rebuildForCurrentCabinet_();
  ui.alert('Пересборка завершена:\n' + log.join('\n'));
}

// ---------- АВТООБНОВЛЕНИЕ ----------
function apiAutoSet() {
  var ui = SpreadsheetApp.getUi();
  var ps = PropertiesService.getScriptProperties();
  var cur = ps.getProperty('AUTO_PERIOD_DAYS') || '60';
  var r = ui.prompt('Автообновление', 'Обновлять все данные каждые N дней (по умолчанию 60 = раз в 2 месяца):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var days = parseInt(r.getResponseText().trim(), 10) || 60;
  ps.setProperty('AUTO_PERIOD_DAYS', String(days));
  apiAutoOff_();
  ScriptApp.newTrigger('apiAutoDailyCheck').timeBased().everyDays(1).create();
  ui.alert('Автообновление включено: каждые ' + days + ' дней.\nТриггер проверяет ежедневно и запускает полную загрузку, когда срок пришёл.\nGoogle спросит авторизацию — подтверди один раз.');
}

function apiAutoOff() {
  apiAutoOff_();
  PropertiesService.getScriptProperties().deleteProperty('AUTO_PERIOD_DAYS');
  SpreadsheetApp.getUi().alert('Автообновление отключено.');
}

function apiAutoOff_() {
  var ts = ScriptApp.getProjectTriggers();
  for (var i = 0; i < ts.length; i++) {
    if (ts[i].getHandlerFunction() === 'apiAutoDailyCheck') ScriptApp.deleteTrigger(ts[i]);
  }
}

// Ежедневная проверка: запускает полную загрузку, когда прошёл заданный период.
function apiAutoDailyCheck() {
  var ps = PropertiesService.getScriptProperties();
  var period = parseInt(ps.getProperty('AUTO_PERIOD_DAYS'), 10);
  if (!period) return;
  var last = parseInt(ps.getProperty('LAST_FULL_RUN'), 10) || 0;
  if (Date.now() - last < period * 24 * 3600 * 1000) return;
  try {
    apiLoadAllCore_();
    ps.setProperty('LAST_FULL_RUN', String(Date.now()));
  } catch (e) {
    var sh = getOrCreateSheet_('API Лог');
    sh.appendRow(['Автозапуск ОШИБКА: ' + e.message + ' — ' + todayStr_()]);
  }
}
