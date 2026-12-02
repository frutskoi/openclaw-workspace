// ###########################################################################################################
// ОСТАТКИ
// ###########################################################################################################

function wherehouses(Seller, options = {}) {
  // Список складов FBS и rFBS
  const start = CONFIG.func.start();
  const script = wherehouses.name;

  try {
    const { sheetName, emptyCols } = options;

    const main = CONFIG.methods.seller.wherehouses.info;
    const formats = CONFIG.formats;
    const updated_at = dateStrToFormatDate(new Date(), formats.datehhmmss);
    const response = Seller.warehouseList();

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    const result = response.map(
      ({
        name,
        warehouse_id,
        status,
        has_entrusted_acceptance,
        has_postings_limit,
        is_auto_assembly,
        is_comfort,
        is_express,
        is_kgt,
        is_rfbs,
        is_waybill_enabled,
        min_postings_limit,
        warehouse_type,
        with_item_list,
        working_days,
        postings_limit,
        sla_cut_in,
        carriage_label_type,
      }) => [
        name,
        warehouse_id,
        warehouse_type,
        main.status[status] || status,
        has_entrusted_acceptance ? "Да" : "Нет",
        is_auto_assembly ? "Да" : "Нет",
        is_comfort ? "Да" : "Нет",
        is_express ? "Да" : "Нет",
        is_kgt ? "Да" : "Нет",
        is_rfbs ? "Да" : "Нет",
        is_waybill_enabled ? "Да" : "Нет",
        with_item_list ? "Да" : "Нет",
        working_days.map((e) => WorkingDays[e] || e).join(", "),
        has_postings_limit ? "Да" : "Нет",
        postings_limit,
        min_postings_limit,
        sla_cut_in,
        CarriageLabelType[carriage_label_type] || carriage_label_type,
        updated_at,
      ],
    );

    const sheet = setSheetNew(sheetName || main.sheet, main.sheetColor, ss);

    const header = Object.values(main.header);
    setSheetHead(sheet, true);

    if (!result.length) {
      sheet.appendRow(header);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    result.unshift(header);
    sheet.getRange(1, 1, result.length, result[0].length).setValues(result);

    sheet
      .getRangeList(main.rangeNumber)
      .setNumberFormat(CONFIG.formats.number_short);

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
 *  visibility?: string;
 *  offer_id?: Array.<string>;
 *  product_id?: Array.<number>;
 *  stockType?: string; // склад fbo или fbs, если пусто то все
 *  accumulate?: boolean; // сохранение с накоплением
 *  sheetName?: string; // название листа для вставки данных
 *  emptyCols?: boolean; // true, удалить пустые столбцы
 * }} StocksOptions
 */

/**
 * Информация о количестве товаров
 * @see {@link https://docs.ozon.ru/api/seller/#operation/ProductAPI_GetProductInfoStocksV3 Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {StocksOptions} options параметры запроса
 */
function stocks(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = stocks.name;

  try {
    const {
      stockType, // fbs — склад продавца, доставка силами Ozon; rfbs — склад продавца, доставка силами продавца; fbo — склад Ozon; fbp — склад партнёра
      formulas = [],
      accumulate,
      formatUpdatedDate,
      aboveZero,
      sheetName,
      emptyCols,
    } = options;

    const formats = CONFIG.formats;
    const main = CONFIG.methods.seller.stocks.info;

    const productInfo = produtsInfo(Seller, { objectType: "offer_id" });
    // debugLog("Ответ [productInfo]:", productInfo, 1);

    const response = Seller.stocks(options);
    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (!response.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const updated_at = dateStrToFormatDate(
      new Date(),
      formatUpdatedDate || formats.date,
    );

    let result = [];
    response.forEach(({ product_id, offer_id, stocks }) =>
      stocks.forEach(
        ({ type: stockType, present, reserved, sku, shipment_type }) => {
          const free_stock = present - reserved;
          result.push([
            updated_at,
            product_id,
            sku,
            offer_id,
            productInfo[offer_id]?.barcode,
            productInfo[offer_id]?.name,
            stockType,
            present,
            free_stock,
            reserved,
            StocksShipmentTypes[shipment_type] || shipment_type,
          ]);
        },
      ),
    );

    if (accumulate || aboveZero)
      result = result.filter((el) => el[7] > 0 || el[8] > 0);

    if (stockType && Array.isArray(stockType))
      result = result.filter((subArray) => {
        return subArray.some((item) => stockType.includes(item));
      });

    if (stockType && typeof stockType === "string") {
      result = result.filter((e) => e.includes(stockType));
    }

    debugLog("Обработанный:", result);

    if (!result.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const sheet = setSheetNew(sheetName || main.sheet, main.sheetColor, ss);

    if (!accumulate) setSheetHead(sheet, true);

    let lastRow = sheet.getLastRow();
    let headers = main.header;

    if (lastRow === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }
      sheet.appendRow(headers);
      lastRow++;
    }

    sheet
      .getRange(lastRow + 1, 1, result.length, result[0].length)
      .setValues(result);

    sheet.getRangeList(main.rangeText).setNumberFormat(formats.text);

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

function stocksByWarehouseFbs(Seller, options = {}) {
  // Информация об остатках на складах продавца (FBS и rFBS)
  const start = CONFIG.func.start();
  const script = stocksByWarehouseFbs.name;

  try {
    const {
      updateStocks,
      formatUpdatedDate,
      formulas = [],
      accumulate,
      sheetName,
      emptyCols,
    } = options;

    const formats = CONFIG.formats;
    const main = CONFIG.methods.seller.stocks.by_warehouse;

    const productInfo = produtsInfo(Seller, { objectType: "sku" });
    // debugLog("Ответ [productInfo]:", productInfo, 1);
    const skuIds = Object.keys(productInfo);

    const results = [];
    chunkArray([...new Set(skuIds)], 1000).forEach((sku) => {
      results.push(...Seller.stocksByWarehouseFbs({ sku }));
    });

    debugLog("Ответ:", results, 1);
    debugSaveFileToDrive(script, results);

    if (!results.length) {
      if (updateStocks) return;
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const updated_at = dateStrToFormatDate(
      new Date(),
      formatUpdatedDate || formats.datehhmm,
    );

    const result = results.map((item) => {
      const { product_id, offer_id, sku } = item;
      const row = [
        updated_at,
        product_id,
        sku,
        offer_id,
        productInfo[sku].barcode,
        productInfo[sku].name,
        item.present,
        item.free_stock,
        item.reserved,
        item.warehouse_id,
        item.warehouse_name,
      ];

      if (updateStocks) return [...row, null];
      else {
        return row;
      }
    });

    debugLog("Обработанный:", result);

    const sheet = setSheetNew(
      updateStocks ? main.sheetUpdate : sheetName || main.sheet,
      main.sheetColor,
      ss,
    );

    if (!accumulate) setSheetHead(sheet, true);

    let lastRow = sheet.getLastRow();
    const header = main.header;
    let headers = updateStocks ? [...header, ...main.formulas] : [...header];

    if (lastRow === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }
      sheet.appendRow(headers);
      lastRow++;
    }

    sheet
      .getRange(lastRow + 1, 1, result.length, result[0].length)
      .setValues(result);

    [
      {
        range: main.rangeNumber,
        format: formats.number_short,
      },
      {
        range: main.rangeDate,
        format: formats.datehhmm,
      },
    ].forEach(({ range, format }) => {
      sheet.getRangeList(range).setNumberFormat(format);
    });

    if (updateStocks) {
      const filter = sheet.getFilter();
      if (filter) filter.remove();
      if (sheet.getLastRow() > 1) {
        cropToRange(sheet.getDataRange());
        sheet.getDataRange().createFilter();
      }
      return;
    }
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
 * Обновить количество товаров на складах
 * @param {Seller} Seller объект класса Seller
 * @param {string} [sheetName] название листа для вставки данных
 */
function stocksUpdateByWarehousesFbs(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = stocksUpdateByWarehousesFbs.name;

  try {
    const { sheetName, debug = context?.debug } = options;

    const main = CONFIG.methods.seller.stocks.by_warehouse;
    const sheet = setSheetNew(
      sheetName || main.sheetUpdate,
      main.sheetColor,
      ss,
    );

    const values = sheet
      .getDataRange()
      .getValues()
      .slice(1)
      .filter((e) => e[11] !== "")
      .map((col) => [
        col[3], // offer_id
        col[1], // product_id
        col[11], // new stock
        col[9], // warehouse_id
      ]);

    if (!values.length) {
      console.log("Нет остатков для обновления");
      CONFIG.func.endScript({
        script,
        start,
        message: "Нет остатков для обновления",
        messageType: 2,
      });
      return;
    }

    if (debug) console.log("Размер >>>", values.length, values);

    const sheetLog = setSheetNew(main.sheetLog, "BLACK", ss);

    if (sheetLog.getLastRow() === 0) {
      sheetLog.appendRow(["Дата", "Статус", "Данные"]);
      setSheetHead(sheetLog);
    }

    chunkArray(values, 100).forEach((item) => {
      const stocks = item.map(
        (row) => new ItemUpdateStocksByWarehousesFbs(row),
      );

      if (debug) {
        console.log("Размер >>>", stocks.length);
        console.log(
          JSON.stringify(
            {
              stocks,
            },
            null,
            5,
          ),
        );
      }

      const response = Seller.updateStocksByWarehousesFbs(stocks);
      // console.log(`${stocks.length} >>> ${response?.updated}\n`, stocks);

      console.log(JSON.stringify(response, null, 2));

      sheetLog
        .getRange(sheetLog.getLastRow() + 1, 1, 1, 3)
        .setValues([
          [
            new Date(),
            response.errors.length
              ? `errors:\n${response.errors.join("\n")}`
              : `ok`,
            stocks
              .map(
                (e, i) =>
                  `${i + 1} ${e.offer_id || e.product_id} | stock: ${
                    e.stock
                  } | warehouse_id: ${e.warehouse_id}`,
              )
              .join("\n"),
          ],
        ]);
    });

    Utilities.sleep(10000);
    options.updateStocks = true;
    stocksByWarehouseFbs(Seller, options);

    CONFIG.func.endScript({
      script,
      start,
      message: "Остатки по складам FBS обновили",
      messageType: 1,
      emptyCols: true,
    });
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}
