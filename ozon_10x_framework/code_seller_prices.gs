// ###########################################################################################################
// ЦЕНЫ
// ###########################################################################################################

/**
 * @typedef {{
 *  visibility?: string;
 *  offer_id?: string;
 *  product_id?: number;
 *  limit?: number;
 *  header?: [string]|{}; // заголовок таблицы
 *  sheetName?: string; // название листа для вставки данных
 *  listUpdate?: boolean; // обновелние с листа Новые цены
 *  stockType?: string; // склад fbo или fbs, если пусто то все
 *  emptyCols?: boolean; // true, удалить пустые столбцы
 *  api?: boolean; // использовать Sheets API v4
 *  raw?: boolean; // вставлять данные в RAW формате
 * }} PricesOptions
 */

/**
 * Получить информацию о цене товара
 * @see {@link https://docs.ozon.ru/api/seller/#operation/ProductAPI_GetProductInfoPricesV4 Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {PricesOptions} options параметры запроса
 */
function prices(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = prices.name;

  const {
    sheetName,
    header,
    formulas = [],
    formatUpdatedDate,
    emptyCols,
    api = true,
    raw = true,
    accumulate,
  } = options;

  try {
    const formats = CONFIG.formats;
    const main = CONFIG.methods.seller.prices.short;

    const shName = sheetName || main.sheet;
    const sh = setSheetNew(shName, main.sheetColor, ss);

    if (!accumulate) sheetClear({ sheet: sh });

    const productInfo = produtsInfo(Seller, { objectType: "offer_id" });
    const response = Seller.prices(options);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (!response?.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных - Получить информацию о цене товара",
        messageType: 2,
      });
    }

    const updated_at = dateStrToFormatDate(
      new Date(),
      formatUpdatedDate || formats.datehhmmss,
    );

    let result = [];
    response.map((item) => {
      const { product_id, offer_id, price, marketing_actions } = item;

      const prices = [
        updated_at,
        product_id,
        productInfo[offer_id]?.sku,
        offer_id,
        productInfo[offer_id]?.barcode,
        productInfo[offer_id]?.name,
        price.currency_code,
        parseFloat(price?.price) || null,
        parseFloat(price?.old_price) || null,
        parseFloat(price?.marketing_seller_price) || null,
        parseFloat(price?.min_price) || null,
        price.min_price_for_auto_actions_enabled ? "Да" : "Нет",
        price.auto_add_to_ozon_actions_list_enabled ? "Да" : "Нет",
      ];

      if (marketing_actions?.actions && marketing_actions.actions.length) {
        marketing_actions.actions.forEach((el) =>
          result.push([
            ...prices,
            el?.date_from?.replace(/[TZ]|(\..+)/g, " "),
            el?.date_to?.replace(/[TZ]|(\..+)/g, " "),
            el?.title || null,
            parseFloat(el?.value) || null,
          ]),
        );
      } else result.push([...prices, null, null, null, null]);
    });

    debugLog("Обработанный:", result);

    const lastRow = sh.getLastRow();
    if (lastRow === 0) {
      // заголовок
      if (header) result.unshift([...headerCheck(header), ...formulas]);
      else result.unshift([...headerCheck(main.header), ...formulas]);
      setSheetHead(sh);
    }

    const range = sh.getRange(lastRow + 1, 1, result.length, result[0].length);
    const rangeLastRow = range.getLastRow();
    const maxRows = sh.getMaxRows();
    const len = rangeLastRow - maxRows;

    if (len > 0) sh.insertRowsAfter(maxRows, len);

    if (api) {
      const rangeA1Notation = range.getA1Notation();
      const sheet = new Sheet(
        context?.spreadsheetId || ss.getId(),
        shName,
        rangeA1Notation,
      );
      const appendDataOptions = {
        sheet,
        data: result,
        insertDataOption: "OVERWRITE",
        valueInputOption: raw ? "RAW" : undefined,
      };

      appendData(appendDataOptions);
    } else {
      range.setValues(result);
    }

    sh.getRangeList(main.rangesDates).setNumberFormat(
      // formatUpdatedDate ||
      formats.datehhmm,
    );

    if (!raw) sh.getRangeList(main.rangesText).setNumberFormat(formats.text);

    CONFIG.func.endScript({
      script,
      start,
      sheet: sh,
      emptyCols: emptyCols,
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
 * Получить информацию о цене товара (все поля)
 * @see {@link https://docs.ozon.ru/api/seller/#operation/ProductAPI_GetProductInfoPricesV4 Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {PricesOptions} options параметры запроса
 */
function pricesFull(Seller, options = {}) {
  // Получить цены и акции
  const start = CONFIG.func.start();
  const script = pricesFull.name;

  const {
    sheetName,
    formatUpdatedDate,
    emptyCols,
    api = true,
    raw = true,
  } = options;

  try {
    const formats = CONFIG.formats;
    const main = CONFIG.methods.seller.prices.full;

    const shName = sheetName || main.sheet;
    const sh = setSheetNew(shName, main.sheetColor, ss);
    setSheetHead(sh, true);

    const productInfo = produtsInfo(Seller, { objectType: "offer_id" });
    const response = Seller.prices(options);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (!response?.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных - Информация о цене товара (все поля)",
        messageType: 2,
      });
    }

    const updated_at = dateStrToFormatDate(
      new Date(),
      formatUpdatedDate || formats.datehhmmss,
    );

    let result = [];
    response.map((item) => {
      const {
        acquiring,
        product_id,
        offer_id,
        price: priceObj,
        price_indexes: priceIndexesObj,
        commissions: commissionsObj,
        marketing_actions,
        volume_weight,
      } = item;

      const {
        // price Цена товара
        min_price_for_auto_actions_enabled,
        auto_add_to_ozon_actions_list_enabled,
        currency_code,
        marketing_seller_price,
        min_price,
        net_price,
        old_price,
        price,
        retail_price,
        vat,
      } = priceObj || {};

      const {
        // commissions Информация о комиссиях
        fbo_deliv_to_customer_amount,
        fbo_direct_flow_trans_min_amount,
        fbo_direct_flow_trans_max_amount,
        fbo_return_flow_amount,
        fbs_deliv_to_customer_amount,
        fbs_direct_flow_trans_min_amount,
        fbs_direct_flow_trans_max_amount,
        fbs_first_mile_min_amount,
        fbs_first_mile_max_amount,
        fbs_return_flow_amount,
        sales_percent_fbo,
        sales_percent_fbs,
        sales_percent_rfbs,
        sales_percent_fbp,
      } = commissionsObj || {};

      const {
        min_price: external_index_min_price,
        min_price_currency: external_index_min_price_currency,
        price_index_value: external_index_price_index_value,
      } = priceIndexesObj?.external_index_data || {};

      const {
        min_price: ozon_index_min_price,
        min_price_currency: ozon_index_min_price_currency,
        price_index_value: ozon_index_price_index_value,
      } = priceIndexesObj?.ozon_index_data || {};

      const price_indexes_price_index =
        PricesColorIndex[priceIndexesObj?.color_index] ||
        priceIndexesObj?.color_index;

      const {
        min_price: self_marketplaces_index_min_price,
        min_price_currency: self_marketplaces_index_min_price_currency,
        price_index_value: self_marketplaces_index_price_index_value,
      } = priceIndexesObj?.self_marketplaces_index_data || {};

      const prices = [
        updated_at,

        product_id,
        productInfo[offer_id]?.sku,
        offer_id,
        productInfo[offer_id]?.barcode,
        productInfo[offer_id]?.name,

        currency_code,
        parseFloat(old_price) || null,
        parseFloat(price) || null,
        parseFloat(marketing_seller_price) || null,
        parseFloat(min_price) || null,
        parseFloat(retail_price) || null,
        parseFloat(net_price) || null,
        parseFloat(vat) || null,
        min_price_for_auto_actions_enabled ? "Да" : "Нет",
        auto_add_to_ozon_actions_list_enabled ? "Да" : "Нет",

        fbo_deliv_to_customer_amount,
        fbo_direct_flow_trans_min_amount,
        fbo_direct_flow_trans_max_amount,
        fbo_return_flow_amount,

        fbs_deliv_to_customer_amount,
        fbs_direct_flow_trans_min_amount,
        fbs_direct_flow_trans_max_amount,
        fbs_first_mile_min_amount,
        fbs_first_mile_max_amount,
        fbs_return_flow_amount,

        sales_percent_fbo,
        sales_percent_fbs,
        sales_percent_rfbs,
        sales_percent_fbp,

        parseFloat(external_index_min_price) || null,
        external_index_min_price_currency,
        external_index_price_index_value,

        parseFloat(ozon_index_min_price) || null,
        ozon_index_min_price_currency,
        ozon_index_price_index_value,

        parseFloat(self_marketplaces_index_min_price) || null,
        self_marketplaces_index_min_price_currency,
        self_marketplaces_index_price_index_value,

        price_indexes_price_index,
        acquiring,
        volume_weight,
      ];

      if (marketing_actions?.actions && marketing_actions.actions.length) {
        const { current_period_from, current_period_to, ozon_actions_exist } =
          marketing_actions;

        marketing_actions.actions.forEach((el) => {
          result.push([
            ...prices,
            el?.date_from?.replace(/[TZ]|(\..+)/g, " "),
            el?.date_to?.replace(/[TZ]|(\..+)/g, " "),
            el?.title,
            el?.value ? parseFloat(el.value) : null,
            current_period_from?.replace(/[TZ]|(\..+)/g, " "),
            current_period_to?.replace(/[TZ]|(\..+)/g, " "),
            ozon_actions_exist ? "Да" : "Нет",
          ]);
        });
      } else {
        result.push([...prices, null, null, null, null, null, null, null]);
      }
    });

    // заголовок
    result.unshift(Object.values(main.header));

    debugLog("Обработанный:", result, 2);

    const range = sh.getRange(1, 1, result.length, result[0].length);
    const rangeLastRow = range.getLastRow();
    const maxRows = sh.getMaxRows();
    const len = rangeLastRow - maxRows;

    if (len > 0) sh.insertRowsAfter(maxRows, len);

    if (api) {
      const rangeA1Notation = range.getA1Notation();
      const sheet = new Sheet(ss.getId(), shName, rangeA1Notation);
      const appendDataOptions = {
        sheet,
        data: result,
        insertDataOption: "OVERWRITE",
        valueInputOption: raw ? "RAW" : undefined,
      };

      appendData(appendDataOptions);
    } else {
      range.setValues(result);
    }

    sh.getRangeList(main.rangesDates).setNumberFormat(
      // formatUpdatedDate ||
      formats.datehhmm,
    );
    if (!raw) sh.getRangeList(main.rangesText).setNumberFormat(formats.text);

    CONFIG.func.endScript({
      script,
      start,
      sheet: sh,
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
// ОБНОВЛЕНИЕ ЦЕН
// ###########################################################################################################

/**
 * Данные для обновления цен
 * @param {Seller} Seller объект класса Seller
 * @param {PricesOptions} options параметры запроса
 */
function pricesUpdateInfo(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = pricesUpdateInfo.name;

  try {
    const formats = CONFIG.formats;
    const main = CONFIG.methods.seller.prices.update;

    const {
      formulas = [],
      sheetName,
      formatUpdatedDate,
      emptyCols,
      sheetUpdate,
    } = options;
    const sheet = setSheetNew(sheetName || main.sheet, main.sheetColor, ss);

    rangeClear({
      sheet,
      dataValidations: true,
      clearRange: main.rangeDataValidations,
    });

    sheetClear({
      sheet,
      contents: true,
      formats: true,
      formatRules: true,
    });

    const productInfo = produtsInfo(Seller, { objectType: "offer_id" });
    const response = Seller.prices(options);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (!response) return;

    const header = Object.values(main.header);
    let headers = sheetUpdate
      ? [...header, ...main.formulas]
      : [...header, ...main.headerAdd];

    if (formulas.length > 0) {
      headers = headers.concat(formulas);
    }

    sheet.appendRow(headers);
    setSheetHead(sheet);
    SpreadsheetApp.flush();

    const updated_at = dateStrToFormatDate(
      new Date(),
      formatUpdatedDate || formats.datehhmm,
    );

    const formulasNull = formulas.map((_) => null); // new Array(formulas).fill(null)

    const result = response.map(({ product_id, offer_id, price }) => {
      const info = [
        updated_at,
        product_id,
        productInfo[offer_id]?.sku,
        offer_id,
        productInfo[offer_id]?.barcode,
        productInfo[offer_id]?.name,
        parseFloat(price.price) || null,
        parseFloat(price.old_price) || null,
        parseFloat(price.min_price) || null,
        price?.currency_code,
        price?.min_price_for_auto_actions_enabled,
        price?.auto_add_to_ozon_actions_list_enabled,
        price?.price_strategy_enabled,
        price?.vat ? String(price.vat) : 0,
      ];

      if (sheetUpdate) info.push(null, null, null, null);
      if (formulas.length > 0) info.push(...formulasNull);

      return info;
    });

    debugLog("Обработанный:", result, 2);

    if (!result.length) {
      if (options?.update) return;
      CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const range = sheet.getRange(2, 1, result.length, result[0].length);
    const rangeLastRow = range.getLastRow();
    const maxRows = sheet.getMaxRows();
    const len = rangeLastRow - maxRows;

    if (len > 0) sheet.insertRowsAfter(maxRows, len);

    Sheets.Spreadsheets.Values.append(
      {
        values: result,
      },
      ss.getId(),
      `${sheet.getName()}!${range.getA1Notation()}`,
      {
        valueInputOption: "RAW",
        insertDataOption: "OVERWRITE",
      },
    );

    setDataValidationValueInList(
      sheet,
      main.currencyCodeRange,
      main.currencyCode,
      main.currencyComment,
    );

    setDataValidationValueInList(
      sheet,
      main.minPriceAutoActionsRange,
      main.minPriceAutoActionsOzon,
      main.minPriceAutoActionsComment,
    );

    setDataValidationValueInList(
      sheet,
      main.autoActionListOzonRange,
      main.autoActionListOzon,
      main.autoActionListOzonComment,
    );

    setDataValidationValueInList(
      sheet,
      main.priceStrategyRange,
      main.priceStrategy,
      main.priceStrategyComment,
    );

    setDataValidationValueInList(
      sheet,
      main.vatRange,
      main.vat,
      main.vatComment,
    );

    setDataValidationValueInList(
      sheet,
      main.quantSizeRange,
      main.quantSize,
      main.quantSizeComment,
    );

    [
      {
        range: main.rangeDate,
        format: formats.datehhmm,
      },
    ].forEach(({ range, format }) => {
      sheet.getRangeList(range).setNumberFormat(format);
    });

    if (options?.update) {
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

function pricesUpdate(Seller, options = {}) {
  // Обновить цены по списку
  const start = CONFIG.func.start();
  const script = pricesUpdate.name;

  try {
    const { sheetName, debug = context?.debug } = options;
    const main = CONFIG.methods.seller.prices.update;
    const sh = setSheetNew(sheetName || main.sheet, main.sheetColor, ss);

    let values = sh
      .getDataRange()
      .getValues()
      .filter((e) => e[15] || e[16] || e[17])
      .slice(1);

    debugLog(`Values >>>`, values, 1);

    if (!values.length) {
      console.log("Нет цен для обновления");
      CONFIG.func.endScript({
        script,
        start,
        message: "Нет цен для обновления",
        messageType: 2,
      });
      return;
    }

    const notValidDifference = [];

    values = values
      .map((r) => {
        const price = r[15] ? r[15] : r[6]; // Текущая цена
        const oldPrice = r[16] ? r[16] : r[7]; // Старая цена
        let minPrice = r[17]; // Минимальная цена

        // Вычисление минимальной разницы
        let minDifference = 0;
        if (price < 400) {
          minDifference = 20; // Минимальная разница для price < 400
        } else if (price >= 400 && price <= 10000) {
          minDifference = price * 0.05; // 5% для price от 400 до 10 000
        } else if (price > 10000) {
          minDifference = 500; // 500 рублей для price > 10 000
        }

        // console.log(price, oldPrice, oldPrice - price, minDifference);

        // Проверка условий для oldPrice
        const isValidDifference =
          oldPrice > 0 && oldPrice - price >= minDifference;

        if (isValidDifference || oldPrice === 0) {
          minPrice =
            minPrice > 0 && minPrice <= price
              ? minPrice
              : minPrice > price || minPrice > price
                ? price
                : minPrice;

          return [
            r[1], // product_id
            r[3], // offer_id
            price, // price
            oldPrice, // old_price
            minPrice, // min_price
            r[9], // currency_code
            r[10], // min_price_for_auto_actions_enabled
            r[11], // auto_add_to_ozon_actions_list_enabled
            r[12], // price_strategy_enabled
            r[13], // vat
            r[14], // quant_size
          ];
        } else {
          notValidDifference.push([
            r[1], // product_id
            r[3], // offer_id
            price, // price
            oldPrice, // old_price
            minDifference,
            oldPrice - price,
          ]);
        }
      })
      .filter(Boolean);

    debugLog(`Values >>>`, values, 1);
    if (debug) console.log("Не валидные >>>", notValidDifference);

    if (!values.length) {
      console.log("Нет цен для обновления");
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет цен для обновления",
        messageType: 2,
      });
    }

    const sheetLog = setSheetNew(main.sheetLog, "BLACK", ss);

    if (sheetLog.getLastRow() === 0) {
      sheetLog.appendRow(["Дата", "Статус", "Данные"]);
      setSheetHead(sheetLog);
    }

    chunkArray(values, 1000).forEach((item) => {
      const prices = item.map((r) => new ItemUpdatePrices(r));

      if (debug) {
        console.log(
          `Размер: ${prices.length} >>>\n`,
          JSON.stringify(
            {
              prices,
            },
            null,
            2,
          ),
        );
      }

      const response = Seller.pricesUpdate(prices);
      console.log(
        `Ответ: ${prices.length} >>>\n`,
        JSON.stringify(response, null, 2),
      );

      sheetLog
        .getRange(sheetLog.getLastRow() + 1, 1, 1, 3)
        .setValues([
          [
            new Date(),
            response.errors.length
              ? `errors:\n${response.errors.join("\n")}`
              : `ok`,

            truncateString(
              prices
                .map(
                  (e, i) =>
                    `${i + 1} ${e.product_id} | price: ${
                      e.price
                    } | old_price: ${e.old_price} | min_price: ${
                      e.min_price
                    } | vat: ${e?.vat}`,
                )
                .join("\n"),
              50000,
            ),
          ],
        ]);
    });

    Utilities.sleep(10000);
    options.update = true;
    pricesUpdateInfo(Seller, options);

    CONFIG.func.endScript({
      script,
      start,
      message: "Цены обновили",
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

function setAutoActionListDisabled() {
  // Поставить выключить автодобавления товара в акции Ozon "ENABLED" для всех товаров на листе
  const start = CONFIG.func.start();
  const script = arguments.callee.name;
  setPriceUpdateOptions("autoActionListOzonColumn", "ENABLED");
  CONFIG.func.endScript({ script, start: start });
}

function setAutoActionListOzonDisabled() {
  // Поставить выключить автодобавления товара в акции Ozon "DISABLED" для всех товаров на листе
  const start = CONFIG.func.start();
  const script = arguments.callee.name;
  setPriceUpdateOptions("autoActionListOzonColumn", "DISABLED");
  CONFIG.func.endScript({ script, start: start });
}

function setPriceStrategyEnabled() {
  // Поставить автоприменения стратегий цены "ENABLED" для всех товаров на листе
  const start = CONFIG.func.start();
  const script = arguments.callee.name;
  setPriceUpdateOptions("priceStrategyColumn", "ENABLED");
  CONFIG.func.endScript({ script, start: start });
}

function setPriceStrategyDisabled() {
  // Поставить автоприменения стратегий цены "DISABLED" для всех товаров на листе
  const start = CONFIG.func.start();
  const script = arguments.callee.name;
  setPriceUpdateOptions("priceStrategyColumn", "DISABLED");
  CONFIG.func.endScript({ script, start: start });
}

/**
 * Set values for price update options in price update sheet
 * @param {string} columnName - column number for set values
 * @param {*} value - value for set in column
 */
function setPriceUpdateOptions(columnName, value) {
  const main = CONFIG.methods.seller.prices.update;

  const sheet = setSheetNew(main.sheet, main.sheetColor, ss);
  const lr = sheet.getLastRow();
  sheet.getRange(2, main[columnName], lr - 1, 1).setValue(value);
}

// ####################################################################################################################################
// ЦЕНОВЫЕ СТРАТЕГИИ
// ####################################################################################################################################
