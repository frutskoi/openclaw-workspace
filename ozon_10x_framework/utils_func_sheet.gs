/**
 * Decorator function that retries a function call if it throws an error with a specific message.
 *
 * @param {function} func - The function to be wrapped and retried.
 * @return {function} - The wrapped function that retries the original function call if it throws an error.
 */
function retryOnError(func) {
  /**
   * Executes the wrapped function and retries if an error occurs.
   * @param {...*} args - The arguments to be passed to the wrapped function.
   * @returns {*} - The result of the wrapped function.
   */
  return function (...args) {
    try {
      return func.apply(this, args);
    } catch (err) {
      console.log("Error", err.stack);
      const message = err.message;
      const stopPattern =
        /500|Too many simultaneous invocations: Spreadsheets|The service is currently unavailable|Service timed out: Spreadsheets|Service Spreadsheets timed out while accessing document with id/i;

      if (stopPattern.test(message)) {
        console.log("Retry...");
        Utilities.sleep(5000); // Wait for 5 seconds before retrying
        return func.apply(this, args);
      } else {
        throw err;
      }
    }
  };
}

// /**
//  * Создает лист, если он отсутствует в книге и возвращет его
//  * @param {string} sheetName название листа
//  * @param {string} [color] цвет ярлыка
//  * @param {SpreadsheetApp.ActiveSpreadsheet} [spreadsheet] книга, если используется не текущая
//  * @return {SpreadsheetApp.ActiveSpreadsheet.Sheet} sheet
//  */
// function setSheet(sheetName, color, spreadsheet) {
//   const builder = requestBuilder.init().setSheetName(sheetName);

//   builder.createSheetIfNotExist({
//     tabColor: color,
//   });

//   const ss_ =
//     spreadsheet ||
//     SpreadsheetApp.openById(
//       context?.spreadsheetId || builder.getSpreadsheetId()
//     ) ||
//     SpreadsheetApp.getActiveSpreadsheet();

//   // let sheet = null;
//   // if (!isSheetExists) {
//   //   ss_.insertSheet(sheetName).setTabColor(color ?? null);
//   // } else {
//   //   sheet = ss_.getSheetById(builder.getSheetId()); // ss_.getSheetByName(sheetName)
//   // }

//   const sheet = ss_.getSheetById(builder.getSheetId());
//   builder.resetSheetName();
//   // Отладочная информация
//   if (context?.debug) console.log("setSheet sheet:", sheet.getName());

//   return sheet;
// }

/**
 * Создает лист, если он отсутствует в книге и возвращет его
 * @param {string} name название листа
 * @param {string} [color] цвет ярлыка
 * @param {SpreadsheetApp.ActiveSpreadsheet} [spreadsheet] книга, если используется не текущая
 * @return {SpreadsheetApp.ActiveSpreadsheet.Sheet} sheet
 */
function setSheet(name, color, spreadsheet) {
  const ss = spreadsheet || SpreadsheetApp.getActiveSpreadsheet();
  const sheet =
    ss.getSheetByName(name) || ss.insertSheet(name).setTabColor(color ?? null);

  return sheet;
}

const setSheetNew = retryOnError(setSheet);

// NOT USE
/**
 * Установить доступ к IMPORTRANGE без подтвержения
 */
function setPermission(sheetName, range) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(sheetName);
  const data = sh
    .getRange(range)
    .getValues()
    .filter((e) => e[0]);
  const ids = data.map((r) => getIdFromUrl(r[0]));
  ids.forEach((item) => {
    console.log(item);
    console.log(addImportrangePermission_(ss.getId(), item).getContentText());
    console.log(addImportrangePermission_(item, ss.getId()).getContentText());
  });
  console.log("Предоставили доступ IMPORTRANGE");
  ss.toast("Предоставили доступ IMPORTRANGE", "✅ SUCCESS", 10);
}

/**
 * Предоставление доступa IMPORTRANGE без подтвержения
 */
// NOT USE
function addImportrangePermission_(ssId, donorId) {
  const url = `https://docs.google.com/spreadsheets/d/${ssId}/externaldata/addimportrangepermissions?donorDocId=${donorId}`;
  return UrlFetchApp.fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` },
    muteHttpExceptions: true,
  });
}

/**
 * Устанавливает формат строки заголовка на листе
 * @param {SpreadsheetApp.Sheet} sheet ссылка на лист
 * @param {boolean} clear очистить данные на листе
 * @param {number} fontSize размер шрифта
 */
function setSheetHead(sheet, clear = false, clearRange = false, fontSize = 7) {
  if (!clear && sheet && sheet.getFilter()) sheet.getFilter().remove();

  if (clear) {
    rangeClear({
      sheet,
      clearRange,
    });
  }

  sheet
    .getRange("1:1")
    .setVerticalAlignment("middle")
    .setHorizontalAlignment("center")
    .setBackground("#434343")
    .setFontSize(fontSize)
    .setFontColor("BACKGROUND")
    .setFontWeight("bold")
    .setBorder(
      true,
      true,
      true,
      true,
      true,
      true,
      "#ffffff",
      SpreadsheetApp.BorderStyle.SOLID
    )
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
  sheet.setFrozenRows(1);
}

/**
 * Clears the specified sheet based on the provided options.
 *
 * @param {Object} options - The options for clearing the sheet.
 * @param {GoogleAppsScript.Spreadsheet.Sheet} options.sheet - The sheet to clear.
 * @param {boolean} [options.contents=false] - Whether to clear the contents of the sheet.
 * @param {boolean} [options.formats=false] - Whether to clear the formats of the sheet.
 * @param {boolean} [options.formatRules=false] - Whether to clear the conditional format rules of the sheet.
 * @param {boolean} [options.notes=false] - Whether to clear the notes of the sheet.
 * @return {void}
 */
function sheetClear({
  sheet,
  contents = false,
  formats = false,
  formatRules = false,
  notes = false,
}) {
  if (sheet && sheet.getFilter()) sheet.getFilter().remove();

  if (contents) sheet.clearContents();
  else if (formats) sheet.clearFormats();
  else if (formatRules) sheet.clearConditionalFormatRules();
  else if (notes) sheet.clearNotes();
  else sheet.clear();
}

/**
 * Clears the specified range in the given sheet.
 *
 * @param {Object} options - The options for clearing the range.
 * @param {GoogleAppsScript.Spreadsheet.Sheet} options.sheet - The sheet containing the range to clear.
 * @param {boolean} [options.content=false] - If true, clears the content of the range.
 * @param {boolean} [options.format=false] - If true, clears the formatting of the range.
 * @param {boolean} [options.dataValidations=false] - If true, clears the data validations of the range.
 * @param {boolean} [options.note=false] - If true, clears the notes of the range.
 */
function rangeClear({
  sheet,
  clearRange,
  content = false,
  format = false,
  dataValidations = false,
  note = false,
}) {
  if (sheet && sheet.getFilter()) sheet.getFilter().remove();

  const range = Array.isArray(clearRange)
    ? sheet.getRangeList(clearRange)
    : typeof clearRange === "string"
    ? sheet.getRange(clearRange)
    : sheet.getDataRange();

  if (content) range.clearContent();
  else if (format) range.clearFormat();
  else if (dataValidations) range.clearDataValidations();
  else if (note) range.clearNote();
  else range.clear();
}

/**
 * Clears the specified sheet and returns it.
 *
 * @param {string} sheetName - The name of the sheet to clear.
 * @param {string} color - The color to set for the sheet.
 * @return {GoogleAppsScript.Spreadsheet.Sheet} The cleared sheet.
 */
function clearAndReturnSheet(sheetName, color) {
  const sheet = setSheet(sheetName, color);
  setSheetHead(sheet, true);
  return sheet;
}

function sortSheetsInBook() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const config = CONFIG.settings;
  const sheet = setSheetNew(config.sheetSheetsOrder, "BLACK", ss);

  const array = sheet
    .getDataRange()
    .getValues()
    .slice(1)
    .filter((e) => e[0] && e[1]);

  if (!array.length) {
    return ss.toast(`[INFO] Нет листов для сортировки`, "⚠️ ATTENTION", 7);
  }

  const sheetNameArray = array
    .sort((a, b) => a[0] - b[0])
    .map((r) => r[1].toString());

  const sheets = ss.getSheets();
  for (var j = 0; j < sheetNameArray.length; j++) {
    if (sheets[j].getName() !== sheetNameArray[j]) {
      ss.setActiveSheet(ss.getSheetByName(sheetNameArray[j]));
      ss.moveActiveSheet(j + 1);
    }
  }

  getSheetsInBook();
  ss.toast(`[INFO] Отсортировали листы`, "✅ SUCCESS", 7);
}

// NOT USE
function showSheetsInBook() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const config = CONFIG.settings;
  const sheet = setSheetNew(config.sheetSheetsOrder, "BLACK", ss);

  const sheetsArray = sheet
    .getDataRange()
    .getValues()
    .slice(1)
    .filter((e) => e[1] && e[2] && e[3])
    .map((r) => r[1].toString());

  if (!sheetsArray.length) {
    return ss.toast(`[INFO] Нет листов для показа`, "⚠️ ATTENTION", 7);
  }

  for (var j = 0; j < sheetsArray.length; j++) {
    try {
      const sh = ss.getSheetByName(sheetsArray[j]);
      if (sh) sh.showSheet();
    } catch (e) {
      console.log("Лист:", sheetsArray[j], "\n", e.stack);
      continue;
    }
  }

  getSheetsInBook();
  ss.toast(`[INFO] Отобразили листы`, "✅ SUCCESS", 7);
}

// NOT USE
function hideSheetsInBook() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const config = CONFIG.settings;
  const sheet = setSheetNew(config.sheetSheetsOrder, "BLACK", ss);

  const sheetsArray = sheet
    .getDataRange()
    .getValues()
    .slice(1)
    .filter((e) => e[1] && !e[2] && e[4])
    .map((r) => r[1].toString());

  if (!sheetsArray.length) {
    return ss.toast(`[INFO] Нет листов для скрытия`, "⚠️ ATTENTION", 7);
  }

  for (var j = 0; j < sheetsArray.length; j++) {
    try {
      const sh = ss.getSheetByName(sheetsArray[j]);
      if (sh) sh.hideSheet();
    } catch (e) {
      console.log("Лист:", sheetsArray[j], "\n", e.stack);
      continue;
    }
  }

  getSheetsInBook();
  ss.toast(`[INFO] Скрыли листы`, "✅ SUCCESS", 7);
}

// NOT USE
function deleteSheetsInBook() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const config = CONFIG.settings;
  const sheet = setSheetNew(config.sheetSheetsOrder, "BLACK", ss);

  const sheetsArray = sheet
    .getDataRange()
    .getValues()
    .slice(1)
    .filter((e) => e[1] && e[5])
    .map((r) => r[1].toString());

  if (!sheetsArray.length) {
    return ss.toast(`[INFO] Нет листов для удаления`, "⚠️ ATTENTION", 7);
  }

  for (var j = 0; j < sheetsArray.length; j++) {
    try {
      const sh = ss.getSheetByName(sheetsArray[j]);
      if (sh) ss.deleteSheet(sh);
    } catch (e) {
      console.log("Лист:", sheetsArray[j], "\n", e.stack);
      continue;
    }
  }

  getSheetsInBook();
  ss.toast(`[INFO] Удалили листы`, "✅ SUCCESS", 7);
}

// NOT USE
function getSheetsInBook() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const config = CONFIG.settings;
  const sheet = setSheetNew(config.sheetSheetsOrder, "BLACK", ss);

  setSheetHead(sheet, true);

  // rangeClear({
  //   sheet,
  //   dataValidations: true,
  //   clearRange: "C:F",
  // });

  const sheetsName = sheetsNames();
  sheetsName.unshift([
    "Порядок",
    "Название",
    "Скрытый?",
    "Показать",
    "Скрыть",
    "Удалить",
  ]);

  sheet
    .getRange(1, 1, sheetsName.length, sheetsName[0].length)
    .setValues(sheetsName);

  const lastRow = sheet.getLastRow();

  sheet.getRangeList(["C2:F" + lastRow]).insertCheckboxes();
  sheet.getRangeList(["B2:B" + lastRow]).setFontLine("none");

  cropToRange(sheet.getDataRange());
  ss.toast(`[INFO] Получили листы`, "✅ SUCCESS", 7);
}

// NOT USE
/**
 * Возвращает список листов в книге
 * @param {SpreadsheetApp} ss ссылка на книгу
 * @param {[*]} stopList список запрещенных листов
 * @return {[*]}
 */
function sheetsList(ss, stopList) {
  const allsheets = ss.getSheets();
  let list = [];
  for (let s in allsheets) {
    let name = allsheets[s].getName();

    if (stopList && !stopList.includes(name)) {
      list.push(name);
    }

    if (!stopList) {
      list.push(name);
    }
  }
  return list;
}

// NOT USE
/**
 * Возвращает список листов в книге для Списка листов
 */
function sheetsNames() {
  const sheets = SpreadsheetApp.getActive().getSheets();
  return Array.from(sheets, (sheet) => [
    sheet.getIndex(),
    `=HYPERLINK("#gid=${sheet.getSheetId()}"; "${sheet.getName()}")`,
    sheet.isSheetHidden(),
    "",
    "",
    "",
  ]);
}

// NOT USE
/**
 * Возвращает список листов в книге используя for
 */
function sheetNamesFor() {
  let out = [];
  const sh = SpreadsheetApp.getActive().getSheets();
  for (let s in sh) out.push([sh[s].getName()]);
  return out;
}

// NOT USE
/**
 * Возвращает список листов в книге используя map
 */
function sheetNamesMap() {
  return SpreadsheetApp.getActiveSpreadsheet()
    .getSheets()
    .map((s) => [s.getName()]);
}

// NOT USE
/**
 * Возвращает название текущего листа
 */
function sheetName() {
  return SpreadsheetApp.getActiveSpreadsheet().getActiveSheet().getName();
}

/**
 * Удаляет дубликаты на листе с заданного столбца
 * @param {SpreadsheetApp.Sheet} sh ссылка на лист
 * @param {number} col стартовый столбец
 */
function removeDuplicatesByColNative(sh, col) {
  if (col === 1)
    sh.getRange(1, col, sh.getMaxRows(), sh.getMaxColumns()).removeDuplicates();
  else
    sh.getRange(
      1,
      col,
      sh.getMaxRows(),
      sh.getMaxColumns() - (col - 1)
    ).removeDuplicates();
}

/**
 * Удаляет дубликаты на листе
 * @param {SpreadsheetApp.Sheet} sh ссылка на лист
 */
function removeDuplicates(sh) {
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).removeDuplicates();
}

/**
 * Возвращает список уникальных занчений по выбранному столбцу
 * @param {*[][]} originalArray исходный массив
 * @param {number} col столбец по которому идет отбор
 * @return {*[][]} массив уникальных значений
 */
function deleteDuplicatesByCol(originalArray, col) {
  originalArray = originalArray.sort((x, y) => x[col] - y[col]);

  let checkArray = [],
    newArray = [],
    checkValue;
  for (let i = 0; i < originalArray.length; i++) {
    checkValue = Number(originalArray[i][col]); // а если значение в столбце String???
    if (!checkArray.includes(checkValue) && checkValue != "") {
      checkArray.push(checkValue);
      newArray.push(originalArray[i]);
    }
  }

  return uniqueFromArrayUseSet(newArray);
}

// NOT USE
/**
 * Устанавливает сетку для всех ячеек таблицы
 * @param {SpreadsheetApp.Sheet} sh лист книги
 * @param {number} row стартовая строка
 */
function setBorders(sh, row) {
  sh.getRange(row, 1, sh.getMaxRows(), sh.getMaxColumns()).setBorder(
    true,
    true,
    true,
    true,
    true,
    true,
    "#000000",
    SpreadsheetApp.BorderStyle.SOLID
  );
}

// NOT USE
/**
 * Устанавливает сетку для ячеек таблицы по указанному диапазону
 * @param {SpreadsheetApp.Sheet} sh лист книги
 * @param {number} row стартовая строка
 * @param {number} col стартовый столбец
 * @param {number} rows количество строк
 * @param {number} columns количество столбцов
 */
function setBordersByRange(sh, row, col, rows, columns) {
  sh.getRange(row, col, rows, columns).setBorder(
    true,
    true,
    true,
    true,
    true,
    true,
    "#000000",
    SpreadsheetApp.BorderStyle.SOLID
  );
}

/**
 * Копирует активный лист в выбранную книгу по URL или ID книги
 * @param {string} ссылка на книгу в которую копируем лист (URL или ID)
 */
function copyActiveSheet() {
  let sheet;
  try {
    sheet = SpreadsheetApp.getActiveSheet();
  } catch (error) {
    console.error("Error get sheet", error.stack);
    sheet = ss.getActiveSheet();
  }

  const sheetName = sheet.getName();

  const ui = SpreadsheetApp.getUi();
  const copyInSheetId = ui
    .prompt("Введите URL или ID книги в которую копируем лист", ui.ButtonSet.OK)
    .getResponseText()
    .trim();

  if (copyInSheetId) {
    const destinationSpreadsheet = SpreadsheetApp.openById(
      copyInSheetId.match(/[-\w]{25,}/)[0]
    );
    let copiedSheet;
    try {
      copiedSheet = sheet.copyTo(destinationSpreadsheet);
      copiedSheet.setName(sheetName);
    } catch (error) {
      console.error("Error copyTo", error.stack);
    }

    copiedSheet.activate();
    destinationSpreadsheet.moveActiveSheet(1);
  } else ui.alert(`URL или ID не введён!!!`);
}

/**
 * Sorts the data in a sheet by a specified column.
 *
 * @param {Sheet} sheet - The sheet to sort.
 * @param {string} columnName - The name of the column to sort by.
 * @return {void} This function does not return a value.
 */
function sortDataBySheet(sheet, columnName) {
  const filter = sheet.getFilter();
  if (filter) {
    filter.sort(columnName, true);
  } else {
    const range = sheet.getRange(
      1,
      1,
      sheet.getMaxRows(),
      sheet.getMaxColumns()
    );
    const filter = range.createFilter();
    filter.sort(columnName, true);
  }
}

// NOT USE
/**
 * Активировать лист
 * @param {SpreadsheetApp.ActiveSpreadsheet} ss книга
 * @param {string} name имя листа
 */
function activateSheet(ss, name) {
  if (ss.getSheetByName(name).activate()) {
    SpreadsheetApp.setActiveSheet(ss.getSheetByName(name));
  }
}

/**
 * Crops the sheet such that it only contains the given range.
 * @param {SpreadsheetApp.Range} range The range to crop to.
 */
function cropToRange(range) {
  var sheet = range.getSheet();
  var firstRow = range.getRow();
  var lastRow = firstRow + range.getNumRows() - 1;
  var firstColumn = range.getColumn();
  var lastColumn = firstColumn + range.getNumColumns() - 1;
  var maxRows = sheet.getMaxRows();
  var maxColumns = sheet.getMaxColumns();

  if (lastRow < maxRows) {
    sheet.deleteRows(lastRow + 1, maxRows - lastRow);
  }
  if (firstRow > 1) {
    sheet.deleteRows(1, firstRow - 1);
  }
  if (lastColumn < maxColumns) {
    sheet.deleteColumns(lastColumn + 1, maxColumns - lastColumn);
  }
  if (firstColumn > 1) {
    sheet.deleteColumns(1, firstColumn - 1);
  }
}

// NOT USE
/**
 * Sets array formulas to the specified sheet header range.
 *
 * @param {Object} sheet - The sheet object to set the array formulas on.
 * @param {string} range - The range of the sheet header.
 * @param {Array} formulas - The array of formulas to be set.
 * @return {void}
 */
function setArrayFormulasToSheetHeader(sheet, range, formulas) {
  sheet.getRange(range).setFormulas([formulas]);
}

// NOT USE
/**
 * Преобразовать все формулы в значения на активном листе
 */
function formulasToValuesActiveSheet() {
  const sheet = SpreadsheetApp.getActiveSheet();
  const range = sheet.getDataRange();
  range.copyValuesToRange(
    sheet,
    1,
    range.getLastColumn(),
    1,
    range.getLastRow()
  );
}

/**
 * Returns the column names of a Google Sheets table based on the length of the passed array.
 *
 * @param {number} length - The length of the array.
 * @return {string} - The column names corresponding to the given array length.
 */
function getColumnNamesByArrayLength(length) {
  var result = "";
  var quotient = Math.floor((length - 1) / 26);
  var remainder = (length - 1) % 26;
  var startCharCode = "A".charCodeAt(0);
  var firstLetter = String.fromCharCode(startCharCode + quotient - 1);
  var secondLetter = String.fromCharCode(startCharCode + remainder);
  if (quotient > 0) {
    result += firstLetter;
  }
  result += secondLetter;
  return `A:${result}`;
}

// NOT USE
/**
 * Преобразовать все формулы в значения на каждом листе книги
 */
function formulasToValuesInBook() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets();
  sheet.forEach(function (sheet) {
    const range = sheet.getDataRange();
    range.copyValuesToRange(
      sheet,
      1,
      range.getLastColumn(),
      1,
      range.getLastRow()
    );
  });
}

/**
 * Очистить, скрыть, показать или удалить листы из книги кроме указанных
 * @param {SpreadsheetApp.ActiveSpreadsheet} ss книга
 * @param {Array.<string>} sheetsExceptArray массив исключаемых листов
 * @param {string} type "clear", "hide", "show", "delete"
 */
function clearHideShowDeleteAllSheetsExcept(ss, sheetsExceptArray, type) {
  const sheets = ss.getSheets();
  for (const sheet of sheets) {
    console.log(sheet.getName());
    if (!sheetsExceptArray.includes(sheet.getName())) {
      if (type === "clear") sheet.clear();
      if (type === "hide") sheet.hideSheet();
      if (type === "show") sheet.showSheet();
      if (type === "delete") ss.deleteSheet(sheet);
    }
  }

  return sheets;
}

// NOT USE
/**
 * Clears the sheets with the specified names in the active spreadsheet.
 *
 * @param {Array<string>} sheetNames - An array of sheet names to clear.
 * @return {void} This function does not return a value.
 */
function clearSheetsByNames(sheetNames) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  sheetNames.forEach((sheetName) => {
    const sheet = ss.getSheetByName(sheetName);
    if (sheet) {
      sheet.clear();
    }
  });
}

// NOT USE
/**
 * Переименовать список листов
 * @param {SpreadsheetApp.ActiveSpreadsheet} ss книга
 * @param {object} object {"Старое название": "Новое название"}
 */
function renameSheets(ss, object) {
  const sheets = ss.getSheets();
  for (const element of sheets) {
    const name = element.getName();
    if (Object.keys(object).includes(name)) {
      console.log("Старое название:", name, "меняем на:", object[name]);
      element.setName(object[name]);
    }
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

/**
 * Проверяет и исправляет формулы в столбце
 * Преобразует текстовые формулы в рабочие формулы
 * @param {string} sheetName - имя листа (по умолчанию текущий)
 * @param {string} column - столбец для обработки (например, "A", "B", "C")
 * @param {number} startRow - начальная строка (по умолчанию 1)
 * @param {number} endRow - конечная строка (по умолчанию последняя заполненная)
 */
function fixFormulasInColumn(sheetName, column, startRow = 1, endRow = null) {
  const sheet = sheetName
    ? SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName)
    : SpreadsheetApp.getActiveSheet();

  if (!sheet) {
    console.error(`Лист "${sheetName}" не найден`);
    return;
  }

  // Определяем конечную строку если не указана
  if (!endRow) {
    endRow = sheet.getLastRow();
  }

  console.log(
    `Быстро исправляем формулы в столбце ${column} с ${startRow} по ${endRow} строку`
  );

  // Получаем все значения и формулы сразу
  const range = sheet.getRange(`${column}${startRow}:${column}${endRow}`);
  const values = range.getValues();
  const formulas = range.getFormulas();

  let fixedCount = 0;
  const formulasToSet = [];

  // Обрабатываем массив значений
  for (let i = 0; i < values.length; i++) {
    const cellValue = values[i][0];
    const cellFormula = formulas[i][0];
    const currentRow = startRow + i;

    // Проверяем, является ли значение строкой, начинающейся с =
    if (typeof cellValue === "string" && cellValue.startsWith("=")) {
      // Если формула пустая, но значение содержит формулу - добавляем в массив для установки
      if (!cellFormula && cellValue.startsWith("=")) {
        formulasToSet.push([cellValue]);
        fixedCount++;
      }
      // Если формула отличается от значения - обновляем формулу
      else if (cellFormula !== cellValue) {
        formulasToSet.push([cellValue]);
        fixedCount++;
      } else {
        // Формула уже правильная
        formulasToSet.push([cellFormula]);
      }
    } else {
      // Не формула - оставляем как есть
      formulasToSet.push([cellValue]);
    }
  }

  // Устанавливаем все формулы одним вызовом
  if (fixedCount > 0) {
    range.setFormulas(formulasToSet);
    console.log(`Быстро исправлено ${fixedCount} формул в столбце ${column}`);
  } else {
    console.log(`Формулы в столбце ${column} уже корректны`);
  }

  return fixedCount;
}

/**
 * Удаляет пробелы слева и справа trim
 * @param {SpreadsheetApp.Sheet} sheet ссылка на лист
 */
function trimWhitespace(sheet) {
  sheet.getDataRange().trimWhitespace();
}

/**
 * Удаляет пустые столбцы на листе
 * @param {SpreadsheetApp.Sheet} sh ссылка на лист
 */
function removeEmptyColumns(sh) {
  const maxColumns = sh.getMaxColumns();
  const lastColumn = sh.getLastColumn();
  if (maxColumns - lastColumn != 0) {
    sh.deleteColumns(lastColumn + 1, maxColumns - lastColumn);
  }
}

/**
 * Удаляет пустые строки на листе
 * @param {SpreadsheetApp.Sheet} sh ссылка на лист
 * @param {number} shlr с какой строки нужно удлаять
 */
function removeEmptyRows(sh, wr = 0) {
  const maxRows = sh.getMaxRows();
  let lastRow;
  if (wr === 0) lastRow = sh.getLastRow();
  else lastRow = wr;
  if (maxRows - lastRow != 0) {
    sh.deleteRows(lastRow + 1, maxRows - lastRow);
  }
}

/**
 * Протянуть формулу по столбцу
 * @param {string} sheetName название листа
 * @param {string} formulaStarCell ячейка с формулой, пример: "С2"
 * @param {string} [columnEndRow] столбец для поиска последней строки, пример: "B"
 */
function stretchFormula(sheetName, formulaStarCell, columnEndRow = null) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  let lr;
  if (columnEndRow) {
    const lastRow = (sh, col) => {
      // до последней заполненной ячейки по конкретному столбцу
      const values = sh.getRange(col + ":" + col).getValues();
      return values.length - values.reverse().findIndex((row) => row[0] !== "");
    };
    lr = lastRow(sh, columnEndRow);
  } else lr = sh.getLastRow(); // до последней заполненной ячейки, по умолчанию

  sh.getRange(formulaStarCell)
    .activate()
    .autoFill(
      sh.getRange(
        `${formulaStarCell}:${formulaStarCell.replace(/\d/g, "")}` + lr
      ),
      SpreadsheetApp.AutoFillSeries.DEFAULT_SERIES
    );
}

/**
 * Ищет последнюю заполненную строку в выбранном столбце
 * @param {SpreadsheetApp.Sheet} sh ссылка на лист
 * @param {string} col столбец для поиска, пример: "A"
 * @param {string} lr по строку
 * @param {string} fr с строки
 * @return {number} номер последней заполненной строки
 */
function lastRowSetRowsRange(sh, col, lr, fr = 1) {
  const values = sh.getRange(`${col + fr}:${col + lr}`).getValues();
  let lastRow;
  for (let i = values.length - 1; i >= 0; i--) {
    if (values[i][0]) {
      lastRow = i + fr;
      break;
    }
  }
  if (lastRow) return lastRow;
  else return fr - 1;
}

/**
 * Ищет последнюю заполненную строку в выбранном диапазоне
 * @param {SpreadsheetApp.Sheet} sh ссылка на лист
 * @param {string} col1 столбец для поиска, пример: "A"
 * @param {string} col2 столбец для поиска, пример: "B"
 * @return {number} номер последней заполненной строки
 */
function lastRow2Range(sh, col1, col2) {
  const values = sh.getRange(col1 + ":" + col2).getValues();
  let lastRow;
  for (let i = values.length - 1; i >= 0; i--) {
    console.log(values[i]);
    if (values[i][0] || values[i][1]) {
      lastRow = i + 1;
      break;
    }
  }
  return lastRow;
}

/**
 * Ищет последнюю заполненную строку в выбранном столбце
 * @param {SpreadsheetApp.Sheet} sh ссылка на лист
 * @param {string} col столбец для поиска, пример: "A"
 * @return {number} номер последней заполненной строки
 */
function lastRow(sh, col) {
  const values = sh.getRange(col + ":" + col).getValues();
  let lastRow;
  for (let i = values.length - 1; i >= 0; i--) {
    if (values[i][0]) {
      lastRow = i + 1;
      break;
    }
  }
  return lastRow;
}

/**
 * Ищет в активной (или заданной) электронной таблице Google предоставленный идентификатор листа и возвращает
 * Лист, если лист существует; в противном случае он вернет undefined, если не будет найден.
 * @param {number} gid — идентификатор листа Google.
 * @param {SpreadsheetApp.getActiveSpreadsheet} ss — [НЕОБЯЗАТЕЛЬНО] объект Google Spreadsheet (https://developers.google.com/apps-script/reference/spreadsheet/spreadsheet)
 * @return {SpreadsheetApp.Sheet} объект Google Sheet, если он найден; в противном случае не определено (https://developers.google.com/apps-script/reference/spreadsheet/sheet)
 */
function getSheetById(gid, ss) {
  var foundSheets = (ss ?? SpreadsheetApp.getActive())
    .getSheets()
    .filter((sheet) => sheet.getSheetId() === gid);
  return foundSheets.length ? foundSheets[0] : undefined;
}
