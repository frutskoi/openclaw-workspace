// // ####################################################################################################################################
// // ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// // ####################################################################################################################################

// function addDataToSheet(options) {
//     const {
//       fromRow,
//       lastRow,
//       sheet,
//       result,
//       api,
//       raw,
//       setHead = true,
//       script,
//       start,
//       debug,
//     } = options;

//     if (!api) {
//       // const fromInsertRow = fromRow === -1 ? 1 : fromRow === 0 ? 2 : fromRow + 1;
//       if (setHead && fromRow <= 1) setSheetHead(sheet);
//       return sheet
//         .getRange(lastRow + 1, 1, result.length, result[0].length)
//         .setValues(result);
//     }

//     const chunkSize = getChunkSize(result);

//     if (result.length > chunkSize * 2) {
//       if (debug) console.log(`chunkSize: ${chunkSize}`);
//       return batchUpdateExtra_({
//         result,
//         chunkSize,
//         fromRow,
//         lastRow,
//         sheet,
//         raw,
//         setHead,
//         debug,
//       });
//     } else
//       return updateExtra_({
//         fromRow,
//         lastRow,
//         result,
//         sheet,
//         raw,
//         setHead,
//         script,
//         start,
//         debug,
//       });
//   }

//   function insertRowsForApi({
//     sheet,
//     fromRow,
//     lastRow,
//     result,
//     insert = false,
//     debug,
//   }) {
//     fromRow = fromRow === -1 ? 0 : fromRow === 0 ? 2 : fromRow + 1;
//     const startRow = fromRow;

//     const range = sheet.getRange(fromRow, 1, result.length, result[0].length);

//     const spreadsheetId = sheet.getParent().getId();
//     const sheetName = sheet.getName();
//     const rangeA1Notation = range.getA1Notation();
//     const rangeLastRow = range.getLastRow();
//     const maxRows = sheet.getMaxRows();
//     const len = rangeLastRow - maxRows;

//     const insertRowsCount =
//       (Math.max(len, result.length, lastRow - fromRow + 1) + maxRows - lastRow,
//       len);

//     if (insert) {
//       if (debug) console.log(`Добавление строк: ${insertRowsCount}`);
//       if (insertRowsCount > 0) sheet.insertRowsAfter(maxRows, insertRowsCount);
//     }

//     return {
//       spreadsheetId,
//       sheetName,
//       rangeA1Notation,
//       startRow,
//       _fromRow: fromRow,
//       fromRow,
//       rangeLastRow,
//       maxRows,
//       len,
//       insertRowsCount,
//     };
//   }

//   function getChunkSize(data) {
//     let round = (a, b) => a - (a % b);
//     return 10000 + round((data[0].length * 10000) / 26, 1000);
//   }

//   function toValidData_(array) {
//     return array.map((row) =>
//       row.map((cell) =>
//         cell?.getTime
//           ? Utilities.formatDate(
//               cell,
//               Session.getScriptTimeZone(),
//               "yyyy-MM-dd HH:mm:ss"
//             )
//           : cell
//       )
//     );
//   }

//   function batchUpdateExtra_({
//     result,
//     chunkSize,
//     fromRow,
//     lastRow,
//     sheet,
//     raw,
//     setHead,
//     debug,
//   }) {
//     let { _fromRow, sheetName, spreadsheetId } = insertRowsForApi({
//       sheet,
//       fromRow,
//       lastRow,
//       result,
//       insert: true,
//       debug,
//     });

//     if (fromRow === 0 && setHead) setSheetHead(sheet);

//     for (let i = 0; i < result.length; i += chunkSize) {
//       let values = result.slice(i, i + chunkSize);

//       if (debug) console.log(`'${sheetName}'!A${_fromRow}`);

//       Sheets.Spreadsheets.Values.batchUpdate(
//         {
//           valueInputOption: raw ? "RAW" : "USER_ENTERED",
//           data: [
//             {
//               range: `'${sheetName}'!A${_fromRow}`,
//               values: values, // toValidData_(values),
//             },
//           ],
//         },
//         spreadsheetId
//       );
//       _fromRow += values.length;
//       // console.log(i + startRow, _fromRow - startRow);
//     }
//   }

//   function updateExtra_(options) {
//     const {
//       fromRow,
//       lastRow,
//       result,
//       sheet,
//       setHead,
//       raw,
//       script,
//       start,
//       debug,
//     } = options;

//     try {
//       const {
//         spreadsheetId,
//         sheetName,
//         rangeA1Notation,
//         // _fromRow,
//         rangeLastRow,
//         maxRows,
//         insertRowsCount,
//         // len,
//       } = insertRowsForApi({
//         sheet,
//         fromRow,
//         lastRow,
//         result,
//         insert: false,
//         debug,
//       });

//       const sheet_ = new Sheet(spreadsheetId, sheetName, rangeA1Notation);
//       const logSheet = JSON.stringify(sheet_, null, 5);

//       if (debug) {
//         // console.log({
//         //   rangeA1Notation,
//         //   fromRow,
//         //   _fromRow,
//         //   lastRow,
//         //   rangeLastRow,
//         //   maxRows,
//         //   insertRowsCount,
//         //   len,
//         // });

//         console.log(`Добавление строк: ${insertRowsCount}`);

//         // console.log(`${script} updateData:\n${logSheet}`);
//       }

//       const dataOptions = {
//         sheet: sheet_,
//         data: result,
//         valueInputOption: raw ? "RAW" : undefined,
//       };

//       if (fromRow <= 1 && setHead) {
//         setSheetHead(sheet);
//         if (debug) console.log(`setSheetHead: true`);
//       }

//       if (insertRowsCount <= 0) {
//         if (debug) console.log(`1 ${script} updateData:\n${logSheet}`);
//         updateData(dataOptions);
//       } else if (insertRowsCount > 0) {
//         if (debug) console.log(`2 ${script} updateData:\n${logSheet}`);
//         sheet.insertRowsAfter(maxRows, 1);
//         updateData(dataOptions);
//       } else {
//         if (debug) console.log(`3 ${script} appendData:\n${logSheet}`);
//         sheet.insertRowsAfter(maxRows, 1);
//         appendData(dataOptions);
//       }

//       return rangeLastRow;
//     } catch (error) {
//       CONFIG.func.endScript({
//         script,
//         start,
//         error,
//       });
//     }
//   }

// ###########################################################################################################
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ###########################################################################################################

/**
 * Логирование работы библиотеки
 */
function loock(func, milliseconds = 0, e = null) {
  const { log, libraryVersion } = CONFIG.settings;
  const date = new Date();

  const ssUserId = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  const ssLog = SpreadsheetApp.openById(log.id);
  let sheet = ssLog.getSheetByName(log.sheet);
  const user = Session.getActiveUser().getEmail();

  const totalTime = millisecondsToHHMMSS(milliseconds);
  console.log(
    `Milliseconds: ${milliseconds} ms\nTotal time: ${totalTime} hh:mm:ss`,
  );

  if (!sheet) {
    sheet = ssLog.insertSheet(log.sheet).setTabColor(log.sheetColor);
    sheet.appendRow(log.head);
    setSheetHead(sheet);
    sheet.autoResizeColumns(1, sheet.getMaxColumns());
  }

  const stack = e?.stack;
  const data = [
    date,
    user,
    ssUserId,
    func,
    milliseconds,
    totalTime,
    stack,
    libraryVersion,
  ];

  try {
    if (stack) sheet.appendRow(data);
  } catch (err) {
    sheet.appendRow([
      date,
      user,
      ssUserId,
      func,
      milliseconds,
      totalTime,
      err?.stack,
      libraryVersion,
    ]);
  } finally {
    cropToRange(sheet.getDataRange());
  }
}

// function updateAtLog({
//   script,
//   column,
//   updatedAtRange,
//   serchWord = "Обновлено",
// }) {
//   const range =
//     context?.triggerRange ||
//     Wildberries?.instance?.getParameters("triggerRange") ||
//     CONFIG.settings.triggerRange;

//   const funcName = range[script];

//   if (!funcName) return;

//   const sheet = setSheetNew(CONFIG.settings.sheetSettings, "BLACK", ss);

//   function findCellWithWord(sheet, word) {
//     const textFinder = sheet.createTextFinder(word);
//     const range = textFinder.findNext();
//     if (range) {
//       const column = range.getColumn();
//       return String.fromCharCode(64 + column);
//     } else {
//       return null;
//     }
//   }

//   column = column ? column : findCellWithWord(sheet, serchWord) ?? "E";
//   // console.log(script, `${column}${funcName}`);

//   sheet.getRange(updatedAtRange ?? `${column}${funcName}`).setValue(new Date());
// }

/**
 * Sets a data validation rule for a given range of cells in the sheet.
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet - The sheet to set the rule on.
 * @param {string} range - The range of cells to set the rule on.
 * @param {GoogleAppsScript.Spreadsheet.Sheet} shp - The sheet containing the range of cells to allow as a valid input.
 * @param {string} rangeValidation - The range of cells in the sheet to allow as a valid input.
 * @param {string} comment - The help text to show in the data validation dialog.
 */
function setDataValidation(sheet, range, shp, rangeValidation, comment) {
  sheet
    .getRange(range)
    .setDataValidation(
      SpreadsheetApp.newDataValidation()
        .setAllowInvalid(false)
        .setHelpText(`${comment}`)
        .requireValueInRange(shp.getRange(rangeValidation), true)
        .build(),
    );
  sheet.getRange(range).setFontSize(10).setHorizontalAlignment("center");
}

/**
 * Set a data validation rule to check if a cell value is in a given array of values.
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet the sheet to set the rule on
 * @param {string} range the range to set the rule on
 * @param {Array.<string>} valuesList the list of allowed values
 * @param {string} [comment] the help text to show in the data validation dialog
 */
function setDataValidationValueInList(sheet, range, valuesList, comment) {
  sheet
    .getRange(range)
    .setDataValidation(
      SpreadsheetApp.newDataValidation()
        .setAllowInvalid(false)
        .setHelpText(`${comment}`)
        .requireValueInList(valuesList, true)
        .build(),
    );
}

/**
 * Вставка проверки данных формула
 */
function setDataValidationFormula(sh, range, formula, comment) {
  sh.getRange(range).setDataValidation(
    SpreadsheetApp.newDataValidation()
      .setAllowInvalid(false)
      .setHelpText(`${comment}`)
      .requireFormulaSatisfied(formula)
      .build(),
  );
}

/**
 * Добавление условного форматирования формула
 */
function setConditionalFormulaRules(sh, range, formula, color) {
  let rangeToHighlight = sh.getRange(range);
  const rule = SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied(formula)
    .setBackground(color)
    .setRanges([rangeToHighlight])
    .build();
  let rules = sh.getConditionalFormatRules();
  rules.push(rule);
  sh.setConditionalFormatRules(rules);
}

function clearConditionalFormatRules(sheet, exeptRange = "") {
  let rules = sheet.getConditionalFormatRules();

  for (let i = rules.length - 1; i >= 0; i--) {
    if (rules[i]) {
      const ranges = rules[i].getRanges();

      let arr = [];
      for (let j = 0; j < ranges.length; j++)
        arr.push(ranges[j].getA1Notation());

      if (!arr.includes(exeptRange)) {
        rules.splice(i, 1);
        sheet.setConditionalFormatRules(rules);
      }
      arr = [];
    }
  }
  return true;
}

/** ПАРСИНГ POSTING LIST */

function UTCDateStrParser(UTCDateStr) {
  let date = new Date(UTCDateStr);
  return {
    date: date.toLocaleString("ru", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      seconds: "numeric",
      timeZone: "UTC",
    }),
    time: date.toLocaleString("ru", {
      hour: "numeric",
      minute: "numeric",
      seconds: "numeric",
      timeZone: "UTC",
    }),
  };
}

function getType(obj) {
  return Object.prototype.toString.call(obj).split(" ")[1].replace("]", "");
}

function flattenObjects(order) {
  for (key in order) {
    const keyType = getType(order[key]);
    if (keyType == "Object") {
      for (inKey in order[key]) {
        order[`${key}.${inKey}`] = order[key][inKey];
      }
      delete order[key];
    }
    if (keyType == "Array") {
      order[key] = order[key].join(", ");
    }
  }
  for (key in order) {
    if (/^(.)+T(.)+Z$/.test(order[key])) {
      // let { date, time } = UTCDateStrParser(order[key]);
      // order[key] = date;
      // order[`${key}.date`] = date;
      // order[`${key}.time`] = time;
      // delete order[key];
      order[key] = order[key]
        ?.toString()
        .replace("Z", "")
        .replace("T", " ")
        .split(".")[0];
    }
  }
  return order;
}

function productParser(order) {
  let products = order?.products ? order.products : null;
  let analytics_data = order?.analytics_data ? order.analytics_data : null;
  let financial_data = order?.financial_data ? order.financial_data : null;
  let financial_data_products = order?.financial_data?.products
    ? order.financial_data.products
    : null;

  // console.log(financial_data, financial_data_products);
  // let cluster = [financial_data?.cluster_from, financial_data?.cluster_to];

  let parsedProduct = products.map((product, i) => {
    delete financial_data_products[i]?.quantity;
    // financial_data_products[i].total_price = financial_data_products[i]?.price;
    delete financial_data_products[i]?.price;
    return Object.assign(product, financial_data_products[i], analytics_data);
  });
  delete order.products;
  delete order.analytics_data;
  delete order.financial_data;

  order.cluster_from = financial_data?.cluster_from;
  order.cluster_to = financial_data?.cluster_to;

  parsedProduct = parsedProduct.map((product) => {
    product = Object.assign(product, order);
    product = flattenObjects(product);
    return product;
  });

  return parsedProduct;
}

/**
 * Удалить старые значения или получить строку, rrdid и дату для обновления.
 * @param {SpreadsheetApp.ActiveSpreadsheet.Sheet} sh лист книги.
 * @param {number} lastRow последняя строка на листе.
 * @param {number} minusDays True печать URL и OPTIONS запроса при выполнении, по умочанию false.
 * @param {number} lastDateColumn номер столбца "lastChangeDate".
 * @param {boolean} sortedAz сортировка данных перед поиском даты, по умочанию false.
 * @param {boolean} clear удалить данные с найденной строки, по умочанию false.
 * @return {Object.<string, number>} dateFrom: dateFrom, numberRow: numberRow, rrdid: rrdid
 */
function getUpdateDateRow(
  sh,
  lastRow,
  minusDays,
  lastDateColumn,
  timeZoneOffset = 0,
  start = false,
  sortedAz = true,
) {
  if (sortedAz) {
    // сортировка данные от A-Z
    sh.getFilter()
      ? sh.getFilter().sort(lastDateColumn, true)
      : sh
          .getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns())
          .createFilter()
          .sort(lastDateColumn, true);
    sh.getFilter().remove();
  }

  let { dateFrom, checkDate } = getCheckDate(minusDays, timeZoneOffset);

  const numberRow = searchDateRowLastIndex(
    sh,
    lastDateColumn,
    lastRow,
    start ? subtractOneDayUTC(checkDate) : checkDate,
    timeZoneOffset,
  );

  let lastDate;
  if (numberRow === 0) {
    dateFrom = `${
      new Date(sh.getRange(2, lastDateColumn).getValue())
        .toISOString()
        .split("T")[0]
    }T00:00:00.000Z`;

    lastDate = new Date(sh.getRange(2, lastDateColumn).getValue());
  } else {
    lastDate = new Date(sh.getRange(numberRow, lastDateColumn).getValue());
  }

  console.log(
    `Дата с которой удаляем данные: ${checkDate}, -${minusDays} ${getNoun(
      minusDays,
      "день",
      "дня",
      "дней",
    )} от текущей\n${
      numberRow > 0
        ? `После даты: ${lastDate}\n`
        : "⚠️ Дата не найдена, делаем перезапись.\n"
    }С строки: ${
      numberRow === 0 ? 2 : numberRow + 1
    }\nДата запроса: ${dateFrom}`,
  );

  return { dateFrom: dateFrom, numberRow: numberRow };
}

function getDaysToPreviousMonth(date) {
  const currentDate = new Date(date);
  const previousMonth =
    currentDate.getMonth() === 0 ? 11 : currentDate.getMonth() - 1;
  const firstDayOfPreviousMonth = new Date(
    currentDate.getFullYear(),
    previousMonth,
    1,
  );
  const daysToPreviousMonth =
    (currentDate - firstDayOfPreviousMonth) / (1000 * 60 * 60 * 24);
  return Math.ceil(Math.abs(daysToPreviousMonth));
}

function subtractOneDayUTC(dateString) {
  const date = new Date(dateString);
  date.setDate(date.getDate() - 1);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.000Z`;
}

function userTimeZoneUTC(int) {
  function pad(number, length) {
    let str = "" + number;
    while (str.length < length) {
      str = "0" + str;
    }
    return str;
  }

  let offset = new Date().getTimezoneOffset();
  if (int) return offset / 60;

  offset =
    (offset < 0 ? "+" : "-") + // Note the reversed sign!
    pad(parseInt(Math.abs(offset / 60)), 2) +
    pad(Math.abs(offset % 60), 2);

  return offset;
}

/**
 * Полчуить дату для сверки.
 * @param {number} minusDays кол-во дней для перезаписи.
 * @return {Date} дата для сверки.
 */
function getCheckDate(minusDays, offset) {
  // дата minusDays дней от текущей
  const minusDay = new Date(Date.now() - minusDays * 24 * 60 * 60 * 1000); // минус сколько то дней

  const yy = minusDay.getFullYear();
  const mm = String(minusDay.getMonth() + 1).padStart(2, "0");
  const dd = String(minusDay.getDate()).padStart(2, "0");
  const dateFrom = `${yy}-${mm}-${dd}T00:00:00.000Z`;
  const checkDate = offset
    ? new Date(`${yy}-${mm}-${dd}`)
    : new Date(`${yy}-${mm}-${dd}T00:00:00`);

  return { dateFrom, checkDate };
}

/**
 * Найти номер строки с датой.
 * @param {SpreadsheetApp.ActiveSpreadsheet.Sheet} sh лист книги.
 * @param {number} lastDateColumn номер столбца "lastChangeDate".
 * @param {number} lastRow последняя строка на листе.
 * @param {Date} checkDate дата для сверки.
 * @return {number} номер строки с датой
 */
const searchDateRowLastIndex = (
  sh,
  lastDateColumn,
  lastRow,
  checkDate,
  timeZoneOffset,
) => {
  const values = sh.getRange(2, lastDateColumn, lastRow - 1, 1).getValues();
  const offset =
    timeZoneOffset !== 0
      ? new Date().getTimezoneOffset() + timeZoneOffset * 60
      : 0;

  const targetTimestamp = new Date(checkDate).getTime() / 1000.0 + offset;

  const index = values.findLastIndex(
    (array) => new Date(array[0]).getTime() / 1000.0 <= targetTimestamp,
  );

  return index !== -1 ? index + 2 : 0;
};

/**
 * Найти номер строки с датой.
 * @param {SpreadsheetApp.ActiveSpreadsheet.Sheet} sh лист книги.
 * @param {number} lastDateColumn номер столбца "lastChangeDate".
 * @param {number} lastRow последняя строка на листе.
 * @param {Date} checkDate дата для сверки.
 * @return {number} номер строки с датой
 */
function serchDateRowFilter(sh, lastDateColumn, lastRow, checkDate) {
  const values = sh.getRange(2, lastDateColumn, lastRow - 1, 1).getValues();
  const targetTimestamp = Date.parse(checkDate);
  const index = values.filter(
    (array) => new Date(array[0]).getTime() <= targetTimestamp,
  ).length;
  if (index) return index + 1;
  else return 0;
}

/**
 * Найти номер строки с датой.
 * @param {SpreadsheetApp.ActiveSpreadsheet.Sheet} sh лист книги.
 * @param {number} lastRow последняя строка на листе.
 * @param {number} lastDateColumn номер столбца "lastChangeDate".
 * @param {Date} checkDate дата для сверки.
 * @return {number} номер строки с датой
 */
const serchDateRow = (sh, lastRow, lastDateColumn, checkDate) => {
  const values = sh.getRange(2, lastDateColumn, lastRow - 1, 1).getValues();
  let serchRow;
  for (let i = values.length - 1; i >= 0; i--) {
    if (Date.parse(values[i][0]) <= Date.parse(checkDate)) {
      serchRow = i + 2;
      break;
    }
  }
  return serchRow;
};

class UrlParser {
  /**
   * Конструктор для создания нового экземпляра класса UrlParser.
   *
   * @param {string} url - URL для разбора
   */
  constructor(url) {
    if (typeof url !== "string") {
      throw new TypeError(
        `URL: ${url} должен быть строкой, передан ${typeof url}`,
      );
    }

    const urlRegex = /^(\w+):\/\/([^/:?#]+)(:\d+)?([^?#]*)/;
    // const urlRegex = /(\w+):\/\/([^/:]+)(:\d*)?([^# ]*)/;
    const parts = url.match(urlRegex);

    if (!parts) {
      throw new Error(`Неверный формат URL: ${url}`);
    }

    this.scheme = parts[1];
    this.host = parts[2];
    this.port = parts[3] ? parts[3].substring(1) : ""; // Убираем двоеточие перед портом
    this.path = parts[4] || "/";
  }
}

/**
 * Разбирает переданный URL и возвращает новый объект UrlParser.
 *
 * @param {string} url - URL для разбора
 * @return {UrlParser} Новый объект UrlParser
 */
function parseUrl(url) {
  try {
    return new UrlParser(url);
  } catch (error) {
    console.error("Ошибка разбора URL:", error.message);
    throw error;
  }
}

/**
 * Извлекает английские ключи (идентификаторы до "—") из строки.
 *
 * @param {string} inputString Строка с данными.
 * @returns {string[]} Массив извлеченных ключей.
 */
function extractKeysShort(inputString) {
  // Находим все совпадения: опциональная кавычка, затем захватываем слово (\w+) перед "—"
  // Используем глобальный флаг 'g' для поиска всех совпадений
  const matches = inputString.matchAll(/"?(\w+)\s*—/g);
  // Преобразуем итератор совпадений в массив, извлекая захваченную группу (ключ)
  return Array.from(matches, (match) => match[1]);
}

/**
 * Removes elements from an array of arrays based on the specified indexes.
 *
 * @param {Array<Array>} data - The array of arrays to remove elements from.
 * @param {Array<number>} indexesToDelete - The indexes to delete from each array.
 * @return {Array<Array>} - The modified array of arrays.
 */
function removeElementsByIndex(data, indexesToDelete) {
  return data.map((array) =>
    array.filter((_, index) => !indexesToDelete.includes(index)),
  );
}

function scriptStart() {
  const start = CONFIG.func.start();
  const script = arguments.callee.name;
  return { script, start };
}

/**
 * Словарь id apyKey
 */
function storesObj() {
  const sheet = ss.getSheetByName("Настройки");
  const data = sheet.getRange("A2:B" + lastRow(sheet, "A")).getValues();
  return Object.fromEntries(data);
}

function setCheck() {
  // Поставить галки на листе
  ss.getActiveSheet().getDataRange().check();
}

function unCheck() {
  // Снять галки с листа
  ss.getActiveSheet().getDataRange().uncheck();
}

/**
 * Очистить лист
 */
function clear() {
  const sheet = ss.getActiveSheet();
  if (sheet.getFilter()) sheet.getFilter().remove();
  sheet.clear();
}

function functionsList() {
  return Object.keys(globalThis).filter(
    (key) => typeof globalThis[key] === "function",
  );
}

/**
 * Очистить листы из книги кроме указанных
 */
function clearReportSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = [
    "⚙️ Поддержка",
    "Настройка листов",
    "Dates",
    "Кластеры FBO (старые)",
    "Остатки по складам",
    "Остатки по кластерам",
    "Остатки по кластерам NEW",
    "ABC",
    "Список отправлений FBO (все столбцы тех.)",
    "Список отправлений FBS (все столбцы тех.)",
    "FBO свод",
    "FBS свод",
    "Заказы свод",
    "Свод транзакции",
    "РК Свод статистика",
    "РК Промо/30",
    "РК Трафареты/30",
    "Анализ остатков FBO",
    "Анализ товары FBO",
    "Чек РК",
    "К выплате",
    "Свод ДРР (по товарам)",
    "Заказы FBO по кластерам",
    "Свод список начислений"
  ];

  // clearHideShowDeleteAllSheetsExcept(ss, sheets, "clear");
  clearAllSheetsExcept(ss, sheets);
  // expandAllGroupsExcept(ss, sheets);
  removeAllGroupsExcept(ss.getId(), sheets);
}

function clearSheetsData(ss, sheetsToClear) {
  const ssId = ss.getId();
  const rqs = [];

  sheetsToClear.forEach((sheetName) => {
    const sheet = ss.getSheetByName(sheetName);
    if (sheet) {
      const sheetId = sheet.getSheetId();
      rqs.push({
        updateCells: {
          rows: [],
          fields: "*",
          range: {
            sheetId: sheetId,
            startRowIndex: 0,
            endRowIndex: sheet.getMaxRows(),
            startColumnIndex: 0,
            endColumnIndex: sheet.getMaxColumns(),
          },
        },
      });
    } else {
      console.log(`Лист с названием "${sheetName}" не найден.`);
    }
  });

  if (rqs.length) {
    Sheets.Spreadsheets.batchUpdate({ requests: rqs }, ssId);
    console.log("Данные на листах очищены.");
  } else {
    console.log("Нет листов для очистки.");
  }
}

function clearAllSheetsExcept(ss, sheetsToKeep) {
  const ssId = ss.getId();
  const rqs = [];
  const allSheets = ss.getSheets();

  allSheets.forEach((sheet) => {
    const sheetName = sheet.getName();
    if (!sheetsToKeep.includes(sheetName)) {
      const sheetId = sheet.getSheetId();
      rqs.push({
        updateCells: {
          rows: [], // Пустой массив указывает на то, что мы хотим очистить содержимое
          fields: "*", // Устанавливаем все поля в пустое состояние
          range: {
            sheetId: sheetId,
            startRowIndex: 0,
            endRowIndex: sheet.getMaxRows(),
            startColumnIndex: 0,
            endColumnIndex: sheet.getMaxColumns(),
          },
        },
      });
    }
  });

  if (rqs.length) {
    Sheets.Spreadsheets.batchUpdate({ requests: rqs }, ssId);
    console.log(
      "Содержимое очищено на всех листах, кроме указанных исключений.",
    );
  } else {
    console.log("Нет листов для очистки.");
  }
}

function expandAllGroups(ssId, sheetsToExpand) {
  const initial = Sheets.Spreadsheets.get(ssId, {
    fields: "sheets(columnGroups,properties(sheetId,title),rowGroups)",
  });

  const rqs = [];
  // https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/request#UpdateDimensionGroupRequest
  initial.sheets.forEach(function (sheet) {
    if (sheetsToExpand.includes(sheet.properties.title)) {
      const sId = sheet.properties.sheetId;

      if (sheet.rowGroups) {
        sheet.rowGroups.forEach(function (group) {
          if (group.depth && group.collapsed) {
            // console.log({ group });
            rqs.push({
              updateDimensionGroup: {
                dimensionGroup: {
                  range: {
                    sheetId: sId,
                    dimension: "ROWS",
                    startIndex: group.startIndex,
                    endIndex: group.endIndex,
                  },
                  depth: group.depth,
                  collapsed: false,
                },
                fields: "*",
              },
            });
          }
        });
      }

      if (sheet.columnGroups) {
        sheet.columnGroups.forEach(function (group) {
          if (group.depth && group.collapsed) {
            rqs.push({
              updateDimensionGroup: {
                dimensionGroup: {
                  range: {
                    sheetId: sId,
                    dimension: "COLUMNS",
                    startIndex: group.startIndex,
                    endIndex: group.endIndex,
                  },
                  depth: group.depth,
                  collapsed: false,
                },
                fields: "*",
              },
            });
          }
        });
      }
    }
  });

  console.log(JSON.stringify(rqs, null, 2));

  if (rqs.length) {
    Sheets.Spreadsheets.batchUpdate({ requests: rqs }, ssId);
    console.log({ message: "Groups expanded", sheetId: ssId });
  }
}

function expandAllGroupsExcept(ss, sheetsToKeep) {
  const allSheets = ss.getSheets();
  allSheets.forEach((sheet) => {
    const sheetName = sheet.getName();
    if (!sheetsToKeep.includes(sheetName)) {
      // Раскрываем все группы строк
      var maxRows = sheet.getMaxRows();
      for (var i = 1; i <= maxRows; i++) {
        var rowGroupDepth = sheet.getRowGroupDepth(i);
        if (rowGroupDepth > 0) {
          sheet.expandRowGroups(i);
        }
      }

      // Раскрываем все группы столбцов
      var maxColumns = sheet.getMaxColumns();
      for (var j = 1; j <= maxColumns; j++) {
        var colGroupDepth = sheet.getColumnGroupDepth(j);
        if (colGroupDepth > 0) sheet.expandColumnGroups(j);
      }
    }
  });
}

function removeAllGroups(ssId) {
  const initial = Sheets.Spreadsheets.get(ssId, {
    fields: "sheets(columnGroups,properties(sheetId,title),rowGroups)",
  });

  // Determine the maximum depth of row & column groups on each sheet in the workbook.
  const maxDepths = { row: {}, col: {} };
  initial.sheets.forEach(function (s) {
    // if (s.properties.title ... (could write logic to do this only for certain sheets)
    var sId = s.properties.sheetId;
    if (s.columnGroups && s.columnGroups.length)
      maxDepths.col[sId] = s.columnGroups.reduce(dgMaxDepth_, 0);
    if (s.rowGroups && s.rowGroups.length)
      maxDepths.row[sId] = s.rowGroups.reduce(dgMaxDepth_, 0);
  });

  // Add all delete requests to an array
  const rqs = [];
  for (var rqType in maxDepths) {
    for (var sheetId in maxDepths[rqType]) {
      addDeleteDGRequests_(rqs, rqType, sheetId, maxDepths[rqType][sheetId]);
    }
  }

  // Send all requests.
  if (rqs.length) {
    const replies = Sheets.Spreadsheets.batchUpdate({ requests: rqs }, ssId);
    console.log({ message: "Batch response", response: replies });
  }
}

function removeAllGroupsExcept(ssId, sheetsToKeepGroups) {
  const initial = Sheets.Spreadsheets.get(ssId, {
    fields: "sheets(columnGroups,properties(sheetId,title),rowGroups)",
  });

  // Determine the maximum depth of row & column groups on each sheet in the workbook.
  const maxDepths = { row: {}, col: {} };
  initial.sheets.forEach(function (s) {
    if (!sheetsToKeepGroups.includes(s.properties.title)) {
      var sId = s.properties.sheetId;
      if (s.columnGroups && s.columnGroups.length)
        maxDepths.col[sId] = s.columnGroups.reduce(dgMaxDepth_, 0);
      if (s.rowGroups && s.rowGroups.length)
        maxDepths.row[sId] = s.rowGroups.reduce(dgMaxDepth_, 0);
    }
  });

  // Add all delete requests to an array
  const rqs = [];
  for (var rqType in maxDepths) {
    for (var sheetId in maxDepths[rqType]) {
      addDeleteDGRequests_(rqs, rqType, sheetId, maxDepths[rqType][sheetId]);
    }
  }

  console.log(JSON.stringify(rqs[0], null, 2));

  // Send all requests.
  if (rqs.length) {
    const replies = Sheets.Spreadsheets.batchUpdate({ requests: rqs }, ssId);
    console.log({ message: "Batch response", response: replies });
  }
}

// Callback for Array#reduce
function dgMaxDepth_(val, dg) {
  return Math.max(val, dg.depth);
}

function addDeleteDGRequests_(requests, rqType, sheetId, num) {
  const dim = rqType === "col" ? "COLUMNS" : "ROWS";
  while (num > 0) {
    var rq = {
      deleteDimensionGroup: {
        range: { sheetId: sheetId, dimension: dim },
      },
    };
    requests.push(rq);
    --num;
  }
}

function cropSheets(has = ["Свод"]) {
  const sheets = SpreadsheetApp.getActiveSpreadsheet().getSheets();
  sheets.forEach((sheet) => {
    if (has.includes(sheet.getName())) {
      const range = sheet.getDataRange();
      cropToRange(range);
    }
  });
}

/**
 * Converts a string date value to a Date object and then formats it according to the specified format.
 *
 * @param {string} dateValue - The string date value to be converted.
 * @param {string} [timeZone="Europe/Moscow"] - The timezone to use for conversion.
 * @param {string} [format="yyyy-MM-dd"] - The date format to use for conversion.
 * @return {string} The formatted date value.
 */
function dateStrToFormatDate(
  dateValue,
  format = "yyyy-MM-dd",
  timeZone = "Europe/Moscow",
) {
  if (!dateValue) return null;

  // Если это не объект даты, то преобразуем в объект
  if (!(dateValue instanceof Date)) {
    if (typeof dateValue === "number" || typeof dateValue === "string") {
      dateValue = new Date(dateValue);
    } else {
      return null; // Если не можем преобразовать, возвращаем null
    }
  }

  return Utilities.formatDate(dateValue, timeZone, format);
}

/**
 * Функция для отладочного логирования различных типов данных
 *
 * @param {string} [message] - сообщение перед выводом данных (например, 'Ответ API:', 'Обработанные данные:')
 * @param {*} data - данные для логирования (массив массивов, массив объектов, объект, null, undefined, пустой объект/массив)
 * @param {string} [key] - ключ для доступа к вложенным данным (например, 'response.items')
* @param {number} [maxItems=2] - максимальное количество элементов для вывода
 * @param {string} [label] - метка для лога

 */
function debugLog(
  message = "Ответ:\n",
  data,
  maxItems = 1,
  key = null,
  label = "DEBUG",
) {
  if (!context?.debug) return;

  try {
    console.log(`\n=== ${label} ===`);

    // Если указан ключ, извлекаем данные по ключу
    let targetData = data;
    if (key) {
      const keys = key.split(".");
      for (const k of keys) {
        if (targetData && typeof targetData === "object" && k in targetData) {
          targetData = targetData[k];
        } else {
          console.log(`Ключ '${key}' не найден в данных`);
          console.log("Доступные ключи:", Object.keys(data || {}));
          return;
        }
      }
    }

    // Проверяем на null/undefined
    if (targetData === null) {
      console.log("null");
      return;
    }

    if (targetData === undefined) {
      console.log("undefined");
      return;
    }

    // Проверяем тип данных
    if (!Array.isArray(targetData) && typeof targetData !== "object") {
      console.log("Примитивное значение:", targetData);
      return;
    }

    // Пустой массив или объект
    if (Array.isArray(targetData) && targetData.length === 0) {
      console.log("Пустой массив: []");
      return;
    }

    if (!Array.isArray(targetData) && Object.keys(targetData).length === 0) {
      console.log("Пустой объект: {}");
      return;
    }

    // Массив массивов
    if (
      Array.isArray(targetData) &&
      targetData.length > 0 &&
      Array.isArray(targetData[0])
    ) {
      console.log(
        `${message} массив массивов (${
          targetData.length
        } элементов, показываем первые ${Math.min(
          maxItems,
          targetData.length,
        )}):`,
      );
      const itemsToShow = targetData.slice(0, maxItems);
      itemsToShow.forEach((item, index) => {
        console.log(`[${index}]:`, item);
      });
      return;
    }

    // Массив объектов
    if (
      Array.isArray(targetData) &&
      targetData.length > 0 &&
      typeof targetData[0] === "object" &&
      !Array.isArray(targetData[0])
    ) {
      const itemsToShow = targetData.slice(0, maxItems);
      console.log(
        `${message} массив объектов (${targetData.length} элементов, показываем первые ${itemsToShow.length}):`,
      );
      console.log(JSON.stringify(itemsToShow, null, 2));
      return;
    }

    // Обычный массив
    if (Array.isArray(targetData)) {
      console.log(message);
      console.log(
        `${message} массив (${
          targetData.length
        } элементов, показываем первые ${Math.min(
          maxItems,
          targetData.length,
        )}):`,
      );
      const itemsToShow = targetData.slice(0, maxItems);
      itemsToShow.forEach((item, index) => {
        console.log(`[${index}]:`, item);
      });
      return;
    }

    // Объект
    if (typeof targetData === "object") {
      console.log(`${message} объект:`);
      console.log(JSON.stringify(targetData, null, 2));
      return;
    }

    // Fallback
    console.log("Неизвестный тип данных:", targetData);
  } catch (error) {
    console.error("Ошибка в debugLog:", error.message);
    console.log("Исходные данные:", data);
    if (key) {
      console.log("Ключ:", key);
    }
  }
}

/**
 * Создает файл в Google Drive пользователя для отладки
 * @param {string} type - Тип файла (json или txt)
 * @param {string} name - Имя файла (без расширения)
 * @param {*} data - Данные для сохранения
 * @param {string} folderId - ID папки (опционально, по умолчанию корневая папка)
 */
function debugSaveFileToDrive(name, data, type = "json", folderId = null) {
  if (!context?.requestLog) return;

  const clientId = context.clientId;

  if (clientId) {
    name = `${clientId}_${name}`;
  }

  try {
    if (type === "json") {
      saveAsJSON(name, data, folderId);
    } else if (type === "txt") {
      saveAsTxt(name, data, folderId);
    } else {
      throw new Error(`Неизвестный тип файла: ${type}`);
    }
  } catch (error) {
    console.error("Ошибка создания файла:", error);
    throw new Error(
      `Не удалось создать файл ${name}.${type}: ${error.message}`,
    );
  }
}
