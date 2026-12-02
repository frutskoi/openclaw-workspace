/**
 * @typedef {{
 *  warehouse_type?: string;
 *  limit?: number;
 *  offset?: number;
 *  sheetName?: string; // название листа для вставки данных
 *  accumulate?: boolean; // true, если очищать лист перед вставкой
 *  storeName?: string; // название магазина
 *  storeId?: number; // название магазина
 *  formatUpdatedDate?: string; // офрмат даты Обновлено, например:"dd.MM.yyyy"
 *  aboveZero?: boolean; // только значения > 0
 *  api?: boolean; // использовать Sheets API v4
 *  raw?: boolean; // вставлять данные в RAW формате
 *  emptyCols?: boolean; // true, удалить пустые столбцы, если false, не удлаять столбцы
 * }} StockOnWarehousesReportOptions
 */

/**
 * Отчёт по остаткам и товарам (версия 2)
 * @see {@link https://docs.ozon.ru/api/seller/?utm_source=tg_seller_bot#operation/AnalyticsAPI_AnalyticsGetStockOnWarehousesV2 Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {StockOnWarehousesReportOptions} [options] параметры запроса
 */
function analyticsStockOnWarehousesReport(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = analyticsStockOnWarehousesReport.name;

  try {
    const {
      cluster = false,
      sheetName,
      storeId,
      storeName,
      accumulate = false,
      emptyCols,
      api = true,
      raw = true,
      aboveZero,
      formulas = [],
      formatUpdatedDate,
      debug = context?.debug,
    } = options;

    const format = CONFIG.formats;
    const main = CONFIG.methods.seller.reports.analytics.stockOnWarehouses;

    const header =
      storeId && storeName
        ? Object.values(main.header).concat("Магазин id", "Магазин")
        : cluster
          ? Object.values(main.header).concat("Кластер")
          : Object.values(main.header);

    const sheet = setSheetNew(sheetName || main.sheet, main.sheetColor, ss);

    if (!accumulate) setSheetHead(sheet, true);

    let lastRow = sheet.getLastRow();

    if (lastRow === 0) {
      let headers = header;
      if (formulas.length > 0) {
        headers = header.concat(formulas);
      }

      sheet.appendRow(headers);
      lastRow++;
    }

    const response = Seller.analyticsStockOnWarehousesReport(options);
    debugLog("Ответ:", response, 1);

    if (response && response.length) {
      debugSaveFileToDrive(script, response);
      const clusters = cluster ? clustersFbo(Seller) : null;

      if (debug) console.log(clusters);

      const updated_at = dateStrToFormatDate(
        new Date(),
        formatUpdatedDate || format.datehhmmss,
      );

      let result = response.map(
        ({
          sku,
          item_code,
          item_name,
          free_to_sell_amount,
          promised_amount,
          reserved_amount,
          warehouse_name,
        }) => {
          const stock = [
            updated_at,
            sku,
            item_code,
            item_name,
            free_to_sell_amount,
            promised_amount,
            reserved_amount,
            warehouse_name,
          ];

          if (cluster)
            stock.push(
              clusters[warehouse_name.toLowerCase()] || "!!! Нет кластера",
            );

          if (storeId && storeName) stock.push(storeId, storeName);

          return stock;
        },
      );

      if (aboveZero)
        result = result.filter((el) =>
          el.some((value, index) => index >= 4 && index <= 6 && value > 0),
        );

      debugLog("Обработанный:", result);

      addDataToSheetFirstRow_(
        api ? 1 : 0,
        result,
        sheet,
        raw,
        script,
        lastRow + 1,
      );

      sheet
        .getRangeList(main.rangeDate)
        .setNumberFormat(formatUpdatedDate || format.date);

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
        message: "Нет данных",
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
 * @typedef {{
 *  sku?: Array<string>;
 *  limit?: number;
 *  offset?: number;
 *  sheetName?: string; // название листа для вставки данных
 *  storeName?: string; // название магазина
 *  storeId?: number; // название магазина
 *  formatUpdatedDate?: string; // офрмат даты Обновлено, например:"dd.MM.yyyy"
 *  api?: boolean; // использовать Sheets API v4
 *  raw?: boolean; // вставлять данные в RAW формате
 *  emptyCols?: boolean; // true, удалить пустые столбцы, если false, не удлаять столбцы
 * }} TurnoverStocksReportOptions
 */

/**
 * Оборачиваемость товара FBO
 * @see {@link https://docs.ozon.ru/api/seller/#operation/AnalyticsAPI_StocksTurnover Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {TurnoverStocksReportOptions} [options] параметры запроса
 */
function analyticsTurnoverStocksReport(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = analyticsTurnoverStocksReport.name;

  try {
    const {
      sheetName,
      storeId,
      formatUpdatedDate,
      accumulate = false,
      storeName,
      emptyCols,
      api = true,
      raw = true,
      formulas = [],
    } = options;

    const format = CONFIG.formats;
    const main = CONFIG.methods.seller.reports.analytics.turnoverStocks;

    let headers =
      storeId && storeName
        ? Object.values(main.header).concat("Магазин id", "Магазин")
        : Object.values(main.header);

    const sheet = setSheetNew(sheetName || main.sheet, main.sheetColor, ss);

    if (!accumulate) setSheetHead(sheet, true);
    let lastRow = sheet.getLastRow();

    if (lastRow === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
      lastRow++;
    }

    const response = Seller.analyticsTurnoverStocksReport(options);
    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (response && response.length) {
      const updated_at = dateStrToFormatDate(
        new Date(),
        formatUpdatedDate || format.datehhmmss,
      );

      let result = response.map(
        ({
          sku,
          offer_id,
          name,
          current_stock,
          ads,
          idc,
          turnover,
          idc_grade,
          turnover_grade,
        }) => {
          const stock = [
            updated_at,
            sku,
            offer_id,
            name,
            current_stock,
            ads,
            idc,
            turnover,
            TurnoverStocksGrade[idc_grade] || idc_grade,
            TurnoverStocksGrade[turnover_grade] || turnover_grade,
          ];

          if (storeId && storeName) stock.push(storeId, storeName);

          return stock;
        },
      );

      debugLog("Обработанный:", result);

      addDataToSheetFirstRow_(
        api ? 1 : 0,
        result,
        sheet,
        raw,
        script,
        lastRow + 1,
      );

      sheet
        .getRangeList(main.rangeDate)
        .setNumberFormat(formatUpdatedDate || format.date);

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
        message: "Нет данных",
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
 * Управление остатками
 * @param {Seller} Seller объект класса Seller
 */
function analyticsManageStocks(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = analyticsManageStocks.name;

  try {
    const {
      sheetName,
      storeId,
      formatUpdatedDate,
      accumulate = false,
      storeName,
      emptyCols,
      api = true,
      raw = true,
      formulas = [],
    } = options;

    const format = CONFIG.formats;
    const main = CONFIG.methods.seller.reports.analytics.manageStocks;

    let headers =
      storeId && storeName
        ? Object.values(main.header).concat("Магазин id", "Магазин")
        : Object.values(main.header);

    const sheet = setSheetNew(sheetName || main.sheet, main.sheetColor, ss);

    if (!accumulate) setSheetHead(sheet, true);
    let lastRow = sheet.getLastRow();

    if (lastRow === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
      lastRow++;
    }

    const response = Seller.analyticsManageStocks(options);
    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (response && response.length) {
      const updated_at = dateStrToFormatDate(
        new Date(),
        formatUpdatedDate || format.datehhmmss,
      );

      let result = response.map(
        ({
          sku,
          offer_id,
          name,
          warehouse_name,
          defect_stock_count,
          expiring_stock_count,
          valid_stock_count,
          waitingdocs_stock_count,
        }) => {
          const stock = [
            updated_at,
            sku,
            offer_id,
            name,
            warehouse_name,
            valid_stock_count,
            waitingdocs_stock_count,
            defect_stock_count,
            expiring_stock_count,
          ];

          if (storeId && storeName) stock.push(storeId, storeName);

          return stock;
        },
      );

      debugLog("Обработанный:", result);

      addDataToSheetFirstRow_(
        api ? 1 : 0,
        result,
        sheet,
        raw,
        script,
        lastRow + 1,
      );

      sheet
        .getRangeList(main.rangeDate)
        .setNumberFormat(formatUpdatedDate || format.date);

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
        message: "Нет данных",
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
 * Получить аналитику по остаткам
 * @param {Seller} Seller объект класса Seller
 */
function analyticsStocks(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = analyticsStocks.name;

  try {
    const {
      sheetName,
      storeId,
      formatUpdatedDate,
      accumulate = false,
      indexesToDelete = [],
      storeName,
      emptyCols,
      api = true,
      raw = true,
      formulas = [],
    } = options;

    const format = CONFIG.formats;
    const main = CONFIG.methods.seller.reports.analytics.stocks;

    let headers =
      storeId && storeName
        ? Object.values(main.header).concat("Магазин id", "Магазин")
        : Object.values(main.header);

    const sheet = setSheetNew(sheetName || main.sheet, main.sheetColor, ss);

    if (!accumulate) setSheetHead(sheet, true);
    let lastRow = sheet.getLastRow();

    if (lastRow === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      if (indexesToDelete && indexesToDelete.length > 0)
        headers = removeElementsByIndex(headers, indexesToDelete);

      sheet.appendRow(headers);
      lastRow++;
    }

    const products = Seller.productsList({
      visibility: "VISIBLE_WITH_FBO_STOCK",
    });

    debugSaveFileToDrive(`productsList`, products);

    const offerIds = products.map(({ offer_id }) => offer_id);
    const uniqueArray = [...new Set(offerIds)];
    const results = [];
    chunkArray(uniqueArray, 1000).forEach((offer_id) => {
      const productInfoOptions = { offer_id };
      results.push(...Seller.productListInfo(productInfoOptions));
    });

    debugSaveFileToDrive(`productListInfo`, results);

    const skus = [
      ...new Set(
        results.reduce((acc, { sources }) => {
          sources
            .filter(({ source }) => source === "sds")
            .forEach(({ sku }) => acc.push(sku));
          return acc;
        }, []),
      ),
    ];

    const response = [];
    chunkArray(skus, 100).forEach((skus) => {
      response.push(...Seller.analyticsStocks({ skus }));
    });

    debugSaveFileToDrive(script, response);

    debugLog("Ответ:", response, 1);

    if (response.length) {
      const updated_at = dateStrToFormatDate(
        new Date(),
        formatUpdatedDate || format.datehhmmss,
      );

      let result = response.map(
        ({
          sku,
          offer_id,
          name,
          warehouse_id,
          warehouse_name,
          cluster_id,
          cluster_name,
          item_tags,
          turnover_grade,
          turnover_grade_cluster,
          days_without_sales,
          days_without_sales_cluster,
          ads,
          ads_cluster,
          idc,
          idc_cluster,
          available_stock_count,
          valid_stock_count,
          requested_stock_count,
          transit_stock_count,
          other_stock_count,
          expiring_stock_count,
          return_from_customer_stock_count,
          return_to_seller_stock_count,
          waiting_docs_stock_count,
          stock_defect_stock_count,
          transit_defect_stock_count,
          excess_stock_count,
        }) => {
          const stock = [
            updated_at,
            sku,
            offer_id,
            name,
            warehouse_id,
            warehouse_name,
            cluster_id,
            cluster_name,
            item_tags.map((el) => AnalyticsStocksTag[el]).join(", "),
            AnalyticsStocksTurnoverGrade[turnover_grade] || turnover_grade,
            AnalyticsStocksTurnoverGrade[turnover_grade_cluster] ||
              turnover_grade_cluster,
            days_without_sales,
            days_without_sales_cluster,
            ads,
            ads_cluster,
            idc,
            idc_cluster,
            available_stock_count,
            valid_stock_count,
            requested_stock_count,
            transit_stock_count,
            other_stock_count,
            expiring_stock_count,
            return_from_customer_stock_count,
            return_to_seller_stock_count,
            waiting_docs_stock_count,
            stock_defect_stock_count,
            transit_defect_stock_count,
            excess_stock_count,
          ];

          if (storeId && storeName) stock.push(storeId, storeName);

          return stock;
        },
      );

      if (indexesToDelete && indexesToDelete.length > 0)
        result = removeElementsByIndex(result, indexesToDelete);

      debugLog("Обработанный:", result);

      addDataToSheetFirstRow_(
        api ? 1 : 0,
        result,
        sheet,
        raw,
        script,
        lastRow + 1,
      );

      sheet
        .getRangeList(main.rangeDate)
        .setNumberFormat(formatUpdatedDate || format.date);

      sheet
        .getRangeList(main.rangeNumberShort)
        .setNumberFormat(format.number_short);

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
        message: "Нет данных",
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
 * Проверк и перобразование заголовка в массив
 * @param {[string]|{}} header заголовок таблицы
 * @returns {Array.<string> | ValidationError} массив названий заголовка таблицы
 */
function headerCheck(header) {
  if (Array.isArray(header)) return header;
  if (header !== null && typeof header === "object")
    return Object.values(header);
  throw new ValidationError("Не верный формат заголовока");
}
