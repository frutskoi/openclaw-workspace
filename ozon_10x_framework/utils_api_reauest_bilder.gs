/**
 * @fileoverview Google Sheets API Request Builder
 * @description Библиотека для создания запросов к Google Sheets API с использованием паттерна Builder
 * @author Wildberries API Integration
 * @version 1.0.0
 * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest Google Sheets API Documentation}
 * https://developers.google.com/resources/api-libraries/documentation/sheets/v4/java/latest/com/google/api/services/sheets/v4/package-tree.html
 * https://developers.google.com/resources/api-libraries/documentation/sheets/v4/java/latest/allclasses-noframe.html
 * /


/**
 * Основной класс для построения запросов к Google Sheets API
 * Использует паттерн Builder для создания сложных запросов
 *
 * @example
 * const request = new SheetsApiRequestBuilder()
 *   .setSpreadsheetId('1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms')
 *   .setRange('A1:C3')
 *   .setValueInputOption(ValueInputOption.RAW)
 *   .setValues([['Name', 'Age', 'City'], ['John', 25, 'New York']])
 *   .requestUpdate();
 *
 * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/update}
 */
class SheetsApiRequestBuilder {
  constructor() {
    this.reset();
  }

  // Статические свойства для Google Apps Script
  static get requestCounts() {
    if (!this._requestCounts) {
      this._requestCounts = {
        read: { count: 0, resetTime: Date.now() + 60000 },
        write: { count: 0, resetTime: Date.now() + 60000 },
      };
    }
    return this._requestCounts;
  }

  static get LIMITS() {
    return {
      READ_PER_MINUTE: 300,
      WRITE_PER_MINUTE: 300,
      USER_READ_PER_MINUTE: 60,
      USER_WRITE_PER_MINUTE: 60,
      MAX_REQUEST_TIME: 180000, // 180 секунд в миллисекундах
    };
  }

  /**
   * Проверяет и обновляет счетчики запросов
   * @param {string} requestType - Тип запроса ('read' или 'write')
   * @returns {boolean} true если можно выполнить запрос, false если нужно подождать
   */
  static _checkRequestLimits(requestType) {
    const now = Date.now();
    const counters = SheetsApiRequestBuilder.requestCounts[requestType];

    // Сбрасываем счетчик если прошла минута
    if (now >= counters.resetTime) {
      counters.count = 0;
      counters.resetTime = now + 60000;
    }

    const limit =
      requestType === "read"
        ? this.LIMITS.READ_PER_MINUTE
        : this.LIMITS.WRITE_PER_MINUTE;

    return counters.count < limit;
  }

  /**
   * Увеличивает счетчик запросов
   * @param {string} requestType - Тип запроса ('read' или 'write')
   */
  static _incrementRequestCount(requestType) {
    const counters = SheetsApiRequestBuilder.requestCounts[requestType];
    counters.count++;
  }

  /**
   * Выполняет задержку с экспоненциальным backoff
   * @param {number} attempt - Номер попытки (начинается с 1)
   * @param {number} maxAttempts - Максимальное количество попыток
   */
  static _exponentialBackoff(attempt, maxAttempts = 5) {
    if (attempt > maxAttempts) {
      throw new Error(
        `Превышено максимальное количество попыток (${maxAttempts})`
      );
    }

    const baseDelay = Math.min(Math.pow(2, attempt) * 1000, 32000); // Максимум 32 секунды
    const randomDelay = Math.random() * 1000; // До 1 секунды случайной задержки
    const totalDelay = baseDelay + randomDelay;

    console.log(
      `⏳ Задержка ${Math.round(totalDelay)}мс перед попыткой ${attempt + 1}`
    );

    Utilities.sleep(totalDelay);
  }

  /**
   * Извлекает HTTP код ответа из сообщения об ошибке
   * @param {string} errorMessage - Сообщение об ошибке
   * @returns {number|null} HTTP код ответа или null если не найден
   */
  static _extractHttpCode(errorMessage) {
    if (!errorMessage) return null;

    // Ищем паттерны типа "Код ответа: 502" или "502" или "Error 502"
    const codePatterns = [
      /Код ответа:\s*(\d{3})/i,
      /(\d{3})\s*\(Server Error\)/i,
      /Error\s+(\d{3})/i,
      /\b(\d{3})\b/,
    ];

    for (const pattern of codePatterns) {
      const match = errorMessage.match(pattern);
      if (match) {
        const code = parseInt(match[1], 10);
        if (code >= 100 && code <= 599) {
          return code;
        }
      }
    }

    return null;
  }

  /**
   * Выполняет запрос с учетом лимитов и повторными попытками
   * @param {Function} requestFunction - Функция для выполнения запроса
   * @param {string} requestType - Тип запроса ('read' или 'write')
   * @param {number} maxAttempts - Максимальное количество попыток
   * @returns {*} Результат выполнения запроса
   */
  static _executeWithLimits(requestFunction, requestType, maxAttempts = 5) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        // Проверяем лимиты
        if (!this._checkRequestLimits(requestType)) {
          const waitTime =
            this.requestCounts[requestType].resetTime - Date.now();
          console.log(
            `⏳ Превышен лимит ${requestType} запросов. Ожидание ${Math.round(
              waitTime / 1000
            )}с`
          );
          Utilities.sleep(waitTime);
        }

        // Выполняем запрос
        const result = requestFunction();

        // Увеличиваем счетчик только при успешном запросе
        this._incrementRequestCount(requestType);

        return result;
      } catch (error) {
        const errorMessage = error.message || "";
        const errorCode = this._extractHttpCode(errorMessage);

        console.error(
          `❌ Попытка ${attempt} не удалась: Код ответа: ${
            errorCode || "N/A"
          }. Сообщение: ${errorMessage.substring(0, 200)}`
        );

        // Проверяем, является ли это серверной ошибкой (500, 502, 503, 504) - повторяем запрос
        if (errorCode && [500, 502, 503, 504].includes(errorCode)) {
          if (attempt < maxAttempts) {
            console.log(
              `🔄 Серверная ошибка ${errorCode}. Повторная попытка ${
                attempt + 1
              }/${maxAttempts}...`
            );
            this._exponentialBackoff(attempt, maxAttempts);
            continue;
          }
        }

        // Проверяем, является ли это ошибкой лимита
        if (
          errorCode === 429 ||
          errorMessage.includes("429") ||
          errorMessage.includes("Too many requests")
        ) {
          if (attempt < maxAttempts) {
            this._exponentialBackoff(attempt, maxAttempts);
            continue;
          }
        }

        // Если это не ошибка сервера/лимита или превышены попытки, пробрасываем ошибку
        throw error;
      }
    }
  }

  /**
   * Получает статистику использования API
   * @returns {Object} Статистика запросов
   */
  static getRequestStats() {
    const now = Date.now();
    const readCounters = this.requestCounts.read;
    const writeCounters = this.requestCounts.write;

    return {
      read: {
        current: readCounters.count,
        limit: this.LIMITS.READ_PER_MINUTE,
        remaining: this.LIMITS.READ_PER_MINUTE - readCounters.count,
        resetIn: Math.max(0, Math.round((readCounters.resetTime - now) / 1000)),
      },
      write: {
        current: writeCounters.count,
        limit: this.LIMITS.WRITE_PER_MINUTE,
        remaining: this.LIMITS.WRITE_PER_MINUTE - writeCounters.count,
        resetIn: Math.max(
          0,
          Math.round((writeCounters.resetTime - now) / 1000)
        ),
      },
    };
  }

  /**
   * Сбрасывает счетчики запросов
   */
  static resetRequestCounts() {
    const now = Date.now();
    this.requestCounts.read = { count: 0, resetTime: now + 60000 };
    this.requestCounts.write = { count: 0, resetTime: now + 60000 };
    console.log("🔄 Счетчики запросов сброшены");
  }

  /**
   * Сбрасывает все параметры билдера
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  reset() {
    this.debug = context?.debug;
    this._spreadsheetId = null;
    this._requestType = null;
    this._sheetName = null;
    this._metadata = null;
    this._sheetNames = new Set();
    this._cacheKey = null;
    this._range = null;
    this._headers = [];
    // update, append, clear, get, batchUpdate, batchGet, batchClear
    this._valueInputOption = ValueInputOption.RAW;
    this._valueRenderOption = ValueRenderOption.FORMATTED_VALUE;
    this._dateTimeRenderOption = DateTimeRenderOption.SERIAL_NUMBER;
    this._includeValuesInResponse = false;
    this._responseValueRenderOption = ValueRenderOption.FORMATTED_VALUE;
    this._responseDateTimeRenderOption = DateTimeRenderOption.SERIAL_NUMBER;
    this._insertDataOption = InsertDataOption.OVERWRITE;
    this._majorDimension = Dimension.ROWS;
    // batchUpdate, batchGet, batchClear
    this._ranges = [];
    this._includeSpreadsheetInResponse = false;
    this._responseRanges = [];
    this._responseIncludeGridData = false;
    this._responseExcludeTablesInBandedRanges = false;
    // request
    this._addSheetOptions = null;
    this._dataFilters = [];
    this._requests = [];
    this._columnFormats = [];
    this._insertRowsRequest = null;
    this._addRowsRequest = null;
    this._addRowsAtEndRequest = null;
    this._addSheetRequest = null;
    this._deleteSheetRequest = null;
    this._copyToRequest = null;
    this._updateRequest = null;
    this._updateWithFormatRequest = null;
    this._appendWithFormatRequest = null;
    this._deleteEmptyRowsAndColumnsRequest = null;
    this._deleteEmptyRowsRequest = null;
    this._deleteEmptyColumnsRequest = null;
    this._formatRequest = null;
    this._clearRequest = null;
    this._findReplaceRequest = null;
    this._valuesBatchGetRequest = null;
    this._valuesBatchClearRequest = null;
    this._valuesBatchUpdateRequest = null;
    this._setFilterRequest = null;
    // response append, update
    this._values = null;
    this._valueRanges = null;
    this._valueClearedRanges = null;

    return this;
  }

  // ==================== УСТАНОВКА ПАРАМЕТРОВ ====================

  /**
   * Устанавливает ID таблицы
   * @param {string} spreadsheetId - ID Google Sheets таблицы
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets#Spreadsheet}
   */
  setSpreadsheetId(spreadsheetId) {
    if (!spreadsheetId || typeof spreadsheetId !== "string") {
      throw new Error("SpreadsheetId должен быть непустой строкой");
    }
    this._spreadsheetId = spreadsheetId;
    this._cacheKey = `metadata_${spreadsheetId}`;
    return this;
  }

  /**
   * Устанавливает название листа
   * @param {string} sheetName - Название листа
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  setSheetName(sheetName) {
    if (!sheetName || typeof sheetName !== "string") {
      throw new Error("SheetName должен быть непустой строкой");
    }
    this._sheetName = sheetName;
    return this;
  }

  /**
   * Сбрасывает название листа
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  resetSheetName() {
    this._sheetName = null;
    return this;
  }

  /**
   * Устанавливает диапазон ячеек
   * @param {string} range - Диапазон в формате A1 notation (например, 'A1:C3', 'Sheet1!A1:C3')
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/get#range}
   */
  setRange(range) {
    if (!range || typeof range !== "string") {
      throw new Error("Range должен быть непустой строкой");
    }
    this._range = this._normalizeRange(range);
    return this;
  }

  /**
   * Добавляет диапазон для batch операций
   * @param {string} range - Диапазон в формате A1 notation
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  addRange(range) {
    if (!range || typeof range !== "string") {
      throw new Error("Range должен быть непустой строкой");
    }
    this._ranges.push(this._normalizeRange(range));
    return this;
  }

  /**
   * Устанавливает множественные диапазоны
   * @param {string[]} ranges - Массив диапазонов
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  setRanges(ranges) {
    if (!Array.isArray(ranges)) {
      throw new Error("Ranges должен быть массивом");
    }
    this._ranges = ranges.map((range) => this._normalizeRange(range));
    return this;
  }

  /**
   * Устанавливает значения для записи
   * @param {Array<Array<any>>} values - Двумерный массив значений
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/update#ValueRange}
   */
  setValues(values) {
    if (!Array.isArray(values)) {
      throw new Error("Values должен быть массивом");
    }
    this._values = values;
    return this;
  }

  /**
   * Устанавливает заголовки для записи
   * @param {Array<string>} headers - Массив заголовков
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  setHeaders(headers) {
    if (!Array.isArray(headers)) {
      throw new Error("Headers должен быть массивом");
    }
    this._headers = headers;
    return this;
  }

  /**
   * Устанавливает параметры ответа для batchUpdate запросов
   * @param {boolean} includeSpreadsheetInResponse - Включать ли таблицу в ответ
   * @param {Array<string>} responseRanges - Диапазоны для включения в ответ
   * @param {boolean} responseIncludeGridData - Включать ли данные сетки в ответ
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  setSpreadsheetsBatchUpdateResponseOptions(
    includeSpreadsheetInResponse = false,
    responseRanges = [],
    responseIncludeGridData = false
  ) {
    this._includeSpreadsheetInResponse = includeSpreadsheetInResponse;
    this._responseRanges = Array.isArray(responseRanges) ? responseRanges : [];
    this._responseIncludeGridData = responseIncludeGridData;
    return this;
  }

  /**
   * Включает таблицу в ответ batchUpdate запросов
   * @param {boolean} include - Включать ли таблицу в ответ (по умолчанию true)
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  setIncludeSpreadsheetInResponse(include = true) {
    this._includeSpreadsheetInResponse = include;
    return this;
  }

  /**
   * Устанавливает диапазоны для включения в ответ
   * @param {Array<string>} ranges - Массив диапазонов для включения в ответ
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  setResponseRanges(ranges) {
    this._responseRanges = Array.isArray(ranges) ? ranges : [];
    return this;
  }

  /**
   * Включает данные сетки в ответ
   * @param {boolean} include - Включать ли данные сетки в ответ (по умолчанию true)
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  setResponseIncludeGridData(include = true) {
    this._responseIncludeGridData = include;
    return this;
  }

  // ==================== УСТАНОВКА ОПЦИЙ ====================

  /**
   * Устанавливает опцию ввода значений
   * @param {'RAW'|'USER_ENTERED'} valueInputOption - Как интерпретировать введенные данные
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/ValueInputOption}
   */
  setValueInputOption(valueInputOption) {
    const validOptions = ["RAW", "USER_ENTERED"];
    if (!validOptions.includes(valueInputOption)) {
      throw new Error(
        `ValueInputOption должен быть одним из: ${validOptions.join(", ")}`
      );
    }
    this._valueInputOption = valueInputOption;
    return this;
  }

  /**
   * Устанавливает опцию рендеринга значений
   * @param {'FORMATTED_VALUE'|'UNFORMATTED_VALUE'|'FORMULA'} valueRenderOption - Как форматировать значения
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/ValueRenderOption}
   */
  setValueRenderOption(valueRenderOption) {
    const validOptions = ["FORMATTED_VALUE", "UNFORMATTED_VALUE", "FORMULA"];
    if (!validOptions.includes(valueRenderOption)) {
      throw new Error(
        `ValueRenderOption должен быть одним из: ${validOptions.join(", ")}`
      );
    }
    this._valueRenderOption = valueRenderOption;
    return this;
  }

  /**
   * Устанавливает опцию рендеринга дат и времени
   * @param {'SERIAL_NUMBER'|'FORMATTED_STRING'} dateTimeRenderOption - Как форматировать даты
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/DateTimeRenderOption}
   */
  setDateTimeRenderOption(dateTimeRenderOption) {
    const validOptions = ["SERIAL_NUMBER", "FORMATTED_STRING"];
    if (!validOptions.includes(dateTimeRenderOption)) {
      throw new Error(
        `DateTimeRenderOption должен быть одним из: ${validOptions.join(", ")}`
      );
    }
    this._dateTimeRenderOption = dateTimeRenderOption;
    return this;
  }

  /**
   * Устанавливает опцию вставки данных
   * @param {'OVERWRITE'|'INSERT_ROWS'} insertDataOption - Как вставлять данные
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/append#InsertDataOption}
   */
  setInsertDataOption(insertDataOption) {
    const validOptions = ["OVERWRITE", "INSERT_ROWS"];
    if (!validOptions.includes(insertDataOption)) {
      throw new Error(
        `InsertDataOption должен быть одним из: ${validOptions.join(", ")}`
      );
    }
    this._insertDataOption = insertDataOption;
    return this;
  }

  /**
   * Устанавливает основное измерение
   * @param {'ROWS'|'COLUMNS'} majorDimension - Основное измерение для данных
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/Dimension}
   */
  setMajorDimension(majorDimension) {
    const validOptions = ["ROWS", "COLUMNS"];
    if (!validOptions.includes(majorDimension)) {
      throw new Error(
        `MajorDimension должен быть одним из: ${validOptions.join(", ")}`
      );
    }
    this._majorDimension = majorDimension;
    return this;
  }

  /**
   * Устанавливает формат столбцов для batchUpdate запроса
   * @param {Array|Object} columnFormats - Массив объектов с настройками столбцов или объект {range: format}
   * @param {string} sheetName - Название листа (опционально)
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   *
   * @example
   * // Массив объектов
   * .setColumnsFormat([
   *   { range: "A1:A100", format: "dd.mm.yyyy", type: "DATE_TIME" },
   *   { range: "B1:B100", format: "dd.mm.yyyy hh:mm", type: "DATE_TIME" }
   * ])
   */
  setColumnsFormat(columnFormats, sheetName = null) {
    // Поддерживаемые типы форматирования
    const validTypes = [
      "TEXT", // Форматирование текста, например 1000.12
      "NUMBER", // Форматирование чисел, например, 1,000.12
      "PERCENT", // Процентное форматирование, например 10.12%
      "CURRENCY", // Форматирование валюты, например $1,000.12
      "DATE", // Форматирование даты, например 9/26/2008
      "TIME", // Форматирование времени, например 3:59:00 PM
      "DATE_TIME", // Форматирование даты и времени, например 9/26/08 15:59:00
      "SCIENTIFIC", // Научное форматирование чисел, например 1.01E+03
    ];

    const processFormats = (formats) => {
      return formats.map((config) => {
        const { range, format, type = "DATE_TIME" } = config;

        // Проверяем валидность типа
        if (!validTypes.includes(type)) {
          throw new Error(
            `Неверный тип форматирования "${type}". Поддерживаемые типы: ${validTypes.join(
              ", "
            )}`
          );
        }

        return { range, format, type };
      });
    };

    this._columnFormats = Array.isArray(columnFormats)
      ? processFormats(columnFormats)
      : processFormats(
          Object.entries(columnFormats).map(([range, format]) => ({
            range,
            format,
            type: "DATE_TIME",
          }))
        );

    this._sheetName = sheetName;
    return this;
  }

  /**
   * Создает запрос для добавления нового листа
   * @param {Object} options - Параметры для создания листа
   * @param {string} options.title - Название листа
   * @param {number} options.index - Индекс листа (по умолчанию 0)
   * @param {number} options.rowCount - Количество строк (по умолчанию 1000)
   * @param {number} options.columnCount - Количество столбцов (по умолчанию 26)
   * @param {number} options.frozenRowCount - Количество замороженных строк (по умолчанию 1)
   * @param {number} options.frozenColumnCount - Количество замороженных столбцов (по умолчанию 0)
   * @param {boolean} options.hideGridlines - Скрыть сетку (по умолчанию false)
   * @param {Object} options.tabColor - Цвет вкладки {red, green, blue, alpha}
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  setAddSheetOptions(options) {
    const {
      title,
      index = 0,
      rowCount = 1000,
      columnCount = 26,
      frozenRowCount = 0,
      frozenColumnCount = 0,
      hideGridlines = false,
      rowGroupControlAfter = false,
      columnGroupControlAfter = false,
      tabColor = null,
    } = options;

    if (!title) {
      throw new Error("Название листа (title) обязательно для создания листа");
    }

    this._addSheetOptions = {
      title,
      index,
      rowCount,
      columnCount,
      frozenRowCount,
      frozenColumnCount,
      hideGridlines,
      rowGroupControlAfter,
      columnGroupControlAfter,
      tabColor,
    };

    return this;
  }

  // ==================== СОЗДАНИЕ ЗАПРОСОВ ====================

  /**
   * Создает запрос для добавления листа
   * @returns {Object} Объект запроса для batchUpdate с добавлением листа
   * @throws {Error} Если не указаны обязательные параметры
   */
  requestAddSheet() {
    this._validateRequired(["_spreadsheetId"]);
    this._requestType = "addSheet";

    if (!this._addSheetOptions) {
      throw new Error(
        "Необходимо указать параметры листа через setAddSheetOptions()"
      );
    }

    const {
      title,
      index,
      rowCount,
      columnCount,
      frozenRowCount,
      frozenColumnCount,
      hideGridlines,
      rowGroupControlAfter,
      columnGroupControlAfter,
      tabColor,
    } = this._addSheetOptions;

    const addSheetRequest = {
      addSheet: {
        properties: {
          title,
          index,
          gridProperties: {
            rowCount,
            columnCount,
            frozenRowCount,
            frozenColumnCount,
            hideGridlines,
            rowGroupControlAfter,
            columnGroupControlAfter,
          },
        },
      },
    };

    // Добавляем цвет вкладки если указан
    if (tabColor) {
      let rgbColor;

      // Если tabColor - это строка (hex), конвертируем в RGB
      if (typeof tabColor === "string") {
        rgbColor = this._hexToRgb(tabColor);
      } else {
        // Если tabColor - это объект, используем как есть
        rgbColor = {
          red: tabColor.red || 0,
          green: tabColor.green || 0,
          blue: tabColor.blue || 0,
        };
      }

      addSheetRequest.addSheet.properties.tabColorStyle = {
        rgbColor: rgbColor,
      };
    }

    this._addSheetRequest = {
      requests: [addSheetRequest],
      includeSpreadsheetInResponse: this._includeSpreadsheetInResponse,
      responseRanges: this._responseRanges,
      responseIncludeGridData: this._responseIncludeGridData,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      resource: this._addSheetRequest,
    };
  }

  /**
   * Создает запрос для удаления листа
   * @param {number} sheetId - ID листа для удаления (опционально, если не указан, используется текущий лист)
   * @returns {Object} Объект запроса для batchUpdate с удалением листа
   * @throws {Error} Если не указаны обязательные параметры
   */
  requestDeleteSheet(sheetId = null) {
    this._validateRequired(["_spreadsheetId"]);
    this._requestType = "deleteSheet";

    const targetSheetId =
      sheetId || (this._sheetName ? this.getSheetId(this._sheetName) : null);

    if (targetSheetId === null) {
      throw new Error(
        "Необходимо указать sheetId или установить sheetName через setSheetName()"
      );
    }

    const deleteSheetRequest = {
      deleteSheet: {
        sheetId: targetSheetId,
      },
    };

    this._deleteSheetOptions = {
      requests: [deleteSheetRequest],
      includeSpreadsheetInResponse: this._includeSpreadsheetInResponse,
      responseRanges: this._responseRanges,
      responseIncludeGridData: this._responseIncludeGridData,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      resource: this._deleteSheetRequest,
    };
  }

  /**
   * Создает запрос на вставку строк после указанной позиции
   * @param {number} afterRowIndex - Индекс строки, после которой вставлять (0-based, включающий)
   * @param {number} numRows - Количество строк для вставки
   * @param {number|null} sheetId - ID листа (если null, используется _sheetName)
   * @returns {Object} Объект запроса для Sheets.Spreadsheets.batchUpdate
   */
  insertRowsAfterRequest(afterRowIndex, numRows, sheetId = null) {
    this._validateRequired(["_spreadsheetId"]);
    this._requestType = "insertRows";

    if (typeof afterRowIndex !== "number" || afterRowIndex < 0) {
      throw new Error("afterRowIndex должен быть неотрицательным числом");
    }

    if (typeof numRows !== "number" || numRows <= 0) {
      throw new Error("numRows должен быть положительным числом");
    }

    const targetSheetId =
      sheetId || (this._sheetName ? this.getSheetId(this._sheetName) : null);

    if (targetSheetId === null) {
      throw new Error(
        "Необходимо указать sheetId или установить sheetName через setSheetName()"
      );
    }

    // Получаем текущие размеры листа для проверки
    const dimensions = this.getSheetDimensions(this._sheetName);
    const currentRowCount = dimensions.rowCount;

    // Для inheritFromBefore: false, startIndex должен быть меньше размера сетки
    // Поэтому ограничиваем afterRowIndex + 1 максимальным значением currentRowCount - 1
    const startIndex = Math.min(afterRowIndex + 1, currentRowCount - 1);

    console.log("Вставка строк:");
    console.log("- afterRowIndex:", afterRowIndex);
    console.log("- numRows:", numRows);
    console.log("- currentRowCount:", currentRowCount);
    console.log("- startIndex:", startIndex);
    console.log("- endIndex:", startIndex + numRows);

    const insertRowsOptions = {
      insertDimension: {
        range: {
          sheetId: targetSheetId,
          dimension: "ROWS",
          startIndex: startIndex, // Вставляем после указанной строки или в конец
          endIndex: startIndex + numRows, // Конечный индекс (эксклюзивный)
        },
        inheritFromBefore: false, // Наследовать форматирование от строки выше
      },
    };

    this._insertRowsRequest = {
      requests: [insertRowsOptions],
      includeSpreadsheetInResponse: this._includeSpreadsheetInResponse,
      responseRanges: this._responseRanges,
      responseIncludeGridData: this._responseIncludeGridData,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      resource: this._insertRowsRequest,
    };
  }

  /**
   * Создает запрос на добавление строк в конец таблицы
   * @param {number} numRows - Количество строк для добавления
   * @param {number|null} sheetId - ID листа (если null, используется _sheetName)
   * @returns {Object} Объект запроса для Sheets.Spreadsheets.batchUpdate
   */
  requestAddRows(numRows, sheetId = null) {
    this._validateRequired(["_spreadsheetId"]);
    this._requestType = "addRows";

    if (typeof numRows !== "number" || numRows <= 0) {
      throw new Error("numRows должен быть положительным числом");
    }

    const targetSheetId =
      sheetId || (this._sheetName ? this.getSheetId(this._sheetName) : null);

    if (targetSheetId === null) {
      throw new Error(
        "Необходимо указать sheetId или установить sheetName через setSheetName()"
      );
    }

    // Получаем текущие размеры листа
    const dimensions = this.getSheetDimensions(this._sheetName);
    const currentRowCount = dimensions.rowCount;

    // Для inheritFromBefore: false, startIndex должен быть меньше размера сетки
    // Поэтому используем currentRowCount - 1 (последняя существующая строка)
    const startIndex = Math.max(0, currentRowCount - 1);

    const addRowsOptions = {
      insertDimension: {
        range: {
          sheetId: targetSheetId,
          dimension: "ROWS",
          startIndex: startIndex, // Вставляем после последней строки
          endIndex: startIndex + numRows, // Конечный индекс (эксклюзивный)
        },
        inheritFromBefore: false, // Наследовать форматирование от строки выше
      },
    };

    this._addRowsRequest = {
      requests: [addRowsOptions],
      includeSpreadsheetInResponse: this._includeSpreadsheetInResponse,
      responseRanges: this._responseRanges,
      responseIncludeGridData: this._responseIncludeGridData,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      resource: this._addRowsRequest,
    };
  }

  /**
   * Создает запрос на добавление строк в конец таблицы с наследованием форматирования
   * @param {number} numRows - Количество строк для добавления
   * @param {number|null} sheetId - ID листа (если null, используется _sheetName)
   * @returns {Object} Объект запроса для Sheets.Spreadsheets.batchUpdate
   */
  requestAddRowsAtEnd(numRows, sheetId = null) {
    this._validateRequired(["_spreadsheetId"]);
    this._requestType = "addRowsAtEnd";

    if (typeof numRows !== "number" || numRows <= 0) {
      throw new Error("numRows должен быть положительным числом");
    }

    const targetSheetId =
      sheetId || (this._sheetName ? this.getSheetId(this._sheetName) : null);

    if (targetSheetId === null) {
      throw new Error(
        "Необходимо указать sheetId или установить sheetName через setSheetName()"
      );
    }

    // Получаем текущие размеры листа
    const dimensions = this.getSheetDimensions(this._sheetName);
    const currentRowCount = dimensions.rowCount;

    const addRowsOptions = {
      insertDimension: {
        range: {
          sheetId: targetSheetId,
          dimension: "ROWS",
          startIndex: currentRowCount, // Вставляем в конец таблицы
          endIndex: currentRowCount + numRows, // Конечный индекс (эксклюзивный)
        },
        inheritFromBefore: true, // Наследовать форматирование от строки выше
      },
    };

    this._addRowsAtEndRequest = {
      requests: [addRowsOptions],
      includeSpreadsheetInResponse: this._includeSpreadsheetInResponse,
      responseRanges: this._responseRanges,
      responseIncludeGridData: this._responseIncludeGridData,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      resource: this._addRowsAtEndRequest,
    };
  }

  /**
   * Создает запрос на обновление данных с форматированием
   * @param {Array<Array<any>>} values - Двумерный массив значений
   * @param {string} range - Диапазон для обновления (A1 notation)
   * @param {Object} formatOptions - Опции форматирования
   * @param {Object} formatOptions.columns - Форматирование по столбцам {0: {numberFormat: "dd.mm.yyyy", numberFormatType: "DATE"}, 2: {numberFormat: "#,##0.00"}}
   * @param {Object} formatOptions.global - Глобальное форматирование для всех ячеек
   * @param {string} sheetName - Название листа (опционально)
   * @returns {Object} Объект запроса для Sheets.Spreadsheets.batchUpdate
   */
  requestUpdateWithFormat(values, range, formatOptions = {}, sheetName = null) {
    this._validateRequired(["_spreadsheetId"]);
    this._requestType = "updateWithFormat";

    if (!Array.isArray(values) || values.length === 0) {
      throw new Error("Values должен быть непустым массивом");
    }

    if (!range || typeof range !== "string") {
      throw new Error("Range должен быть непустой строкой");
    }

    const targetSheetName = sheetName || this._sheetName;
    if (!targetSheetName) {
      throw new Error("Необходимо указать sheetName");
    }

    const targetSheetId = this.getSheetId(targetSheetName);
    const normalizedRange = this._normalizeRange(range);
    const parsedRange = this._parseRange(normalizedRange);

    // Создаем массив строк для обновления
    const rows = values.map((row, rowIndex) => {
      const cells = row.map((value, colIndex) => {
        const cell = {};

        // Определяем тип значения и создаем userEnteredValue
        if (value === null || value === undefined || value === "") {
          cell.userEnteredValue = { stringValue: "" };
        } else if (typeof value === "number") {
          cell.userEnteredValue = { numberValue: value };
        } else if (value instanceof Date) {
          // Для дат используем serial number через Moment.js
          const serialDate = DateUtils.momentDateToFloatDate(value);
          cell.userEnteredValue = { numberValue: serialDate };
        } else if (typeof value === "boolean") {
          // Для булевых значений с кастомным форматированием используем stringValue
          const columnFormat = formatOptions.columns?.[colIndex];
          if (columnFormat && columnFormat.numberFormat) {
            cell.userEnteredValue = { stringValue: value ? "Да" : "Нет" };
          } else {
            cell.userEnteredValue = { boolValue: value };
          }
        } else {
          // Проверяем, является ли строка датой для форматирования
          const columnFormat = formatOptions.columns?.[colIndex];
          if (
            columnFormat &&
            (columnFormat.numberFormatType === "DATE" ||
              columnFormat.numberFormatType === "DATE_TIME") &&
            typeof value === "string"
          ) {
            // Пытаемся распарсить дату из строки с помощью Moment.js
            try {
              const dateValue = DateUtils.parseMomentDate(value, null);
              const serialDate = DateUtils.momentDateToFloatDate(dateValue);
              cell.userEnteredValue = { numberValue: serialDate };
            } catch (error) {
              cell.userEnteredValue = { stringValue: value.toString() };
            }
          } else {
            cell.userEnteredValue = { stringValue: value.toString() };
          }
        }

        // Применяем форматирование по столбцам
        const columnFormat = formatOptions.columns?.[colIndex];
        const globalFormat = formatOptions.global;

        if (columnFormat || globalFormat) {
          cell.userEnteredFormat = {};

          // Форматирование из настроек столбца
          if (columnFormat) {
            if (columnFormat.numberFormat || columnFormat.numberFormatType) {
              cell.userEnteredFormat.numberFormat = {
                type: columnFormat.numberFormatType || "TEXT",
                pattern: columnFormat.numberFormat || "",
              };
            }
            if (columnFormat.textFormat) {
              cell.userEnteredFormat.textFormat = columnFormat.textFormat;
            }
            if (columnFormat.backgroundColor) {
              cell.userEnteredFormat.backgroundColor =
                columnFormat.backgroundColor;
            }
            if (columnFormat.borders) {
              cell.userEnteredFormat.borders = columnFormat.borders;
            }
          }

          // Глобальное форматирование (перезаписывает форматирование столбца)
          if (globalFormat) {
            if (globalFormat.numberFormat || globalFormat.numberFormatType) {
              cell.userEnteredFormat.numberFormat = {
                type: globalFormat.numberFormatType || "TEXT",
                pattern: globalFormat.numberFormat || "",
              };
            }
            if (globalFormat.textFormat) {
              cell.userEnteredFormat.textFormat = globalFormat.textFormat;
            }
            if (globalFormat.backgroundColor) {
              cell.userEnteredFormat.backgroundColor =
                globalFormat.backgroundColor;
            }
            if (globalFormat.borders) {
              cell.userEnteredFormat.borders = globalFormat.borders;
            }
          }
        }

        return cell;
      });

      return { values: cells };
    });

    const updateCellsRequest = {
      updateCells: {
        range: {
          sheetId: targetSheetId,
          startRowIndex: parsedRange.startRowIndex,
          endRowIndex: parsedRange.startRowIndex + values.length,
          startColumnIndex: parsedRange.startColumnIndex,
          endColumnIndex:
            parsedRange.startColumnIndex + (values[0]?.length || 0),
        },
        rows: rows,
        fields: "userEnteredValue,userEnteredFormat",
      },
    };

    this._updateWithFormatRequest = {
      requests: [updateCellsRequest],
      includeSpreadsheetInResponse: this._includeSpreadsheetInResponse,
      responseRanges: this._responseRanges,
      responseIncludeGridData: this._responseIncludeGridData,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      resource: this._updateWithFormatRequest,
    };
  }

  /**
   * Создает запрос на добавление данных с форматированием
   * @param {Array<Array<any>>} values - Двумерный массив значений
   * @param {string} range - Диапазон для добавления (A1 notation)
   * @param {Object} formatOptions - Опции форматирования
   * @param {Object} formatOptions.columns - Форматирование по столбцам {0: {numberFormat: "dd.mm.yyyy", numberFormatType: "DATE"}, 2: {numberFormat: "#,##0.00"}}
   * @param {Object} formatOptions.global - Глобальное форматирование для всех ячеек
   * @param {string} sheetName - Название листа (опционально)
   * @returns {Object} Объект запроса для Sheets.Spreadsheets.batchUpdate
   */
  requestAppendWithFormat(values, range, formatOptions = {}, sheetName = null) {
    this._validateRequired(["_spreadsheetId"]);
    this._requestType = "appendWithFormat";

    if (!Array.isArray(values) || values.length === 0) {
      throw new Error("Values должен быть непустым массивом");
    }

    if (!range || typeof range !== "string") {
      throw new Error("Range должен быть непустой строкой");
    }

    const targetSheetName = sheetName || this._sheetName;
    if (!targetSheetName) {
      throw new Error("Необходимо указать sheetName");
    }

    const targetSheetId = this.getSheetId(targetSheetName);
    const normalizedRange = this._normalizeRange(range);
    const parsedRange = this._parseRange(normalizedRange);

    // Получаем текущие размеры листа для определения позиции вставки
    const dimensions = this.getSheetDimensions(targetSheetName);
    const insertRowIndex = dimensions.rowCount; // Вставляем в конец

    // Создаем массив строк для добавления
    const rows = values.map((row, rowIndex) => {
      const cells = row.map((value, colIndex) => {
        const cell = {};

        // Определяем тип значения и создаем userEnteredValue
        if (value === null || value === undefined || value === "") {
          cell.userEnteredValue = { stringValue: "" };
        } else if (typeof value === "number") {
          cell.userEnteredValue = { numberValue: value };
        } else if (value instanceof Date) {
          // Для дат используем serial number через Moment.js
          const serialDate = DateUtils.momentDateToFloatDate(value);
          cell.userEnteredValue = { numberValue: serialDate };
        } else if (typeof value === "boolean") {
          // Для булевых значений с кастомным форматированием используем stringValue
          const columnFormat = formatOptions.columns?.[colIndex];
          if (columnFormat && columnFormat.numberFormat) {
            cell.userEnteredValue = { stringValue: value ? "Да" : "Нет" };
          } else {
            cell.userEnteredValue = { boolValue: value };
          }
        } else {
          // Проверяем, является ли строка датой для форматирования
          const columnFormat = formatOptions.columns?.[colIndex];
          if (
            columnFormat &&
            (columnFormat.numberFormatType === "DATE" ||
              columnFormat.numberFormatType === "DATE_TIME") &&
            typeof value === "string"
          ) {
            // Пытаемся распарсить дату из строки с помощью Moment.js
            try {
              const dateValue = DateUtils.parseMomentDate(value, null);
              const serialDate = DateUtils.momentDateToFloatDate(dateValue);
              cell.userEnteredValue = { numberValue: serialDate };
            } catch (error) {
              cell.userEnteredValue = { stringValue: value.toString() };
            }
          } else {
            cell.userEnteredValue = { stringValue: value.toString() };
          }
        }

        // Применяем форматирование по столбцам
        const columnFormat = formatOptions.columns?.[colIndex];
        const globalFormat = formatOptions.global;

        if (columnFormat || globalFormat) {
          cell.userEnteredFormat = {};

          // Форматирование из настроек столбца
          if (columnFormat) {
            if (columnFormat.numberFormat || columnFormat.numberFormatType) {
              cell.userEnteredFormat.numberFormat = {
                type: columnFormat.numberFormatType || "TEXT",
                pattern: columnFormat.numberFormat || "",
              };
            }
            if (columnFormat.textFormat) {
              cell.userEnteredFormat.textFormat = columnFormat.textFormat;
            }
            if (columnFormat.backgroundColor) {
              cell.userEnteredFormat.backgroundColor =
                columnFormat.backgroundColor;
            }
            if (columnFormat.borders) {
              cell.userEnteredFormat.borders = columnFormat.borders;
            }
          }

          // Глобальное форматирование (перезаписывает форматирование столбца)
          if (globalFormat) {
            if (globalFormat.numberFormat || globalFormat.numberFormatType) {
              cell.userEnteredFormat.numberFormat = {
                type: globalFormat.numberFormatType || "TEXT",
                pattern: globalFormat.numberFormat || "",
              };
            }
            if (globalFormat.textFormat) {
              cell.userEnteredFormat.textFormat = globalFormat.textFormat;
            }
            if (globalFormat.backgroundColor) {
              cell.userEnteredFormat.backgroundColor =
                globalFormat.backgroundColor;
            }
            if (globalFormat.borders) {
              cell.userEnteredFormat.borders = globalFormat.borders;
            }
          }
        }

        return cell;
      });

      return { values: cells };
    });

    const appendCellsRequest = {
      appendCells: {
        sheetId: targetSheetId,
        rows: rows,
        fields: "userEnteredValue,userEnteredFormat",
      },
    };

    this._appendWithFormatRequest = {
      requests: [appendCellsRequest],
      includeSpreadsheetInResponse: this._includeSpreadsheetInResponse,
      responseRanges: this._responseRanges,
      responseIncludeGridData: this._responseIncludeGridData,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      resource: this._appendWithFormatRequest,
    };
  }

  /**
   * Создает запрос на удаление всех пустых строк и столбцов
   * @param {string} [sheetName] - Название листа (опционально)
   * @returns {Object} Объект запроса для Sheets.Spreadsheets.batchUpdate
   */
  requestDeleteEmptyRowsAndColumns(sheetName = null) {
    this._validateRequired(["_spreadsheetId"]);
    this._requestType = "deleteEmptyRowsAndColumns";

    const targetSheetName = sheetName || this._sheetName;
    if (!targetSheetName) {
      throw new Error("Необходимо указать sheetName");
    }

    const targetSheetId = this.getSheetId(targetSheetName);

    // Получаем границы данных
    const dataBounds = this.getDataBounds(null, null, targetSheetName);
    const dimensions = this.getSheetDimensions(targetSheetName);

    if (!dataBounds.hasData) {
      if (this.debug) console.warn("Лист пустой, нечего удалять");
      return {
        spreadsheetId: this._spreadsheetId,
        resource: null,
      };
    }

    const requests = [];

    // Удаляем пустые строки ПОСЛЕ данных (снизу)
    if (dataBounds.lastRow < dimensions.rowCount) {
      requests.push({
        deleteDimension: {
          range: {
            sheetId: targetSheetId,
            dimension: "ROWS",
            startIndex: dataBounds.lastRow, // Начинаем с конца данных
            endIndex: dimensions.rowCount, // До конца листа
          },
        },
      });
    }

    // Удаляем пустые столбцы ПОСЛЕ данных (справа)
    if (dataBounds.lastColumn < dimensions.columnCount) {
      requests.push({
        deleteDimension: {
          range: {
            sheetId: targetSheetId,
            dimension: "COLUMNS",
            startIndex: dataBounds.lastColumn, // Начинаем с конца данных
            endIndex: dimensions.columnCount, // До конца листа
          },
        },
      });
    }

    // Если нет запросов, возвращаем ошибку
    if (requests.length === 0) {
      // throw new Error("Нет пустых строк или столбцов для удаления");
      if (this.debug)
        console.warn("Нет пустых строк или столбцов для удаления");
      return {
        spreadsheetId: this._spreadsheetId,
        resource: null,
      };
    }

    this._deleteEmptyRowsAndColumnsRequest = {
      requests: requests,
      includeSpreadsheetInResponse: this._includeSpreadsheetInResponse,
      responseRanges: this._responseRanges,
      responseIncludeGridData: this._responseIncludeGridData,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      resource: this._deleteEmptyRowsAndColumnsRequest,
    };
  }

  /**
   * Создает запрос на удаление пустых строк
   * @param {string} sheetName - Название листа (опционально)
   * @returns {Object} Объект запроса для Sheets.Spreadsheets.batchUpdate
   */
  requestDeleteEmptyRows(sheetName = null) {
    this._validateRequired(["_spreadsheetId"]);
    this._requestType = "deleteEmptyRows";

    const targetSheetName = sheetName || this._sheetName;
    if (!targetSheetName) {
      throw new Error("Необходимо указать sheetName");
    }

    const targetSheetId = this.getSheetId(targetSheetName);

    // Получаем границы данных
    const dataBounds = this.getDataBounds(null, null, targetSheetName);
    const dimensions = this.getSheetDimensions(targetSheetName);

    if (!dataBounds.hasData) {
      if (this.debug) console.warn("Лист пустой, нечего удалять");
      return;
    }

    const requests = [];

    // Удаляем пустые строки ПОСЛЕ данных (снизу)
    if (dataBounds.lastRow < dimensions.rowCount) {
      requests.push({
        deleteDimension: {
          range: {
            sheetId: targetSheetId,
            dimension: "ROWS",
            startIndex: dataBounds.lastRow, // Начинаем с конца данных
            endIndex: dimensions.rowCount, // До конца листа
          },
        },
      });
    }

    if (requests.length === 0) {
      // throw new Error("Нет пустых строк для удаления");
      if (this.debug) console.warn("Нет пустых строк для удаления");
      return {
        spreadsheetId: this._spreadsheetId,
        resource: null,
      };
    }

    this._deleteEmptyRowsRequest = {
      requests: requests,
      includeSpreadsheetInResponse: this._includeSpreadsheetInResponse,
      responseRanges: this._responseRanges,
      responseIncludeGridData: this._responseIncludeGridData,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      resource: this._deleteEmptyRowsRequest,
    };
  }

  /**
   * Создает запрос на удаление пустых столбцов
   * @param {string} sheetName - Название листа (опционально)
   * @returns {Object} Объект запроса для Sheets.Spreadsheets.batchUpdate
   */
  requestDeleteEmptyColumns(sheetName = null) {
    this._validateRequired(["_spreadsheetId"]);
    this._requestType = "deleteEmptyColumns";

    const targetSheetName = sheetName || this._sheetName;
    if (!targetSheetName) {
      throw new Error("Необходимо указать sheetName");
    }

    const targetSheetId = this.getSheetId(targetSheetName);

    // Получаем границы данных
    const dataBounds = this.getDataBounds(null, null, targetSheetName);
    const dimensions = this.getSheetDimensions(targetSheetName);

    if (!dataBounds.hasData) {
      if (this.debug) console.warn("Лист пустой, нечего удалять");
      return;
    }

    const requests = [];

    // Удаляем пустые столбцы ПОСЛЕ данных (справа)
    if (dataBounds.lastColumn < dimensions.columnCount) {
      requests.push({
        deleteDimension: {
          range: {
            sheetId: targetSheetId,
            dimension: "COLUMNS",
            startIndex: dataBounds.lastColumn, // Начинаем с конца данных
            endIndex: dimensions.columnCount, // До конца листа
          },
        },
      });
    }

    if (requests.length === 0) {
      // throw new Error("Нет пустых строк для удаления");
      if (this.debug) console.warn("Нет пустых столбцов для удаления");
      return {
        spreadsheetId: this._spreadsheetId,
        resource: null,
      };
    }

    this._deleteEmptyColumnsRequest = {
      requests: requests,
      includeSpreadsheetInResponse: this._includeSpreadsheetInResponse,
      responseRanges: this._responseRanges,
      responseIncludeGridData: this._responseIncludeGridData,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      resource: this._deleteEmptyColumnsRequest,
    };
  }

  /**
   * Создает запрос на установку фильтра на весь лист
   * @param {string} [sheetName] - Название листа (если не указано, используется текущий)
   * @param {Object} [options] - Опции фильтра
   * @param {number} [options.startRowIndex=0] - Начальная строка для фильтра (0-based)
   * @param {number} [options.endRowIndex] - Конечная строка для фильтра (0-based, по умолчанию - до конца данных)
   * @param {number} [options.startColumnIndex=0] - Начальный столбец для фильтра (0-based)
   * @param {number} [options.endColumnIndex] - Конечный столбец для фильтра (0-based, по умолчанию - до конца данных)
   * @returns {Object} Объект запроса для Sheets.Spreadsheets.batchUpdate
   */
  requestSetFilter(sheetName = null, options = {}) {
    this._validateRequired(["_spreadsheetId"]);
    this._requestType = "setFilter";

    const targetSheetName = sheetName || this._sheetName;
    if (!targetSheetName) {
      throw new Error("Необходимо указать sheetName");
    }

    const targetSheetId = this.getSheetId(targetSheetName);

    // Получаем границы данных для определения диапазона фильтра
    const dataBounds = this.getDataBounds(null, null, targetSheetName);

    // Определяем диапазон для фильтра
    const startRowIndex =
      options.startRowIndex !== undefined ? options.startRowIndex : 0;
    const endRowIndex =
      options.endRowIndex !== undefined
        ? options.endRowIndex
        : dataBounds.hasData
        ? dataBounds.lastRow
        : 1;
    const startColumnIndex =
      options.startColumnIndex !== undefined ? options.startColumnIndex : 0;
    const endColumnIndex =
      options.endColumnIndex !== undefined
        ? options.endColumnIndex
        : dataBounds.hasData
        ? dataBounds.lastColumn
        : 1;

    if (!dataBounds.hasData) {
      console.warn("Лист пустой, устанавливаем фильтр на первую строку");
    }

    const requests = [
      {
        setBasicFilter: {
          filter: {
            range: {
              sheetId: targetSheetId,
              startRowIndex: startRowIndex,
              endRowIndex: endRowIndex,
              startColumnIndex: startColumnIndex,
              endColumnIndex: endColumnIndex,
            },
          },
        },
      },
    ];

    this._setFilterRequest = {
      requests: requests,
      includeSpreadsheetInResponse: this._includeSpreadsheetInResponse,
      responseRanges: this._responseRanges,
      responseIncludeGridData: this._responseIncludeGridData,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      resource: this._setFilterRequest,
    };
  }

  /**
   * Создает запрос для поиска и замены текста
   * @param {Object} options - Опции поиска и замены
   * @param {string} options.find - Текст для поиска
   * @param {string} options.replacement - Текст для замены
   * @param {string} [options.sheetName] - Название листа (если не указано, используется текущий)
   * @param {string} [options.range] - Диапазон для поиска (A1 notation)
   * @param {boolean} [options.matchCase=false] - Учитывать регистр
   * @param {boolean} [options.matchEntireCell=false] - Совпадение всей ячейки
   * @param {boolean} [options.includeFormulas=false] - Включать формулы
   * @param {boolean} [options.searchByRegex=false] - Использовать регулярные выражения
   * @returns {Object} Запрос для batchUpdate
   */
  requestFindReplace(options) {
    this._validateRequired(["_spreadsheetId"]);

    if (!options || !options.find || !options.replacement) {
      throw new Error("Необходимо указать find и replacement");
    }

    const targetSheetName = options.sheetName || this._sheetName;
    if (!targetSheetName) {
      throw new Error("Необходимо указать sheetName");
    }

    const targetSheetId = this.getSheetId(targetSheetName);

    const findReplaceRequest = {
      findReplace: {
        find: options.find,
        replacement: options.replacement,
        sheetId: targetSheetId,
        matchCase: options.matchCase || false,
        matchEntireCell: options.matchEntireCell || false,
        includeFormulas: options.includeFormulas || false,
        searchByRegex: options.searchByRegex || false,
      },
    };

    // Если указан диапазон, добавляем его
    if (options.range) {
      const normalizedRange = this._normalizeRange(options.range);
      const parsedRange = this._parseRange(normalizedRange);

      findReplaceRequest.findReplace.range = {
        sheetId: targetSheetId,
        startRowIndex: parsedRange.startRowIndex,
        endRowIndex: parsedRange.endRowIndex,
        startColumnIndex: parsedRange.startColumnIndex,
        endColumnIndex: parsedRange.endColumnIndex,
      };
    }

    this._findReplaceRequest = {
      spreadsheetId: this._spreadsheetId,
      resource: {
        requests: [findReplaceRequest],
      },
    };

    return this._findReplaceRequest;
  }

  /**
   * Создает запрос для копирования листа
   * @param {string} destinationSpreadsheetId - ID книги в которую копируем лист
   * @returns {Object} Объект запроса для метода copyTo
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.sheets/copyTo}
   */
  requestCopyTo(destinationSpreadsheetId) {
    this._validateRequired(["_spreadsheetId"]);
    this._requestType = "copyTo";

    this._copyToRequest = {
      destinationSpreadsheetId: destinationSpreadsheetId,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      sheetId: this._sheetName ? this.getSheetId(this._sheetName) : 0,
      resource: this._copyToRequest,
    };
  }

  /**
   * Создает запрос для получения значений
   * @returns {Object} Объект запроса для метода get
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/get}
   */
  requestValuesGet() {
    this._validateRequired(["_spreadsheetId", "_range"]);
    this._requestType = "valuesGet";

    return {
      spreadsheetId: this._spreadsheetId,
      range: this._range,
      request: {
        valueRenderOption: this._valueRenderOption,
        dateTimeRenderOption: this._dateTimeRenderOption,
        majorDimension: this._majorDimension,
      },
    };
  }

  /**
   * Создает запрос для обновления значений
   * @returns {Object} Объект запроса для метода update
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/update}
   */
  requestValuesUpdate() {
    this._validateRequired(["_spreadsheetId", "_range", "_values"]);
    this._requestType = "valuesUpdate";

    return {
      spreadsheetId: this._spreadsheetId,
      range: this._range,
      request: {
        valueInputOption: this._valueInputOption,
        includeValuesInResponse: this._includeValuesInResponse,
        responseValueRenderOption: this._responseValueRenderOption,
        responseDateTimeRenderOption: this._responseDateTimeRenderOption,
      },
      resource: {
        values: this._values,
        majorDimension: this._majorDimension,
      },
    };
  }

  /**
   * Создает запрос для добавления значений
   * @returns {Object} Объект запроса для метода append
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/append}
   */
  requestValuesAppend() {
    this._validateRequired(["_spreadsheetId", "_range", "_values"]);
    this._requestType = "valuesAppend";

    return {
      spreadsheetId: this._spreadsheetId,
      range: this._range,
      request: {
        valueInputOption: this._valueInputOption,
        insertDataOption: this._insertDataOption,
        includeValuesInResponse: this._includeValuesInResponse,
        responseValueRenderOption: this._responseValueRenderOption,
        responseDateTimeRenderOption: this._responseDateTimeRenderOption,
      },
      resource: {
        values: this._values,
        majorDimension: this._majorDimension,
      },
    };
  }

  /**
   * Создает запрос для очистки значений
   * @returns {Object} Объект запроса для метода clear
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/clear}
   */
  requestValuesClear() {
    this._validateRequired(["_spreadsheetId", "_range"]);
    this._requestType = "valuesClear";

    return {
      request: {},
      spreadsheetId: this._spreadsheetId,
      range: this._range,
    };
  }

  /**
   * Создает запрос для batch получения значений
   * @returns {Object} Объект запроса для метода batchGet
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/batchGet}
   */
  requestValuesBatchGet() {
    this._validateRequired(["_spreadsheetId"]);
    if (this._ranges.length === 0 && this._range) {
      this._ranges = [this._range];
    }
    if (this._ranges.length === 0) {
      throw new Error("Необходимо указать хотя бы один диапазон");
    }
    this._requestType = "valuesBatchGet";

    this._valuesBatchGetRequest = [
      {
        ranges: this._ranges,
        majorDimension: this._majorDimension,
        valueRenderOption: this._valueRenderOption,
        dateTimeRenderOption: this._dateTimeRenderOption,
      },
    ];

    return {
      spreadsheetId: this._spreadsheetId,
      resource: this._valuesBatchGetRequest,
    };
  }

  /**
   * Создает запрос для batch обновления значений
   * @returns {Object} Объект запроса для метода batchUpdate
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/batchUpdate}
   */
  requestValuesBatchUpdate() {
    this._validateRequired(["_spreadsheetId"]);
    if (this._ranges.length === 0 && this._range) {
      this._ranges = [this._range];
    }
    if (this._ranges.length === 0 || !this._values) {
      throw new Error("Необходимо указать диапазоны и значения");
    }
    this._requestType = "valuesBatchUpdate";

    const data = this._ranges.map((range, index) => ({
      range: range,
      values: [this._values[index]],
      majorDimension: this._majorDimension,
    }));

    this._valuesBatchUpdateRequest = {
      data: data,
      valueInputOption: this._valueInputOption,
      includeValuesInResponse: this._includeValuesInResponse,
      responseValueRenderOption: this._responseValueRenderOption,
      responseDateTimeRenderOption: this._responseDateTimeRenderOption,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      request: this._valuesBatchUpdateRequest,
      resource: {
        data: data,
      },
    };
  }

  /**
   * Создает запрос для batch очистки значений
   * @returns {Object} Объект запроса для метода batchClear
   * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/batchClear}
   */
  requestValuesBatchClear() {
    this._validateRequired(["_spreadsheetId"]);
    if (this._ranges.length === 0 && this._range) {
      this._ranges = [this._range];
    }
    if (this._ranges.length === 0) {
      throw new Error("Необходимо указать хотя бы один диапазон");
    }
    this._requestType = "valuesBatchClear";

    this._valuesBatchClearRequest = {
      ranges: this._ranges,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      resource: this._valuesBatchClearRequest,
    };
  }

  /**
   * Создает запрос для форматирования столбцов
   * @returns {Object} Объект запроса для batchUpdate с форматированием
   * @throws {Error} Если не указаны обязательные параметры
   */
  requestFormat() {
    this._validateRequired(["_spreadsheetId"]);
    if (!this._columnFormats || this._columnFormats.length === 0) {
      throw new Error(
        "Необходимо указать форматы столбцов через setColumnsFormat()"
      );
    }
    this._requestType = "format";

    const requests = this._columnFormats.map((config) => {
      const { range, format, type } = config;
      const rangeInfo = this._parseRange(range);

      return {
        repeatCell: {
          range: {
            sheetId: this._sheetName ? this.getSheetId(this._sheetName) : 0,
            startRowIndex: rangeInfo.startRowIndex,
            endRowIndex: rangeInfo.endRowIndex,
            startColumnIndex: rangeInfo.startColumnIndex,
            endColumnIndex: rangeInfo.endColumnIndex,
          },
          cell: {
            userEnteredFormat: {
              numberFormat: {
                type: type,
                pattern: format,
              },
            },
          },
          fields: "userEnteredFormat.numberFormat",
        },
      };
    });

    this._formatRequest = {
      requests: requests,
      includeSpreadsheetInResponse: this._includeSpreadsheetInResponse,
      responseRanges: this._responseRanges,
      responseIncludeGridData: this._responseIncludeGridData,
    };

    return {
      spreadsheetId: this._spreadsheetId,
      resource: this._formatRequest,
    };
  }

  // ==================== ВЫПОЛНЕНИЕ ЗАПРОСОВ ====================

  // Sheets.Spreadsheets

  /**
   * Выполняет запрос на получение данных
   * @param {Array<string>} ranges - Диапазоны для получения данных
   * @param {string} [fields] - Поля для получения данных
   * @returns {Object} Результат выполнения запроса
   */
  executeGet(ranges, fields = null) {
    const requestOptions = {
      // "spreadsheetId,spreadsheetUrl,sheets(properties(title,sheetId,index,sheetType,gridProperties),data(rowData(values(userEnteredValue,effectiveValue,formattedValue,userEnteredFormat,effectiveFormat(numberFormat)))))",
      includeGridData: this._responseIncludeGridData,
      excludeTablesInBandedRanges: this._responseExcludeTablesInBandedRanges,
    };

    if (fields) requestOptions.fields = fields;

    if (ranges && !this._responseRanges.length)
      requestOptions.ranges = Array.isArray(ranges) ? ranges : [ranges];

    if (this._responseRanges && !requestOptions.ranges) {
      requestOptions.ranges = this._responseRanges;
    }

    return SheetsApiRequestBuilder._executeWithLimits(
      () => Sheets.Spreadsheets.get(this._spreadsheetId, requestOptions),

      "read"
    );
  }

  /**
   * Выполняет запрос на обновление данных
   * @param {Array<Object>} requests - Запросы на обновление данных
   * @param {string} [fields] - Поля для обновления данных
   * @returns {Object} Результат выполнения запроса
   */
  executeBatchUpdate(requests, fields) {
    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.batchUpdate(requests, this._spreadsheetId, {
          fields: fields || "*",
        }),
      "write"
    );
  }

  /**
   * Выполняет поиск и замену
   * @returns {Object} Результат выполнения
   */
  executeFindReplace() {
    if (!this._findReplaceRequest) {
      throw new Error("Сначала создайте запрос с помощью requestFindReplace()");
    }

    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.batchUpdate(
          this._spreadsheetId,
          this._findReplaceRequest.resource
        ),
      "write"
    );
  }

  /**
   * Создает TextFinder-подобный объект для удобного поиска и замены
   * @param {string} findText - Текст для поиска
   * @param {string} [sheetName] - Название листа
   * @returns {Object} TextFinder-подобный объект
   */
  createTextFinder(findText, sheetName = null) {
    const targetSheetName = sheetName || this._sheetName;
    if (!targetSheetName) {
      throw new Error("Необходимо указать sheetName");
    }

    const finder = {
      _findText: findText,
      _sheetName: targetSheetName,
      _range: null,
      _matchCase: false,
      _matchEntireCell: false,
      _includeFormulas: false,
      _searchByRegex: false,
      _replacement: null,

      /**
       * Устанавливает диапазон для поиска
       * @param {string} range - Диапазон (A1 notation)
       * @returns {Object} TextFinder объект
       */
      range: function (range) {
        this._range = range;
        return this;
      },

      /**
       * Устанавливает учет регистра
       * @param {boolean} matchCase - Учитывать регистр
       * @returns {Object} TextFinder объект
       */
      matchCase: function (matchCase = true) {
        this._matchCase = matchCase;
        return this;
      },

      /**
       * Устанавливает совпадение всей ячейки
       * @param {boolean} matchEntireCell - Совпадение всей ячейки
       * @returns {Object} TextFinder объект
       */
      matchEntireCell: function (matchEntireCell = true) {
        this._matchEntireCell = matchEntireCell;
        return this;
      },

      /**
       * Включает поиск в формулах
       * @param {boolean} includeFormulas - Включать формулы
       * @returns {Object} TextFinder объект
       */
      includeFormulas: function (includeFormulas = true) {
        this._includeFormulas = includeFormulas;
        return this;
      },

      /**
       * Использует регулярные выражения
       * @param {boolean} useRegex - Использовать regex
       * @returns {Object} TextFinder объект
       */
      useRegularExpression: function (useRegex = true) {
        this._searchByRegex = useRegex;
        return this;
      },

      /**
       * Заменяет найденный текст
       * @param {string} replacement - Текст замены
       * @returns {Object} Результат выполнения
       */
      replaceAllWith: function (replacement) {
        this._replacement = replacement;

        const options = {
          find: this._findText,
          replacement: replacement,
          sheetName: this._sheetName,
          matchCase: this._matchCase,
          matchEntireCell: this._matchEntireCell,
          includeFormulas: this._includeFormulas,
          searchByRegex: this._searchByRegex,
        };

        if (this._range) {
          options.range = this._range;
        }

        // Создаем новый билдер для выполнения
        const builder = new SheetsApiRequestBuilder()
          .setSpreadsheetId(
            this._spreadsheetId || SpreadsheetApp.getActiveSpreadsheet().getId()
          )
          .setSheetName(this._sheetName)
          .init();

        builder.requestFindReplace(options);
        return builder.executeFindReplace();
      },

      /**
       * Находит все совпадения (возвращает информацию о найденных ячейках)
       * @returns {Array} Массив найденных ячеек
       */
      findAll: function () {
        // Для findAll нужно использовать другой подход - получить данные и найти совпадения
        const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(
          this._sheetName
        );
        const range = this._range
          ? sheet.getRange(this._range)
          : sheet.getDataRange();
        const values = range.getValues();

        const matches = [];
        for (let row = 0; row < values.length; row++) {
          for (let col = 0; col < values[row].length; col++) {
            const cellValue = values[row][col];
            if (this._searchByRegex) {
              const regex = new RegExp(
                this._findText,
                this._matchCase ? "g" : "gi"
              );
              if (regex.test(cellValue)) {
                matches.push({
                  row: row + 1,
                  column: col + 1,
                  value: cellValue,
                  range: sheet.getRange(row + 1, col + 1).getA1Notation(),
                });
              }
            } else {
              const searchText = this._matchCase
                ? this._findText
                : this._findText.toLowerCase();
              const cellText = this._matchCase
                ? cellValue
                : cellValue.toString().toLowerCase();

              if (this._matchEntireCell) {
                if (cellText === searchText) {
                  matches.push({
                    row: row + 1,
                    column: col + 1,
                    value: cellValue,
                    range: sheet.getRange(row + 1, col + 1).getA1Notation(),
                  });
                }
              } else {
                if (cellText.includes(searchText)) {
                  matches.push({
                    row: row + 1,
                    column: col + 1,
                    value: cellValue,
                    range: sheet.getRange(row + 1, col + 1).getA1Notation(),
                  });
                }
              }
            }
          }
        }

        return matches;
      },
    };

    // Сохраняем ссылку на билдер
    finder._spreadsheetId = this._spreadsheetId;

    return finder;
  }

  /**
   * Выполняет запрос на вставку строк
   * @returns {Object} Результат выполнения запроса
   */
  executeInsertRows() {
    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.batchUpdate(
          this._insertRowsRequest,
          this._spreadsheetId
        ),
      "write"
    );
  }

  /**
   * Выполняет запрос на добавление строк
   * @returns {Object} Результат выполнения запроса
   */
  executeAddRows() {
    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.batchUpdate(
          this._addRowsRequest,
          this._spreadsheetId
        ),
      "write"
    );
  }

  /**
   * Выполняет запрос на добавление строк в конец таблицы
   * @returns {Object} Результат выполнения запроса
   */
  executeAddRowsAtEnd() {
    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.batchUpdate(
          this._addRowsAtEndRequest,
          this._spreadsheetId
        ),
      "write"
    );
  }

  /**
   * Выполняет запрос на обновление данных с форматированием
   * @returns {Object} Результат выполнения запроса
   */
  executeUpdateWithFormat() {
    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.batchUpdate(
          this._updateWithFormatRequest,
          this._spreadsheetId
        ),
      "write"
    );
  }

  /**
   * Выполняет запрос на добавление данных с форматированием
   * @returns {Object} Результат выполнения запроса
   */
  executeAppendWithFormat() {
    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.batchUpdate(
          this._appendWithFormatRequest,
          this._spreadsheetId
        ),
      "write"
    );
  }

  /**
   * Выполняет запрос на удаление пустых строк и столбцов
   * @returns {Object} Результат выполнения запроса
   */
  executeDeleteEmptyRowsAndColumns() {
    if (
      !this._deleteEmptyRowsAndColumnsRequest ||
      !this._deleteEmptyRowsAndColumnsRequest.requests ||
      this._deleteEmptyRowsAndColumnsRequest.requests.length === 0
    ) {
      console.warn(
        "Нет запросов для выполнения - пустые строки/столбцы не найдены"
      );
      return { updatedSpreadsheet: null };
    }

    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.batchUpdate(
          this._deleteEmptyRowsAndColumnsRequest,
          this._spreadsheetId
        ),
      "write"
    );
  }

  /**
   * Выполняет запрос на удаление пустых строк
   * @returns {Object} Результат выполнения запроса
   */
  executeDeleteEmptyRows() {
    if (
      !this._deleteEmptyRowsRequest ||
      !this._deleteEmptyRowsRequest.requests ||
      this._deleteEmptyRowsRequest.requests.length === 0
    ) {
      console.warn("Нет запросов для выполнения - пустые строки не найдены");
      return { updatedSpreadsheet: null };
    }

    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.batchUpdate(
          this._deleteEmptyRowsRequest,
          this._spreadsheetId
        ),
      "write"
    );
  }

  /**
   * Выполняет запрос на удаление пустых столбцов
   * @returns {Object} Результат выполнения запроса
   */
  executeDeleteEmptyColumns() {
    if (
      !this._deleteEmptyColumnsRequest ||
      !this._deleteEmptyColumnsRequest.requests ||
      this._deleteEmptyColumnsRequest.requests.length === 0
    ) {
      console.warn("Нет запросов для выполнения - пустые столбцы не найдены");
      return { updatedSpreadsheet: null };
    }

    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.batchUpdate(
          this._deleteEmptyColumnsRequest,
          this._spreadsheetId
        ),
      "write"
    );
  }

  /**
   * Выполняет запрос на установку фильтра
   * @returns {Object} Результат выполнения запроса
   */
  executeSetFilter() {
    if (
      !this._setFilterRequest ||
      !this._setFilterRequest.requests ||
      this._setFilterRequest.requests.length === 0
    ) {
      console.warn("Нет запросов для выполнения - фильтр не установлен");
      return { updatedSpreadsheet: null };
    }

    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.batchUpdate(
          this._setFilterRequest,
          this._spreadsheetId
        ),
      "write"
    );
  }

  /**
   * Выполняет запрос на добавление листа
   * @returns {Object} Результат выполнения запроса
   */
  executeAddSheet() {
    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.batchUpdate(
          this._addSheetRequest,
          this._spreadsheetId
        ),
      "write"
    );
  }

  // Sheets.Spreadsheets.Values

  /**
   * Выполняет запрос на получение данных
   * @returns {Object} Результат выполнения запроса
   */
  executeValuesBatchGet() {
    const result = SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.Values.batchGet(this._spreadsheetId, {
          ranges: this._ranges,
          majorDimension: this._majorDimension,
          valueRenderOption: this._valueRenderOption,
          dateTimeRenderOption: this._dateTimeRenderOption,
        }),
      "read"
    );
    this._valueRanges = result?.valueRanges || [];
    return this._valueRanges;
  }

  /**
   * Выполняет запрос на удаление данных
   * @returns {Object} Результат выполнения запроса
   */
  executeValuesBatchClear() {
    const result = SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.Values.batchClear(
          this._valuesBatchClearRequest,
          this._spreadsheetId
        ),
      "write"
    );
    this._valueClearedRanges = result?.clearedRanges || [];
    return this._valueClearedRanges;
  }

  /**
   * Выполняет запрос на обновление данных
   * @returns {Object} Результат выполнения запроса
   */
  executeValuesBatchUpdate() {
    const result = SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.Values.batchUpdate(
          this._valuesBatchUpdateRequest,
          this._spreadsheetId
        ),
      "write"
    );
    this._valueRanges = result?.valueRanges || [];
    return this._valueRanges;
  }

  /**
   * Выполняет запрос на обновление значений
   * @param {Object} request - Запрос на обновление значений
   * @returns {Object} Результат выполнения запроса
   */
  executeValuesBatchUpdateChunk(request) {
    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.Values.batchUpdate(request, this._spreadsheetId),
      "write"
    );
  }

  /**
   * Выполняет запрос на получение данных
   * @returns {Object} Результат выполнения запроса
   */
  executeValuesGet(range) {
    const result = SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.Values.get(
          this._spreadsheetId,
          range || this._range,
          {
            majorDimension: this._majorDimension,
            valueRenderOption: this._valueRenderOption,
            dateTimeRenderOption: this._dateTimeRenderOption,
          }
        ),
      "read"
    );

    this._values = result?.values || [];
    return this._values;
  }

  /**
   * Выполняет запрос на удаление данных
   * @returns {Object} Результат выполнения запроса
   */
  executeValuesClear(range = null, requestOptions = {}) {
    range = range || `${this._sheetName}!A:ZZZ`;
    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.Values.clear(
          requestOptions,
          this._spreadsheetId,
          range
        ),
      "write"
    );
  }

  /**
   * Выполняет запрос на обновление данных
   * @returns {Object} Результат выполнения запроса
   */
  executeValuesUpdate() {
    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.Values.update(
          {
            values: this._values,
            range: this._range,
            majorDimension: this._majorDimension,
          },
          this._spreadsheetId,
          this._range,
          {
            valueInputOption: this._valueInputOption,
            includeValuesInResponse: this._includeValuesInResponse,
            responseValueRenderOption: this._responseValueRenderOption,
            responseDateTimeRenderOption: this._responseDateTimeRenderOption,
          }
        ),
      "write"
    );
  }

  /**
   * Выполняет запрос на добавление данных
   * @returns {Object} Результат выполнения запроса
   */
  executeValuesAppend() {
    return SheetsApiRequestBuilder._executeWithLimits(
      () =>
        Sheets.Spreadsheets.Values.append(
          { values: this._values },
          this._spreadsheetId,
          this._range,
          {
            valueInputOption: this._valueInputOption,
            insertDataOption: this._insertDataOption,
            includeValuesInResponse: this._includeValuesInResponse,
            responseValueRenderOption: this._responseValueRenderOption,
            responseDateTimeRenderOption: this._responseDateTimeRenderOption,
          }
        ),
      "write"
    );
  }

  /**
   * Получает метаданные листов таблицы
   * @param {string} spreadsheetId - ID таблицы
   * @param {string} [sheetName] - Название листа для фильтрации (опционально)
   * @returns {Object} Метаданные листов
   */
  getMetadata(sheetName = null, fields = null) {
    try {
      fields =
        fields ||
        "spreadsheetId,spreadsheetUrl,sheets(properties(title,sheetId,index,sheetType,gridProperties))";
      const response = this.executeGet(sheetName, fields);
      const sheets = response.sheets || [];

      // Обновляем Set с именами листов (только если получаем все листы)
      if (!sheetName) {
        this._updateSheetNames({ sheets });
      }

      if (sheetName) {
        // Фильтруем по названию листа
        const filteredSheets = sheets.filter(
          (sheet) => sheet.properties.title === sheetName
        );
        return {
          sheets: filteredSheets,
          spreadsheetId: response.spreadsheetId,
          properties: response.properties,
          spreadsheetUrl: response.spreadsheetUrl,
        };
      }

      return {
        sheets: sheets,
        spreadsheetId: response.spreadsheetId,
        properties: response.properties,
        spreadsheetUrl: response.spreadsheetUrl,
      };
    } catch (error) {
      console.error("Ошибка при получении метаданных листов:", error.stack);
      throw error;
    }
  }

  // ==================== УТИЛИТЫ ====================
  // Примечание: Методы для работы с датами (Moment.js) вынесены в отдельный класс DateUtils

  /**
   * Обновляет Set с именами листов из метаданных
   * @param {Object} metadata - Метаданные листов
   * @private
   */
  _updateSheetNames(metadata) {
    this._sheetNames.clear();
    if (metadata && metadata.sheets) {
      metadata.sheets.forEach((sheet) => {
        this._sheetNames.add(sheet.properties.title);
      });
    }
  }

  /**
   * Проверяет, существует ли лист
   * @param {string} sheetName - Название листа
   * @returns {boolean} true, если лист существует
   */
  sheetExists(sheetName) {
    return this._sheetNames.has(sheetName);
  }

  /**
   * Получает ID листа по названию
   * @private
   * @param {string} [sheetName] - Название листа
   * @returns {number} ID листа
   */
  getSheetId(sheetName = null) {
    sheetName = sheetName || this._sheetName;

    if (!sheetName) {
      throw new Error("Название листа не указано");
    }

    // Быстрая проверка существования листа через Set
    if (!this.sheetExists(sheetName)) {
      // throw new Error(`Лист "${sheetName}" не найден`);
      console.warn(`Лист "${sheetName}" не найден`);
      return;
    }

    if (!this._metadata || !this._metadata.sheets) {
      console.warn(
        "Метаданные листов не загружены. Используйте getMetadata() для инициализации."
      );
      return;
    }

    const sheet = this._metadata.sheets.find(
      (s) => s.properties.title === sheetName
    );
    return sheet ? sheet.properties.sheetId : 0;
  }

  /**
   * Нормализует диапазон в стандартный формат
   * @private
   * @param {string} range - Исходный диапазон
   * @returns {string} Нормализованный диапазон
   */
  _normalizeRange(range) {
    // Убираем лишние пробелы
    range = range.trim();

    // Если диапазон не содержит имя листа, добавляем 'Sheet1'
    if (!range.includes("!")) {
      range = `${this._sheetName}!${range}`;
    }

    return range;
  }

  /**
   * Парсит диапазон и возвращает индексы строк и столбцов
   * @private
   * @param {string} range - Диапазон в формате "A1:B10"
   * @returns {Object} Объект с индексами
   */
  _parseRange(range) {
    // Проверяем базовые ошибки
    if (!range || range.trim() === "") {
      throw new Error(`Неверный формат диапазона: ${range}`);
    }

    // Убираем имя листа если есть
    const cleanRange = range.includes("!") ? range.split("!")[1] : range;

    // Проверяем что после удаления имени листа остался валидный диапазон
    if (!cleanRange || cleanRange.trim() === "") {
      throw new Error(`Неверный формат диапазона: ${range}`);
    }

    // Получаем размеры листа для определения границ
    const dimensions = this.getSheetDimensions();
    const maxRow = dimensions.rowCount;
    const maxCol = dimensions.columnCount;

    // Парсим различные форматы A1 notation
    const patterns = [
      // A1:B10 - конкретный диапазон
      /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/,
      // A:A - весь столбец
      /^([A-Z]+):([A-Z]+)$/,
      // 1:2 - весь ряд
      /^(\d+):(\d+)$/,
      // A1:B - от ячейки A1 до конца столбца B
      /^([A-Z]+)(\d+):([A-Z]+)$/,
      // A1 - одна ячейка
      /^([A-Z]+)(\d+)$/,
    ];

    for (const pattern of patterns) {
      const match = cleanRange.match(pattern);
      if (match) {
        if (pattern === patterns[0]) {
          // A1:B10
          const [, startCol, startRow, endCol, endRow] = match;
          return {
            startRowIndex: parseInt(startRow) - 1,
            endRowIndex: parseInt(endRow),
            startColumnIndex: this._columnLetterToIndex(startCol),
            endColumnIndex: this._columnLetterToIndex(endCol) + 1,
          };
        } else if (pattern === patterns[1]) {
          // A:A
          const [, startCol, endCol] = match;
          return {
            startRowIndex: 0,
            endRowIndex: maxRow,
            startColumnIndex: this._columnLetterToIndex(startCol),
            endColumnIndex: this._columnLetterToIndex(endCol) + 1,
          };
        } else if (pattern === patterns[2]) {
          // 1:2
          const [, startRow, endRow] = match;
          return {
            startRowIndex: parseInt(startRow) - 1,
            endRowIndex: parseInt(endRow),
            startColumnIndex: 0,
            endColumnIndex: maxCol,
          };
        } else if (pattern === patterns[3]) {
          // A1:B - от ячейки A1 до конца столбца B
          const [, startCol, startRow, endCol] = match;
          return {
            startRowIndex: parseInt(startRow) - 1,
            endRowIndex: maxRow,
            startColumnIndex: this._columnLetterToIndex(startCol),
            endColumnIndex: this._columnLetterToIndex(endCol) + 1,
          };
        } else if (pattern === patterns[4]) {
          // A1
          const [, col, row] = match;
          return {
            startRowIndex: parseInt(row) - 1,
            endRowIndex: parseInt(row),
            startColumnIndex: this._columnLetterToIndex(col),
            endColumnIndex: this._columnLetterToIndex(col) + 1,
          };
        }
      }
    }

    throw new Error(`Неверный формат диапазона: ${range}`);
  }

  /**
   * Преобразует букву столбца в индекс
   * @private
   * @param {string} letter - Буква столбца (A, B, C, ...)
   * @returns {number} Индекс столбца (0-based)
   */
  _columnLetterToIndex(letter) {
    let index = 0;
    for (let i = 0; i < letter.length; i++) {
      index = index * 26 + (letter.charCodeAt(i) - 64);
    }
    return index - 1;
  }

  /**
   * Преобразует индекс столбца в букву
   * @private
   * @param {number} index - Индекс столбца (0-based)
   * @returns {string} Буква столбца (A, B, C, ...)
   */
  _indexToColumnLetter(index) {
    let result = "";
    while (index >= 0) {
      result = String.fromCharCode(65 + (index % 26)) + result;
      index = Math.floor(index / 26) - 1;
    }
    return result;
  }

  /**
   * Конвертирует hex-цвет в RGB значения для tabColorStyle
   * @param {string} hexColor - Hex цвет (например, "#B411A1" или "B411A1")
   * @returns {Object} Объект с RGB значениями {red, green, blue}
   * @private
   */
  _hexToRgb(hexColor) {
    // Проверяем входные данные
    if (!hexColor || typeof hexColor !== "string") {
      console.warn(
        `_hexToRgb: Некорректный цвет "${hexColor}", используется BLACK`
      );
      hexColor = "#000000";
    }

    if (!hexColor.startsWith("#")) {
      hexColor = this._colorNameToHex(hexColor);
    }

    const hex = hexColor.slice(1);

    // Валидация hex формата (6 символов, только 0-9, A-F, a-f)
    if (!/^[0-9A-Fa-f]{6}$/.test(hex)) {
      console.warn(
        `_hexToRgb: Некорректный hex формат "${hexColor}", используется BLACK`
      );
      return {
        red: 0,
        green: 0,
        blue: 0,
      };
    }

    // Парсим hex значения
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);

    // Конвертируем в значения от 0 до 1 (как в Google Sheets API)
    return {
      red: r / 255,
      green: g / 255,
      blue: b / 255,
    };
  }

  /**
   * Преобразует название цвета в hex значение
   * @param {string} colorName - Название цвета (например, "RED", "GREEN", "BLUE")
   * @returns {string} Hex цвет (например, "#FF0000")
   * @private
   */
  _colorNameToHex(colorName) {
    const colorMap = {
      // Основные цвета
      RED: "#FF0000",
      GREEN: "#00FF00",
      BLUE: "#0000FF",
      BLACK: "#000000",
      WHITE: "#FFFFFF",
      YELLOW: "#FFFF00",

      // Дополнительные цвета
      ORANGE: "#FFA500",
      PURPLE: "#800080",
      PINK: "#FFC0CB",
      CYAN: "#00FFFF",
      MAGENTA: "#FF00FF",
      LIME: "#00FF00",
      GRAY: "#808080",
      GREY: "#808080",
      BROWN: "#A52A2A",
      NAVY: "#000080",
      TEAL: "#008080",
      OLIVE: "#808000",
      MAROON: "#800000",
      SILVER: "#C0C0C0",
      GOLD: "#FFD700",

      // Светлые оттенки
      LIGHT_RED: "#FFB6C1",
      LIGHT_GREEN: "#90EE90",
      LIGHT_BLUE: "#ADD8E6",
      LIGHT_YELLOW: "#FFFFE0",
      LIGHT_GRAY: "#D3D3D3",
      LIGHT_GREY: "#D3D3D3",

      // Темные оттенки
      DARK_RED: "#8B0000",
      DARK_GREEN: "#006400",
      DARK_BLUE: "#00008B",
      DARK_YELLOW: "#B8860B",
      DARK_GRAY: "#A9A9A9",
      DARK_GREY: "#A9A9A9",
    };

    const upperColorName = colorName.toUpperCase();
    return colorMap[upperColorName] || colorName; // Возвращаем исходное значение, если цвет не найден
  }

  /**
   * Конвертирует RGB значения в hex-цвет
   * @param {Object} rgbColor - Объект с RGB значениями {red, green, blue} (0-1)
   * @returns {string} Hex цвет (например, "#B411A1")
   * @private
   */
  _rgbToHex(rgbColor) {
    const red = Math.floor((rgbColor.red || 0) * 255);
    const green = Math.floor((rgbColor.green || 0) * 255);
    const blue = Math.floor((rgbColor.blue || 0) * 255);

    const rgbNumber = (red << 16) | (green << 8) | blue;
    const hexString = rgbNumber.toString(16).toUpperCase();
    const missingZeros = 6 - hexString.length;
    const resultBuilder = ["#"];

    for (let i = 0; i < missingZeros; i++) {
      resultBuilder.push("0");
    }
    resultBuilder.push(hexString);

    return resultBuilder.join("");
  }

  /**
   * Инициализирует метаданные листов с кэшированием
   * @param {string} [sheetName] - Название листа для фильтрации (опционально)
   * @param {boolean} [useCache=true] - Использовать кэш метаданных
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  init(sheetName = null, useCache = true) {
    if (!this._spreadsheetId) {
      throw new Error(
        "Необходимо указать spreadsheetId перед инициализацией метаданных"
      );
    }

    // Проверяем глобальный кэш метаданных
    if (useCache && globalMetadataCache[this._cacheKey]) {
      // Используем кэшированные метаданные
      const allMetadata = globalMetadataCache[this._cacheKey];
      this._metadata = this._filterMetadataBySheetName(allMetadata, sheetName);

      // Обновляем Set с именами листов (только если получаем все листы)
      if (!sheetName) {
        this._updateSheetNames(allMetadata);
      }
    } else {
      // Загружаем метаданные и кэшируем их
      this._metadata = this.getMetadata(sheetName);

      // Если загружаем все листы, кэшируем
      if (!sheetName) {
        globalMetadataCache[this._cacheKey] = this._metadata;
      } else {
        // Если загружаем конкретный лист, но нет кэша всех листов
        if (!globalMetadataCache[this._cacheKey]) {
          const allMetadata = this.getMetadata(); // Загружаем все
          globalMetadataCache[this._cacheKey] = allMetadata;
        }
      }
    }

    return this;
  }

  /**
   * Фильтрует метаданные по названию листа
   * @private
   * @param {Object} allMetadata - Все метаданные
   * @param {string} [sheetName] - Название листа для фильтрации
   * @returns {Object} Отфильтрованные метаданные
   */
  _filterMetadataBySheetName(allMetadata, sheetName = null) {
    if (!sheetName) {
      return allMetadata;
    }

    const sheets = allMetadata.sheets || [];
    const filteredSheets = sheets.filter(
      (sheet) => sheet.properties.title === sheetName
    );

    return {
      sheets: filteredSheets,
      spreadsheetId: allMetadata.spreadsheetId,
      properties: allMetadata?.properties,
      spreadsheetUrl: allMetadata.spreadsheetUrl,
    };
  }

  /**
   * Обновляет метаданные листов (принудительно загружает заново)
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  refresh() {
    if (!this._spreadsheetId) {
      throw new Error(
        "Необходимо указать spreadsheetId перед обновлением метаданных"
      );
    }

    // Принудительно загружаем метаданные заново
    this._metadata = this.getMetadata();
    globalMetadataCache[this._cacheKey] = this._metadata;

    return this;
  }

  /**
   * Обновляет метаданные конкретного листа в уже загруженном кэше
   * @param {string} [sheetName] - Название листа для обновления
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  refreshSheetMetadata(sheetName = null) {
    if (!this._spreadsheetId) {
      throw new Error(
        "Необходимо указать spreadsheetId перед обновлением метаданных"
      );
    }

    sheetName = sheetName || this._sheetName;

    if (!sheetName) {
      throw new Error("Необходимо указать sheetName для обновления");
    }

    // Получаем метаданные только конкретного листа
    const updatedSheetMetadata = this.getMetadata(sheetName);

    if (globalMetadataCache[this._cacheKey]) {
      // Обновляем конкретный лист в кэше
      const allMetadata = globalMetadataCache[this._cacheKey];

      if (
        updatedSheetMetadata.sheets &&
        updatedSheetMetadata.sheets.length > 0
      ) {
        const updatedSheet = updatedSheetMetadata.sheets[0];

        // Находим и обновляем лист в кэше
        const sheetIndex = allMetadata.sheets.findIndex(
          (sheet) => sheet.properties.title === sheetName
        );

        if (sheetIndex !== -1) {
          // Обновляем существующий лист
          allMetadata.sheets[sheetIndex] = updatedSheet;
        } else {
          // Добавляем новый лист (например, если его создали)
          allMetadata.sheets.push(updatedSheet);
          // Обновляем Set с именами листов
          this._sheetNames.add(sheetName);
        }

        // Обновляем кэш
        globalMetadataCache[this._cacheKey] = allMetadata;

        // Обновляем текущие метаданные билдера
        this._metadata = this._filterMetadataBySheetName(
          allMetadata,
          sheetName
        );
      }
    } else {
      // Если нет кэша, создаем новый с одним листом
      globalMetadataCache[this._cacheKey] = {
        sheets: updatedSheetMetadata.sheets,
        spreadsheetId: updatedSheetMetadata.spreadsheetId,
        properties: updatedSheetMetadata.properties,
        spreadsheetUrl: updatedSheetMetadata.spreadsheetUrl,
      };

      this._metadata = updatedSheetMetadata;
      this._updateSheetNames(globalMetadataCache[this._cacheKey]);
    }

    return this;
  }

  /**
   * Создает лист, если он не существует
   * @param {string} [sheetName] - Название листа для создания
   * @param {Object} [options] - Опции создания листа
   * @param {number} [options.rowCount=1000] - Количество строк
   * @param {number} [options.columnCount=26] - Количество столбцов
   * @returns {SheetsApiRequestBuilder} Текущий экземпляр билдера
   */
  createSheetIfNotExist(options = {}) {
    if (!this._spreadsheetId) {
      throw new Error("Необходимо указать spreadsheetId перед созданием листа");
    }

    const sheetName = options?.title || this._sheetName;

    if (!sheetName) {
      throw new Error(
        "Необходимо указать sheetName или установить его через setSheetName()"
      );
    }

    if (!options?.title) options.title = sheetName;

    // Проверяем, существует ли лист
    if (this.sheetExists(sheetName)) {
      if (this.debug) console.log(`Лист "${sheetName}" уже существует`);
      return this;
    }

    // Используем существующие методы для создания листа
    this.setAddSheetOptions(options);
    // Создаем и выполняем запрос
    this.requestAddSheet();
    this.execute();
    // Обновляем метаданные после создания листа
    this.refreshSheetMetadata(sheetName);
    SpreadsheetApp.flush();

    if (this.debug) console.log(`Лист "${sheetName}" успешно создан`);
    return this;
  }

  /**
   * Получает информацию о листе по названию
   * @param {string} [sheetName] - Название листа
   * @returns {Object|null} Информация о листе или null
   */
  getSheetInfo(sheetName = null) {
    sheetName = sheetName || this._sheetName;
    if (!sheetName) {
      throw new Error(
        "Название листа не указано, используйте setSheetName() или укажите sheetName"
      );
    }

    if (!this._metadata || !this._metadata.sheets) {
      return null;
    }

    return (
      this._metadata.sheets.find((s) => s.properties.title === sheetName) ||
      null
    );
  }

  /**
   * Получает диапазон заголовков
   * @param {Array<string>} [headers] - Массив заголовков
   * @returns {string} Диапазон заголовков
   */
  headersRange(headers, fromRow = 1) {
    headers = headers || this._headers;
    const headerChar = this._indexToColumnLetter(headers.length - 1);
    const headersRange = this._normalizeRange(
      `A${fromRow}:${headerChar}${fromRow}`
    );
    return {
      headersRange,
      headerChar,
    };
  }

  /**
   * Создает батчи данных и отправляет их с минимальными задержками
   * @param {Array<Array>} data - Данные для вставки
   * @param {string} [sheetName] - Название листа
   * @param {number} [startRow=1] - Начальная строка для вставки
   * @param {string} [range] - Диапазон для вставки
   * @param {number} [chunkSize] - Размер чанка (если не указан, вычисляется автоматически)
   * @returns {Object} Информация о созданных батчах
   */
  createAndSendBatches(
    data,
    sheetName = null,
    startRow = 1,
    range = null,
    chunkSize = null
  ) {
    if (!this._spreadsheetId) {
      throw new Error("Необходимо указать spreadsheetId");
    }

    sheetName = sheetName || this._sheetName;
    if (!sheetName) {
      throw new Error("Необходимо указать sheetName");
    }

    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("Данные должны быть непустым массивом");
    }

    // Дополнительная валидация данных
    for (let i = 0; i < data.length; i++) {
      if (!Array.isArray(data[i])) {
        throw new Error(`Строка ${i} данных не является массивом`);
      }
      if (data[i].length === 0) {
        throw new Error(`Строка ${i} данных пуста`);
      }
    }

    // Вычисляем размер чанка автоматически, если не указан
    if (chunkSize === null) {
      chunkSize = this.getChunkSize(data);
      if (this.debug) console.log(`Размер одного чанка: ${chunkSize}`);
    }

    // Создаем массив батчей для отправки
    const ranges = [];
    const batches = [];
    let currentRow = startRow;

    if (data.length > chunkSize * 2) {
      if (this.debug) console.log("📝 Вставляем данные чанками...");
      // Разбиваем данные на чанки
      for (let i = 0; i < data.length; i += chunkSize) {
        const chunk = data.slice(i, i + chunkSize);
        const chunkLength = chunk.length;
        const endCol = chunk[0].length;
        const endRow = currentRow + chunkLength - 1;
        const range = `'${sheetName}'!${this._range2A1(
          1,
          currentRow,
          endCol,
          endRow
        )}`;

        // Валидация диапазона
        if (
          !range ||
          typeof range !== "string" ||
          range.includes("undefined") ||
          range.includes("null")
        ) {
          throw new Error(
            `Невалидный диапазон создан: ${range} для чанка ${
              i / chunkSize + 1
            }`
          );
        }

        if (this.debug) {
          console.log(
            `Создание батча для диапазона: ${range}, строк: ${chunkLength}, столбцов: ${endCol}`
          );
        }

        // Создаем батч
        const batch = {
          range: range,
          values: chunk,
          majorDimension: this._majorDimension,
        };

        ranges.push(range);
        batches.push(batch);
        currentRow += chunk.length;
      }
      // Отправляем все батчи с минимальными задержками
      this._sendBatches(batches);
    } else {
      if (this.debug) console.log("📝 Вставляем данные...");
      this.setRange(range || this._range);
      this.setValues(data);
      this.requestValuesUpdate();
      this.execute();
    }

    return {
      totalBatches: batches.length || 1,
      totalRows: data.length,
      startRow: startRow,
      endRow: startRow + data.length - 1,
      chunkSize: chunkSize,
      ranges: ranges.length > 0 ? ranges : [range || this._range],
    };
  }

  /**
   * Отправляет батчи с минимальными задержками для избежания лимитов API
   * @param {Array<Object>} batches - Массив батчей для отправки
   * @private
   */
  _sendBatches(batches) {
    batches.forEach((batch, index) => {
      try {
        // Создаем корректный запрос для API
        const request = {
          data: [
            {
              range: batch.range,
              values: batch.values,
              majorDimension: this._majorDimension,
            },
          ],
          valueInputOption: this._valueInputOption,
          includeValuesInResponse: this._includeValuesInResponse,
          responseValueRenderOption: this._responseValueRenderOption,
          responseDateTimeRenderOption: this._responseDateTimeRenderOption,
        };

        // if (this.debug)
        console.log(`Отправка батча ${index + 1}:`, {
          range: batch.range,
          rows: batch.values.length,
          columns: batch.values[0]?.length || 0,
          majorDimension: this._majorDimension,
          valueInputOption: this._valueInputOption,
        });

        this.executeValuesBatchUpdateChunk(request);

        if (this.debug) {
          console.log(`Батч ${index + 1} отправлен успешно: ${batch.range}`);
        }
      } catch (error) {
        console.error(
          `Ошибка при отправке батча ${index + 1} (${batch.range}):`,
          error
        );
        // Не прерываем выполнение, продолжаем с следующим батчем
      }

      // Небольшая задержка между батчами для избежания лимитов API
      if (index < batches.length - 1) {
        Utilities.sleep(100); // 100мс задержка между батчами
      }
    });

    if (this.debug) {
      console.log(`Отправлено ${batches.length} батчей`);
    }
  }

  /**
   * Конвертирует координаты в A1 notation
   * @param {number} startCol - Начальный столбец (1-based)
   * @param {number} startRow - Начальная строка (1-based)
   * @param {number} endCol - Конечный столбец (1-based)
   * @param {number} endRow - Конечная строка (1-based)
   * @returns {string} Диапазон в A1 notation
   * @private
   */
  _range2A1(startCol, startRow, endCol, endRow) {
    const startColLetter = this._indexToColumnLetter(startCol - 1);
    const endColLetter = this._indexToColumnLetter(endCol - 1);
    return `${startColLetter}${startRow}:${endColLetter}${endRow}`;
  }

  /**
   * Получение размера чанка на основе размера данных
   * @param {Array} data - данные
   * @returns {number} размер чанка
   */
  getChunkSize(data) {
    if (!data || data.length === 0) return 1000;

    let round = (a, b) => a - (a % b);
    return 10000 + round((data[0].length * 10000) / 26, 1000);
  }

  /**
   * Получает метаданные листа по названию
   * @param {string} sheetName - Название листа
   * @param {boolean} [useCache=true] - Использовать кэш метаданных
   * @returns {Object|null} Метаданные листа или null, если лист не найден
   * @throws {Error} Если не указан spreadsheetId или sheetName
   */
  getSheetByName(sheetName, useCache = true) {
    if (!this._spreadsheetId) {
      throw new Error(
        "Необходимо указать spreadsheetId перед получением метаданных листа"
      );
    }

    if (!sheetName || typeof sheetName !== "string") {
      throw new Error("Название листа должно быть непустой строкой");
    }

    // Проверяем глобальный кэш метаданных
    if (useCache && globalMetadataCache[this._cacheKey]) {
      // Используем кэшированные метаданные
      const allMetadata = globalMetadataCache[this._cacheKey];
      const sheets = allMetadata.sheets || [];
      const sheet = sheets.find((s) => s.properties.title === sheetName);
      return sheet || null;
    } else {
      // Загружаем метаданные конкретного листа
      try {
        const response = this.executeGet();
        const sheets = response.sheets || [];
        const sheet = sheets.find((s) => s.properties.title === sheetName);

        // Если лист найден и есть кэш, обновляем его
        if (sheet && globalMetadataCache[this._cacheKey]) {
          const allMetadata = globalMetadataCache[this._cacheKey];
          const sheetIndex = allMetadata.sheets.findIndex(
            (s) => s.properties.title === sheetName
          );
          if (sheetIndex !== -1) {
            allMetadata.sheets[sheetIndex] = sheet;
          } else {
            allMetadata.sheets.push(sheet);
          }
          globalMetadataCache[this._cacheKey] = allMetadata;
        }

        return sheet || null;
      } catch (error) {
        console.error(
          `Ошибка при получении метаданных листа "${sheetName}":`,
          error.stack
        );
        return null;
      }
    }
  }

  /**
   * Получает размеры листа (количество строк и столбцов)
   * @param {string} [sheetName] - Название листа
   * @returns {Object} Объект с размерами {rowCount, columnCount, range, startIndex, endIndex}
   */
  getSheetDimensions(sheetName = null) {
    const _ = this.getSheetInfo(sheetName);
    if (!_ || !_.properties.gridProperties) {
      const defaultRowCount = 1000;
      const defaultColumnCount = 26;
      return {
        name: sheetName || this._sheetName,
        rowCount: defaultRowCount,
        columnCount: defaultColumnCount,
        range: this._normalizeRange(
          `A1:${this._indexToColumnLetter(
            defaultColumnCount - 1
          )}${defaultRowCount}`
        ),
        startIndex: { row: 0, column: 0 },
        endIndex: { row: defaultRowCount, column: defaultColumnCount },
      };
    }

    const rowCount = _.properties.gridProperties.rowCount;
    const columnCount = _.properties.gridProperties.columnCount;
    const endColumnLetter = this._indexToColumnLetter(columnCount - 1);

    return {
      name: sheetName || this._sheetName,
      rowCount: rowCount,
      columnCount: columnCount,
      range: this._normalizeRange(`A1:${endColumnLetter}${rowCount}`),
      startIndex: { row: 0, column: 0 },
      endIndex: { row: rowCount, column: columnCount },
    };
  }

  /**
   * Получает реальные границы данных в листе (lastRow, lastColumn)
   * @param {number} lastDateColumn - Номер столбца с датой (опционально)
   * @param {string} [sheetName] - Название листа (опционально)
   * @returns {Object} Объект с реальными границами данных {lastRow, lastColumn, hasData}
   */
  getDataBounds(lastDateColumn, range = null, sheetName = null) {
    const targetSheetName = sheetName || this._sheetName;
    if (!targetSheetName) {
      throw new Error("Название листа не указано");
    }

    try {
      // Получаем все данные из листа
      range = range ? this._normalizeRange(range) : `${targetSheetName}!A:ZZZ`;
      const values = this.executeValuesGet(range);

      const valuesLength = values.length;

      if (valuesLength === 0) {
        return {
          name: targetSheetName,
          lastRow: 0,
          lastColumn: 0,
          hasData: false,
          range: `${targetSheetName}!A1`,
          startIndex: { row: 0, column: 0 },
          endIndex: { row: 0, column: 0 },
          values,
          lastChangeDate: null,
        };
      }

      // Sheets API возвращает только данные без пустых строк/столбцов
      const lastRow = valuesLength; // Количество строк
      const lastColumn = valuesLength > 0 ? values[0].length : 0; // Длина первой строки (количество столбцов)

      let lastChangeDate;

      if (lastDateColumn) {
        const rawDate = values[lastRow - 1][lastDateColumn - 1];

        // Проверяем, что rawDate не undefined перед передачей в lastUpdateDateCheck
        if (rawDate !== undefined) {
          lastChangeDate = this.lastUpdateDateCheck(rawDate);
        } else {
          lastChangeDate = null;
        }

        if (this.debug) console.log("lastChangeDate after:", lastChangeDate);
      }

      return {
        name: targetSheetName,
        lastRow: lastRow,
        lastColumn: lastColumn,
        hasData: lastRow > 0 && lastColumn > 0,
        // A1 notation диапазон данных
        range:
          lastRow > 0 && lastColumn > 0
            ? `${targetSheetName}!A1:${this._indexToColumnLetter(
                lastColumn - 1
              )}${lastRow}`
            : `${targetSheetName}!A1`,
        // Индексы (0-based, endIndex exclusive)
        startIndex: { row: 0, column: 0 },
        endIndex: { row: lastRow, column: lastColumn },
        // Данные для повторного использования
        values,
        lastChangeDate,
      };
    } catch (error) {
      console.error("Ошибка при получении границ данных:", error.stack);
      return {
        name: targetSheetName,
        lastRow: 0,
        lastColumn: 0,
        hasData: false,
        range: `${targetSheetName}!A1`,
        startIndex: { row: 0, column: 0 },
        endIndex: { row: 0, column: 0 },
        values: [],
        error: error.message,
        lastChangeDate: null,
      };
    }
  }

  /**
   * Проверяет, нужно ли добавлять строки для вставки данных в конец таблицы
   * @param {string} sheetName - Название листа
   * @param {number} dataRowsToAdd - Количество строк данных для добавления
   * @param {boolean} [accumulate=false] - Режим накопления (true) или перезаписи (false)
   * @returns {Object} Информация о необходимости добавления строк
   */
  checkRowsNeeded(sheetName, dataRowsToAdd, accumulate = false) {
    // Получаем размеры листа и границы данных
    const dimensions = this.getSheetDimensions(sheetName);
    const bounds = this.getDataBounds(null, null, sheetName);

    // console.log("checkRowsNeeded dimensions:", dimensions);
    // console.log("checkRowsNeeded bounds:", bounds);

    // Данные есть - продолжаем обработку
    const currentRows = dimensions.rowCount;
    const lastDataRow = bounds.lastRow; // Последняя строка с данными

    let needsMoreRows = false;
    let rowsToAdd = 0;
    let targetStartRow = 1;

    if (!accumulate) {
      // Перезаписываем - очищаем данные и вставляем с начала
      const requiredRows = dataRowsToAdd + 1; // +1 для заголовков
      if (requiredRows > currentRows) {
        needsMoreRows = true;
        rowsToAdd = requiredRows - currentRows;
      }
      targetStartRow = 2; // Начинаем с 2-й строки (после шапки)
    } else {
      // Добавляем - вставляем после последних данных
      const requiredRows = lastDataRow + dataRowsToAdd;
      if (requiredRows > currentRows) {
        needsMoreRows = true;
        rowsToAdd = requiredRows - currentRows;
      }
      targetStartRow = lastDataRow + 1;
    }

    if (this.debug)
      console.log("checkRowsNeeded rowsCheck:", {
        needsMoreRows,
        currentRows,
        lastDataRow,
        dataRowsToAdd,
        rowsToAdd,
        targetStartRow,
      });

    return {
      needsMoreRows,
      currentRows,
      lastDataRow,
      dataRowsToAdd,
      rowsToAdd,
      targetStartRow,
      dimensions,
      bounds,
    };
  }

  /**
   * Проверяет, существует ли лист
   * @param {string} sheetName - Название листа
   * @param {Object} metadata - Метаданные листов (опционально, если не переданы, используются инициализированные)
   * @returns {boolean} true если лист существует, false если нет
   */
  isSheetExists(sheetName, metadata = null) {
    sheetName = sheetName || this._sheetName;
    if (!sheetName) {
      throw new Error(
        "Название листа не указано, используйте setSheetName() или укажите sheetName"
      );
    }

    const targetMetadata = metadata || this._metadata;

    if (!targetMetadata?.sheets) {
      console.warn(
        "Метаданные листов не доступны для проверки существования листа"
      );
      return false;
    }

    return targetMetadata.sheets.some(
      (sheet) => sheet?.properties?.title === sheetName
    );
  }

  /**
   * Валидирует обязательные параметры
   * @private
   * @param {string[]} requiredFields - Массив обязательных полей
   * @throws {Error} Если какое-то поле не установлено
   */
  _validateRequired(requiredFields) {
    for (const field of requiredFields) {
      if (!this[field]) {
        throw new Error(
          `Обязательное поле ${field.replace("_", "")} не установлено`
        );
      }
    }
  }

  /**
   * Возвращает тип последнего созданного запроса
   * @returns {string|null} Тип запроса или null
   */
  getRequestType() {
    return this._requestType;
  }

  /**
   * Универсальный метод для выполнения запроса в зависимости от его типа
   * @returns {Object|Array|string|number|boolean} Результат выполнения запроса из Google Sheets API
   * @throws {Error} Если тип запроса неизвестен или запрос не создан
   */
  execute() {
    if (!this._requestType) {
      throw new Error(
        "Сначала создайте запрос с помощью соответствующего метода request*()"
      );
    }

    switch (this._requestType) {
      // Запросы с форматированием
      case "updateWithFormat":
        return this.executeUpdateWithFormat();
      case "appendWithFormat":
        return this.executeAppendWithFormat();

      // Запросы для работы со строками
      case "insertRows":
        return this.executeInsertRows();
      case "addRows":
        return this.executeAddRows();
      case "addRowsAtEnd":
        return this.executeAddRowsAtEnd();

      // Запросы для удаления пустых строк/столбцов
      case "deleteEmptyRowsAndColumns":
        return this.executeDeleteEmptyRowsAndColumns();
      case "deleteEmptyRows":
        return this.executeDeleteEmptyRows();
      case "deleteEmptyColumns":
        return this.executeDeleteEmptyColumns();

      // Запросы для работы с фильтрами
      case "setFilter":
        return this.executeSetFilter();

      // Запросы для работы с листами
      case "addSheet":
        return this.executeAddSheet();

      // Запросы для поиска и замены
      case "findReplace":
        return this.executeFindReplace();

      // Запросы для работы со значениями
      case "valuesGet":
        return this.executeValuesGet();
      case "valuesUpdate":
        return this.executeValuesUpdate();
      case "valuesAppend":
        return this.executeValuesAppend();
      case "valuesClear":
        return this.executeValuesClear();
      case "valuesBatchGet":
        return this.executeValuesBatchGet();
      case "valuesBatchUpdate":
        return this.executeValuesBatchUpdate();
      case "valuesBatchClear":
        return this.executeValuesBatchClear();

      // Запросы для batch операций
      case "batchUpdate":
        return this.executeBatchUpdate(this._requests, this._spreadsheetId);

      // Запросы для форматирования
      case "format":
        return this.executeBatchUpdate(
          this._formatRequest,
          this._spreadsheetId
        );

      // Запросы для копирования
      case "copyTo":
        return Sheets.Spreadsheets.Sheets.copyTo(
          this._spreadsheetId,
          this._sheetName ? this.getSheetId(this._sheetName) : 0,
          this._copyToRequest
        );

      // Запросы для получения метаданных
      case "getMetadata":
        return this.executeGet();

      // Запросы для удаления листов
      case "deleteSheet":
        return this.executeBatchUpdate(
          this._deleteSheetOptions,
          this._spreadsheetId
        );

      default:
        throw new Error(`Неизвестный тип запроса: ${this._requestType}`);
    }
  }

  /**
   * Возвращает все установленные параметры
   * @returns {Object} Объект с текущими параметрами
   */
  getCurrentParams() {
    return Object.fromEntries(
      Object.entries(this)
        .filter(([key]) => key.startsWith("_"))
        .map(([key, value]) => [key.slice(1), value])
    );
  }

  /**
   * Проверяет и нормализует дату последнего обновления
   * @param {string} dateString - Строка с датой в различных форматах
   * @returns {string|null} Нормализованная дата в формате yyyy-MM-ddTHH:mm:ss или null
   */
  lastUpdateDateCheck(dateString) {
    if (dateString === undefined || dateString === null) {
      // Не выводим предупреждение для undefined/null - это нормально
      return null;
    }

    if (typeof dateString !== "string") {
      console.warn(
        `lastUpdateDateCheck: Невалидный тип данных: "${typeof dateString}", значение: "${dateString}"`
      );
      return null;
    }

    const trimmedDate = dateString.trim();
    if (trimmedDate === "") {
      console.warn("lastUpdateDateCheck: Пустая строка даты");
      return null;
    }

    if (this.debug) console.log("lastUpdateDateCheck before:", trimmedDate);

    const format = "yyyy-MM-dd HH:mm:ss";

    // 1. Если дата уже в формате yyyy-MM-dd, возвращаем как есть
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
      if (this.debug)
        console.log(
          "lastUpdateDateCheck: Дата в формате yyyy-MM-dd, возвращаем как есть"
        );
      return trimmedDate;
    }

    // 2. Если дата в формате dd.mm.yyyy (без времени), преобразуем в yyyy-MM-dd
    if (/^\d{2}\.\d{2}\.\d{4}$/.test(trimmedDate)) {
      const [day, month, year] = trimmedDate.split(".");
      const result = `${year}-${month}-${day}`;
      if (this.debug)
        console.log(
          "lastUpdateDateCheck: Дата в формате dd.mm.yyyy, преобразуем в yyyy-MM-dd:",
          result
        );
      return result;
    }

    // 3. Если дата в формате dd.mm.yyyy с временем (h:mm, h:mm:ss, hh:mm, hh:mm:ss)
    if (/^\d{2}\.\d{2}\.\d{4}\s+\d{1,2}:\d{2}(:\d{2})?$/.test(trimmedDate)) {
      const parts = trimmedDate.split(" ");
      const datePart = parts[0]; // dd.mm.yyyy
      const timePart = parts[1]; // h:mm или h:mm:ss или hh:mm или hh:mm:ss

      const [day, month, year] = datePart.split(".");
      const timeParts = timePart.split(":");
      const hours = timeParts[0];
      const minutes = timeParts[1];
      const seconds = timeParts[2] || "00"; // Если секунды не указаны, используем 00

      // Создаем дату
      const date = new Date(year, month - 1, day, hours, minutes, seconds);

      if (!isNaN(date.getTime())) {
        // Добавляем 1 секунду к дате
        date.setSeconds(date.getSeconds() + 1);
        const result = dateStrToFormatDate(date, format).replace(/\s+/g, "T");
        if (this.debug) {
          console.log(
            "lastUpdateDateCheck converted from dd.mm.yyyy h:mm:",
            result
          );
        }
        return result;
      } else {
        console.warn(
          `lastUpdateDateCheck: Некорректная дата в формате dd.mm.yyyy h:mm "${trimmedDate}"`
        );
        return null;
      }
    }

    // 4. Обрабатываем другие форматы через стандартный Date
    const date = new Date(trimmedDate);
    if (!isNaN(date.getTime())) {
      // Добавляем 1 секунду к дате
      date.setSeconds(date.getSeconds() + 1);
      const result = dateStrToFormatDate(date, format).replace(/\s+/g, "T");
      if (this.debug)
        console.log("lastUpdateDateCheck converted from other format:", result);
      return result;
    } else {
      console.warn(`lastUpdateDateCheck: Некорректная дата "${trimmedDate}"`);
      return null;
    }
  }
}

/**
 * TODO сдалть позже Фабрика для создания различных типов билдеров
 * @see {@link https://developers.google.com/workspace/sheets/api/reference/rest Google Sheets API Documentation}
 */

const Dimension = Object.freeze({
  ROWS: "ROWS",
  COLUMNS: "COLUMNS",
});

const InsertDataOption = Object.freeze({
  OVERWRITE: "OVERWRITE",
  INSERT_ROWS: "INSERT_ROWS",
});

const DateTimeRenderOption = Object.freeze({
  SERIAL_NUMBER: "SERIAL_NUMBER",
  FORMATTED_STRING: "FORMATTED_STRING",
});

const ValueInputOption = Object.freeze({
  USER_ENTERED: "USER_ENTERED",
  RAW: "RAW",
  INPUT_VALUE_OPTION_UNSPECIFIED: "INPUT_VALUE_OPTION_UNSPECIFIED",
});

const ValueRenderOption = Object.freeze({
  FORMATTED_VALUE: "FORMATTED_VALUE",
  UNFORMATTED_VALUE: "UNFORMATTED_VALUE",
  FORMULA: "FORMULA",
});

/**
 * Числовой формат ячейки Sheets API V4
 * @see {@link https://developers.google.com/sheets/api/reference/rest/v4/spreadsheets/cells#NumberFormatType NumberFormatType}
 */
const UserEnteredFormatNumberFormatType = Object.freeze({
  TEXT: "TEXT",
  NUMBER: "NUMBER",
  PERCENT: "PERCENT",
  CURRENCY: "CURRENCY",
  DATE: "DATE",
  TIME: "TIME",
  DATE_TIME: "DATE_TIME",
  SCIENTIFIC: "SCIENTIFIC",
});

const SheetsThemeColorType = Object.freeze({
  THEME_COLOR_TYPE_UNSPECIFIED: "THEME_COLOR_TYPE_UNSPECIFIED", //	Unspecified theme color
  TEXT: "TEXT", //	Represents the primary text color
  BACKGROUND: "BACKGROUND", //	Represents the primary background color
  ACCENT1: "ACCENT1", //	Represents the first accent color
  ACCENT2: "ACCENT2", //	Represents the second accent color
  ACCENT3: "ACCENT3", //	Represents the third accent color
  ACCENT4: "ACCENT4", //	Represents the fourth accent color
  ACCENT5: "ACCENT5", //	Represents the fifth accent color
  ACCENT6: "ACCENT6", //	Represents the sixth accent color
  LINK: "LINK", //	Represents the color to use for hyperlinks
});

function sheetsApiRequestBuilder() {
  return new SheetsApiRequestBuilder();
}

var requestBuilder = new SheetsApiRequestBuilder().setSpreadsheetId(
  context.spreadsheetId
);

function createBuilder(sheetName) {
  return new SheetsApiRequestBuilder()
    .setSpreadsheetId(context.spreadsheetId)
    .setSheetName(sheetName)
    .init();
}

// Глобальный экспорт для Google Apps Script
if (typeof global !== "undefined") {
  global.SheetsApiRequestBuilder = SheetsApiRequestBuilder;
  global.requestBuilder = requestBuilder;
  global.createBuilder = createBuilder;
}
