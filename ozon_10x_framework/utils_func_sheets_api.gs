/**
 * API v4
 */
function getRangeA1NotationApiV4(sheet, result, startRow) {
  return sheet
    .getRange(startRow || 1, 1, result.length, result[0].length)
    .getA1Notation();
}

class Sheet {
  constructor(spreadsheetId, sheetName, range) {
    this.spreadsheetId = String(spreadsheetId);
    this.sheetName = String(sheetName);
    this.range = String(range);
  }
}

// class Sheet {
//   constructor(spreadsheetId, sheetName, range) {
//     this.spreadsheetId = spreadsheetId.toString();
//     this.sheetName = sheetName.toString();
//     this.range = `!${range}`;
//   }
// }

function sheetConstructor(spreadsheetId, sheetName, dataRange) {
  return new Sheet(spreadsheetId, sheetName, dataRange);
}

class ValueRange {
  constructor(range, values, majorDimension) {
    this.range = String(range);
    this.values = values;
    this.majorDimension = String(majorDimension || "ROWS");
  }

  create() {
    if (this.range && this.values)
      return new ValueRange(this.range, this.values, this.majorDimension);
  }
}

class SheetBatch {
  constructor(spreadsheetId, ranges) {
    this.spreadsheetId = String(spreadsheetId);
    this.data = ranges.map((el) => new ValueRange(...el).create());
  }
}

function sheetBatchConstructor(spreadsheetId, ranges) {
  return new SheetBatch(spreadsheetId, ranges);
}

/**
 * Создает Spreadsheet по API
 * @see https://developers.google.com/sheets/api/reference/rest/v4/spreadsheets/create
 * @param {object} requestOptions объект с параметрами книги
 * @return {(object|null)} объект с описание параметров созданной книги
 */
function createSpreadsheet(requestOptions) {
  try {
    const response = Sheets.Spreadsheets.create(requestOptions);
    return response || null;
  } catch (error) {
    console.error(error.stack);
  }
}

/**
 * Создает Sheet по API
 * @see https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/batchUpdate
 * @param {object} requestOptions объект с параметрами
 * @return {(object|null)} объект с описание параметров созданного листа
 */
function createSheet(sheet, requestOptions = {}) {
  try {
    const response = Sheets.Spreadsheets.batchUpdate(
      {
        requests: [
          {
            addSheet: {
              properties: {
                title: sheet.sheetName,
                index: requestOptions.index || 0,
                gridProperties: {
                  rowCount: requestOptions.rowCount || 1000,
                  columnCount: requestOptions.columnCount || 26,
                  frozenRowCount: requestOptions.frozenRowCount || 0,
                  frozenColumnCount: requestOptions.frozenColumnCount || 0,
                  hideGridlines: requestOptions.hideGridlines || false,
                  rowGroupControlAfter:
                    requestOptions.rowGroupControlAfter || false,
                  columnGroupControlAfter:
                    requestOptions.columnGroupControlAfter || false,
                },
              },
              hidden: requestOptions.hidden || false,
              tabColorStyle: {
                rgbColor: {
                  red: requestOptions.tabColorStyle.rgbColor.red || 1.0, // 1.0 = максимальный красный
                  green: requestOptions.tabColorStyle.rgbColor.green || 0.0, // 0.0 = нет зеленого
                  blue: requestOptions.tabColorStyle.rgbColor.blue || 0.0, // 0.0 = нет синего
                  alpha: requestOptions.tabColorStyle.rgbColor.alpha || 1.0, // 1.0 = полностью непрозрачный
                },
                themeColor:
                  requestOptions.tabColorStyle.themeColor ||
                  SheetsAPIThemeColorType.THEME_COLOR_TYPE_UNSPECIFIED,
              },
            },
          },
        ],
      },
      sheet.spreadsheetId
    );
    return response || null;
  } catch (e) {
    console.error(e.stack);
  }
}

/**
 * Создает Sheet по API
 * @see https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/batchUpdate
 * @param {object} requestOptions объект с параметрами
 * @return {(object|null)} объект с описание параметров созданного листа
 */
function updateSheetRange(sheet, requestOptions = {}) {
  try {
    const response = Sheets.Spreadsheets.batchUpdate(
      {
        requests: [
          {
            updateSheetProperties: {
              properties: {
                sheetId: sheet.sheetId,
                title: sheet.sheetName,
                gridProperties: {
                  rowCount: requestOptions.rowCount || 1000,
                  columnCount: requestOptions.columnCount || 26,
                  frozenRowCount: requestOptions.frozenRowCount || 0,
                  frozenColumnCount: requestOptions.frozenColumnCount || 0,
                  hideGridlines: requestOptions.hideGridlines || false,
                  rowGroupControlAfter:
                    requestOptions.rowGroupControlAfter || false,
                  columnGroupControlAfter:
                    requestOptions.columnGroupControlAfter || false,
                },
              },
              fields: "*",
            },
          },
        ],
      },
      sheet.spreadsheetId
    );
    return response || null;
  } catch (e) {
    console.error(e.stack);
  }
}

/**
 * Добавляет данные в таблицу по API.
 * @see https://developers.google.com/sheets/api/reference/rest/v4/spreadsheets.values/append
 * @type {Object} options
 * @property {Sheet} options.sheet объект: id книги, название листа, диапазон
 * @property {(string|number)[]} options.data массив данных
 * @property {string} [options.valueInputOption] "USER_ENTERED", "RAW", по умолчанию "USER_ENTERED"
 * @property {string} [options.insertDataOption] "OVERWRITE", "INSERT_ROWS", по умолчанию "INSERT_ROWS"
 * @property {boolean} [options.includeValuesInResponse] по умолчанию false
 * @property {string} [options.responseValueRenderOption] "UNFORMATTED_VALUE", "FORMULA", "FORMATTED_VALUE", null
 * @property {string} [options.responseDateTimeRenderOption] "SERIAL_NUMBER", "FORMATTED_STRING", null
 */
function appendData({
  sheet,
  data,
  valueInputOption,
  insertDataOption,
  includeValuesInResponse,
  responseValueRenderOption,
  responseDateTimeRenderOption,
}) {
  try {
    const response = Sheets.Spreadsheets.Values.append(
      {
        values: data,
      },
      sheet.spreadsheetId,
      `${sheet.sheetName}!${sheet.range}`,
      {
        valueInputOption: valueInputOption || "USER_ENTERED",
        insertDataOption: insertDataOption || "INSERT_ROWS",
        includeValuesInResponse: includeValuesInResponse || false,
        responseValueRenderOption: responseValueRenderOption || null,
        responseDateTimeRenderOption: responseDateTimeRenderOption || null,
      }
    );
    return response || null;
  } catch (e) {
    console.error(e.stack);
  }
}

/**
 * Задает значения в диапазоне электронной таблицы по API
 * @see https://developers.google.com/sheets/api/reference/rest/v4/spreadsheets.values/update
 * @type {Object} options
 * @property {Sheet} options.sheet объект: id книги, название листа, диапазон
 * @property {(string|number)[]} options.data массив данных
 * @property {string} [options.valueInputOption] "USER_ENTERED", "RAW", "INPUT_VALUE_OPTION_UNSPECIFIED", по умолчанию "USER_ENTERED"
 * @property {boolean} [options.includeValuesInResponse] по умолчанию false
 * @property {string} [options.responseValueRenderOption] "UNFORMATTED_VALUE", "FORMULA", "FORMATTED_VALUE", по умолчанию "FORMATTED_VALUE"
 * @property {string} [options.responseDateTimeRenderOption] "SERIAL_NUMBER", "FORMATTED_STRING", по умолчанию "FORMATTED_STRING"
 */
function updateData({
  sheet,
  data,
  valueInputOption,
  includeValuesInResponse,
  responseValueRenderOption,
  responseDateTimeRenderOption,
}) {
  try {
    const response = Sheets.Spreadsheets.Values.update(
      {
        values: data,
      },
      sheet.spreadsheetId,
      `${sheet.sheetName}!${sheet.range}`,
      {
        valueInputOption: valueInputOption || "USER_ENTERED",
        includeValuesInResponse: includeValuesInResponse || false,
        responseValueRenderOption: responseValueRenderOption || null,
        responseDateTimeRenderOption: responseDateTimeRenderOption || null,
      }
    );
    return response || null;
  } catch (e) {
    console.error(e.stack);
  }
}


/**
 * Установка формата столбцов Sheets API V4
 * @type {Object} options
 * @property {string} options.spreadsheetId идентификатор Google-таблицы, в которую мы хотим внести изменения
 * @property {number} options.sheetId идентификатор листа этой таблицы, на котором хотим применить форматирование столбцов
 * @property {Array.<string|number} options.columnFormats массив, содержащий информацию о тех столбцах, которые нам нужно отформатировать
 * Каждый элемент этого массива содержит:
 * - `startRowIndex` - индекс строк для начала выбора столбца;
 * - `startColumnIndex` - индекс колонки для начала выбора столбца;
 * - `endColumnIndex` - индекс колонки, следующий за последней колонкой, которую мы хотим отформатировать;
 * - `type` - {userEnteredFormatNumberFormatType}, тип формата, такой как "NUMBER", "CURRENCY", "DATE" и т.д.;
 * - `format` - опциональный парамет.
 * @property {boolean} [options.includeSpreadsheetInResponse] ответ на обновление включает ресурс электронной таблицы
 * @property {Array} [options.responseRanges] ограничивает диапазоны, включенные в электронную таблицу ответов, если includeSpreadsheetInResponse: true
 * @property {boolean} [options.responseIncludeGridData] true, если должны быть возвращены данные сетки, если includeSpreadsheetInResponse: true
 * @property {boolean} [options.requestLog] true, печать запроса в лог
 */
function setColumnFormat({
  spreadsheetId,
  sheetId,
  columnFormats,
  includeSpreadsheetInResponse,
  responseRanges,
  responseIncludeGridData,
  requestLog,
}) {
  try {
    let request = [];
    columnFormats.map((format) => {
      const tmp = {
        repeatCell: {
          cell: {
            // Устанавливаем форматирование
            userEnteredFormat: {
              numberFormat: {
                type: format[4],
                pattern: format[5],
              },
            },
          },
          range: {
            sheetId: sheetId,
            startRowIndex: format[0], // columnFormats[0] - 1,
            endRowIndex: format[1] + 1, // columnFormats[1],
            startColumnIndex: format[2], // columnFormats[2] -1,
            endColumnIndex: format[3] + 1, // columnFormats[3],
          },
          fields: "userEnteredFormat.numberFormat",
        },
      };

      request.push(tmp);
    });

    const batchUpdateRequest = {
      requests: request,
      includeSpreadsheetInResponse: includeSpreadsheetInResponse
        ? includeSpreadsheetInResponse
        : false,
      responseRanges: responseRanges ? responseRanges : [],
      responseIncludeGridData: responseIncludeGridData
        ? responseIncludeGridData
        : false,
    };

    if (requestLog) console.log(JSON.stringify(request, null, 10));

    if (batchUpdateRequest) {
      const response = Sheets.Spreadsheets.batchUpdate(
        batchUpdateRequest,
        spreadsheetId
      );
      console.log(JSON.stringify(response, null, 5));
    } else {
      console.log("batchUpdateRequest invalid, set requestLog: true");
    }
  } catch (e) {
    console.error(e.stack);
  }
}

function clearSheetsData(ss, sheetsToClear) {
  const spreadsheetId = ss.getId();
  const requests = [];

  sheetsToClear.forEach((sheetName) => {
    const sheet = ss.getSheetByName(sheetName);
    if (sheet) {
      const sheetId = sheet.getSheetId();
      requests.push({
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

  if (requests.length) {
    Sheets.Spreadsheets.batchUpdate({ requests }, spreadsheetId);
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
      "Содержимое очищено на всех листах, кроме указанных исключений."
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

  // console.log(JSON.stringify(rqs[0], null, 2));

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

// ####################################################################################################################################
// UTILS
// ####################################################################################################################################

/**
 * Convert a cell reference from A1Notation to 0-based indices (for arrays)
 * or 1-based indices (for Spreadsheet Service methods).
 * @param {string}    cellA1   Cell reference to be converted.
 * @param {number}    index    (optional, default 0) Indicate 0 or 1 indexing
 * @return {object}            {row,col}, both 0-based array indices.
 * @throws                     Error if invalid parameter
 */
function cellA1ToIndex(cellA1, index) {
  // Ensure index is (default) 0 or 1, no other values accepted.
  index = index || 0;
  index = index == 0 ? 0 : 1;

  // Use regex match to find column & row references.
  // Must start with letters, end with numbers.
  // This regex still allows induhviduals to provide illegal strings like "AB.#%123"
  let match = cellA1.match(/(^[A-Z]+)|([0-9]+$)/gm);
  if (match.length != 2) throw new Error("Invalid cell reference");
  let colA1 = match[0];
  let rowA1 = match[1];
  return [rowA1ToIndex(rowA1, index), colA1ToIndex(colA1, index)];
}

/**
 * Return a 0-based array index corresponding to a spreadsheet row
 * number, as in A1 notation. Almost pointless, really, but maintains
 * symmetry with colA1ToIndex().
 * @param {number}    rowA1    Row number to be converted.
 * @param {number}    index    (optional, default 0) Indicate 0 or 1 indexing
 * @return {number}            0-based array index.
 */
function rowA1ToIndex(rowA1, index) {
  // Ensure index is (default) 0 or 1, no other values accepted.
  index = index || 0;
  index = index == 0 ? 0 : 1;
  return rowA1 - 1 + index;
}

/**
 * Return a 0-based array index corresponding to a spreadsheet column
 * label, as in A1 notation.
 * @param {string}    colA1    Column label to be converted.
 * @param {number}    index    (optional, default 0) Indicate 0 or 1 indexing
 * @return {number}            0-based array index.
 * @throws                     Error if invalid parameter
 */
function colA1ToIndex(colA1, index) {
  if (typeof colA1 !== "string" || colA1.length > 2)
    throw new Error("Expected column label.");

  // Ensure index is (default) 0 or 1, no other values accepted.
  index = index || 0;
  index = index == 0 ? 0 : 1;
  let A = 65; // "A".charCodeAt(0);
  let number = colA1.charCodeAt(colA1.length - 1) - A;
  if (colA1.length == 2) {
    number += 26 * (colA1.charCodeAt(0) - A + 1);
  }
  return number + index;
}

/**
 * Имя столбца по его номеру
 * @param {number} col номер столбца
 * @returns {string} имя столбца
 */
function col2A1(col) {
  let result = "";
  while (col > 0) {
    col--; // Excel использует 0-based индексацию
    result = String.fromCharCode(65 + (col % 26)) + result;
    col = Math.floor(col / 26);
  }
  return result;
}

/**
 * Полный адрес ячейки по номеру столбца и строки
 * @param {number} col номер столбца
 * @param {number} row номер строки
 * @returns {string} адрес ячейки (например, "A1", "B5", "AA10")
 */
function cell2A1(col, row) {
  return col2A1(col) + row.toString();
}

/**
 * Диапазон ячеек
 * @param {number} startCol начальный столбец
 * @param {number} startRow начальная строка
 * @param {number} endCol конечный столбец
 * @param {number} endRow конечная строка
 * @returns {string} диапазон (например, "A1:B5")
 */
function range2A1(startCol, startRow, endCol, endRow) {
  return `${col2A1(startCol)}${startRow}:${col2A1(endCol)}${endRow}`;
}

/**
 * Преобразовать float дату в дату
 * @param {number} date float дата
 * @returns {Date} дата
 */
function floatDateValueToDate(
  date,
  timeZoneOffset = 0
) {
  // Excel/Google Sheets использует 30 декабря 1899 как базовую дату
  // Создаем базовую дату в UTC, чтобы избежать проблем с часовыми поясами
  const baseDate = new Date(Date.UTC(1899, 11, 30)); // 30 декабря 1899 UTC
  const millisecondsPerDay = 24 * 60 * 60 * 1000;

  const days = Math.floor(date);
  const fractionalPart = date - days;

  // Добавляем дни к базовой дате
  const dateInMillis = days * millisecondsPerDay;

  // Преобразуем дробную часть в миллисекунды
  const timeInMillis = fractionalPart * millisecondsPerDay;

  const resultDate = new Date(baseDate.getTime() + dateInMillis + timeInMillis);

  const currentOffset = resultDate.getTimezoneOffset(); // Текущий часовой пояс в минутах
  console.log(currentOffset);
  const offsetDiff = timeZoneOffset * 60 + currentOffset; // Разница в минутах
  console.log(offsetDiff);

  resultDate.setMinutes(resultDate.getMinutes() - offsetDiff);

  return resultDate;
}
