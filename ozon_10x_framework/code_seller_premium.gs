/**
 * @typedef {{
 *  date_from?: string;
 *  date_to?: string;
 *  dimension?: Array.<string>;
 *  metrics?: Array.<string>;
 *  key?: string;
 *  filters?: Arrayt.<string>|object.<string>;
 *  premium?: boolean; // true, если отчет premium
 *  header?: [string]|{}; // заголовок таблицы
 *  sales?: boolean; // true, если запрос по продажам
 *  scipError?: boolean; // true, пропускать вывод окна сообщения об ошибке
 *  isSetHead?: boolean; // true, установить формат заголовка
 *  sheetName?: string; // название листа для вставки данных
 *  api?: boolean; // использовать Sheets API v4
 *  raw?: boolean; // вставлять данные в RAW формате Sheets API v4
 *  emptyCols?: boolean; // true, удалить пустые столбцы
 * }} AnalyticsDataReportOptions
 */

/**
 * @typedef {{
 *  date_from?: string;
 *  date_to?: string;
 *  dimension?: Array.<string>;
 *  metrics?: Array.<string>;
 *  key?: string;
 *  filters?: Arrayt.<string>|object.<string>;
 * }} AnalyticsDataReportRequest
 */

// /** @type {AnalyticsDataReportOptions}*/

/**
 * Данные аналитики
 * @see {@link https://docs.ozon.ru/api/seller/#operation/AnalyticsAPI_AnalyticsGetData Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {AnalyticsDataReportOptions} [options] параметры запроса
 */
function analyticsDataReport(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = analyticsDataReport.name;

  let {
    offsetDays = 1,
    sheetName,
    emptyCols,
    header,
    sales,
    api = true,
    raw,
    scipError,
    isSetHead,
    premium,
  } = options;

  const formats = CONFIG.formats;

  const analytics = CONFIG.methods.seller.premium.analyticsData;
  options.dimension = options.dimension || analytics.dimension;
  options.metrics = options.metrics || analytics.metrics;
  options.key = options.key || analytics.key;

  const shName = sheetName || analytics.sheet;
  const sh = setSheetNew(shName, analytics.sheetColor, ss);

  // const productInfo = produtsInfo(Seller, { objectType: "sku" });
  options.date_to =
    options?.date_to ||
    Utilities.formatDate(
      new Date(new Date().setDate(new Date().getDate() - offsetDays)),
      CONFIG.settings.time.timeZone,
      CONFIG.formats.dateyyy_mm_dd,
    );

  try {
    let response;
    if (sh && sh.getLastRow() === 0)
      response = Seller.analyticsDataReport(options);

    if (sh && sh.getLastRow() > 0) {
      if (!options?.date_from) {
        let { dateFrom } = filterDateFromIf({
          sh: sh,
          // days: 5,
          range: !premium ? "C2:C" : sales ? "D2:D" : "E2:E",
          yyyymmdd: true,
        });

        options.date_from = dateFrom;
      }

      response = Seller.analyticsDataReport(options);
    }

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    let result;
    if (sales)
      result = response.map((obj) => {
        const dimensions = obj.dimensions
          .map((dim) => Object.values(dim))
          .reduce((acc, curr) => acc.concat(curr.filter((n) => n)), []);
        const metrics = obj.metrics;
        return [...dimensions, ...metrics, ""].slice(1);
      });
    else
      result = response.map((obj) => {
        const dimensions = obj.dimensions
          .map((dim) => Object.values(dim))
          .reduce((acc, curr) => acc.concat(curr.filter((n) => n)), []);
        const metrics = obj.metrics;
        return [...dimensions, ...metrics];
      });

    if (result.length > 1) {
      if (sh.getLastRow() === 0) {
        header = headerCheck(header ? header : (header = analytics.header));
        if (sales) {
          // console.log("result >>>", result[0]);
          result.unshift(header);
          // console.log("header >>>", header);
          // console.log("result >>>", result);
        } else {
          const dimensionDict = analytics.dimensionDict;
          const metricsDict = analytics.metricsDict;
          const stop = analytics.stop;

          result.unshift([
            ...options.dimension
              .map((d) => {
                if (stop.includes(d) && d in dimensionDict) {
                  return dimensionDict[d];
                } else if (d in dimensionDict && d !== "sku")
                  return [`${dimensionDict[d]} id`, dimensionDict[d]];
                else if (d in dimensionDict && d === "sku")
                  return [`${dimensionDict[d]}`, "Название"];
                else return [`${d} id`, d];
              })
              .flat(),
            ...options.metrics.map((m) => {
              return m in metricsDict ? metricsDict[m] : m;
            }),
          ]);
        }
      }

      debugLog("Обработанный:", result, 2);

      const lr = sh.getLastRow();
      const dataRangeTmp = sh
        .getRange(lr === 0 ? 1 : lr + 1, 1, result.length, result[0].length)
        .getA1Notation()
        .replace(/[a-zA-Z]+/g, "")
        .split(":")[1];

      const len = Number(dataRangeTmp) - sh.getMaxRows();
      console.log(`Добавление строк: ${len}`);

      if (len > 0) sh.insertRowsAfter(sh.getMaxRows(), len);

      const dataRange = sh
        .getRange(lr + 1, 1, result.length, result[0].length)
        .getA1Notation();

      if (api) {
        const sheet = new Sheet(ss.getId(), shName, dataRange);
        console.log(`${script} updateData:\n${JSON.stringify(sheet, null, 5)}`);

        const dataOptions = {
          sheet,
          data: result,
          insertDataOption: "OVERWRITE",
          valueInputOption: raw ? "RAW" : undefined,
        };

        updateData(dataOptions);
        if (lr <= 1) setSheetHead(sh);

        if (premium && sales) {
          sh.getRangeList(analytics.rangeDate1).setNumberFormat(formats.date);
          sh.getRangeList(analytics.rangeNumber1).setNumberFormat(
            formats.number_short,
          );
        } else if (premium && !sales && options.key === "day") {
          sh.getRangeList(analytics.rangeDate2).setNumberFormat(formats.date);
          sh.getRangeList(analytics.rangeNumber2).setNumberFormat(
            formats.number_short,
          );
        } else if (!premium && !sales && options.key === "day") {
          sh.getRangeList(analytics.rangeDate3).setNumberFormat(formats.date);
          sh.getRangeList(analytics.rangeNumber3).setNumberFormat(
            formats.number_short,
          );
        }
      } else {
        sh.getRange(
          sh.getLastRow() + 1,
          1,
          result.length,
          result[0].length,
        ).setValues(result);
      }

      if (isSetHead) setSheetHead(sh, true);

      CONFIG.func.endScript({
        script,
        start,
        sheet: sh,
        emptyCols,
        removeDuplicates: true,
        scipError,
      });
    } else {
      CONFIG.func.endScript({
        script,
        start,
        sheet: sh,
        message: "Нет данных",
        messageType: 2,
      });
    }
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
      scipError,
    });
  }
}

/**
 * Получить подробную информацию о ценах товаров
 * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_GetCompensationReport Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {ProductInfoOptions} options параметры запроса
 */
function premiumPrices(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = premiumPrices.name;

  try {
    const {
      formatUpdatedDate,
      accumulate = false,
      formulas = [],
      sheetName,
      emptyCols,
      api,
      raw,
    } = options;

    const main = CONFIG.methods.seller.premium.prices;
    const format = CONFIG.formats;

    const subscriptionType = PremiumSubscriptionType.PREMIUM_PRO;
    const has_pro = hasSubscription(Seller, subscriptionType);

    if (!has_pro) {
      return CONFIG.func.endScript({
        script,
        start,
        message: `Нет подписки ${subscriptionType}`,
        messageType: 2,
        F,
      });
    }

    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);

    if (!accumulate) setSheetHead(sheet, true);
    let lastRow = sheet.getLastRow();

    let headers = Object.values(main.header);
    if (lastRow === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
    }

    const products = Seller.productsList({ visibility: "VISIBLE" });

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
    chunkArray(skus, 1000).forEach((skus) => {
      response.push(...Seller.premiumPrices({ skus }));
    });

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (!results.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const formatDate = formatUpdatedDate || format.datehhmmss;

    const updated_at = dateStrToFormatDate(new Date(), formatDate);

    const result = response.map(
      ({ sku, offer_id, customer_price, discount_percent, price }) => {
        return [
          updated_at,
          sku,
          offer_id,
          customer_price?.amount || null,
          customer_price?.currency || null,
          discount_percent,
          price?.amount || null,
          price?.currency || null,
        ];
      },
    );

    debugLog("Обработанный:", result, 1);

    addDataToSheetFirstRow_(
      api ? 1 : 0,
      result,
      sheet,
      raw,
      script,
      lastRow + 1,
    );

    sheet.getRangeList(main.rangesDates).setNumberFormat(formatDate);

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
