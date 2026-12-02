/**
 * @typedef {{
 *   sheetName?: string; // название листа для вставки данных
 *   sleep?: boolean; // waitLock задержка в миллисекундах
 *   api?: boolean; // использовать Sheets API v4
 *   raw?: boolean; // вставлять данные в RAW формате Sheets API v4
 *   emptyCols?: boolean; // true, удалить пустые столбцы
 *   indexesToDelete?: Array<number>; // список столбцов для удаление
 * }} ReportProductsOptions
 */

/**
 * Отчёт по товарам
 * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_CreateCompanyProductsReport Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {ReportProductsOptions} [options] параметры запроса
 */
function reportProducts(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = reportProducts.name;

  try {
    checkToken(Seller);

    const {
      sheetName,
      api,
      raw,
      sleep,
      requestsPerMinute,
      formulas = [],
      emptyCols,
      indexesToDelete,
      debug = context?.debug,
    } = options;

    const formats = CONFIG.formats;
    const main = CONFIG.methods.seller.reports.csv.products;
    const shName = sheetName || main.sheet;

    const code = Seller.reportProductsCreate();
    let response = Seller.reportGet(code, sleep, requestsPerMinute);

    if (debug)
      console.log({
        columns: response[0].length,
        responseLength: response.length,
      });

    if (Array.isArray(response) && response.length > 1) {
      const sheet = setSheetNew(shName, main.sheetColor, ss);

      let header = response.shift();
      const headerLength = header.length;

      if (debug) console.log(1, { headerLength, header });

      let result = [];

      function removeNthElement(arrayOfArrays, n, x) {
        if (!Array.isArray(arrayOfArrays) || n < 0 || x <= 0) {
          return "Некорректные входные данные";
        }
        return arrayOfArrays.map((arr) => {
          if (arr[arr.length - 1] !== "" && arr.length > x && n < arr.length) {
            return [...arr.slice(0, n), ...arr.slice(n + 1)];
          } else {
            arr.pop();
            return arr;
          }
        });
      }

      // if (headerLength > 28) response = removeNthElement(response, 11, 29);

      function findIndex(array, values) {
        return values
          .map((key) => array.indexOf(key))
          .filter((index) => index !== -1);
      }

      const numericIndexes = findIndex(header, main.headerKeysToFind);
      const quant = findIndex(header, main.headerQuant)[0];

      if (debug) console.log({ quant, numericIndexes });

      result = Array.from(response, (r) => {
        const newArray = Array.from(r, (c, index) =>
          numericIndexes.includes(index)
            ? isNaN(c.replace("'", ""))
              ? c
              : Number(c.replace("'", ""))
            : c,
        );

        if (quant) {
          const valueToMove = newArray.splice(quant, 1)[0];
          newArray.splice(6, 0, valueToMove);
        }
        return newArray.concat(`https://www.ozon.ru/product/${newArray[2]}`);
      });

      header = header
        .map((item) => {
          return item
            .replace("Ozon Product ID", "Ozon id")
            .replace("SKU", "Ozon SKU id")
            .replace("Barcode", "Штрих-код");
        })
        .concat("Ссылка");

      if (quant) {
        const valueToMove = header.splice(quant, 1)[0];
        header.splice(6, 0, valueToMove);
      }

      if (debug) console.log(2, { headerLength: header.length, header });

      if (debug)
        console.log({
          columns: result[0].length,
          resultLength: result.length,
        });

      setSheetHead(sheet, true);

      let headers = header;
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      result.unshift(headers);

      if (indexesToDelete && indexesToDelete.length > 0)
        result = removeElementsByIndex(result, indexesToDelete);

      const dateCraeted = findIndex(result[0], main.headerDateCreated)[0];

      if (debug)
        console.log(3, { headerLength: header.length, header, dateCraeted });

      addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script);

      sheet
        .getRange(2, dateCraeted + 1, sheet.getLastRow(), 1)
        .setNumberFormat(formats.datehhmm);

      CONFIG.func.endScript({
        script,
        start,
        sheet,
        emptyCols,
      });
    } else {
      CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных - Отчёт по товарам",
        messageType: 2,
      });
    }
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
  // finally {
  //  lock.releaseLock();
  // }
}

/**
 * @typedef {{
 *  from?: string;
 *  to?: string;
 *  with_details?: boolean;
 *  page?: number;
 *  page_size?: number;
 *  sheetName?: string; // название листа для вставки данных
 *  emptyCols?: boolean; // true, удалить пустые столбцы
 * }} ReportCashFlowStatementOptions
 */

/**
 * Финансовый отчёт
 * @see {@link https://docs.ozon.ru/api/seller/#operation/FinanceAPI_FinanceCashFlowStatementList Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {ReportCashFlowStatementOptions} [options] параметры запроса
 */
function reportCashFlowStatement(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = reportCashFlowStatement.name;

  try {
    const {
      api = true,
      raw = true,
      formulas = [],
      sheetName,
      with_details,
      emptyCols,
    } = options;
    const main = CONFIG.methods.seller.reports.csv.cashFlowStatement;

    const shName = sheetName
      ? sheetName
      : with_details
        ? main.sheetWithDetails
        : main.sheet;

    const sheet = setSheetNew(shName, main.sheetColor, ss);
    setSheetHead(sheet, true);

    let lastRow = sheet.getLastRow();

    let headers = Object.values(
      options?.with_details ? main.headerDetails : main.header,
    );

    if (lastRow === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
      lastRow++;
    }

    const response = Seller.reportCashFlowStatement(options);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (!response.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных - Финансовый отчёт",
        messageType: 2,
      });
    }

    const result = response.flatMap(({ cash_flows, details }) => {
      // Consolidate cash flows into totals
      const totals = cash_flows.reduce((acc, cashFlow) => {
        const {
          period: { begin, end },
          orders_amount,
          returns_amount,
          commission_amount,
          services_amount,
          item_delivery_and_return_amount,
          currency_code,
        } = cashFlow;

        acc[begin + end] = {
          begin: begin?.toString().split("T")[0],
          end: end?.toString().split("T")[0],
          // periodId: id,
          orders_amount,
          returns_amount,
          commission_amount,
          services_amount,
          item_delivery_and_return_amount,
          currency_code,
        };

        return acc;
      }, {});

      // // Prepare reusable zero-initialized template objects
      // const createZeroInitializedItem = (keys) =>
      //   keys.reduce((acc, key) => ({ ...acc, [key]: 0 }), {});

      // const zeroizedTemplates = {
      //   delivery_services_items: createZeroInitializedItem(
      //     Object.keys(main.items.delivery_services)
      //   ),
      //   return_services_items: createZeroInitializedItem(
      //     Object.keys(main.items.return_services)
      //   ),
      //   services_items: createZeroInitializedItem(
      //     Object.keys(main.items.services)
      //   ),
      //   others_items: createZeroInitializedItem(Object.keys(main.items.others)),
      // };

      if (!options?.with_details) {
        return Object.values(totals).map(Object.values);
      }

      // Generate values based on whether details should be included
      return details
        .map((detail) => {
          const {
            period: { begin, end },
            begin_balance_amount,
            end_balance_amount,
            payments = [],
            delivery,
            return: itemReturn,
            loan,
            invoice_transfer,
            services,
            others,
            rfbs,
          } = detail;

          const total = totals[begin + end];
          if (!total) return null; // Skip if there's no corresponding total

          // // Initialize copies of zeroized templates to populate
          // const sourceData = {
          //   delivery_services_items: {
          //     ...zeroizedTemplates.delivery_services_items,
          //   },
          //   return_services_items: {
          //     ...zeroizedTemplates.return_services_items,
          //   },
          //   services_items: { ...zeroizedTemplates.services_items },
          //   others_items: { ...zeroizedTemplates.others_items },
          // };

          // // Populate source data with the actual values
          // const populateItems = (items, target) => {
          //   items?.forEach(({ name, price }) => {
          //     if (target[name] !== undefined) target[name] = price;
          //   });
          // };

          // populateItems(
          //   delivery?.delivery_services?.items,
          //   sourceData.delivery_services_items
          // );
          // populateItems(
          //   itemReturn?.return_services?.items,
          //   sourceData.return_services_items
          // );
          // populateItems(services?.items, sourceData.services_items);
          // populateItems(others?.items, sourceData.others_items);

          return [
            total.begin,
            total.end,
            begin_balance_amount,
            end_balance_amount,
            total.orders_amount,
            payments.reduce((sum, { payment }) => sum + payment, 0),
            delivery?.total,
            delivery?.amount,
            delivery?.delivery_services?.total,
            // ...Object.values(sourceData.delivery_services_items),

            itemReturn?.total,
            itemReturn?.amount,
            itemReturn?.return_services?.total,
            // ...Object.values(sourceData.return_services_items),

            loan,
            invoice_transfer,
            services?.total,
            // ...Object.values(sourceData.services_items),

            others?.total,
            // ...Object.values(sourceData.others_items),

            rfbs?.total,
            rfbs?.transfer_delivery,
            rfbs?.transfer_delivery_return,
            rfbs?.compensation_delivery_return,
            rfbs?.partial_compensation,
            rfbs?.partial_compensation_return,
          ];
        })
        .filter(Boolean); // Remove null values
    });

    debugLog("Обработанный:", result);

    addDataToSheetFirstRow_(
      api ? 1 : 0,
      result,
      sheet,
      raw,
      script,
      lastRow + 1,
    );

    sheet.getRangeList(main.rangesDates).setNumberFormat(CONFIG.formats.date);

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      emptyCols,
    });
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

/**
 * @typedef {{
 *  processed_at_from?: string;
 *  processed_at_to?: string;
 *  status_alias?: Array.<string>;
 *  delivery_schema: Array.<string>;
 *  sku?: Array.<number>;
 *  cancel_reason_id?: Array.<number>;
 *  offer_id?: string;
 *  statuses?: Array.<number>;
 *  title?: string;
 *  language?: Language;
 *  sleep?: boolean; // waitLock задержка в миллисекундах
 *  emptyCols?: boolean; // true, удалить пустые столбцы
 * }} ReportPostingsOptions
 */

/**
 * Отчёт об отправлениях
 * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_CreateCompanyPostingsReport Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {ReportPostingsOptions} [options] параметры запроса
 */
function reportPostings(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = reportPostings.name;

  const {
    delivery_schema,
    minusDays = 30,
    lastDateColumn = 3,
    accumulate,
    raw = true,
    sleep,
    requestsPerMinute,
    formulas = [],
    emptyCols,
  } = options;

  try {
    const main = CONFIG.methods.seller.reports.csv.postings;

    const sheetName = delivery_schema === "fbs" ? main.sheetFbs : main.sheetFbo;
    const sheet = setSheetNew(sheetName, main.sheetColor, ss);

    if (!accumulate) sheetClear({ sheet });

    const lastRow = sheet.getLastRow();

    let numberRow = lastRow;
    if (lastRow > 1) {
      const result = getUpdateDateRow(
        sheet,
        lastRow,
        minusDays,
        lastDateColumn,
      );

      options.processed_at_from = result.dateFrom;
      numberRow = result.numberRow;
    }

    const code = Seller.reportPostingsCreate(options);
    const response = Seller.reportGet(code, sleep, requestsPerMinute);

    if (response && response.length > 1) {
      let headers = response.shift();

      let result = response.map((r) =>
        r.map((c, index) =>
          index !== 11 ? (isNumeric(c) ? Number(c) : c) : c,
        ),
      );

      if (lastRow === 0) {
        if (formulas.length > 0) {
          headers = headers.concat(formulas);
        }

        sheet.appendRow(headers);
        setSheetHead(sheet);
      }

      addDataToSheetAfterHeader_(
        numberRow,
        lastRow,
        result,
        sheet,
        raw,
        script,
        start,
      );

      sheet.getRangeList(main.datesRanges).setNumberFormat(CONFIG.formats.date);
      sheet
        .getRangeList(main.dateTimeRanges)
        .setNumberFormat(CONFIG.formats.datehhmm);

      CONFIG.func.endScript({
        script,
        start,
        sheet,
        emptyCols,
        removeDuplicates: true,
      });
    } else {
      CONFIG.func.endScript({
        script,
        start,
        sheet,
        message: "Нет данных - Отчёт об отправлениях",
        messageType: 2,
      });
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
 * Отчёт об остатках на FBS-складе
 * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_CreateStockByWarehouseReport Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {ReportPostingsOptions} [options] параметры запроса
 */
function reportWarehouseStock(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = reportWarehouseStock.name; // "reportStock";

  // var lock = LockService.getDocumentLock();
  // lock.waitLock(300000); // ждем, прежде чем признать поражение

  const { sleep, requestsPerMinute, emptyCols, warehouseIds, api, raw } =
    options;

  try {
    const warehouseId =
      warehouseIds || Seller.warehouseList().map((el) => el.warehouse_id);

    const formats = CONFIG.formats;
    const main = CONFIG.methods.seller.reports.csv.stock;
    const sheet = setSheetNew(main.sheet, main.sheetColor, ss);

    if (warehouseId.length === 0) {
      setSheetHead(sheet, true);
      sheet.appendRow(main.header);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const code = Seller.reportWarehouseStockCreate({ warehouseId });
    const newfileId = Seller.reportGet(code, sleep, requestsPerMinute);

    const result = SpreadsheetApp.openById(newfileId)
      .getSheets()[0]
      .getDataRange()
      .getValues();

    Drive.Files.remove(newfileId);

    setSheetHead(sheet, true);
    addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script);

    sheet
      .getRangeList(main.rangeNumberShort)
      .setNumberFormat(formats.number_short);

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      emptyCols,
    });
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
  // finally {
  //  lock.releaseLock();
  // }
}

/**
 * @typedef {{
 *  delivery_schema?: string;
 *  status?: string;
 *  order_id,?: string;
 *  language?: Language;
 *  sleep?: boolean; // waitLock задержка в миллисекундах
 *  api?: boolean; // использовать Sheets API v4
 *  raw?: boolean; // вставлять данные в RAW формате
 *  emptyCols?: boolean; // true, удалить пустые столбцы, если false, не удлаять столбцы
 * }} ReportReturnsOptions
 */

/**
 * Отчёт о возвратах (версия 2) FBO и FBS
 * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_ReportReturnsCreate Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {ReportReturnsOptions} [options] параметры запроса
 */
function reportReturns(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = reportReturns.name;

  try {
    const { status, sleep, requestsPerMinute, emptyCols, api, raw } = options;
    const formats = CONFIG.formats;
    const timeZone = CONFIG.settings.time.timeZone;

    const main = CONFIG.methods.seller.reports.csv.returns;

    if (!options?.dateFrom) {
      const now = new Date();
      const threeMonthsAgo = new Date(now);
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3); // Установка даты на три месяца назад

      options.date_from = threeMonthsAgo.toISOString();
      options.date_to = now.toISOString();
    }

    status
      ? (options.status = main.status[status])
      : (options.status = "ReturnedToOzon");

    const code = Seller.reportReturnsCreate(options);
    const newfileId = Seller.reportGet(code, sleep, requestsPerMinute);

    const response = SpreadsheetApp.openById(newfileId)
      .getSheets()[0]
      .getDataRange()
      .getValues();

    const result = response
      .slice(5) // удаляем строки перед шапкой
      .map((r) =>
        r.map((c) =>
          isNumeric(c)
            ? Number(c)
            : c.getTime
              ? Utilities.formatDate(new Date(c), timeZone, formats.datehhmmss)
              : c,
        ),
      );

    Drive.Files.remove(newfileId);

    const sheet = setSheetNew(main.sheet, main.sheetColor, ss);

    setSheetHead(sheet, true);
    addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script);

    const ranges = [
      { range: main.rangeDate, format: formats.datehhmm },
      { range: main.rangeNumberShort, format: formats.number_short },
    ];
    ranges.forEach(({ range, format }) => {
      if (range) {
        sheet.getRangeList(range).setNumberFormat(format);
      }
    });

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      emptyCols,
    });
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
  // finally {
  //  lock.releaseLock();
  // }
}

/**
 * @typedef {{
 *  sleep?: boolean; // waitLock задержка в миллисекундах
 *  api?: boolean; // использовать Sheets API v4
 *  raw?: boolean; // вставлять данные в RAW формате
 *  emptyCols?: boolean; // true, удалить пустые столбцы, если false, не удлаять столбцы
 * }} ReportDiscountedOptions
 */

/**
 * Отчёт об уценённых товарах
 * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_CreateDiscountedReport Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {ReportDiscountedOptions} [options] параметры запроса
 */
function reportDiscounted(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = reportDiscounted.name;

  try {
    if (!Seller) {
      throw new Error("Не указаны clientId или apiKey");
    }

    const {
      sleep,
      requestsPerMinute,
      setHead = true,
      api = true,
      raw = false,
      emptyCols,
    } = options;

    const main = CONFIG.methods.seller.reports.csv.discounted;
    const sheet = setSheetNew(main.sheet, main.sheetColor, ss);

    const code = Seller.reportDiscountedCreate(options);
    const newfileId = Seller.reportGet(code, sleep, requestsPerMinute);

    const response = SpreadsheetApp.openById(newfileId)
      .getSheets()[0]
      .getDataRange()
      .getValues();

    Drive.Files.remove(newfileId);

    const result = response.map((r) =>
      r.map((c) => (isNumeric(c) ? Number(c) : c)),
    );

    result.splice(0, 3);
    result.unshift(main.header);
    debugLog("Обработанный:", result, 2);

    sheetClear({ sheet });

    addDataToSheetOptimized({
      fromRow: -1,
      lastRow: 0,
      sheet,
      result,
      script,
      api,
      raw,
      setHead,
      start,
    });

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      emptyCols,
    });
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

/**
 * @typedef {{
 *  date_from: string;
 *  date_to: string;
 *  sleep?: number; // задержка в миллисекундах
 *  api?: boolean; // использовать Sheets API v4
 *  raw?: boolean; // вставлять данные в RAW формате
 *  emptyCols?: boolean; // true, удалить пустые столбцы, если false, не удлаять столбцы
 * }} ReportPlacementByOptions
 */

/**
 * Получить отчёт о стоимости размещения по товарам
 * @see {@link https://docs.ozon.ru/api/seller/#operation/CreatePlacementByProductsReport Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {ReportPlacementByOptions} [options] параметры запроса
 */
function reportPlacementByProducts(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = reportPlacementByProducts.name;

  try {
    if (!Seller) {
      throw new Error("Не указаны clientId или apiKey");
    }

    const {
      sleep,
      requestsPerMinute,
      setHead = true,
      api = true,
      raw = false,
      emptyCols,
    } = options;

    const main = CONFIG.methods.seller.reports.csv.placementByProducts;
    const sheet = setSheetNew(main.sheet, main.sheetColor, ss);
    sheetClear({ sheet });

    const code = Seller.reportPlacementByProductsCreate(options);
    const newfileId = Seller.reportGet(code, sleep, requestsPerMinute);

    const response = SpreadsheetApp.openById(newfileId)
      .getSheets()[0]
      .getDataRange()
      .getValues();

    Drive.Files.remove(newfileId);

    // const result = response.map((r) =>
    //   r.map((c) => (isNumeric(c) ? Number(c) : c)),
    // );

    const result = processData(response);

    debugLog("Обработанный:", result, 2);

    addDataToSheetOptimized({
      fromRow: -1,
      lastRow: 0,
      sheet,
      result,
      script,
      api,
      raw,
      setHead,
      start,
    });

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      emptyCols,
    });
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

/**
 * Получить отчёт о стоимости размещения по поставкам
 * @see {@link https://docs.ozon.ru/api/seller/#operation/CreatePlacementBySuppliesReport Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {ReportPlacementByOptions} [options] параметры запроса
 */
function reportPlacementBySupplies(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = reportPlacementBySupplies.name;

  try {
    if (!Seller) {
      throw new Error("Не указаны clientId или apiKey");
    }

    const {
      sleep,
      requestsPerMinute,
      setHead = true,
      api = true,
      raw = false,
      emptyCols,
    } = options;

    const main = CONFIG.methods.seller.reports.csv.placementBySupplies;
    const sheet = setSheetNew(main.sheet, main.sheetColor, ss);
    sheetClear({ sheet });

    const code = Seller.reportPlacementBySuppliesCreate(options);
    const newfileId = Seller.reportGet(code, sleep, requestsPerMinute);

    const response = SpreadsheetApp.openById(newfileId)
      .getSheets()[0]
      .getDataRange()
      .getValues();

    Drive.Files.remove(newfileId);

    // const result = response.map((r) =>
    //   r.map((c) => (isNumeric(c) ? Number(c) : c)),
    // );

    const result = processData(response);

    result.splice(0, 3);
    debugLog("Обработанный:", result, 3);

    // const filtered = result.filter((e) => e[6]);
    // debugLog("Обработанный:", filtered, 10);

    addDataToSheetOptimized({
      fromRow: -1,
      lastRow: 0,
      sheet,
      result: result, // filtered,
      script,
      api,
      raw,
      setHead,
      start,
    });

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      emptyCols,
    });
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

function processData(response) {
  // Вспомогательная функция для проверки чисел
  const isNumeric = (n) => !isNaN(parseFloat(n)) && isFinite(n);

  const result = response.map((r) =>
    r.map((c) => {
      if (c === null || c === "") return c; // Обработка пустых ячеек

      if (isNumeric(c)) return Number(c);

      // Проверяем, валидная ли это дата
      if (typeof c === "string" && !isNaN(Date.parse(c))) {
        // Возвращаем объект Date (наилучший вариант для Google Sheets)
        return new Date(c);
      }

      return c;
    }),
  );

  return result;
}
