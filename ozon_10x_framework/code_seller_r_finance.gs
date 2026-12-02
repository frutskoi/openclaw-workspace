/**
 * @typedef {{
 *    date?: string;
 *    api?: boolean; // использовать Sheets API v4
 *    raw?: boolean; // вставлять данные в RAW формате Sheets API v4
 *    emptyCols?: boolean; // true, удалить пустые столбцы
 * }} FinanceRealizationsOptions
 */

/**
 * Отчёт о реализации товаров
 * @see {@link https://docs.ozon.ru/api/seller/#operation/FinanceAPI_GetRealizationReport Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {string} [date] отчётный период в формате YYYY-MM
 * @param {boolean} emptyCols true, удалить пустые столбцы
 */
function financeRealizations(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = financeRealizations.name;

  const {
    dateFrom,
    accumulate,
    sheetName,
    api = true,
    raw = true,
    setHead = false,
    emptyCols,
  } = options;

  const formats = CONFIG.formats;
  const date = dateFrom
    ? dateStrToFormatDate(dateFrom, formats.dateyyy_mm_dd)
    : dateFrom2023;

  const finance = CONFIG.methods.seller.reports.finance.realizations;
  const sheet = setSheetNew(sheetName || finance.sheet, finance.sheetColor, ss);

  if (!accumulate) {
    setSheetHead(sheet, true);
    sheet.appendRow(Object.values(finance.header));
  }

  let result = [];
  let response;
  const lastRow = sheet.getLastRow();

  if (lastRow > 1) {
    let { dateFrom } = filterDateFromIf({
      sh: sheet,
      range: "A2:A",
      days: "0",
      iso: false,
    });

    const _ = dateFrom
      ? dateStrToFormatDate(
          new Date(
            dateFrom.getFullYear(),
            dateFrom.getMonth() + 1,
            1,
            0,
            0,
            0,
            0,
          ),
          "yyyy-MM",
        )
      : date;

    response = Seller.financeRealizations({
      date: _,
    });

    debugLog(`Ответ ${_}:`, response, 1);

    if (response && response?.header) {
      result = financeRealizationsData(response);
    }
  }

  if (lastRow <= 1) {
    const reportDates = generateArrayOfDatesYYYYMM(date);
    console.log(lastRow, reportDates);

    for (let i = 0; i < reportDates.length; i++) {
      try {
        response = Seller.financeRealizations({
          date: reportDates[i],
        });

        debugLog(`Ответ ${reportDates[i]} ${i + 1}:`, response, 1);

        if (response && response?.header) {
          result = result.concat(financeRealizationsData(response));
        }
      } catch (error) {
        console.log(error.stack);
        continue;
      }
    }
  }

  if (!result.length) {
    return CONFIG.func.endScript({
      script,
      start,
      message: "Нет данных - Отчёт о реализации товаров",
      messageType: 2,
    });
  }

  addDataToSheetOptimized({
    fromRow: lastRow,
    lastRow,
    sheet,
    result,
    script,
    api,
    raw,
    setHead,
    start,
  });

  sheet.getRangeList(finance.rangesDates).setNumberFormat(formats.date);

  CONFIG.func.endScript({
    script,
    start,
    sheet,
    removeDuplicates: true,
    emptyCols,
  });
}

function financeRealizationsData(data) {
  let { number, doc_date } = data?.header;

  let result = [];
  data?.rows.forEach(
    ({
      commission_ratio,
      delivery_commission,
      item,
      return_commission,
      rowNumber,
      seller_price_per_instance,
    }) => {
      result.push([
        doc_date,
        number,
        rowNumber,

        item?.sku,
        item?.offer_id,
        item?.barcode,
        item?.name,

        seller_price_per_instance,

        commission_ratio,
        delivery_commission?.amount,
        delivery_commission?.bonus,
        delivery_commission?.commission,
        delivery_commission?.compensation,
        delivery_commission?.price_per_instance,
        delivery_commission?.quantity,
        delivery_commission?.standard_fee,
        delivery_commission?.stars,
        delivery_commission?.bank_coinvestment,
        delivery_commission?.pick_up_point_coinvestment,
        delivery_commission?.total,

        return_commission?.amount,
        return_commission?.bonus,
        return_commission?.commission,
        return_commission?.compensation,
        return_commission?.price_per_instance,
        return_commission?.quantity,
        return_commission?.standard_fee,
        return_commission?.stars,
        return_commission?.bank_coinvestment,
        return_commission?.pick_up_point_coinvestment,
        return_commission?.total,
      ]);
    },
  );

  return result;
}

/**
 * Позаказный отчёт о реализации товаров
 * @see {@link https://docs.ozon.ru/api/seller/#operation/FinanceAPI_GetRealizationReportV1 Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {string} [date] отчётный период в формате YYYY-MM
 * @param {boolean} emptyCols true, удалить пустые столбцы
 */
function financeRealizationsPostings(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = financeRealizationsPostings.name;

  const {
    dateFrom,
    accumulate,
    sheetName,
    api = true,
    raw = true,
    setHead = false,
    emptyCols,
  } = options;

  const formats = CONFIG.formats;
  const date = dateFrom
    ? dateStrToFormatDate(dateFrom, formats.dateyyy_mm_dd)
    : dateFrom2023;

  const finance = CONFIG.methods.seller.reports.finance.realizationsPostings;
  const sheet = setSheetNew(sheetName || finance.sheet, finance.sheetColor, ss);

  if (!accumulate) {
    setSheetHead(sheet, true);
    sheet.appendRow(Object.values(finance.header));
  }

  let result = [];
  let response;
  const lastRow = sheet.getLastRow();

  if (lastRow > 1) {
    let { dateFrom } = filterDateFromIf({
      sh: sheet,
      range: "A2:A",
      days: "0",
      iso: false,
    });

    const _ = dateFrom
      ? dateStrToFormatDate(
          new Date(
            dateFrom.getFullYear(),
            dateFrom.getMonth() + 1,
            1,
            0,
            0,
            0,
            0,
          ),
          "yyyy-MM",
        )
      : date;

    response = Seller.financeRealizationsPostings({
      date: _,
    });

    debugLog(`Ответ ${_}:`, response, 1);

    if (response && response?.header) {
      result = financeRealizationsPostingsData(response);
    }
  }

  if (lastRow <= 1) {
    const reportDates = generateArrayOfDatesYYYYMM(date);
    console.log(lastRow, reportDates);

    for (let i = 0; i < reportDates.length; i++) {
      try {
        response = Seller.financeRealizationsPostings({
          date: reportDates[i],
        });

        debugLog(`Ответ ${reportDates[i]} ${i + 1}:`, response, 1);

        if (response && response?.header) {
          result = result.concat(financeRealizationsPostingsData(response));
        }
      } catch (error) {
        console.log(error.stack);
        continue;
      }
    }
  }

  if (!result.length) {
    return CONFIG.func.endScript({
      script,
      start,
      message: "Нет данных - Отчёт о реализации товаров",
      messageType: 2,
    });
  }

  addDataToSheetOptimized({
    fromRow: lastRow,
    lastRow,
    sheet,
    result,
    script,
    api,
    raw,
    setHead,
    start,
  });

  sheet.getRangeList(finance.rangesDates).setNumberFormat(formats.date);

  if (response && response?.header) {
    CONFIG.func.endScript({
      script,
      start,
      sheet,
      removeDuplicates: true,
      emptyCols,
    });
  } else {
    CONFIG.func.endScript({
      script,
      start,
      message: "Нет данных - Отчёт о реализации товаров",
      messageType: 2,
    });
  }
}

function financeRealizationsPostingsData(data) {
  let { number, doc_date } = data?.header;

  let result = [];
  data?.rows.forEach(
    ({
      commission_ratio,
      delivery_commission,
      item,
      return_commission,
      row_number,
      order,
      legal_entity_document,
      seller_price_per_instance,
    }) => {
      result.push([
        doc_date,
        number,
        row_number,

        order?.posting_number,
        order?.created_date,

        item?.sku,
        item?.offer_id,
        item?.barcode,
        item?.name,

        seller_price_per_instance,
        commission_ratio,

        delivery_commission?.amount,
        delivery_commission?.bonus,
        delivery_commission?.commission,
        delivery_commission?.compensation,
        delivery_commission?.price_per_instance,
        delivery_commission?.quantity,
        delivery_commission?.standard_fee,
        delivery_commission?.bank_coinvestment,
        delivery_commission?.stars,
        delivery_commission?.pick_up_point_coinvestment,
        delivery_commission?.total,

        return_commission?.amount,
        return_commission?.bonus,
        return_commission?.commission,
        return_commission?.compensation,
        return_commission?.price_per_instance,
        return_commission?.quantity,
        return_commission?.standard_fee,
        return_commission?.bank_coinvestment,
        return_commission?.stars,
        return_commission?.pick_up_point_coinvestment,
        return_commission?.total,

        legal_entity_document?.number,
        legal_entity_document?.sale_date,
      ]);
    },
  );

  return result;
}

/**
 * @typedef {{
 *   from?: string;
 *   to?: string;
 *   operation_type?: [FinanceTransactionOperationType];
 *   posting_number?: number;
 *   page?: number;
 *   page_size?: number;
 *   transaction_type?: FinanceTransactionType;
 *   indexesToDelete?: Array<number>; // список столбцов для удаление
 *   minusDays?: boolean;
 *   dateColumnRange?: string; // A1Notation столбца с датой
 *   datesRange?: [string]; // столбцы с датами
 *   numberShortRange?: [string]; // столбцы к которым применить формат 0
 *   emptyCols?: boolean; // true, удалить пустые столбцы
 *   removeDuplicates?: boolean; // true, удалить дубликаты
 *   sheetName?: string; // название листа для вставки данных
 *   api?: boolean; // использовать Sheets API v4
 *   raw?: boolean; // вставлять данные в RAW формате
 * }} FinanceTransactionListOptions
 */

/**
 * Список транзакций (версия 3)
 * @see {@link https://docs.ozon.ru/api/seller/#operation/FinanceAPI_FinanceTransactionListV3 Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {FinanceTransactionListOptions} [options] параметры запроса и опции таблицы
 */
function financeTransactionListLoadGruppedOld(Seller, options = {}) {
  // Суммы транзакций https://docs.ozon.ru/api/seller/#operation/FinanceAPI_FinanceTransactionListV3
  const start = CONFIG.func.start();
  const script = financeTransactionListLoadGruppedOld.name;

  const {
    minusDays = 30,
    accumulate,
    full,
    api = true,
    raw,
    setHead,
    datesRange,
    datesFormat,
    numberShortRange,
    indexesToDelete = [],
    operations,
    formulas = [],
    sheetName,
    emptyCols,
    debug = context?.debug,
  } = options;

  let { dateOffsetFrom, dateOffsetTo } = options;

  options.operation_type =
    operations && operations !== "" ? extractKeysShort(operations) : null;

  if (debug) console.log(operations, { options });

  const transList = CONFIG.methods.seller.reports.finance.transactionList;
  const formats = CONFIG.formats;

  const shName = sheetName || transList.sheetGrupped;
  const sheet = setSheetNew(shName, transList.sheetColor, ss);

  if (!accumulate) rangeClear({ sheet });

  let lastRow = sheet.getLastRow();
  let flag = false;

  if (lastRow === 0) {
    flag = true;
    let header = full
      ? [transList.headerGruppedFull]
      : [transList.headerGrupped];
    if (indexesToDelete.length > 0)
      header = removeElementsByIndex(header, indexesToDelete);

    let headers = header.flat();

    if (formulas.length > 0) {
      headers = headers.concat(formulas);
    }

    sheet.appendRow(headers);
  }

  let numberRow = lastRow;
  if (lastRow > 1) {
    const minusDays_ = minusDays || getDaysToPreviousMonth(new Date()) - 1;
    console.log(`Минус дней: ${minusDays_}`);
    const result = getUpdateDateRow(sheet, lastRow, minusDays_, 1, 0, true);

    dateOffsetFrom = result.dateFrom;
    numberRow = result.numberRow;

    // rangeClear({ sheet, range: `A${numberRow}:X${sheet.getMaxRows()}` });
  }

  const givenDate = new Date(dateOffsetFrom);
  const currentDate = dateOffsetTo ? new Date(dateOffsetTo) : new Date();

  const yearMonthArray = financeTransactionListGruppedYearMonthArray(
    givenDate,
    currentDate,
  );
  const segments = financeTransactionListGruppedMonthSegmentsISO(
    givenDate,
    currentDate,
    null,
    null,
  );

  console.log(`Выгрзука за ${yearMonthArray.length} месяцев`);
  console.log(yearMonthArray);

  const copiedArray = [];

  const tmp = debug ? [] : null;

  segments.forEach((seg, index) => {
    const startMonth = seg.from;
    const endMonth = seg.to;

    `Транзакции появляются каждый день в 00:00:00.
Чтобы получить данные за целый месяц, нужно прописывать период с "2023-03-01T00:00:00Z" до "2023-03-31T23:59:59Z".`;

    console.log(
      `Запрос с ${startMonth} по ${endMonth}\n${new Date(
        startMonth,
      )} - ${new Date(endMonth)}`,
    );

    options.from = startMonth;
    options.to = endMonth;

    const response = Seller.financeTransactionList(options);

    debugSaveFileToDrive(`${script}_${index + 1}`, response);

    let result = financeTransactionListGruppedMapResponse(
      response,
      tmp,
      full,
      transList,
    );

    if (indexesToDelete.length > 0)
      result = removeElementsByIndex(result, indexesToDelete);

    console.log("Получено строк >>>", result.length);

    if (flag && result.length > 0) {
      console.log("lastRow >>>", lastRow, numberRow);

      // addDataToSheetOptimized({
      //   fromRow: numberRow ? numberRow : lastRow,
      //   lastRow,
      //   sheet,
      //   result,
      //   script,
      //   api,
      //   raw,
      //   setHead,
      //   start,
      // });

      // lastRow = sheet.getLastRow();

      lastRow = addDataToSheetAfterHeader_(
        numberRow ? numberRow : lastRow,
        lastRow,
        result,
        sheet,
        raw,
        script,
        start,
      );

      numberRow = null;
    }

    if (!flag && result.length > 0) {
      copiedArray.push(...result);
    }
  });

  if (!flag && copiedArray.length > 0) {
    lastRow = sheet.getLastRow();
    // addDataToSheetAfterHeader_(
    //   numberRow,
    //   lastRow,
    //   copiedArray,
    //   sheet,
    //   raw,
    //   script,
    //   start
    // );

    addDataToSheetOptimized({
      fromRow: numberRow,
      lastRow,
      sheet,
      result: copiedArray,
      script,
      api,
      raw,
      setHead,
      start,
    });
  }

  if (debug && tmp && tmp.length)
    debugSaveFileToDrive(`${script}_objects`, tmp);

  sheet
    .getRangeList(datesRange || transList.rangesDates)
    .setNumberFormat(datesFormat || formats.date);

  sheet
    .getRangeList(numberShortRange || transList.rangesNumber)
    .setNumberFormat(formats.number_short);

  sortDataBySheet(sheet, 1);

  CONFIG.func.endScript({
    script,
    start,
    sheet,
    emptyCols,
    removeDuplicates: true,
  });
}

/**
 * Список транзакций (версия 3), V2: период из dateOffsetFrom/To или max(A)−7 при accumulate.
 * @param {Seller} Seller
 * @param {FinanceTransactionListOptions} [options]
 */
function financeTransactionListLoadGrupped(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = financeTransactionListLoadGrupped.name;

  const {
    minusDays = 7,
    accumulate,
    full,
    api = true,
    raw,
    setHead,
    datesRange,
    datesFormat,
    numberShortRange,
    indexesToDelete = [],
    operations,
    formulas = [],
    sheetName,
    emptyCols,
    debug = context?.debug,
  } = options;

  let { dateOffsetFrom, dateOffsetTo } = options;

  options.operation_type =
    operations && operations !== "" ? extractKeysShort(operations) : null;

  if (debug) console.log(operations, { options });

  const transList = CONFIG.methods.seller.reports.finance.transactionList;
  const formats = CONFIG.formats;

  const shName = sheetName || transList.sheetGrupped;
  const sheet = setSheetNew(shName, transList.sheetColor, ss);

  if (!accumulate) rangeClear({ sheet });

  let lastRow = sheet.getLastRow();
  let flag = false;

  if (lastRow === 0) {
    flag = true;
    let header = full
      ? [transList.headerGruppedFull]
      : [transList.headerGrupped];
    if (indexesToDelete.length > 0)
      header = removeElementsByIndex(header, indexesToDelete);

    let headers = header.flat();

    if (formulas.length > 0) {
      headers = headers.concat(formulas);
    }

    sheet.appendRow(headers);
  }

  const toDate = dateOffsetTo ? new Date(dateOffsetTo) : new Date();
  let periodFrom;
  let numberRow = lastRow;

  if (accumulate && lastRow > 1) {
    const maxD = financeTransactionListGruppedSheetMaxDate(sheet, lastRow, 1);
    if (maxD) {
      periodFrom = new Date(maxD);
      periodFrom.setDate(periodFrom.getDate() - minusDays);
      numberRow = financeTransactionListGruppedNumberRowBeforePeriod(
        sheet,
        lastRow,
        1,
        periodFrom,
      );
    } else {
      periodFrom = dateOffsetFrom
        ? new Date(dateOffsetFrom)
        : new Date(filterDatefinanceTransactionListFrom);
      numberRow = lastRow;
    }
  } else {
    periodFrom = dateOffsetFrom
      ? new Date(dateOffsetFrom)
      : new Date(filterDatefinanceTransactionListFrom);
    if (lastRow > 1) {
      numberRow = financeTransactionListGruppedNumberRowBeforePeriod(
        sheet,
        lastRow,
        1,
        periodFrom,
      );
    }
  }

  const segments = financeTransactionListGruppedMonthSegmentsISO(
    periodFrom,
    toDate,
    periodFrom,
    toDate,
  );

  // yearMonthArray — только «какие календарные месяцы задели» (напр. 29.03–04.04 → март+апрель);
  // фактические окна API — в segments (усечены по суткам periodFrom/toDate).
  console.log(
    `Сегментов API ${segments.length} (лимит Ozon 1 мес/запрос, границы по dateOffsetFrom/To)`,
  );
  console.log(segments);

  const copiedArray = [];
  const tmp = debug ? [] : null;

  segments.forEach((seg, index) => {
    const startMonth = seg.from;
    const endMonth = seg.to;

    `Транзакции появляются каждый день в 00:00:00.
Чтобы получить данные за целый месяц, нужно прописывать период с "2023-03-01T00:00:00Z" до "2023-03-31T23:59:59Z".`;

    console.log(
      `Запрос с ${startMonth} по ${endMonth}\n${new Date(
        startMonth,
      )} - ${new Date(endMonth)}`,
    );

    options.from = startMonth;
    options.to = endMonth;

    const response = Seller.financeTransactionList(options);

    debugSaveFileToDrive(`${script}_${index + 1}_${response.length}`, response);

    let result = financeTransactionListGruppedMapResponse(
      response,
      tmp,
      full,
      transList,
    );

    if (indexesToDelete.length > 0)
      result = removeElementsByIndex(result, indexesToDelete);

    console.log("Получено строк >>>", result.length);

    if (flag && result.length > 0) {
      console.log("lastRow >>>", lastRow, numberRow);

      lastRow = addDataToSheetAfterHeader_(
        numberRow ? numberRow : lastRow,
        lastRow,
        result,
        sheet,
        raw,
        script,
        start,
      );

      numberRow = null;
    }

    if (!flag && result.length > 0) {
      copiedArray.push(...result);
    }
  });

  if (!flag && copiedArray.length > 0) {
    lastRow = sheet.getLastRow();

    addDataToSheetOptimized({
      fromRow: numberRow,
      lastRow,
      sheet,
      result: copiedArray,
      script,
      api,
      raw,
      setHead,
      start,
    });
  }

  if (debug && tmp && tmp.length)
    debugSaveFileToDrive(`${script}_objects`, tmp);

  sheet
    .getRangeList(datesRange || transList.rangesDates)
    .setNumberFormat(datesFormat || formats.date);

  sheet
    .getRangeList(numberShortRange || transList.rangesNumber)
    .setNumberFormat(formats.number_short);

  sortDataBySheet(sheet, 1);

  CONFIG.func.endScript({
    script,
    start,
    sheet,
    emptyCols,
    removeDuplicates: true,
  });
}

/**
 * Реестр продаж юридическим лицам
 * @param {Seller} Seller объект класса Seller
 */
function financeB2bSales(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = financeB2bSales.name;

  try {
    const {
      sleep,
      requestsPerMinute,
      emptyCols,
      api = true,
      raw = true,
      setHead = false,
    } = options;

    options.json = false;

    const code = Seller.financeB2bSales(options);
    const newfileId = Seller.reportGet(code, sleep, requestsPerMinute);

    const result = SpreadsheetApp.openById(newfileId)
      .getSheets()[0]
      .getDataRange()
      .getValues();

    Drive.Files.remove(newfileId);

    const main = CONFIG.methods.seller.reports.finance.b2bSales;
    const sheet = setSheetNew(main.sheet, main.sheetColor, ss);

    setSheetHead(sheet, true);

    addDataToSheetOptimized({
      fromRow: 1,
      lastRow: 1,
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
 * Реестр продаж юридическим лицам
 * @param {Seller} Seller объект класса Seller
 */
function financeMutualSettlement(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = financeMutualSettlement.name; // "reportStock";

  try {
    const {
      sleep,
      requestsPerMinute,
      emptyCols,
      api = true,
      raw = true,
      setHead = false,
    } = options;

    const code = Seller.financeMutualSettlementCreate(options);
    const newfileId = Seller.reportGet(code, sleep, requestsPerMinute);

    const result = SpreadsheetApp.openById(newfileId)
      .getSheets()[0]
      .getDataRange()
      .getValues();

    Drive.Files.remove(newfileId);

    const main = CONFIG.methods.seller.reports.finance.mutualSettlement;
    const sheet = setSheetNew(main.sheet, main.sheetColor, ss);

    setSheetHead(sheet, true);
    addDataToSheetOptimized({
      fromRow: 1,
      lastRow: 1,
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
 * Реестр продаж юридическим лицам
 * @param {Seller} Seller объект класса Seller
 */
function financeCompensation(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = financeCompensation.name;

  try {
    const {
      sleep,
      requestsPerMinute,
      emptyCols,
      api = true,
      raw = true,
      setHead = false,
    } = options;

    const code = Seller.financeCompensation(options);
    const newfileId = Seller.reportGet(code, sleep, requestsPerMinute);

    const result = SpreadsheetApp.openById(newfileId)
      .getSheets()[0]
      .getDataRange()
      .getValues();

    Drive.Files.remove(newfileId);

    const main = CONFIG.methods.seller.reports.finance.compensation;
    const sheet = setSheetNew(main.sheet, main.sheetColor, ss);

    setSheetHead(sheet, true);
    addDataToSheetOptimized({
      fromRow: 1,
      lastRow: 1,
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

// ###########################################################################################################
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ###########################################################################################################

function generateArrayOfDatesYYYYMM(startDate) {
  const start = new Date(startDate);
  const currentDate = new Date();
  const result = [];

  // Set to the beginning of the month
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  currentDate.setDate(1);
  currentDate.setMonth(currentDate.getMonth() - 1); // Go to the previous month

  while (start <= currentDate) {
    const year = start.getFullYear();
    const month = (start.getMonth() + 1).toString().padStart(2, "0");
    const formattedDate = `${year}-${month}`;

    result.push(formattedDate);

    // Move to the next month
    start.setMonth(start.getMonth() + 1);
  }

  return result;
}

/**
 * Список ключей месяцев YYYY-MM-01 между двумя датами (календарные месяцы включительно).
 * @param {Date} givenDate
 * @param {Date} currentDate
 * @return {string[]}
 */
function financeTransactionListGruppedYearMonthArray(givenDate, currentDate) {
  const yearMonthArray = [];
  const startYear = givenDate.getFullYear();
  const startMonth = givenDate.getMonth() + 1;
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth() + 1;

  for (let year = startYear; year <= currentYear; year++) {
    const start = year === startYear ? startMonth : 1;
    const end = year === currentYear ? currentMonth : 12;
    for (let month = start; month <= end; month++) {
      yearMonthArray.push(`${year}-${month.toString().padStart(2, "0")}-01`);
    }
  }
  return yearMonthArray;
}

/**
 * Границы суток для клипа периода (как границы месяца в выгрузке).
 * @param {Date} periodFromDate
 * @param {Date} periodToDate
 * @return {{ startMs: number, endMs: number }}
 */
function financeTransactionListGruppedClipBounds(periodFromDate, periodToDate) {
  const y1 = periodFromDate.getFullYear();
  const m1 = periodFromDate.getMonth();
  const d1 = periodFromDate.getDate();
  const startMs = new Date(
    new Date(y1, m1, d1, 0, 0, 0, 0) - tzoffset,
  ).getTime();
  const y2 = periodToDate.getFullYear();
  const m2 = periodToDate.getMonth();
  const d2 = periodToDate.getDate();
  const endMs = new Date(
    new Date(y2, m2, d2, 23, 59, 59, 999) - tzoffset,
  ).getTime();
  return { startMs, endMs };
}

/**
 * Сегменты from/to ISO по календарным месяцам. Без clip — полные месяцы; с clip — пересечение с сутками.
 * @param {Date} givenDate
 * @param {Date} currentDate
 * @param {Date|null} clipFrom
 * @param {Date|null} clipTo
 * @return {{ from: string, to: string }[]}
 */
function financeTransactionListGruppedMonthSegmentsISO(
  givenDate,
  currentDate,
  clipFrom,
  clipTo,
) {
  const yearMonthArray = financeTransactionListGruppedYearMonthArray(
    givenDate,
    currentDate,
  );
  const hasClip = clipFrom != null && clipTo != null;
  const clipBounds = hasClip
    ? financeTransactionListGruppedClipBounds(clipFrom, clipTo)
    : null;

  const segments = [];
  yearMonthArray.forEach((date) => {
    const [year_, month_, _] = date.split("-");

    const startMonth = new Date(
      new Date(year_, month_ - 1, 1, 0, 0, 0, 0) - tzoffset,
    ).toISOString();

    const endMonth = new Date(
      new Date(year_, month_ === 12 ? 12 : month_, 0, 23, 59, 59, 999) -
        tzoffset,
    ).toISOString();

    if (!hasClip) {
      segments.push({ from: startMonth, to: endMonth });
      return;
    }

    const sm = new Date(startMonth).getTime();
    const em = new Date(endMonth).getTime();
    const useFrom = Math.max(sm, clipBounds.startMs);
    const useTo = Math.min(em, clipBounds.endMs);
    if (useFrom > useTo) return;

    segments.push({
      from: new Date(useFrom).toISOString(),
      to: new Date(useTo).toISOString(),
    });
  });
  return segments;
}

/**
 * Максимальная дата в столбце (строки 2…lastRow).
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {number} lastRow
 * @param {number} col
 * @return {Date|null}
 */
function financeTransactionListGruppedSheetMaxDate(sheet, lastRow, col) {
  if (lastRow < 2) return null;
  const values = sheet.getRange(2, col, lastRow, col).getValues();
  let maxTs = -Infinity;
  for (let i = 0; i < values.length; i++) {
    const v = values[i][0];
    if (v === null || v === "") continue;
    const t = new Date(v).getTime();
    if (!isNaN(t) && t > maxTs) maxTs = t;
  }
  return maxTs === -Infinity ? null : new Date(maxTs);
}

/**
 * Строка-якорь для перезаписи: последняя строка с датой строго до начала periodFrom (как numberRow у getUpdateDateRow).
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {number} lastRow
 * @param {number} dateCol
 * @param {Date} periodFromDate
 * @return {number}
 */
function financeTransactionListGruppedNumberRowBeforePeriod(
  sheet,
  lastRow,
  dateCol,
  periodFromDate,
) {
  if (lastRow < 2) return 0;
  const { startMs } = financeTransactionListGruppedClipBounds(
    periodFromDate,
    periodFromDate,
  );
  const values = sheet.getRange(2, dateCol, lastRow, dateCol).getValues();
  let lastKeep = 1;
  for (let i = 0; i < values.length; i++) {
    const v = values[i][0];
    if (v === null || v === "") continue;
    const t = new Date(v).getTime();
    if (!isNaN(t) && t < startMs) lastKeep = i + 2;
  }
  return lastKeep;
}

/**
 * @param {object[]} response
 * @param {object[]|null} tmp
 * @param {boolean} full
 * @param {object} transList
 * @return {*[][]}
 */
function financeTransactionListGruppedMapResponse(
  response,
  tmp,
  full,
  transList,
) {
  let result = [];
  if (response && response.length > 1) {
    if (tmp) tmp.push(...response);

    response.forEach((item) => {
      const {
        operation_id,
        // operation_type,
        operation_date,
        operation_type_name,
        // delivery_charge,
        // return_delivery_charge,
        accruals_for_sale,
        sale_commission,
        amount,
        type,
        posting: {
          delivery_schema,
          order_date,
          posting_number,
          // warehouse_id,
        },
        services,
        items,
      } = item;

      // const op_type = transList.operationType[operation_type] || operation_type;
      const t_name = transList.transactionType[type] || type;

      const reportInfo = [
        operation_date,
        operation_id,
        operation_type_name,
        posting_number || null,
        order_date,
        delivery_schema,
        t_name,
      ];

      if (full) {
        const s = services.reduce((acc, obj) => {
          acc[obj.name] = obj.price;
          return acc;
        }, {});

        // const nameServices = [
        //   "Сборка заказа", // +S
        //   "Обработка отправления (Drop-off/Pick-up) (разбивается по товарам пропорционально количеству в отправлении)",
        //   "Магистраль", // +
        //   "Последняя миля (разбивается по товарам пропорционально доле цены товара в сумме отправления)", // +
        //   "Обратная магистраль", // +
        //   "Обработка возврата", // +
        //   "Обработка отмененного или невостребованного товара (разбивается по товарам в отправлении в одинаковой пропорции)",
        //   "Обработка невыкупленного товара",
        //   "Логистика", // +
        //   "Обратная логистика" // +
        // ];

        const fulfillment = s?.MarketplaceServiceItemFulfillment; // "Сборка заказа"

        // "Обработка отправления (Drop-off/Pick-up)"
        const dropoff =
          s?.MarketplaceServiceItemDropoff ||
          0 + s?.MarketplaceServiceItemDropoffPVZ ||
          0 + s?.MarketplaceServiceItemDropoffSC ||
          0 + s?.MarketplaceServiceItemPickup ||
          0 + s?.MarketplaceServiceItemDropoffPPZ ||
          0 + s?.MarketplaceServiceItemDropoffPPZ ||
          0;

        const directFlowTrans = s?.MarketplaceServiceItemDirectFlowTrans; // "Магистраль"

        const delivToCustomer =
          s?.MarketplaceServiceItemDelivToCustomer ||
          0 + s?.MarketplaceServiceItemRedistributionLastMileCourier ||
          0; // "Последняя миля"

        const returnFlowTrans = s?.MarketplaceServiceItemReturnFlowTrans; // "Обратная магистраль"

        // "Обработка возврата"
        const returnAfterDelivToCustomer =
          s?.MarketplaceServiceItemReturnAfterDelivToCustomer ||
          0 + s?.MarketplaceReturnAfterDeliveryCostItem ||
          0 + s?.MarketplaceServiceItemRedistributionReturnsPVZ ||
          0;

        // "Обработка отмен"
        const returnNotDelivToCustomer =
          s?.MarketplaceServiceItemReturnNotDelivToCustomer ||
          0 + s?.MarketplaceNotDeliveredCostItem ||
          0;

        const returnPartGoodsCustomer =
          s?.MarketplaceServiceItemReturnPartGoodsCustomer; // "Обработка невыкупа"

        // "Логистика"
        const directFlowLogistic =
          s?.MarketplaceServiceItemDirectFlowLogistic ||
          0 + s?.MarketplaceServiceItemDirectFlowLogisticVDC ||
          0;

        const returnFlowLogistic = s?.MarketplaceServiceItemReturnFlowLogistic; // "Обратная логистика"

        if (items && items.length) {
          const { uniqueItems, totalCount } =
            financeTransactionListGetUniqueItems(items);

          // const len = uniqueItems.reduce((acc, item) => acc + item.count, 0);
          uniqueItems.forEach(({ sku, name, count }) => {
            result.push([
              ...reportInfo,
              sku,
              name,
              count,
              (accruals_for_sale / totalCount) * count || null,
              accruals_for_sale && accruals_for_sale !== 0
                ? Math.abs(sale_commission) / accruals_for_sale
                : null,
              (sale_commission / totalCount) * count || null,

              (fulfillment / totalCount) * count || null,
              (dropoff / totalCount) * count || null,
              (directFlowTrans / totalCount) * count || null,
              (delivToCustomer / totalCount) * count || null,
              (returnFlowTrans / totalCount) * count || null,
              (returnAfterDelivToCustomer / totalCount) * count || null,
              (returnNotDelivToCustomer / totalCount) * count || null,
              (returnPartGoodsCustomer / totalCount) * count || null,
              (directFlowLogistic / totalCount) * count || null,
              (returnFlowLogistic / totalCount) * count || null,

              (amount / totalCount) * count || null,
            ]);
          });
        } else {
          result.push([
            ...reportInfo,
            null,
            null,
            null,
            accruals_for_sale || null,
            accruals_for_sale && accruals_for_sale !== 0
              ? Math.abs(sale_commission) / accruals_for_sale
              : null,
            sale_commission || null,

            fulfillment || null,
            dropoff || null,
            directFlowTrans || null,
            delivToCustomer || null,
            returnFlowTrans || null,
            returnAfterDelivToCustomer || null,
            returnNotDelivToCustomer || null,
            returnPartGoodsCustomer || null,
            directFlowLogistic || null,
            returnFlowLogistic || null,

            amount || null,
          ]);
        }
      } else {
        if (items && items.length) {
          const { uniqueItems, totalCount } =
            financeTransactionListGetUniqueItems(items);
          uniqueItems.forEach(({ sku, name, count }) => {
            result.push([
              ...reportInfo,
              sku,
              name,
              count,
              (accruals_for_sale / totalCount) * count || null,
              accruals_for_sale && accruals_for_sale !== 0
                ? Math.abs(sale_commission) / accruals_for_sale
                : null,
              (sale_commission / totalCount) * count || null,
              (amount / totalCount) * count || null,
            ]);
          });
        } else {
          result.push([
            ...reportInfo,
            null,
            null,
            null,
            accruals_for_sale || null,
            accruals_for_sale && accruals_for_sale !== 0
              ? Math.abs(sale_commission) / accruals_for_sale
              : null,
            sale_commission || null,
            amount || null,
          ]);
        }
      }
    });
  }
  return result;
}

function financeTransactionListGetUniqueItems(items) {
  const counts = new Map();
  let totalCount = 0;
  const uniqueItems = [];

  items.forEach((item) => {
    if (counts.has(item.sku)) {
      counts.get(item.sku).count++;
    } else {
      const newItem = Object.assign({}, item, { count: 1 });
      counts.set(item.sku, newItem);
      uniqueItems.push(newItem);
    }
    totalCount++;
  });

  return { uniqueItems, totalCount };
}

/**
 * @typedef {{
 *   from?: string;
 *   to?: string;
 *   posting_number?: number;
 *   transaction_type?: FinanceTransactionType;
 * }} FinanceTransactionTotalsOptions
 */

/**
 * Суммы транзакций
 * @see {@link https://docs.ozon.ru/api/seller/#operation/FinanceAPI_FinanceTransactionTotalV3 Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {FinanceTransactionTotalsOptions} [options] параметры запроса
 */
function financeTransactionTotals(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = financeTransactionTotals.name;

  try {
    const {
      sheetName,
      api = true,
      raw = false,
      setHead = false,
      emptyCols,
    } = options;

    const totals = CONFIG.methods.seller.reports.finance.transactionTotals;
    const header = totals.header;
    const sheet = setSheetNew(sheetName || totals.sheet, totals.sheetColor, ss);
    setSheetHead(sheet, true);

    const response = Seller.financeTransactionTotals(options);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (!Object.keys(response).length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных - Суммы транзакций",
        messageType: 2,
      });
    }

    const result = [
      [
        options?.from
          ? new Date(options.from).toLocaleDateString("ru")
          : new Date(filterDateFromStartYear).toLocaleDateString("ru"),
        options?.to
          ? new Date(options.to).toLocaleDateString("ru")
          : new Date(filterDateToNow).toLocaleDateString("ru"),
        response.accruals_for_sale,
        response.sale_commission,
        response.processing_and_delivery,
        response.refunds_and_cancellations,
        response.services_amount,
        response.compensation_amount,
        response.money_transfer,
        response.others_amount,
      ],
    ];

    result.unshift(header);

    debugLog("Обработанный:", result, 2);

    addDataToSheetOptimized({
      fromRow: -1,
      lastRow: 1,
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

// ###########################################################################################################
// НАЧИСЛЕНИЯ — wide expand как expand_oz_finance_accrual_wide + Excel «Отчет по товарам»
// ###########################################################################################################

// const ACCRUAL_CATEGORY_RU = Object.freeze({
//   POSTING: "По отправлению",
//   ITEM: "По товару",
//   NON_ITEM: "По услуге",
// });

const POSTING_FEE_TYPE_DELIVERED = "Доставка покупателю";
const POSTING_FEE_TYPE_DELIVERED_REVERSAL =
  "Доставка покупателю — отмена начисления";
const POSTING_FEE_TYPE_RETURN_LOGISTICS =
  "Доставка и обработка возврата, отмены, невыкупа";
const POSTING_FEE_TYPE_RETURN_RECEIPT =
  "Получение возврата, отмены, невыкупа от покупателя";

/** fee_type_id → svc_* (src/etl/transformer_oz_seller.py FinanceAccrualFeeTypeToSvc) */
const FinanceAccrualFeeTypeToSvc = Object.freeze({
  21: "svc_fulfillment",
  16: "svc_dropoff",
  17: "svc_dropoff",
  42: "svc_dropoff",
  73: "svc_direct_flow_trans",
  2: "svc_return_flow_trans",
  28: "svc_deliv_to_customer",
  29: "svc_deliv_to_customer",
  30: "svc_deliv_to_customer",
  98: "svc_deliv_to_customer",
  32: "svc_direct_flow_logistic",
  101: "svc_direct_flow_logistic",
  59: "svc_return_flow_logistic",
  6: "svc_return_not_deliv",
  9: "svc_return_after_deliv",
  40: "svc_return_part_goods",
  45: "svc_return_after_deliv",
});

const SVC_FIELD_NAMES = [
  "svc_fulfillment",
  "svc_dropoff",
  "svc_direct_flow_trans",
  "svc_deliv_to_customer",
  "svc_return_flow_trans",
  "svc_return_after_deliv",
  "svc_return_not_deliv",
  "svc_return_part_goods",
  "svc_direct_flow_logistic",
  "svc_return_flow_logistic",
];

// const CONFIG = {
//   methods: {
//     seller: {
//       reports: {
//         finance: {
//           accrualByDay: {
//             sheet: "Начисления (new)",
//             rangesDates: ["A:A"],
//             rangesNumber: ["B:B", "G:G", "H:H", "I:I"],
//             range: "A1:ZZ",
//             sheetColor: "#00c1ff",
//             pasteRanges: ["C:C"],
//             pasteRangesNumber: ["W:W"],
//             header: [
//               ["operation_date", "Дата начисления"],
//               ["operation_id", "ID начисления"],
//               ["posting_number", "Номер отправления"],
//               ["delivery_schema", "Схема доставки"],
//               ["accrued_category_name", "Категория начисления"],
//               ["fee_type_name", "Тип услуги"],
//               ["sku", "Ozon SKU id"],
//               ["item_count", "Количество"],
//               ["delivery_speed", "Среднее время доставки, часы"],
//               [
//                 "accruals_for_sale",
//                 "Стоимость товаров с учётом скидок продавца",
//               ],
//               ["commission_rate", "Ставка комиссии"],
//               [
//                 "sale_commission",
//                 "Комиссия за продажу или возврат комиссии за продажу",
//               ],
//               ["svc_fulfillment", "Сборка заказа"],
//               [
//                 "svc_dropoff",
//                 "Обработка отправления (Drop-off/Pick-up)",
//               ],
//               ["svc_direct_flow_trans", "Магистраль"],
//               ["svc_deliv_to_customer", "Последняя миля"],
//               ["svc_return_flow_trans", "Обратная магистраль"],
//               ["svc_return_after_deliv", "Обработка возврата"],
//               [
//                 "svc_return_not_deliv",
//                 "Обработка отмененного или невостребованного товара",
//               ],
//               [
//                 "svc_return_part_goods",
//                 "Обработка невыкупленного товара",
//               ],
//               ["svc_direct_flow_logistic", "Логистика"],
//               ["svc_return_flow_logistic", "Обратная логистика"],
//               ["amount", "Итоговая сумма операции"],
//             ],
//           },
//         },
//       },
//     },
//   },
// };

// ###########################################################################################################
// НАЧИСЛЕНИЯ
// ###########################################################################################################

/**
 * @param {Array<[string, string]>} header — пары [ключ, заголовок]
 * @returns {{ keys: string[], labels: string[], keyIndex: Record<string, number> }}
 */
function resolveFinanceAccrualHeader(header) {
  const columns = header;
  const keys = [];
  const labels = [];
  const keyIndex = {};

  columns.forEach(([key, label], i) => {
    keys.push(key);
    labels.push(label);
    keyIndex[key] = i;
  });

  return { keys, labels, keyIndex };
}

const money = (m) =>
  m?.amount == null || m.amount === "" ? null : Number(m.amount);

function safeRate(saleCommission, accrualsForSale) {
  if (accrualsForSale == null || accrualsForSale === 0) return null;
  return Math.abs(saleCommission) / accrualsForSale;
}

function fmtDeliverySchema(schema) {
  return schema ? String(schema).toUpperCase() : "";
}

function emptySvc() {
  return Object.fromEntries(SVC_FIELD_NAMES.map((k) => [k, null]));
}

function addFeeSvc(svc, typeId, amount) {
  if (amount == null || amount === 0) return;
  const col = FinanceAccrualFeeTypeToSvc[typeId];
  if (!col) return;
  svc[col] = (svc[col] ?? 0) + amount;
}

function scaleSvc(svc, ratio) {
  const out = emptySvc();
  for (const k of SVC_FIELD_NAMES) {
    out[k] = svc[k] == null ? null : svc[k] * ratio;
  }
  return out;
}

function accrualTotalAmount(accrual) {
  return money(accrual.total_amount);
}

function splitAccrualAmount(total, index, count) {
  if (total == null || count <= 0) return null;
  if (count === 1) return total;
  return total / count;
}

function dominantFeeTypeId(fees) {
  let bestId = 0;
  let bestAbs = 0;
  for (const [typeId, amount] of fees) {
    if (!typeId) continue;
    const absAmt = amount == null ? 0 : Math.abs(amount);
    if (absAmt > bestAbs) {
      bestAbs = absAmt;
      bestId = typeId;
    }
  }
  if (bestId) return bestId;
  for (const [typeId] of fees) {
    if (typeId) return typeId;
  }
  return 0;
}

const POSTING_RETURN_LOGISTICS_TYPE_IDS = new Set(
  Object.keys(FinanceAccrualFeeTypeToSvc)
    .map(Number)
    .filter((id) => id !== 101),
);

function dominantFeeTypeName(typeMap, fees) {
  let bestId = 0;
  let bestAbs = 0;
  for (const [typeId, amount] of fees) {
    if (!typeId) continue;
    const absAmt = amount == null ? 0 : Math.abs(amount);
    if (absAmt > bestAbs) {
      bestAbs = absAmt;
      bestId = typeId;
    }
  }
  if (bestId && typeMap.get(bestId)) return typeMap.get(bestId);
  for (const [typeId] of fees) {
    if (typeMap.get(typeId)) return typeMap.get(typeId);
  }
  return null;
}

function isReturnCommission(commission) {
  if (!commission) return false;
  for (const key of ["seller_price", "sale_amount", "sale_price"]) {
    const val = money(commission[key]);
    if (val != null && val < 0) return true;
  }
  const saleComm =
    money(commission.commission) ?? money(commission.sale_commission);
  return saleComm != null && saleComm > 0;
}

function deliveryIsEmpty(product) {
  const delivery = product.delivery;
  if (!delivery) return true;
  return !(delivery.services && delivery.services.length);
}

function deliveryServicesNetPositive(product) {
  const services = product.delivery?.services ?? [];
  if (!services.length) return false;
  let total = 0;
  let found = false;
  for (const svcItem of services) {
    const amount = money(svcItem.accrued);
    if (amount != null) {
      total += amount;
      found = true;
    }
  }
  return found && total > 0;
}

function postingFeeTypeName(product, serviceFees, typeMap, accrualTotal) {
  const commission = product.commission;
  if (deliveryIsEmpty(product)) {
    if (isReturnCommission(commission)) return POSTING_FEE_TYPE_RETURN_RECEIPT;
    if (commission && accrualTotal != null && accrualTotal > 0) {
      return POSTING_FEE_TYPE_DELIVERED;
    }
    return dominantFeeTypeName(typeMap, serviceFees);
  }
  if (commission && accrualTotal != null && accrualTotal > 0) {
    return POSTING_FEE_TYPE_DELIVERED;
  }
  if (commission && deliveryServicesNetPositive(product)) {
    return POSTING_FEE_TYPE_DELIVERED_REVERSAL;
  }
  if (!commission) {
    const domId = dominantFeeTypeId(serviceFees);
    if (POSTING_RETURN_LOGISTICS_TYPE_IDS.has(domId)) {
      return POSTING_FEE_TYPE_RETURN_LOGISTICS;
    }
    return dominantFeeTypeName(typeMap, serviceFees);
  }
  return POSTING_FEE_TYPE_RETURN_LOGISTICS;
}

function resolvePostingDeliverySpeed(posting) {
  const speed = posting?.delivery_speed;
  return speed == null ? null : Number(speed);
}

function deliverySpeedForLogisticsRow(speed, svcDirectFlowLogistic) {
  if (speed == null) return null;
  if (svcDirectFlowLogistic == null || svcDirectFlowLogistic === 0) return null;
  return speed;
}

function postingWideSplits(products) {
  const count = products.length;
  if (!count) return [];

  let totalSeller = 0;
  let totalCommission = 0;
  let sellerFound = false;
  let commFound = false;
  const svcTotal = emptySvc();

  for (const product of products) {
    const comm = product.commission ?? {};
    const sp = money(comm.seller_price);
    const sc = money(comm.commission) ?? money(comm.sale_commission);
    if (sp != null) {
      totalSeller += sp;
      sellerFound = true;
    }
    if (sc != null) {
      totalCommission += sc;
      commFound = true;
    }
    for (const svcItem of product.delivery?.services ?? []) {
      addFeeSvc(svcTotal, svcItem.type_id ?? 0, money(svcItem.accrued));
    }
  }

  const ratio = 1 / count;
  const accruals = sellerFound ? totalSeller * ratio : null;
  const commission = commFound ? totalCommission * ratio : null;
  const rate = accruals != null ? safeRate(commission ?? 0, accruals) : null;
  const svcSplit = scaleSvc(svcTotal, ratio);
  const rowTuple = [accruals, commission, rate, svcSplit];
  return Array.from({ length: count }, () => rowTuple);
}

function itemEntryFeeTotal(entry) {
  let total = 0;
  let found = false;
  for (const fee of entry.fees ?? []) {
    const amount = money(fee.accrued);
    if (amount != null) {
      total += amount;
      found = true;
    }
  }
  return found ? total : null;
}

function itemAmountSplits(entries, total) {
  if (entries.length <= 1) return [total];
  const amounts = entries.map((entry) => itemEntryFeeTotal(entry));
  if (amounts.every((a) => a != null)) return amounts;
  return entries.map((_, idx) =>
    splitAccrualAmount(total, idx, entries.length),
  );
}

function emptyWideRow(keys) {
  return Object.fromEntries(keys.map((k) => [k, ""]));
}

function fillWideRow(row, svc) {
  for (const k of SVC_FIELD_NAMES) {
    row[k] = svc[k];
  }
  return row;
}

/**
 * Wide expand: одна строка на (accrual_id, sku), fee_type_id → svc_*.
 * Аналог expand_oz_finance_accrual_wide (без postings API, item_count=1).
 */
function expandAccrualWideRows(accrual, typeMap, keys) {
  const category = accrual.accrued_category ?? "";
  const operationId = accrual.accrual_id;
  const operationDate = accrual.date;
  const unitNumber = accrual.unit_number ?? "";
  const accrualTotal = accrualTotalAmount(accrual);
  const rows = [];

  if (category === "POSTING") {
    const posting = accrual.posting ?? {};
    const deliverySchema = posting.delivery_schema;
    const products = posting.products ?? [];
    const productCount = products.length || 1;
    const moneySplits = postingWideSplits(products);
    const postingSpeed = resolvePostingDeliverySpeed(posting);

    products.forEach((product, idx) => {
      const sku = product.sku ?? 0;
      const [accrualsForSale, saleCommission, commissionRate, svc] =
        moneySplits[idx] ?? [null, null, null, emptySvc()];
      const serviceFees = (product.delivery?.services ?? []).map((svcItem) => [
        Number(svcItem.type_id ?? 0),
        money(svcItem.accrued),
      ]);

      const row = emptyWideRow(keys);
      row.operation_date = operationDate;
      row.operation_id = operationId;
      row.posting_number = unitNumber;
      row.delivery_schema = fmtDeliverySchema(deliverySchema);
      row.accrued_category_name = FinanceAccrualCategory.POSTING;
      row.fee_type_name = postingFeeTypeName(
        product,
        serviceFees,
        typeMap,
        accrualTotal,
      );
      row.sku = sku || "";
      row.item_count = 1;
      row.delivery_speed = deliverySpeedForLogisticsRow(
        postingSpeed,
        svc.svc_direct_flow_logistic,
      );
      row.accruals_for_sale = accrualsForSale;
      row.commission_rate = commissionRate;
      row.sale_commission = saleCommission;
      row.amount = splitAccrualAmount(accrualTotal, idx, productCount);
      fillWideRow(row, svc);
      rows.push(row);
    });
    return rows;
  }

  if (category === "ITEM") {
    const entries = accrual.item_fees?.fees ?? [];
    const amountSplits = itemAmountSplits(entries, accrualTotal);
    entries.forEach((entry, idx) => {
      const sku = entry.sku ?? 0;
      const svc = emptySvc();
      const serviceFees = [];
      for (const fee of entry.fees ?? []) {
        const typeId = Number(fee.type_id ?? 0);
        const amount = money(fee.accrued);
        serviceFees.push([typeId, amount]);
        addFeeSvc(svc, typeId, amount);
      }
      const row = emptyWideRow(keys);
      row.operation_date = operationDate;
      row.operation_id = operationId;
      row.posting_number = unitNumber;
      row.accrued_category_name = FinanceAccrualCategory.ITEM;
      row.fee_type_name = dominantFeeTypeName(typeMap, serviceFees);
      row.sku = sku || "";
      row.item_count = "";
      row.delivery_speed = "";
      row.amount = amountSplits[idx] ?? accrualTotal;
      fillWideRow(row, svc);
      rows.push(row);
    });
    return rows;
  }

  if (category === "NON_ITEM") {
    const nonItem = accrual.non_item_fee ?? {};
    const typeId = Number(nonItem.type_id ?? 0);
    const feeAmount = money(nonItem.accrued);
    const svc = emptySvc();
    addFeeSvc(svc, typeId, feeAmount);
    const row = emptyWideRow(keys);
    row.operation_date = operationDate;
    row.operation_id = operationId;
    row.posting_number = unitNumber;
    row.accrued_category_name = FinanceAccrualCategory.NON_ITEM;
    row.fee_type_name = dominantFeeTypeName(typeMap, [[typeId, feeAmount]]);
    row.sku = 0;
    row.item_count = "";
    row.delivery_speed = "";
    row.amount = accrualTotal;
    fillWideRow(row, svc);
    rows.push(row);
  }

  return rows;
}

function dateRangeInclusive(dateFrom, dateTo, timeZone = "Europe/Moscow") {
  const dates = [];
  const cur = new Date(dateFrom);
  const end = new Date(dateTo);

  if (isNaN(cur.getTime()) || isNaN(end.getTime())) return [];

  // Приводим к форматированной дате в нужной таймзоне
  let currentStr = Utilities.formatDate(cur, timeZone, "yyyy-MM-dd");
  const endStr = Utilities.formatDate(end, timeZone, "yyyy-MM-dd");

  while (currentStr <= endStr) {
    dates.push(currentStr);
    // «Прибавляем» день
    const [year, month, day] = currentStr.split("-").map(Number);
    const next = new Date(Date.UTC(year, month - 1, day + 1)); // +1 день, но всё ещё в UTC

    currentStr = Utilities.formatDate(next, timeZone, "yyyy-MM-dd");
  }

  return dates;
}

function buildTypeDescriptionMap(types) {
  return new Map(
    (types ?? []).filter((t) => t.id != null).map((t) => [t.id, t.description]),
  );
}

function rowsToMatrix(rows, keys) {
  return rows.map((row) =>
    keys.map((k) => (row[k] === null || row[k] === undefined ? "" : row[k])),
  );
}

function financeAccrualRowKey(row, keyIndex) {
  const cell = (key) => {
    const i = keyIndex[key];
    return i === undefined ? "" : String(row[i] ?? "");
  };
  return `${cell("operation_date")}|${cell("operation_id")}|${cell("sku")}`;
}

function matrixRowsEqual(a, b) {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    if (String(a[i] ?? "") !== String(b[i] ?? "")) return false;
  }
  return true;
}

function splitAccrualForSheet(
  existingRows,
  newRows,
  keyIndex,
  dataStartRow = 2,
) {
  const existingMap = new Map();
  existingRows.forEach((row, i) => {
    existingMap.set(financeAccrualRowKey(row, keyIndex), {
      sheetRow: dataStartRow + i,
      row,
    });
  });

  const toAppend = [];
  const toUpdate = [];

  for (const row of newRows) {
    const key = financeAccrualRowKey(row, keyIndex);
    const ex = existingMap.get(key);
    if (!ex) {
      toAppend.push(row);
    } else if (!matrixRowsEqual(ex.row, row)) {
      toUpdate.push({ sheetRow: ex.sheetRow, values: row });
    }
  }

  return { toAppend, toUpdate };
}

/**
 * Проверяет, что даты не раньше 2022-01-01 (UTC)
 * @param {string|null} dateFrom
 * @param {string|null} dateTo
 * @param {string} functionName
 * @param {Date} [minDate=new Date("2022-01-01T00:00:00Z")]
 */
function validateDateRange(
  dateFrom,
  dateTo,
  functionName,
  minDate = new Date("2022-01-01T00:00:00Z"),
) {
  const checkDate = (date, fieldName) => {
    if (!date) return; // разрешаем отсутствие

    const parsed = new Date(date);
    if (isNaN(parsed.getTime())) {
      throw new Error(
        `Неверный формат даты «${date}» в «${functionName}» (поле: ${fieldName})`,
      );
    }
    if (parsed < minDate) {
      throw new Error(
        `Дата «${date}» (поле: ${fieldName}) раньше ${minDate.toISOString().slice(0, 10)}. ` +
          `Минимальная допустимая дата: ${minDate.toISOString().slice(0, 10)}`,
      );
    }
  };

  checkDate(dateFrom, "dateFrom");
  checkDate(dateTo, "dateTo");
}

/**
 * Получить начисления за день
 * @see {@link https://docs.ozon.ru/api/seller/#operation/GetFinanceAccrualByDay Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {object} [options]
 * @param {Array<[string, string]>} [options.header] — колонки [ключ, заголовок]; иначе main.header из CONFIG
 */
function financeAccrualByDay(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = financeAccrualByDay.name;

  try {
    const {
      sheetName,
      accumulate,
      formulas=[],
      api = true,
      raw = false,
      setHead = false,
      emptyCols,
      header: headerOption,
    } = options;

    let { dateFrom, dateTo } = options;
    validateDateRange(dateFrom, dateTo, script);

    const main = CONFIG.methods.seller.reports.finance.accrualByDay;
    const formats = CONFIG.formats;

    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);

    if (!accumulate) rangeClear({ sheet });

    const { keys, labels, keyIndex } = resolveFinanceAccrualHeader(
      headerOption ?? main.header,
    );

    let headers = labels;
    let lastRow = sheet.getLastRow();

    if (lastRow === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
      lastRow++;
    }

    let numberRow = lastRow;

    const response = [];

    const dates = dateRangeInclusive(dateFrom, dateTo);

    console.log(dates);

    dates.forEach((date) => {
      response.push(...Seller.financeAccrualByDay({ date }));
    });

    debugLog("Ответ:", response, 1);

    if (!response.length) {
      CONFIG.func.endScript({ script, start, message: "Нет данных" });
    }

    debugSaveFileToDrive(script, response);

    const responseTypes = Seller.financeAccrualTypes();
    debugSaveFileToDrive("financeAccrualTypes", responseTypes);

    const typeMap = buildTypeDescriptionMap(responseTypes);
    const flatRows = response.flatMap((a) =>
      expandAccrualWideRows(a, typeMap, keys),
    );
    const result = rowsToMatrix(flatRows, keys);

    addDataToSheetOptimized({
      fromRow: numberRow,
      lastRow,
      sheet,
      result,
      script,
      api,
      raw,
      setHead,
      start,
    });

    // const dataStartRow = 2;
    // const existingRows =
    //   lastRow >= dataStartRow
    //     ? sheet
    //         .getRange(dataStartRow, 1, lastRow - dataStartRow + 1, keys.length)
    //         .getValues()
    //     : [];

    // const { toAppend, toUpdate } = splitAccrualForSheet(
    //   existingRows,
    //   result,
    //   keyIndex,
    //   dataStartRow,
    // );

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
