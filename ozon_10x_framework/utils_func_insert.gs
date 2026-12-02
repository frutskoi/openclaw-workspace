/**
 * Оптимизированная версия функций для работы с Google Sheets
 * Основные улучшения:
 * - Параллельное выполнение batchUpdate запросов
 * - Улучшенная обработка ошибок
 * - Более эффективное использование памяти
 */

/**
 * Оптимизированная функция добавления данных в лист
 * @param {Object} options - параметры функции
 * @param {number} options.fromRow - начальная строка
 * @param {number} options.lastRow - последняя строка
 * @param {Object} options.sheet - объект листа
 * @param {Array} options.result - данные для вставки
 * @param {boolean} options.api - использовать API
 * @param {boolean} options.raw - сырые данные
 * @param {boolean} options.setHead - установить заголовки
 * @param {string} options.script - скрипт
 * @param {number} options.start - начальная позиция
 * @param {boolean} options.debug - отладка
 * @returns {Promise|Object} результат выполнения
 */
function addDataToSheetOptimized(options) {
  const {
    fromRow,
    lastRow,
    sheet,
    result,
    api,
    raw,
    setHead = true,
    script,
    start,
    debug = context?.debug,
  } = options;

  // Валидация входных данных
  if (!result || !Array.isArray(result) || result.length === 0) {
    throw new Error("result должен быть непустым массивом");
  }

  if (!sheet) {
    throw new Error("sheet обязателен");
  }

  if (setHead && fromRow <= 1) {
    if (debug) console.log(`setSheetHead: true`);
    setSheetHead(sheet);
  }

  // Простой случай без API
  if (!api) {
    return sheet
      .getRange(lastRow + 1, 1, result.length, result[0].length)
      .setValues(result);
  }

  const chunkSize = getChunkSize(result);

  if (debug) {
    console.log(`Данные: ${result.length} строк, chunkSize: ${chunkSize}`);
  }

  const spreadsheetId = sheet.getParent().getId();
  // const sheetId = sheet.getSheetId();
  const sheetName = sheet.getName();
  const startRow = fromRow === -1 ? 1 : fromRow === 0 ? 2 : fromRow + 1;

  // Для больших объемов данных используем параллельную обработку
  if (result.length > chunkSize * 2) {
    return batchUpdateParallel({
      result,
      chunkSize,
      spreadsheetId,
      // sheetId,
      sheetName,
      startRow,
      lastRow,
      sheet,
      raw,
      // setHead,
      debug,
    });
  } else {
    const rangeA1Notation = getRangeA1NotationApiV4(sheet, result, startRow);
    return updateExtra({
      result,
      spreadsheetId,
      // sheetId,
      sheetName,
      startRow,
      lastRow,
      sheet,
      raw,
      // setHead,
      rangeA1Notation,
      script,
      start,
      debug,
    });
  }
}

/**
 * Параллельная обработка batchUpdate запросов
 * @param {Object} params - параметры
 * @returns {Promise} результат выполнения
 */
function batchUpdateParallel(params) {
  const {
    result,
    chunkSize,
    spreadsheetId,
    // sheetId,
    sheetName,
    startRow,
    lastRow,
    sheet,
    raw,
    // setHead,
    debug,
  } = params;

  // const spreadsheetId = sheet.getParent().getId();
  // // const sheetId = sheet.getSheetId();
  // const sheetName = sheet.getName();
  // const startRow = fromRow === -1 ? 1 : fromRow === 0 ? 2 : fromRow + 1;

  // if (setHead && fromRow <= 1) setSheetHead(sheet);

  // updateSheetRange(
  //   { spreadsheetId, sheetId, sheetName },
  //   {
  //     rowCount: sheet.getMaxRows() + result.length,
  //     columnCount: sheet.getMaxColumns(),
  //     frozenRowCount: 1,
  //   }
  // );

  safeBatchUpdate(sheet, result, startRow, lastRow, debug);

  // Создаем массив промисов для параллельного выполнения
  const promises = [];
  let currentRow = startRow;

  // Разбиваем данные на чанки и создаем промисы
  for (let i = 0; i < result.length; i += chunkSize) {
    const chunk = result.slice(i, i + chunkSize);
    const chunkLength = chunk.length;
    const endCol = chunk[0].length;
    const endRow = currentRow + chunkLength - 1;
    const range = `'${sheetName}'!${range2A1(1, currentRow, endCol, endRow)}`;

    if (debug) {
      console.log(
        `Создание запроса для диапазона: ${range}, строк: ${chunkLength}`
      );
    }

    // Создаем промис для каждого чанка
    const promise = new Promise((resolve, reject) => {
      try {
        const response = Sheets.Spreadsheets.Values.batchUpdate(
          {
            valueInputOption: raw ? "RAW" : "USER_ENTERED",
            data: [
              {
                range: range,
                values: chunk,
                majorDimension: "ROWS",
              },
            ],
          },
          spreadsheetId
        );
        resolve({
          range: range,
          rows: chunk.length,
          response: response,
        });
      } catch (error) {
        reject({
          range: range,
          error: error,
          rows: chunk.length,
        });
      }
    });

    promises.push(promise);
    currentRow += chunk.length;
  }

  // Выполняем все запросы параллельно
  return Promise.allSettled(promises)
    .then((results) => {
      const successful = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.filter((r) => r.status === "rejected").length;

      if (debug) {
        console.log(
          `Запросы завершены: успешно ${successful}, с ошибками ${failed}`
        );
      }

      // Если есть ошибки, логируем их
      if (failed > 0) {
        const errors = results
          .filter((r) => r.status === "rejected")
          .map((r) => r.reason);

        console.error("Ошибки при выполнении batchUpdate:", errors);

        // Можно выбрать стратегию: выбросить ошибку или продолжить
        if (failed > successful) {
          throw new Error(
            `Критическое количество ошибок: ${failed} из ${results.length}`
          );
        }
      }

      return {
        totalChunks: results.length,
        successful: successful,
        failed: failed,
        totalRows: result.length,
      };
    })
    .catch((error) => {
      console.error("Критическая ошибка в batchUpdateParallel:", error);
      throw error;
    });
}

function safeBatchUpdate(sheet, result, startRow, lastRow, debug = false) {
  const maxRows = sheet.getMaxRows();
  const endRow = startRow + result.length - 1;

  const rowsToInsert = Math.max(0, endRow - maxRows);

  if (debug)
    console.log({
      startRow,
      lastRow,
      maxRows,
      endRow,
      rowsToInsert,
    });

  // Если данных больше чем строк на листе - добавляем строки
  if (endRow > maxRows) {
    const rowsToInsert = endRow - maxRows;
    if (debug) console.log(`Добавление строк: ${rowsToInsert}`);
    sheet.insertRowsAfter(maxRows, rowsToInsert);
  }
  // else {
  //   if (debug)
  //     console.log(
  //       `Удаление строк: ${endRow} - ${maxRows} = ${maxRows - endRow}`
  //     );
  //   sheet.deleteRows(endRow, maxRows - endRow);
  // }

  // if (rowsToInsert > 0) {
  //   if (debug) console.log(`Добавление строк: ${rowsToInsert}`);
  //   sheet.insertRowsAfter(maxRows, rowsToInsert);
  // }

  // Теперь безопасно делаем batchUpdate
  return true;
}

function updateExtra(options) {
  const {
    result,
    spreadsheetId,
    sheetName,
    startRow,
    sheet,
    raw,
    rangeA1Notation,
    script,
    start,
    debug,
  } = options;

  try {
    const sheet_ = new Sheet(spreadsheetId, sheetName, rangeA1Notation);
    const logSheet = JSON.stringify(sheet_, null, 5);

    const maxRows = sheet.getMaxRows();
    const endRow = startRow + result.length - 1;
    const rowsToInsert = Math.max(0, endRow - maxRows);

    if (debug) {
      console.log(`Добавление строк: ${rowsToInsert}`);
    }

    const dataOptions = {
      sheet: sheet_,
      data: result,
      valueInputOption: raw ? "RAW" : "USER_ENTERED",
    };

    if (rowsToInsert === 0) {
      if (debug) console.log(`1 ${script} updateData:\n${logSheet}`);
      updateData(dataOptions);
    } else if (rowsToInsert > 0) {
      if (debug) console.log(`2 ${script} updateData:\n${logSheet}`);
      sheet.insertRowsAfter(maxRows, 1);
      updateData(dataOptions);
    } else {
      if (debug) console.log(`3 ${script} appendData:\n${logSheet}`);
      sheet.insertRowsAfter(maxRows, 1);
      appendData(dataOptions);
    }
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

/**
 * Альтернативная версия с ограничением параллельных запросов
 * @param {Object} params - параметры
 * @param {number} maxConcurrent - максимальное количество параллельных запросов
 * @returns {Promise} результат выполнения
 */
function batchUpdateParallelLimited(params, maxConcurrent = 5) {
  const { result, chunkSize, fromRow, lastRow, sheet, raw, setHead, debug } =
    params;

  const spreadsheetId = sheet.getParent().getId();
  const sheetName = sheet.getName();
  const startRow = fromRow === -1 ? 1 : fromRow === 0 ? 2 : fromRow + 1;

  if (setHead && fromRow <= 1) setSheetHead(sheet);

  // Создаем массив задач
  const tasks = [];
  let currentRow = startRow;

  for (let i = 0; i < result.length; i += chunkSize) {
    const chunk = result.slice(i, i + chunkSize);
    const range = `'${sheetName}'!A${currentRow}`;

    tasks.push({
      range: range,
      chunk: chunk,
      startIndex: i,
      endIndex: Math.min(i + chunkSize, result.length),
    });

    currentRow += chunk.length;
  }

  // Выполняем задачи с ограничением параллельности
  return executeTasksWithLimit(
    tasks,
    maxConcurrent,
    (task) => {
      return new Promise((resolve, reject) => {
        try {
          const response = Sheets.Spreadsheets.Values.batchUpdate(
            {
              valueInputOption: raw ? "RAW" : "USER_ENTERED",
              data: [
                {
                  range: task.range,
                  values: task.chunk,
                },
              ],
            },
            spreadsheetId
          );
          resolve({
            task: task,
            response: response,
          });
        } catch (error) {
          reject({
            task: task,
            error: error,
          });
        }
      });
    },
    debug
  );
}

/**
 * Выполнение задач с ограничением параллельности
 * @param {Array} tasks - массив задач
 * @param {number} limit - лимит параллельных задач
 * @param {Function} taskExecutor - функция выполнения задачи
 * @param {boolean} debug - отладка
 * @returns {Promise} результат выполнения
 */
function executeTasksWithLimit(tasks, limit, taskExecutor, debug = false) {
  return new Promise((resolve, reject) => {
    const results = [];
    const errors = [];
    let running = 0;
    let index = 0;

    function runNext() {
      if (index >= tasks.length && running === 0) {
        // Все задачи завершены
        resolve({
          results: results,
          errors: errors,
          total: tasks.length,
          successful: results.length,
          failed: errors.length,
        });
        return;
      }

      while (running < limit && index < tasks.length) {
        const task = tasks[index++];
        running++;

        if (debug) {
          console.log(`Запуск задачи ${index}/${tasks.length}: ${task.range}`);
        }

        taskExecutor(task)
          .then((result) => {
            results.push(result);
            if (debug) {
              console.log(`Задача завершена успешно: ${task.range}`);
            }
          })
          .catch((error) => {
            errors.push(error);
            if (debug) {
              console.error(`Ошибка в задаче ${task.range}:`, error);
            }
          })
          .finally(() => {
            running--;
            runNext();
          });
      }
    }

    runNext();
  });
}

/**
 * Получение размера чанка на основе размера данных
 * @param {Array} data - данные
 * @returns {number} размер чанка
 */
function getChunkSize(data) {
  if (!data || data.length === 0) return 1000;

  let round = (a, b) => a - (a % b);
  return 10000 + round((data[0].length * 10000) / 26, 1000);
}

/**
 * Валидация данных перед вставкой
 * @param {Array} data - данные для валидации
 * @returns {boolean} результат валидации
 */
function _validateData(data) {
  if (!Array.isArray(data)) {
    throw new Error("Данные должны быть массивом");
  }

  if (data.length === 0) {
    throw new Error("Данные не могут быть пустыми");
  }

  // Проверяем, что все строки имеют одинаковую длину
  const firstRowLength = data[0].length;
  for (let i = 1; i < data.length; i++) {
    if (data[i].length !== firstRowLength) {
      throw new Error(
        `Строка ${i} имеет неправильную длину: ${data[i].length}, ожидается: ${firstRowLength}`
      );
    }
  }

  return true;
}

// ####################################################################################################################################
// СТАРЫЕ ФУНКЦИИ
// ####################################################################################################################################

function addDataToSheet(options) {
  const {
    fromRow,
    lastRow,
    sheet,
    result,
    api,
    raw,
    setHead = true,
    script,
    start,
    debug = context?.debug,
  } = options;

  if (!api) {
    // const fromInsertRow = fromRow === -1 ? 1 : fromRow === 0 ? 2 : fromRow + 1;
    if (setHead && fromRow <= 1) setSheetHead(sheet);
    return sheet
      .getRange(lastRow + 1, 1, result.length, result[0].length)
      .setValues(result);
  }

  const chunkSize = getChunkSize(result);

  if (result.length > chunkSize * 2) {
    if (debug) console.log(`chunkSize: ${chunkSize}`);
    return batchUpdateExtra_({
      result,
      chunkSize,
      fromRow,
      lastRow,
      sheet,
      raw,
      setHead,
      debug,
    });
  } else
    return updateExtra_({
      fromRow,
      lastRow,
      result,
      sheet,
      raw,
      setHead,
      script,
      start,
      debug,
    });
}

function toValidData_(array) {
  return array.map((row) =>
    row.map((cell) =>
      cell?.getTime
        ? Utilities.formatDate(
            cell,
            Session.getScriptTimeZone(),
            "yyyy-MM-dd HH:mm:ss"
          )
        : cell
    )
  );
}

function batchUpdateExtra_({
  result,
  chunkSize,
  fromRow,
  lastRow,
  sheet,
  raw,
  setHead,
  debug,
}) {
  let { _fromRow, sheetName, spreadsheetId } = insertRowsForApi({
    sheet,
    fromRow,
    lastRow,
    result,
    insert: true,
    debug,
  });

  if (fromRow === 0 && setHead) setSheetHead(sheet);

  for (let i = 0; i < result.length; i += chunkSize) {
    let values = result.slice(i, i + chunkSize);
    if (debug) console.log(`'${sheetName}'!A${_fromRow}`);
    Sheets.Spreadsheets.Values.batchUpdate(
      {
        valueInputOption: raw ? "RAW" : "USER_ENTERED",
        data: [
          {
            range: `'${sheetName}'!A${_fromRow}`,
            values: values, // toValidData_(values),
          },
        ],
      },
      spreadsheetId
    );
    _fromRow += values.length;
    // console.log(i + startRow, _fromRow - startRow);
  }
}

function updateExtra_(options) {
  const {
    fromRow,
    lastRow,
    result,
    sheet,
    setHead,
    raw,
    script,
    start,
    debug,
  } = options;

  try {
    const {
      spreadsheetId,
      sheetName,
      rangeA1Notation,
      rangeLastRow,
      maxRows,
      insertRowsCount,
    } = insertRowsForApi({
      sheet,
      fromRow,
      lastRow,
      result,
      insert: false,
      debug,
    });

    const sheet_ = new Sheet(spreadsheetId, sheetName, rangeA1Notation);
    const logSheet = JSON.stringify(sheet_, null, 5);

    if (debug) {
      console.log(`Добавление строк: ${insertRowsCount}`);
    }

    const dataOptions = {
      sheet: sheet_,
      data: result,
      valueInputOption: raw ? "RAW" : undefined,
    };

    if (fromRow <= 1 && setHead) {
      setSheetHead(sheet);
      if (debug) console.log(`setSheetHead: true`);
    }

    if (insertRowsCount <= 0) {
      if (debug) console.log(`1 ${script} updateData:\n${logSheet}`);
      updateData(dataOptions);
    } else if (insertRowsCount > 0) {
      if (debug) console.log(`2 ${script} updateData:\n${logSheet}`);
      sheet.insertRowsAfter(maxRows, 1);
      updateData(dataOptions);
    } else {
      if (debug) console.log(`3 ${script} appendData:\n${logSheet}`);
      sheet.insertRowsAfter(maxRows, 1);
      appendData(dataOptions);
    }

    return rangeLastRow;
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

function insertRowsForApi({
  sheet,
  fromRow,
  lastRow,
  result,
  insert = false,
  debug,
}) {
  fromRow = fromRow === -1 ? 0 : fromRow === 0 ? 2 : fromRow + 1;
  const startRow = fromRow;

  const range = sheet.getRange(fromRow, 1, result.length, result[0].length);

  const spreadsheetId = sheet.getParent().getId();
  const sheetName = sheet.getName();
  const rangeA1Notation = range.getA1Notation();
  const rangeLastRow = range.getLastRow();
  const maxRows = sheet.getMaxRows();
  const len = rangeLastRow - maxRows;

  const insertRowsCount =
    (Math.max(len, result.length, lastRow - fromRow + 1) + maxRows - lastRow,
    len);

  if (insert) {
    if (debug) console.log(`Добавление строк: ${insertRowsCount}`);
    if (insertRowsCount > 0) sheet.insertRowsAfter(maxRows, insertRowsCount);
  }

  return {
    spreadsheetId,
    sheetName,
    rangeA1Notation,
    startRow,
    _fromRow: fromRow,
    fromRow,
    rangeLastRow,
    maxRows,
    len,
    insertRowsCount,
  };
}

// ###########################################################################################################
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ###########################################################################################################

function addDataToSheetAfterHeader_(
  numberRow,
  lastRow,
  result,
  sh,
  raw,
  script,
  start,
  debug = context?.debug
) {
  try {
    const row = numberRow === 0 ? 2 : numberRow + 1;
    const range = sh.getRange(row, 1, result.length, result[0].length);

    const rangeA1Notation = range.getA1Notation();
    const rangeLastRow = range.getLastRow();
    const maxRows = sh.getMaxRows();
    const len = rangeLastRow - maxRows;

    const insertRowsCount =
      Math.max(len, result.length, lastRow - row + 1) + maxRows - lastRow;

    const sheet = new Sheet(
      context?.spreadsheetId || sh.getParent().getId(),
      sh.getName(),
      rangeA1Notation
    );

    let logSheet;
    if (debug) {
      console.log(`Добавление строк: ${(insertRowsCount, len)}`);
      logSheet = JSON.stringify(sheet, null, 5);
    }

    const dataOptions = {
      sheet,
      data: result,
      valueInputOption: raw ? "RAW" : undefined,
    };

    if (numberRow === 0) {
      if (debug) console.log(`1 ${script} updateData:\n${logSheet}`);
      updateData(dataOptions);
      setSheetHead(sh);
    } else if ((insertRowsCount, len) <= 0) {
      if (debug) console.log(`2 ${script} updateData:\n${logSheet}`);
      updateData(dataOptions);
    } else if (
      numberRow > 0 &&
      numberRow === lastRow
    ) {
      if (debug) console.log(`3 ${script} appendData:\n${logSheet}`);
      sh.insertRowsAfter(maxRows, 1);
      appendData(dataOptions);
    } else {
      if (debug) console.log(`4 ${script} updateData:\n${logSheet}`);
      sh.insertRowsAfter(maxRows, len);
      updateData(dataOptions);
    }

    return rangeLastRow;
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

function addDataToSheetFirstRow_(dateFormat, data, sh, raw, script, startRow) {
  if (dateFormat === 0) {
    const lastRow = sh.getLastRow();
    sh.getRange(lastRow + 1, 1, data.length, data[0].length).setValues(data);
  } else {
    const spreadsheetId = sh.getParent().getId();
    const sheetName = sh.getName();
    const rangeA1Notation = getRangeA1NotationApiV4(sh, data, startRow);

    const rangeLastRow = rangeA1Notation
      .replace(/[a-zA-Z]+/g, "")
      .split(":")[1];
    const maxRows = sh.getMaxRows();
    const len = rangeLastRow - maxRows;

    console.log(`Добавление строк: ${len}`);
    if (len > 0) sh.insertRowsAfter(maxRows, len);

    const sheet = new Sheet(spreadsheetId, sheetName, rangeA1Notation);

    console.log(`${script} updateData:\n${JSON.stringify(sheet, null, 5)}`);
    updateData({
      sheet,
      data,
      valueInputOption: raw ? "RAW" : undefined,
    });
  }
}