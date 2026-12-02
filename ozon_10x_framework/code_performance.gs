function pfCampaigns(Performance, options = {}) {
  // https://docs.ozon.ru/api/performance/#tag/Sampaign
  const start = CONFIG.func.start();
  const script = pfCampaigns.name;

  try {
    validateAut(Performance.authorizationInfo);

    const {
      formatUpdatedDate,
      sheetName,
      emptyCols,
      getTypes,
      formulas = [],
      api,
      raw,
    } = options;

    const formats = CONFIG.formats;
    const pf = CONFIG.methods.performance;
    const main = pf.campaigns;
    const header = main.header;
    const response = Performance.campaign(options);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (!response)
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });

    if (getTypes)
      return response.reduce((acc, { id, advObjectType, placement }) => {
        return {
          ...acc,
          [id]: {
            advType: CampaignObjectType[advObjectType] || advObjectType,
            placement: placement
              .map((place) => CampaignPlacement[place] || place)
              .join("; "),
          },
        };
      }, {});

    const sheet = setSheetNew(sheetName || main.sheet, pf.sheetColor, ss);

    let headers = Object.values(header);
    if (formulas.length > 0) {
      headers = headers.concat(formulas);
    }

    setSheetHead(sheet, true);
    sheet.appendRow(headers);

    const updated_at = dateStrToFormatDate(
      new Date(),
      formatUpdatedDate || formats.datehhmmss,
    );

    const result = response.map(
      ({
        id,
        title,
        state,
        advObjectType,
        fromDate,
        toDate,
        budget,
        dailyBudget,
        weeklyBudget,
        placement,
        productAutopilotStrategy,
        autopilot,
        productCampaignMode,
        PaymentType,
        createdAt,
        updatedAt,
        expenseStrategy,
        budgetType,
        startWeekDay,
        endWeekDay,
      }) => {
        return [
          updated_at,
          id,
          title,
          CampaignState[state] || state,
          CampaignObjectType[advObjectType] || advObjectType,
          fromDate,
          toDate,
          budget > 0 ? budget / 1000000 : 0,
          dailyBudget > 0 ? dailyBudget / 1000000 : 0,
          weeklyBudget > 0 ? weeklyBudget / 1000000 : 0,
          CampaignBudgetType[budgetType] || budgetType,

          placement
            .map((place) => CampaignPlacement[place] || place)
            .join("; "),

          CampaignExpenseStrategy[expenseStrategy] || expenseStrategy,

          CampaignPaymentType[PaymentType] || PaymentType,

          createdAt?.replace(/[TZ]/gi, " ").split(".")[0].trim(), // +
          updatedAt?.replace(/[TZ]/gi, " ").split(".")[0].trim(), // +

          WeekDays[startWeekDay] === "Не указано"
            ? "Не указано"
            : WeekDays[startWeekDay] + " - " + WeekDays[endWeekDay],

          CampaignProductCampaignMode[productCampaignMode] ||
            productCampaignMode,

          productAutopilotStrategy
            ? CampaignProductAutopilotStrategy[productAutopilotStrategy] ||
              productAutopilotStrategy
            : null,

          autopilot?.categoryId,
          CampaignSkuAddMode[autopilot?.skuAddMode] || autopilot?.skuAddMode,

          // autopilot?.maxBid,
          // autopilot?.filters?.brands.join("; "),
          // autopilot?.filters?.price.min,
          // autopilot?.filters?.price.max,
          // autopilot?.filters?.availability,
          // autopilot?.filters?.sourceType,
          // autopilot?.filters?.notInOtherCampaigns,
          // autopilot?.filters?.withDiscount,
        ];
      },
    );

    debugLog("Обработанный:", result, 1);

    addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script, 2);
    sheet.getRangeList(main.rangesDates).setNumberFormat(formats.date);
    sheet.getRangeList(main.rangesDateTime).setNumberFormat(formats.datehhmm);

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
 * Лимиты ставок для инструментов продвижения
 * @see {@link https://docs.ozon.ru/api/performance/#operation/GetLimitsList Ozon Performance API}
 * @param {Performance} Performance объект класса Performance
 * @param {Object} [options] параметры запроса
 */
function pfLimitsList(Performance, options = {}) {
  const start = CONFIG.func.start();
  const script = pfLimitsList.name;

  try {
    validateAut(Performance.authorizationInfo);

    const {
      formatUpdatedDate,
      sheetName,
      emptyCols,
      formulas = [],
      api,
      raw,
    } = options;

    const formats = CONFIG.formats;
    const pf = CONFIG.methods.performance;
    const main = pf.limitsList;
    const header = main.header;

    const sheet = setSheetNew(sheetName || main.sheet, pf.sheetColor, ss);

    let headers = Object.values(header);
    if (formulas.length > 0) {
      headers = headers.concat(formulas);
    }

    setSheetHead(sheet, true);
    sheet.appendRow(headers);

    const response = Performance.limitsList();

    debugLog("Ответ:", response, 1);

    if (!response)
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });

    const updated_at = dateStrToFormatDate(
      new Date(),
      formatUpdatedDate || formats.datehhmmss,
    );

    const result = response.flatMap(
      ({
        categories,
        maxBid,
        minBid,
        objectType,
        paymentMethod,
        placement,
      }) => {
        return categories.map(({ bid, category }) => {
          return [
            updated_at,
            category,
            bid,
            maxBid,
            minBid,
            LimitsObjectType[objectType] || objectType,
            LimitsPaymentMethod[paymentMethod] || paymentMethod,
            LimitsPlacement[placement] || placement,
          ];
        });
      },
    );

    debugLog("Обработанный:", result, 1);

    addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script, 2);
    sheet.getRangeList(main.rangesDateTime).setNumberFormat(formats.datehhmm);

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
 *   campaignIds?: string[]; // список ID кампаний, для которых необходимо подготовить отчёт
 *   dateFrom?: string; // дата периода отчёта в формате ГГГГ-ММ-ДД
 *   dateTo?: string; // дата периода отчёта в формате ГГГГ-ММ-ДД
 * }} ExpenseOptions
 */

/**
 * Статистика по расходу кампаний
 * @see {@link https://docs.ozon.ru/api/performance/#operation/GetCampaignExpense Ozon Performance API}
 * @param {Performance} Performance объект класса Performance
 * @param {ExpenseOptions} [options] параметры запроса
 */
function pfExpense(Performance, options = {}) {
  const start = CONFIG.func.start();
  const script = pfExpense.name;

  try {
    validateAut(Performance.authorizationInfo);

    const {
      formatUpdatedDate,
      getIds,
      sheetName,
      formulas = [],
      api,
      raw,
      emptyCols,
      debug = context?.debug,
    } = options;

    const pf = CONFIG.methods.performance;
    const main = pf.expense;

    const formats = CONFIG.formats;
    const timeZone = CONFIG.settings.time.timeZone;
    const period = pfResolvePerformancePeriodYyyyMmDd({
      dateFrom: options?.dateFrom,
      dateTo: options?.dateTo,
      timeZone,
      enforceMaxSpan62: false,
    });

    const dates = pfGenerateDates(period.dateFrom, period.dateTo);

    if (debug) console.log(dates);

    const response = [];
    dates.forEach(([dateFrom, dateTo]) => {
      const _ = JSON.parse(Performance.expense({ dateFrom, dateTo }));
      response.push(..._?.rows);
    });

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (response?.length) {
      const campaigns_ = pfCampaigns(Performance, { getTypes: true });

      if (getIds)
        return response.reduce((acc, { id }) => {
          return {
            ...acc,
            [id]: {
              advType: campaigns_[id].advType,
              placement: campaigns_[id].placement,
            },
          };
        }, {});

      const sheet = setSheetNew(sheetName || main.sheet, pf.sheetColor, ss);

      let headers = main.header;
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      setSheetHead(sheet, true);
      sheet.appendRow(headers);

      const updated_at = dateStrToFormatDate(
        new Date(),
        formatUpdatedDate || formats.datehhmmss,
      );

      const result = response.map(
        ({ id, date, title, moneySpent, bonusSpent, prepaymentSpent }) => {
          return [
            updated_at,
            id,
            title,
            date,
            moneySpent,
            bonusSpent,
            prepaymentSpent,
            campaigns_[id]?.advType || null,
          ];
        },
      );

      debugLog("Обработанный:", result, 1);

      addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script, 2);
      sheet.getRangeList(main.rangesDates).setNumberFormat(formats.date);
      sheet.getRangeList(main.rangesDateTime).setNumberFormat(formats.datehhmm);

      pfSetEndTime(script);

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
 *   campaignIds?: string[]; // список ID кампаний, для которых необходимо подготовить отчёт
 *   dateFrom?: string; // дата периода отчёта в формате ГГГГ-ММ-ДД
 *   dateTo?: string; // дата периода отчёта в формате ГГГГ-ММ-ДД
 * }} DailyOptions
 */

/**
 * Дневная статистика по кампаниям
 * @see {@link https://docs.ozon.ru/api/performance/#operation/GetCampaignDailyStats Ozon Performance API}
 * @param {Performance} Performance объект класса Performance
 * @param {DailyOptions} [options] параметры запроса
 */
function pfDaily(Performance, options = {}) {
  const start = CONFIG.func.start();
  const script = pfDaily.name;

  try {
    validateAut(Performance.authorizationInfo);

    const {
      formatUpdatedDate,
      sheetName,
      formulas = [],
      getIds,
      api,
      raw,
      emptyCols,
      debug = context?.debug,
    } = options;

    const pf = CONFIG.methods.performance;
    const main = pf.daily;

    const formats = CONFIG.formats;
    const timeZone = CONFIG.settings.time.timeZone;
    const period = pfResolvePerformancePeriodYyyyMmDd({
      dateFrom: options?.dateFrom,
      dateTo: options?.dateTo,
      timeZone,
      enforceMaxSpan62: false,
    });

    const dates = pfGenerateDates(period.dateFrom, period.dateTo);
    if (debug) console.log(dates);

    const response = [];
    dates.forEach(([dateFrom, dateTo]) => {
      const _ = JSON.parse(Performance.daily({ dateFrom, dateTo }));
      response.push(..._?.rows);
    });

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (!response?.length)
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });

    const campaigns_ = pfCampaigns(Performance, { getTypes: true });

    if (getIds)
      return response.reduce((acc, { id }) => {
        return {
          ...acc,
          [id]: {
            advType: campaigns_[id].advType,
            placement: campaigns_[id].placement,
          },
        };
      }, {});

    const sheet = setSheetNew(sheetName || main.sheet, pf.sheetColor, ss);

    let headers = main.header;
    if (formulas.length > 0) {
      headers = headers.concat(formulas);
    }

    setSheetHead(sheet, true);
    sheet.appendRow(headers);

    const updated_at = dateStrToFormatDate(
      new Date(),
      formatUpdatedDate || formats.datehhmmss,
    );

    const result = response.map(
      ({
        id,
        title,
        date,
        views,
        clicks,
        moneySpent,
        avgBid,
        orders,
        ordersMoney,
      }) => {
        return [
          updated_at,
          id,
          title,
          date,
          views,
          clicks,
          moneySpent,
          orders,
          ordersMoney,
          campaigns_[id]?.advType || null,
        ];
      },
    );

    debugLog("Обработанный:", result, 1);

    addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script, 2);
    sheet.getRangeList(main.rangesDates).setNumberFormat(formats.date);
    sheet.getRangeList(main.rangesDateTime).setNumberFormat(formats.datehhmm);
    pfSetEndTime(script);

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
 *   campaignIds?: string[]; // список ID кампаний, для которых необходимо подготовить отчёт
 *   dateFrom?: string; // дата периода отчёта в формате ГГГГ-ММ-ДД
 *   dateTo?: string; // дата периода отчёта в формате ГГГГ-ММ-ДД
 *   from?: string; // дата периода отчёта в формате RFC 3339
 *   to?: string; // дата периода отчёта в формате RFC 3339
 * }} SkuProductOptions
 */

/**
 * РК Оплата за клик и Спецразмещение
 * @see {@link https://docs.ozon.ru/api/performance/#operation/ProductCampaignList Ozon Performance API}
 * @param {Performance} Performance объект класса Performance
 * @param {SkuProductOptions} [options] параметры запроса
 */
function pfSkuProduct(Performance, options = {}) {
  const start = CONFIG.func.start();
  const script = pfSkuProduct.name;

  const {
    sheetName,
    formulas = [],
    api,
    raw,
    emptyCols,
    service,
    debug = context?.debug,
  } = options;

  // const { storage, isRun, running } = pfStorageCheck(service);
  // if (isRun) {
  //   return CONFIG.func.endScript({
  //     script,
  //     start,
  //     message: `${running} выполняется. Дождитесь завершения для запуска выгрузки.`,
  //     messageType: 2,
  //   });
  // }

  try {
    validateAut(Performance.authorizationInfo);

    // storage.setProperty(script, { running: true });

    const pf = CONFIG.methods.performance;
    const main = pf.skuProduct;

    const sheet = setSheetNew(sheetName || main.sheet, pf.sheetColor, ss);

    const formats = CONFIG.formats;
    const timeZone = CONFIG.settings.time.timeZone;
    const period = pfResolvePerformancePeriodYyyyMmDd({
      dateFrom: options?.dateFrom,
      dateTo: options?.dateTo,
      timeZone,
      enforceMaxSpan62: false,
    });

    const dates = pfGenerateDates(period.dateFrom, period.dateTo);
    if (debug) console.log(dates);

    const response = [];
    dates.forEach(([dateFrom, dateTo]) => {
      const _ = JSON.parse(Performance.skuProduct({ dateFrom, dateTo }));

      const pretiod = `${dateFrom}|${dateTo}`;
      _?.rows.forEach((el) => {
        el.pretiod = pretiod;
      });

      response.push(..._?.rows);
    });

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    let headers = main.header;
    if (formulas.length > 0) {
      headers = headers.concat(formulas);
    }

    setSheetHead(sheet, true);
    sheet.appendRow(headers);

    if (!response?.length) {
      // storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const updated_at = dateStrToFormatDate(new Date(), formats.datehhmmss);

    const result = response.map((el) => {
      const {
        pretiod,
        id,
        title,
        objectType,
        status,
        placement,
        weeklyBudget,
        budget,
        moneySpent,
        views,
        clicks,
        ctr,
        clickPrice,
        orders,
        ordersMoney,
        drr,
        toCart,
        strategy,
      } = el;

      return [
        updated_at,
        pretiod,
        id,
        title,
        CampaignObjectType[objectType] || objectType,
        ProductState[status] || status,
        // CampaignPlacement[
        //   "PLACEMENT_" + placement.replace("-", "_").toUpperCase()
        // ] || placement,
        CampaignsPlacement[placement] || placement,
        weeklyBudget,
        budget,
        moneySpent && moneySpent.includes(",")
          ? moneySpent
          : Number(moneySpent),
        views,
        clicks,
        ctr,
        clickPrice && clickPrice.includes(",")
          ? clickPrice
          : Number(clickPrice),
        orders,
        ordersMoney && ordersMoney.includes(",")
          ? ordersMoney
          : Number(ordersMoney),
        drr,
        toCart,
        CampaignProductAutopilotStrategy[strategy] || strategy,
      ];
    });

    debugLog("Обработанный:", result, 1);

    addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script, 2);
    // storage.deleteProperty(script);
    pfSetEndTime(script);

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      emptyCols,
    });
  } catch (error) {
    // storage.deleteProperty(script);
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

/**
 * @typedef {{
 *   dateFrom?: string|Date; // начало периода (Sheets / ISO / RFC — дальше нормализация)
 *   dateTo?: string|Date;
 * }} SearchPromoOrdersOptions
 */

/**
 * РК По заказам выбранные (Оплата за заказ)
 * @see {@link https://docs.ozon.ru/api/performance/#operation/SearchPromoOrdersReportSubmitRequest Ozon Performance API}
 * @param {Performance} Performance объект класса Performance
 * @param {SearchPromoOrdersOptions} [options] параметры запроса
 */
function pfSearchPromoOrders(Performance, options = {}) {
  const start = CONFIG.func.start();
  const script = pfSearchPromoOrders.name;

  const {
    dateFrom,
    dateTo,
    requestOnceEveryXminutes,
    sheetName,
    formulas = [],
    api,
    raw,
    emptyCols,
    service,
  } = options;

  const { storage, isRun, running } = pfStorageCheck(service);
  if (isRun) {
    return CONFIG.func.endScript({
      script,
      start,
      message: `${running} выполняется. Дождитесь завершения для запуска выгрузки.`,
      messageType: 2,
    });
  }

  try {
    validateAut(Performance.authorizationInfo);

    storage.setProperty(script, { running: true });

    const formats = CONFIG.formats;
    const pf = CONFIG.methods.performance;
    const main = pf.searchPromoOrders;

    const sheet = setSheetNew(sheetName || main.sheet, pf.sheetColor, ss);

    const r = pfResolvePerformancePeriodRfc3339({
      dateFrom,
      dateTo,
      getDays: false,
    });

    if (!r.isCorrect || r.error) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message:
          r.error ||
          `Период не более ${PF_STAT_MAX_CALENDAR_DAYS} календарных дней.`,
        messageType: 2,
      });
    }

    options.dateFrom = r.moscowStart;
    options.dateTo = r.moscowEnd;

    const uuid = Performance.searchPromoOrders(options);

    if (!uuid) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных или ошибка запроса (активных запросов > 1)",
        messageType: 2,
      });
    }

    const { delaInXSeconds } = calculateDelay({
      requestOnceEveryXminutes: requestOnceEveryXminutes || 3,
      requestInSeconds: 15,
    });

    let state;
    while (state?.state !== PfReportStates.OK) {
      state = Performance.reportStatus(uuid);
      Utilities.sleep(delaInXSeconds);
    }

    const response = Performance.reportGet(uuid);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    let headers = Object.values(main.header);
    if (formulas.length > 0) {
      headers = headers.concat(formulas);
    }

    setSheetHead(sheet, true);
    sheet.appendRow(headers);

    if (!response?.rows?.length) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const updated_at = dateStrToFormatDate(new Date(), formats.datehhmmss);
    const result = response?.rows.map((el) => {
      const {
        date,
        orderId,
        orderNumber,
        sku,
        advSku,
        offerId,
        title,
        quantity,
        price,
        cost,
        bid,
        bidValue,
        moneySpent,
        ordersSource,
      } = el;

      return [
        updated_at,
        date,
        orderId,
        orderNumber,
        sku,
        advSku,
        offerId,
        title,
        quantity,
        price,
        cost,
        bid,
        bidValue,
        moneySpent,
        ordersSource,
      ];
    });

    debugLog("Обработанный:", result, 1);

    addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script, 2);
    sheet.getRangeList(main.rangesDates).setNumberFormat(formats.date);

    storage.deleteProperty(script);
    pfSetEndTime(script);

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      emptyCols,
    });
  } catch (error) {
    storage.deleteProperty(script);
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

/**
 * @typedef {{
 *   dateFrom?: string|Date;
 *   dateTo?: string|Date;
 * }} SerchPromoProductsOptions
 */

/**
 * РК По товарам выбранные (Оплата за заказ)
 * @see {@link https://docs.ozon.ru/api/performance/#operation/SearchPromoProductsReportSubmitRequest Ozon Performance API}
 * @param {Performance} Performance объект класса Performance
 * @param {SerchPromoProductsOptions} [options] параметры запроса
 */
function pfSearchPromoProducts(Performance, options = {}) {
  const start = CONFIG.func.start();
  const script = pfSearchPromoProducts.name;

  const {
    dateFrom,
    dateTo,
    requestOnceEveryXminutes,
    sheetName,
    formulas = [],
    api,
    raw,
    service,
    emptyCols,
    debug = context?.debug,
  } = options;

  const { storage, isRun, running } = pfStorageCheck(service);
  if (isRun) {
    return CONFIG.func.endScript({
      script,
      start,
      message: `${running} выполняется. Дождитесь завершения для запуска выгрузки.`,
      messageType: 2,
    });
  }

  try {
    validateAut(Performance.authorizationInfo);

    storage.setProperty(script, { running: true });

    const formats = CONFIG.formats;
    const pf = CONFIG.methods.performance;
    const main = pf.searchPromoProducts;
    const dateFormat = formats.dateyyy_mm_dd;

    const sheet = setSheetNew(sheetName || main.sheet, pf.sheetColor, ss);

    const r = pfResolvePerformancePeriodRfc3339({
      dateFrom,
      dateTo,
      getDays: false,
    });

    if (!r.isCorrect || r.error) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message:
          r.error ||
          `Период не более ${PF_STAT_MAX_CALENDAR_DAYS} календарных дней.`,
        messageType: 2,
      });
    }

    options.dateFrom = r.moscowStart;
    options.dateTo = r.moscowEnd;

    if (debug) console.log(JSON.stringify(options, null, 5));

    const uuid = Performance.searchPromoProducts(options);

    if (!uuid) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных или ошибка запроса (активных запросов > 1)",
        messageType: 2,
      });
    }

    const { delaInXSeconds } = calculateDelay({
      requestOnceEveryXminutes: requestOnceEveryXminutes || 3,
      requestInSeconds: 10,
    });

    let state;
    while (state?.state !== PfReportStates.OK) {
      state = Performance.reportStatus(uuid);
      Utilities.sleep(delaInXSeconds);
    }

    const response = Performance.reportGet(uuid);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    let headers = Object.values(main.header);
    if (formulas.length > 0) {
      headers = headers.concat(formulas);
    }

    setSheetHead(sheet, true);
    sheet.appendRow(headers);

    if (!response?.rows?.length) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const period = `${dateStrToFormatDate(
      new Date(options.dateFrom),
      dateFormat,
    )}|${dateStrToFormatDate(new Date(options.dateTo), dateFormat)}`;

    const updated_at = dateStrToFormatDate(new Date(), formats.datehhmmss);

    const result = response?.rows.map((el) => {
      const {
        SKU: sku,
        OfferID: offerId,
        Title: productName,
        Category: category,
        PromotionStatus: promotionStatus,
        PromotionStatusChangedAt: promotionStatusChangedAt,
        Price: price,
        Bid: bid,
        BidValue: bidValue,
        Orders: orders,
        OrdersMoney: ordersMoney,
        MoneySpent: moneySpent,
        DRR: drr,
        // ToCart: toCart,
        MoneySpentFromCPC: moneySpentFromCPC,
        ordersFromCPC: ordersFromCPC,
        ordersMoneyFromCPC: ordersMoneyFromCPC,
      } = el;
      return [
        updated_at,
        period,
        sku,
        offerId,
        productName,
        category,
        promotionStatus,
        promotionStatusChangedAt.split(" ")[1],
        toNum(price),
        toNum(bid),
        toNum(bidValue),
        toNum(orders),
        toNum(ordersMoney),
        toNum(moneySpent),
        toNum(drr),
        // toNum(toCart),
        toNum(ordersFromCPC),
        toNum(ordersMoneyFromCPC),
        toNum(moneySpentFromCPC),
      ];
    });

    debugLog("Обработанный:", result, 1);

    addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script, 2);
    sheet.getRangeList(main.rangesDates).setNumberFormat(formats.date);

    storage.deleteProperty(script);
    pfSetEndTime(script);

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      emptyCols,
    });
  } catch (error) {
    storage.deleteProperty(script);
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

/**
 * @typedef {{
 *   dateFrom?: string|Date;
 *   dateTo?: string|Date;
 * }} PromoAllOptions
 */

/**
 * РК По товарам все (Оплата за заказ)
 * @see {@link https://docs.ozon.ru/api/performance/#operation/GenerateAllSkuPromoProductsReport Ozon Performance API}
 * @param {Performance} Performance объект класса Performance
 * @param {SerchPromoProductsOptions} [options] параметры запроса
 */
function pfPromoOrdersAll(Performance, options = {}) {
  const start = CONFIG.func.start();
  const script = pfPromoOrdersAll.name;

  const {
    dateFrom,
    dateTo,
    requestOnceEveryXminutes,
    sheetName,
    formulas = [],
    api,
    raw,
    service,
    emptyCols,
    debug = context?.debug,
  } = options;

  const { storage, isRun, running } = pfStorageCheck(service);
  if (isRun) {
    return CONFIG.func.endScript({
      script,
      start,
      message: `${running} выполняется. Дождитесь завершения для запуска выгрузки.`,
      messageType: 2,
    });
  }

  try {
    validateAut(Performance.authorizationInfo);

    storage.setProperty(script, { running: true });

    const formats = CONFIG.formats;
    const pf = CONFIG.methods.performance;
    const main = pf.promoOrdersAll;

    const sheet = setSheetNew(sheetName || main.sheet, pf.sheetColor, ss);

    const r = pfResolvePerformancePeriodRfc3339({
      dateFrom,
      dateTo,
      validateMaxSpan: false,
      getDays: false,
    });

    if (!r.isCorrect) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: r.error || "Ошибка периода",
        messageType: 2,
      });
    }

    // Ограничиваем период до 61 дня от dateTo (от большего — берём последние 61 день)
    const toDateStr = r.moscowEnd.split("T")[0];
    const cappedFrom = pfYyyyMmDdAddDays(toDateStr, -PF_STAT_CALENDAR_OFFSET);
    const fromDateStr = r.moscowStart.split("T")[0];
    const effectiveFrom = fromDateStr > cappedFrom ? fromDateStr : cappedFrom;

    options.dateFrom = `${effectiveFrom}T00:00:00.000Z`;
    options.dateTo = r.moscowEnd;

    if (debug) console.log(JSON.stringify(options, null, 5));

    const uuid = Performance.promoOrdersAll(options);

    if (!uuid) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных или ошибка запроса (активных запросов > 1)",
        messageType: 2,
      });
    }

    const { delaInXSeconds } = calculateDelay({
      requestOnceEveryXminutes: requestOnceEveryXminutes || 3,
      requestInSeconds: 10,
    });

    let state;
    while (state?.state !== PfReportStates.OK) {
      state = Performance.reportStatus(uuid);
      Utilities.sleep(delaInXSeconds);
    }

    const response = Performance.reportGet(uuid);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    let headers = Object.values(main.header);
    if (formulas.length > 0) {
      headers = headers.concat(formulas);
    }

    setSheetHead(sheet, true);
    sheet.appendRow(headers);

    if (!response?.rows?.length) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const updated_at = dateStrToFormatDate(new Date(), formats.datehhmmss);

    const result = response?.rows.map((el) => {
      const {
        date,
        order_id,
        order_number,
        sku,
        adv_sku,
        vendor_code,
        name: product_name,
        quantity,
        price,
        sale_price,
        bid,
        abs_bid,
        adv_money_spent,
      } = el;
      return [
        updated_at,
        date,
        order_id,
        order_number,
        sku,
        adv_sku,
        vendor_code,
        product_name,
        toNum(quantity),
        toNum(price),
        toNum(sale_price),
        toNum(bid),
        toNum(abs_bid),
        toNum(adv_money_spent),
      ];
    });

    debugLog("Обработанный:", result, 1);

    addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script, 2);
    sheet.getRangeList(main.rangesDates).setNumberFormat(formats.date);

    storage.deleteProperty(script);
    pfSetEndTime(script);

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      emptyCols,
    });
  } catch (error) {
    storage.deleteProperty(script);
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

/**
 * РК По товарам выбранные (Оплата за заказ) по дням
 * @see {@link https://docs.ozon.ru/api/performance/#operation/SearchPromoProductsReportSubmitRequest Ozon Performance API}
 * @param {Performance} Performance объект класса Performance
 * @param {PromoAllOptions} [options] параметры запроса
 */
function pfPromoProductsAll(Performance, options = {}) {
  const start = CONFIG.func.start();
  const script = pfPromoProductsAll.name;

  const {
    dateFrom,
    dateTo,
    requestOnceEveryXminutes,
    sheetName,
    formulas = [],
    api,
    raw,
    service,
    emptyCols,
    debug = context?.debug,
  } = options;

  const { storage, isRun, running } = pfStorageCheck(service);
  if (isRun) {
    return CONFIG.func.endScript({
      script,
      start,
      message: `${running} выполняется. Дождитесь завершения для запуска выгрузки.`,
      messageType: 2,
    });
  }

  try {
    validateAut(Performance.authorizationInfo);

    storage.setProperty(script, { running: true });

    const formats = CONFIG.formats;
    const pf = CONFIG.methods.performance;
    const main = pf.promoProductsAll;

    const sheet = setSheetNew(sheetName || main.sheet, pf.sheetColor, ss);

    const r = pfResolvePerformancePeriodRfc3339({
      dateFrom,
      dateTo,
      validateMaxSpan: false,
      getDays: false,
    });

    if (!r.isCorrect) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: r.error || "Ошибка периода",
        messageType: 2,
      });
    }

    // Ограничиваем период до 61 дня от dateTo (от большего — берём последние 61 день)
    const toDateStr = r.moscowEnd.split("T")[0];
    const cappedFrom = pfYyyyMmDdAddDays(toDateStr, -PF_STAT_CALENDAR_OFFSET);
    const fromDateStr = r.moscowStart.split("T")[0];
    const effectiveFrom = fromDateStr > cappedFrom ? fromDateStr : cappedFrom;

    options.dateFrom = `${effectiveFrom}T00:00:00.000Z`;
    options.dateTo = r.moscowEnd;

    if (debug) console.log(JSON.stringify(options, null, 5));

    const uuid = Performance.promoProductsAll(options);
    if (!uuid) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных или ошибка запроса (активных запросов > 1)",
        messageType: 2,
      });
    }

    const { delaInXSeconds } = calculateDelay({
      requestOnceEveryXminutes: requestOnceEveryXminutes || 3,
      requestInSeconds: 10,
    });

    let state;
    while (state?.state !== PfReportStates.OK) {
      state = Performance.reportStatus(uuid);
      Utilities.sleep(delaInXSeconds);
    }

    const response = Performance.reportGet(uuid);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    let headers = Object.values(main.header);
    if (formulas.length > 0) {
      headers = headers.concat(formulas);
    }

    setSheetHead(sheet, true);
    sheet.appendRow(headers);

    if (!response?.rows?.length) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const updated_at = dateStrToFormatDate(new Date(), formats.datehhmmss);

    const result = response?.rows.map((el) => {
      const {
        date,
        is_enabled,
        expense,
        sales_from_search,
        sales_from_recommendation,
        orders_from_search,
        orders_from_recommendation,
      } = el;
      return [
        updated_at,
        date,
        is_enabled,
        toNum(expense),
        toNum(sales_from_search),
        toNum(sales_from_recommendation),
        toNum(orders_from_search),
        toNum(orders_from_recommendation),
      ];
    });

    debugLog("Обработанный:", result, 1);

    addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script, 2);
    sheet.getRangeList(main.rangesDates).setNumberFormat(formats.date);

    storage.deleteProperty(script);
    pfSetEndTime(script);

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      emptyCols,
    });
  } catch (error) {
    storage.deleteProperty(script);
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

/**
 * РК По заказам все (Оплата за заказ)
 * @see {@link https://docs.ozon.ru/api/performance/#operation/GenerateAllSkuPromoOrdersReport Ozon Performance API}
 * @param {Performance} Performance объект класса Performance
 * @param {PromoAllOptions} [options] параметры запроса
 */
function pfSearchPromoProductsDaily(Performance, options = {}) {
  const start = CONFIG.func.start();
  const script = pfSearchPromoProductsDaily.name;

  const {
    dateFrom,
    dateTo,
    sheetName,
    formulas = [],
    api = true,
    raw,
    emptyCols,
    service,
    updatedAtRange,
    debug = context?.debug,
  } = options;

  const { storage, isRun, running } = pfStorageCheck(service);

  if (isRun) {
    return CONFIG.func.endScript({
      script,
      start,
      message: `${running} выполняется. Дождитесь завершения для запуска выгрузки.`,
      messageType: 2,
    });
  }

  try {
    validateAut(Performance.authorizationInfo);

    storage.setProperty(script, { running: true });

    const pf = CONFIG.methods.performance;
    const main = pf.searchPromoProducts;

    const r = pfResolvePerformancePeriodRfc3339({
      dateFrom,
      dateTo,
      getDays: true,
    });

    if (!r.isCorrect || r.error) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message:
          r.error ||
          `Период не более ${PF_STAT_MAX_CALENDAR_DAYS} календарных дней.`,
        messageType: 2,
      });
    }

    const runInfo = {
      start,
      index: 0,
      uuid: false,
      total: r.days.length,
      days: r.days,
      formulas,
      sheetName: sheetName || `${main.sheet} по дням`,
      options: { api, raw, emptyCols },
      main,
      updatedAtRange,
      // running: true,
    };

    storage.setProperty(script, runInfo);
    if (debug) {
      console.log(JSON.stringify(runInfo, null, 2));
    }

    // createTriggerRun(script, 1);
    return runInfo;
  } catch (error) {
    storage.deleteProperty(script);
    CONFIG.func.endScript({ script, start, error });
  }
}

function pfGetDaysCompaingIds(Performance, options) {
  return options?.useDaily
    ? pfDaily(Performance, options)
    : pfExpense(Performance, options);
}

/**
 * @typedef {{
 *   campaignIds: string[]; // список ID кампаний, для которых необходимо подготовить отчёт
 *   dateFrom?: string; // дата периода отчёта в формате ГГГГ-ММ-ДД
 *   dateTo?: string; // дата периода отчёта в формате ГГГГ-ММ-ДД
 *   from?: string; // дата периода отчёта в формате RFC 3339
 *   to?: string; // дата периода отчёта в формате RFC 3339
 *   groupBy?: StatGroupBy; // группировка по категориям
 * }} StatisticsOptions
 */

/**
 * Статистика по кампании
 * @see {@link https://docs.ozon.ru/api/performance/#operation/SubmitRequest Ozon Performance API}
 * @param {Performance} Performance объект класса Performance
 * @param {StatisticsOptions} [options] параметры запроса
 */
function pfStat(Performance, options = {}) {
  const start = CONFIG.func.start();

  const {
    advType,
    dateFrom,
    dateTo,
    updatedAtRange,
    requestOnceEveryXminutes,
    campaignsChunkSize,
    useDaily = true,
    service,
    formulas = [],
    api,
    raw,
    emptyCols,
    debug = context?.debug,
  } = options;

  const advObjectType = CampaignObjectTypeReverse[advType];
  options.advObjectType = advObjectType;

  const script = `pfStat${toCameleCase(advObjectType)}`;

  const { storage, isRun, running } = pfStorageCheck(service);

  if (isRun) {
    return CONFIG.func.endScript({
      script,
      start,
      message: `${running} выполняется. Дождитесь завершения для запуска выгрузки.`,
      messageType: 2,
    });
  }

  try {
    validateAut(Performance.authorizationInfo);

    if (!advType) throw new Error("advType must be specified!");

    storage.setProperty(script, { running: true });

    const timeZone = CONFIG.settings.time.timeZone;
    const period = pfResolvePerformancePeriodYyyyMmDd({
      dateFrom,
      dateTo,
      timeZone,
      enforceMaxSpan62: true,
    });

    if (period.error) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: period.error,
        messageType: 2,
      });
    }
    options.dateFrom = period.dateFrom;
    options.dateTo = period.dateTo;
    options.getIds = true;

    if (debug) console.log(JSON.stringify(options, null, 5));

    const pf = CONFIG.methods.performance;
    const main = pf.stat;
    const header = main.headers[options.advObjectType].header;
    const keys = main.headers[options.advObjectType].keys;

    const sheet = setSheetNew(`${main.sheet} (${advType})`, pf.sheetColor, ss);

    const exp = useDaily
      ? pfDaily(Performance, options)
      : pfExpense(Performance, options);

    if (!exp) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: `Нет РК ${advType}, для получения статистики`,
        messageType: 2,
      });
    }

    const optionsFunc = {
      advTypes: exp,
      advFuncType: options.advObjectType,
    };

    const expEntries = Object.entries(exp);

    const responseId = expEntries
      .filter(([_, value]) => value.advType === advType)
      .map((el) => Number(el[0]));

    const campaigns = Array.from(new Set(options?.campaigns || responseId));

    if (debug) console.log({ campaigns });
    // https://docs.ozon.ru/api/performance/#tag/Limits

    if (campaigns.length === 0) {
      // new Error(`Нет РК ${advType}, для получения статистики`);
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: `Нет РК ${advType}, для получения статистики`,
        messageType: 2,
      });
    }

    console.log("Campaigns count >>>", campaigns.length);

    setSheetHead(sheet, true);

    const chunks = chunkArray(
      campaigns,
      campaignsChunkSize || main.campaignsChunkSize,
    );

    if (advType === "Оплата за клик") {
      const payload = [];
      chunks.forEach((campaigns, i) => {
        payload.push(Object.assign({ campaigns }, options));
      });

      const runInfo = {
        start,
        index: 0,
        total: payload.length,
        payload,
        formulas,
        keys,
        header,
        updatedAtRange,
        optionsFunc,
        running: true,
      };

      storage.setProperty(script, runInfo);
      if (debug) {
        console.log(JSON.stringify(runInfo, null, 2));
      }

      // return createTriggerRun("statSkuRun", 2);
      return runInfo;
    }

    const chunksLength = chunks.length;
    let result = false;
    chunks.forEach((campaigns, i) => {
      console.log("Request >>>", i + 1, "/", chunksLength);

      const payload = Object.assign({ campaigns }, options);
      const uuid = Performance.statistics(payload);

      const { delaInXSeconds } = calculateDelay({
        requestOnceEveryXminutes: requestOnceEveryXminutes || 3,
        requestInSeconds: 10,
      });

      let state;
      while (
        state?.state !== PfReportStates.OK ||
        state?.error === "processing error: timeouted"
      ) {
        state = Performance.reportStatus(uuid);
        Utilities.sleep(delaInXSeconds);
      }

      if (state?.error === "processing error: timeouted") {
        storage.deleteProperty(script);
        return CONFIG.func.endScript({
          script,
          start,
          message: `Запрос ${advType} ${
            i + 1
          }/${chunksLength} не завершился: processing error: timeouted`,
          messageType: 2,
        });
      }

      const response = Performance.reportGet(uuid);

      debugLog("Ответ:", response, 1);

      result = getStat_(
        response,
        header,
        formulas,
        sheet,
        api,
        raw,
        script,
        keys,
        optionsFunc,
      );
    });

    debugLog("Обработанный:", result, 1);

    pfSetEndTime(script);

    if (!result) {
      storage.deleteProperty(script);
      return CONFIG.func.endScript({
        script,
        start,
        message: `Нет данных ${advType}`,
        messageType: 2,
      });
    }

    storage.deleteProperty(script);

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      emptyCols,
    });
  } catch (error) {
    storage.deleteProperty(script);
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

function pfStatSkuRun(Performance, options) {
  const script = pfStatSkuRun.name;
  const {
    runSkuInfo,
    requestOnceEveryXminutes,
    service,
    api = true,
    raw,
  } = options;

  const storage =
    context?.storage ||
    (service && setStorage({ service, serviceType: context?.serviceType })) ||
    null;

  const json = runSkuInfo || storage.getProperty("pfStatSku");
  // if (!json) {
  //   console.log("No pfStatSku in storage");
  //   return;
  // }

  let {
    start,
    index,
    uuid,
    total,
    payload,
    formulas,
    keys,
    header,
    updatedAtRange,
    optionsFunc,
  } = json;

  try {
    deleteTriggersWithName(script);

    const pf = CONFIG.methods.performance;
    const sheet = setSheetNew(
      `РК Статистика (Оплата за клик)`,
      pf.sheetColor,
      ss,
    );

    console.log("Request >>>", index + 1, "/", total);

    if (!uuid) {
      console.log("No uuid in settings, get...");
      const chunck = payload[index];
      uuid = Performance.statistics(chunck);
    }

    if (!uuid) {
      console.log("No uuid in response, retry...");
      storage.setProperty("pfStatSku", json);
      createTriggerRun(script, 1);
      return;
    }

    const { delaInXSeconds } = calculateDelay({
      requestOnceEveryXminutes: requestOnceEveryXminutes || 1,
      requestInSeconds: 10,
    });

    const errorsList = ["processing error: timeouted", "request timed out"];

    let count = 1;
    let state;
    while (
      state?.state !== PfReportStates.OK ||
      errorsList.includes(state?.error)
    ) {
      Utilities.sleep(2000);
      state = Performance.reportStatus(uuid);

      if (
        state?.state === PfReportStates.ERROR ||
        errorsList.includes(state?.error)
      )
        break;

      count++;
      if (count > 24 && state?.state !== PfReportStates.OK) {
        break;
      }

      Utilities.sleep(delaInXSeconds);
    }

    if (
      state?.state === PfReportStates.ERROR &&
      !errorsList.includes(state?.error)
    ) {
      console.log("Error >>>", { state });
      storage.setProperty("pfStatSku", json);
      createTriggerRun(script, 1);
      return;
    }

    if (count > 24 && state?.state !== PfReportStates.OK) {
      console.log("Was request >>>", count, "retry...");
      json.uuid = uuid;
      storage.setProperty("pfStatSku", json);
      return createTriggerRun(script, 1);
    }

    Utilities.sleep(5000);

    const response = Performance.reportGet(uuid);
    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(`${script}_${index + 1}`, response);

    getStat_(
      response,
      header,
      formulas,
      sheet,
      api,
      raw,
      script,
      keys,
      optionsFunc,
    );

    index++;

    if (index === total) {
      storage.deleteProperty("pfStatSku");
      sortDataBySheet(sheet, 2);
      // setSheetNew(CONFIG.settings.sheetSettings, "#0e12fc", ss)
      //   .getRange(updatedAtRange)
      //   .setValue(new Date());
      pfSetEndTime("pfStatSku");
      console.log(`Данные РК Статистика (Оплата за клик) загружены`);
      CONFIG.func.endScript({
        script,
        start,
        sheet,
      });
    } else {
      json.uuid = false;
      json.payload = payload;
      json.index = index;
      storage.setProperty("pfStatSku", json);
      createTriggerRun(script, 1);
    }
  } catch (error) {
    console.log("Error >>>", error.message);
    storage.deleteProperty("pfStatSku");
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

/**
 * Обработчик триггера: один день отчёта SearchPromoProducts 5 за запрос.
 * @param {Performance} [Performance] объект Performance (создаётся при вызове по триггеру)
 * @param {Object} [options] runInfo или опции
 */
function pfSearchPromoProductsDailyRun(Performance, options) {
  const script = pfSearchPromoProductsDailyRun.name;
  const MAX_DAYS_PER_RUN = 10;
  const MAX_DURATION_MS = 4 * 60 * 1000; // 4 минуты
  const TIME_BUFFER_MS = 30 * 1000; // 30 сек запас

  options = options || {};
  const {
    runInfo,
    requestOnceEveryXminutes,
    skipEmpty = true,
    service,
  } = options;

  const storage =
    context?.storage ||
    (service && setStorage({ service, serviceType: context?.serviceType })) ||
    null;

  const json = runInfo || storage.getProperty("pfSearchPromoProductsDaily");

  let {
    start,
    index,
    uuid,
    total,
    days,
    formulas,
    sheetName,
    options: runOptions = {},
    main,
    updatedAtRange,
  } = json;

  const runStart = Date.now();
  const pf = CONFIG.methods.performance;
  main = main || pf.searchPromoProducts;
  const timeZone = CONFIG.settings.time.timeZone;
  const dateFormat = CONFIG.formats.dateyyy_mm_dd;
  const formats = CONFIG.formats;

  try {
    deleteTriggersWithName(script);

    const sheet = setSheetNew(
      sheetName || `${main.sheet} по дням`,
      pf.sheetColor,
      ss,
    );

    if (index === 0) {
      let headers = Object.values(main.header);
      if (formulas?.length) headers = headers.concat(formulas);
      setSheetHead(sheet, true);
      sheet.appendRow(headers);
    }

    const { delaInXSeconds } = calculateDelay({
      requestOnceEveryXminutes: requestOnceEveryXminutes || 1,
      requestInSeconds: 10,
    });

    const errorsList = ["processing error: timeouted", "request timed out"];
    let allRows = [];
    let daysProcessedThisRun = 0;
    let batchTimedOut = false;

    while (index < total && daysProcessedThisRun < MAX_DAYS_PER_RUN) {
      // Проверяем бюджет времени перед началом нового дня
      if (Date.now() - runStart > MAX_DURATION_MS - TIME_BUFFER_MS) {
        batchTimedOut = true;
        break;
      }

      console.log(
        "Request >>>",
        index + 1,
        "/",
        total,
        "| batch:",
        daysProcessedThisRun + 1,
        "/",
        MAX_DAYS_PER_RUN,
      );

      const day = days[index];

      // Создаём задачу только если нет существующего uuid (продолжение с прошлого запуска)
      // searchPromoProducts вернёт null при 502/ошибке (исправлено в pf_api.js)
      if (!uuid) {
        uuid = Performance.searchPromoProducts({
          dateFrom: day.from,
          dateTo: day.to,
          json: true,
        });
      }

      if (!uuid) {
        console.log("No uuid in response, retry...");
        batchTimedOut = true; // сохранить состояние и повторить
        break;
      }

      // Ожидание выполнения задачи с контролем времени
      let count = 1;
      let state;
      let pollTimedOut = false;

      while (state?.state !== PfReportStates.OK) {
        Utilities.sleep(2000);
        state = Performance.reportStatus(uuid);

        if (
          state?.state === PfReportStates.ERROR &&
          !errorsList.includes(state?.error)
        )
          break;
        if (errorsList.includes(state?.error)) break;
        if (count > 24 && state?.state !== PfReportStates.OK) break;

        // Тайм-аут по времени во время polling
        if (Date.now() - runStart > MAX_DURATION_MS - TIME_BUFFER_MS) {
          pollTimedOut = true;
          break;
        }

        count++;
        Utilities.sleep(delaInXSeconds);
      }

      if (pollTimedOut) {
        // Задача создана в Ozon, сохраняем uuid для продолжения
        json.uuid = uuid;
        batchTimedOut = true;
        break;
      }

      if (
        state?.state === PfReportStates.ERROR &&
        !errorsList.includes(state?.error)
      ) {
        console.log("Error >>>", { state });
        json.uuid = false; // сбрасываем, повторим этот день
        batchTimedOut = true;
        break;
      }

      if (count > 24 && state?.state !== PfReportStates.OK) {
        console.log("Was request >>>", count, "retry...");
        json.uuid = uuid; // сохраняем uuid, подождём ещё
        batchTimedOut = true;
        break;
      }

      Utilities.sleep(5000);
      const response = Performance.reportGet(uuid);
      debugLog("Ответ:", response, 1);
      debugSaveFileToDrive(`${script}_${index + 1}`, response);

      uuid = false; // сброс для следующего дня

      if (response?.rows?.length) {
        const period = Utilities.formatDate(
          new Date(day.from),
          timeZone,
          dateFormat,
        );
        const updated_at = dateStrToFormatDate(new Date(), formats.datehhmmss);

        const rows = response.rows.map((el) => {
          const {
            SKU: sku,
            OfferID: offerId,
            Title: productName,
            Category: category,
            PromotionStatus: promotionStatus,
            PromotionStatusChangedAt: promotionStatusChangedAt,
            Price: price,
            Bid: bid,
            BidValue: bidValue,
            Orders: orders,
            OrdersMoney: ordersMoney,
            MoneySpent: moneySpent,
            DRR: drr,
            // ToCart: toCart,
            MoneySpentFromCPC: moneySpentFromCPC,
            ordersFromCPC: ordersFromCPC,
            ordersMoneyFromCPC: ordersMoneyFromCPC,
          } = el;

          return [
            updated_at,
            period,
            sku,
            offerId,
            productName,
            category,
            promotionStatus,
            promotionStatusChangedAt?.split?.(" ")?.[1] ??
              promotionStatusChangedAt,
            toNum(price),
            toNum(bid),
            toNum(bidValue),
            toNum(orders),
            toNum(ordersMoney),
            toNum(moneySpent),
            toNum(drr),
            // toNum(toCart),
            toNum(ordersFromCPC),
            toNum(ordersMoneyFromCPC),
            toNum(moneySpentFromCPC),
          ];
        });

        allRows = allRows.concat(
          skipEmpty
            ? rows.filter((row) =>
                row
                  // применяется только к элементам с индекса 11 и дальше — первые 11 колонок игнорируются при фильтрации пустых строк.
                  .slice(11)
                  .some((val) => val !== null && val !== "-" && val !== 0),
              )
            : rows,
        );
      }

      index++;
      daysProcessedThisRun++;
    }

    // Одна операция записи для всего накопленного батча
    if (allRows.length > 0) {
      addDataToSheetFirstRow_(
        runOptions.api !== false ? 1 : 0,
        allRows,
        sheet,
        runOptions.raw,
        script,
        sheet.getLastRow() + 1,
      );
      sheet.getRangeList(main.rangesDates).setNumberFormat(CONFIG.formats.date);
    }

    console.log(
      `Batch done: ${daysProcessedThisRun} days, ${allRows.length} rows. Elapsed: ${Math.round((Date.now() - runStart) / 1000)}s`,
    );

    if (index === total) {
      storage.deleteProperty("pfSearchPromoProductsDaily");
      sortDataBySheet(sheet, 2);
      // setSheetNew(CONFIG.settings.sheetSettings, "#0e12fc", ss)
      //   .getRange(updatedAtRange)
      //   .setValue(new Date());
      pfSetEndTime("pfSearchPromoProductsDaily");
      console.log("Данные РК По товарам (Оплата за заказ) по дням загружены");
      CONFIG.func.endScript({ script, start, sheet });
    } else {
      json.uuid = uuid !== undefined ? uuid : false;
      json.index = index;
      storage.setProperty("pfSearchPromoProductsDaily", json);
      createTriggerRun(script, 1);
    }
  } catch (error) {
    CONFIG.func.endScript({ script, start, error });
  }
}

function pfSetEndTime(script, column = "H") {
  const range = context?.scriptRows || CONFIG.settings.scriptRows;
  const updatedRow = range[script];

  if (updatedRow) {
    setSheetNew(CONFIG.settings.sheetSettings, "#0e12fc", ss)
      .getRange(`${column}${updatedRow}`)
      .setValue(new Date());
  }
}

function getStat_(
  response,
  header,
  formulas = [],
  sheet,
  api,
  raw,
  script,
  keys,
  optionsFunc,
) {
  if (response && isNotEmpty(response)) {
    const { advTypes, advFuncType } = optionsFunc;

    // console.log({ optionsFunc });

    let result = [];

    // console.log(Object.entries(response));

    for (const [key, data] of Object.entries(response)) {
      const rows = data?.report?.rows || [];

      // console.log({ rows });

      if (advFuncType === "SKU") {
        rows.forEach((row) => {
          row.placement = advTypes[String(key)]?.placement || "";
        });
      }

      for (const row of Object.values(rows)) {
        const values = keys.map((key) => row[key]);
        const resultRow = [key, ...values];
        result.push(resultRow);
      }
    }

    // Брендовая полка
    // Баннеры
    // Видеобаннеры
    // Продвижение в поиске
    // Поисковая промо
    // ТРАФАРЕТЫ

    // Преобразование значений
    result = result.map((r) => r.map((c) => (isNumeric(c) ? Number(c) : c)));

    // result = skipEmpty
    //   ? rows.filter((row) =>
    //       row.slice(9).some((val) => val !== null && val !== "-" && val !== 0),
    //     )
    //   : result;

    debugLog("Обработанный:", result, 1);

    let headers = ["campaignId", ...keys];
    let lastRow = sheet.getLastRow();

    if (lastRow === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
      lastRow++;
    }

    if (!result || result?.length === 0) {
      return;
    }

    addDataToSheetFirstRow_(
      api ? 1 : 0,
      result,
      sheet,
      raw,
      script,
      lastRow + 1,
    );

    return true;
  }
}

function pfStorageCheck(
  service,
  keys = [
    // "pfSkuProduct",
    "pfSearchPromoOrders",
    "pfSearchPromoProducts",
    "pfSearchPromoProductsDaily",
    "pfStatSku",
    "pfStatBanner",
    "pfPromoOrdersAll",
    "pfPromoProductsAll",
  ],
  triggers = ["pfSearchPromoProductsDailyRun", "pfStatSkuRun"],
) {
  const storage =
    context?.storage ||
    (service && setStorage({ service, serviceType: context?.serviceType })) ||
    null;

  const storageKeys = storage.keys().filter((key) => keys.includes(key));

  const triggersChrek = ScriptApp.getProjectTriggers()
    .filter((trigger) => triggers.includes(trigger.getHandlerFunction()))
    .map((trigger) => trigger.getHandlerFunction());

  if (context?.debug) console.warn({ storageKeys, triggersChrek });

  return {
    storage,
    storageKeys,
    triggersChrek,
    isRun: triggersChrek.length || storageKeys.length,
    running: triggersChrek.join(", ") || storageKeys.join(", "),
  };
}

/**
 * Удаляет из storage только указанные ключи, не затрагивая остальные.
 * Используется для сброса состояния при падении скриптов.
 * @param {string[]} keys - список ключей для удаления
 */
function pfStorageClear(
  keys = [
    // "pfSkuProduct",
    "pfSearchPromoOrders",
    "pfSearchPromoProducts",
    "pfSearchPromoProductsDaily",
    "pfStatSku",
    "pfStatBanner",
    "pfPromoOrdersAll",
    "pfPromoProductsAll",
  ],
) {
  const storage = context?.storage;

  if (!storage) return;

  const deleted = keys.filter((key) => storage.deleteProperty(key));

  if (context?.debug) console.warn("pfStorageClear deleted:", deleted);

  return deleted;
}

/** Макс. календарных дней включительно на один запрос к Ozon Performance (Statistics). */
const PF_STAT_MAX_CALENDAR_DAYS = 62;
/** Сдвиг начала от конца для окна из PF_STAT_MAX_CALENDAR_DAYS дней включительно. */
const PF_STAT_CALENDAR_OFFSET = PF_STAT_MAX_CALENDAR_DAYS - 1;

function pfPerformanceDateProvided(v) {
  if (v === undefined || v === null) return false;
  if (typeof v === "boolean") return false;
  if (typeof v === "string") return v.trim() !== "";
  return true;
}

/**
 * Сдвигает дату yyyy-MM-dd на delta календарных дней (UTC-полдень, без DST-сюрпризов).
 * @param {string} yyyyMmDd
 * @param {number} deltaDays
 * @return {string}
 */
function pfYyyyMmDdAddDays(yyyyMmDd, deltaDays) {
  const parts = yyyyMmDd.split("-").map(Number);
  const t = Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  const d = new Date(t);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Число календарных дней включительно от fromStr до toStr (формат yyyy-MM-dd, fromStr <= toStr).
 */
function pfCountInclusiveYyyyMmDdDays(fromStr, toStr) {
  let n = 0;
  let cur = fromStr;
  while (cur <= toStr) {
    n++;
    cur = pfYyyyMmDdAddDays(cur, 1);
  }
  return n;
}

/**
 * Резолюция периода в календарных yyyy-MM-dd (TZ проекта).
 * @param {{ dateFrom?: *, dateTo?: *, timeZone: string, enforceMaxSpan62: boolean }} args
 * @return {{ dateFrom: string, dateTo: string } | { error: string }}
 */
function pfResolvePerformancePeriodYyyyMmDd({
  dateFrom,
  dateTo,
  timeZone,
  enforceMaxSpan62,
}) {
  const fmt = (d) => Utilities.formatDate(new Date(d), timeZone, "yyyy-MM-dd");
  const todayStr = Utilities.formatDate(new Date(), timeZone, "yyyy-MM-dd");
  const hasFrom = pfPerformanceDateProvided(dateFrom);
  const hasTo = pfPerformanceDateProvided(dateTo);

  let fromStr;
  let toStr;

  if (hasFrom && hasTo) {
    fromStr = fmt(dateFrom);
    toStr = fmt(dateTo);
    if (fromStr > toStr) {
      const tmp = fromStr;
      fromStr = toStr;
      toStr = tmp;
    }
  } else if (!hasFrom && !hasTo) {
    toStr = todayStr;
    fromStr = pfYyyyMmDdAddDays(toStr, -PF_STAT_CALENDAR_OFFSET);
  } else if (hasTo) {
    toStr = fmt(dateTo);
    fromStr = pfYyyyMmDdAddDays(toStr, -PF_STAT_CALENDAR_OFFSET);
  } else {
    fromStr = fmt(dateFrom);
    toStr = todayStr;
  }

  if (enforceMaxSpan62) {
    const span = pfCountInclusiveYyyyMmDdDays(fromStr, toStr);
    if (span > PF_STAT_MAX_CALENDAR_DAYS) {
      return {
        error: `Период не более ${PF_STAT_MAX_CALENDAR_DAYS} дней. Указано: ${span}`,
      };
    }
  }

  return { dateFrom: fromStr, dateTo: toStr };
}

/**
 * RFC 3339 границы и опционально массив суток для promo/statistics.
 * @param {{ dateFrom?: *, dateTo?: *, timeZone?: string, validateMaxSpan?: boolean, getDays?: boolean }} args
 */
function pfResolvePerformancePeriodRfc3339({
  dateFrom,
  dateTo,
  timeZone,
  validateMaxSpan = true,
  getDays = true,
}) {
  const tz = timeZone || CONFIG.settings.time.timeZone;
  const ym = pfResolvePerformancePeriodYyyyMmDd({
    dateFrom,
    dateTo,
    timeZone: tz,
    enforceMaxSpan62: validateMaxSpan,
  });
  if (ym.error) {
    return {
      isCorrect: false,
      error: ym.error,
      days: [],
      moscowStart: "",
      moscowEnd: "",
    };
  }
  const startD = new Date(`${ym.dateFrom}T00:00:00.000Z`);
  const endD = new Date(`${ym.dateTo}T23:59:59.999Z`);
  const now = new Date();
  const effectiveEndD = endD > now ? now : endD;
  const days = getDays ? pfGenerateDays(startD, effectiveEndD, tz) : [];
  if (context?.debug)
    console.log(
      `Days length: ${days.length}\n ${JSON.stringify(days, null, 2)}`,
    );
  // Z-формат: API считает дни по UTC, поэтому используем UTC-midnight для from и текущий момент если to в будущем
  const moscowStart = `${ym.dateFrom}T00:00:00.000Z`;
  const moscowEnd = effectiveEndD.toISOString();
  return {
    isCorrect: true,
    days,
    moscowStart,
    moscowEnd,
  };
}

/**
 * Splits the given date range into smaller date ranges of the specified chunk size.
 *
 * @param {Date|string} startDate - the start date of the range
 * @param {Date|string} endDate - the end date of the range
 * @param {number} [chunk=PF_STAT_CALENDAR_OFFSET] - дней добавить к началу чанка → chunk+1 дней включительно на кусок (≤62 при chunk=61)
 * @return {Array} an array of date range pairs
 */
function pfGenerateDates(startDate, endDate, chunk = PF_STAT_CALENDAR_OFFSET) {
  const dateArray = [];
  let currentEnd = new Date(endDate);
  const stopDate = new Date(startDate);

  while (currentEnd >= stopDate) {
    const periodEnd = new Date(currentEnd);
    let periodStart = new Date(currentEnd);
    periodStart.setDate(periodStart.getDate() - chunk);
    if (periodStart < stopDate) {
      periodStart = new Date(stopDate);
    }
    dateArray.unshift([
      periodStart.toISOString().split("T")[0],
      periodEnd.toISOString().split("T")[0],
    ]);
    currentEnd.setDate(currentEnd.getDate() - chunk - 1);
  }
  return dateArray;
}

/**
 * Разбивает диапазон дат по одному дню с границами 00:00:00 и 23:59:59.999 (Moscow).
 * @param {Date|string} startDate - начальная дата
 * @param {Date|string} endDate - конечная дата
 * @param {string} [timeZone="Europe/Moscow"] - часовой пояс
 * @return {Array<{from: string, to: string}>} массив дней в RFC 3339
 */
function pfGenerateDays(startDate, endDate, timeZone = "Europe/Moscow") {
  const dateArray = [];
  let current = new Date(startDate);
  const stop = new Date(endDate);

  const dateStr = (d) => Utilities.formatDate(d, timeZone, "yyyy-MM-dd");
  let currentStr = dateStr(current);
  const stopStr = dateStr(stop);

  while (currentStr <= stopStr) {
    dateArray.push({
      from: currentStr + "T00:00:00.000+03:00",
      to: currentStr + "T23:59:59.999+03:00",
    });
    current.setDate(current.getDate() + 1);
    currentStr = dateStr(current);
  }
  return dateArray;
}

const toNum = (val) => {
  if (val === null || val === undefined) return null;
  if (val === "-") return 0;
  if (typeof val === "string") {
    const n = parseFloat(val.replace(",", "."));
    return isNaN(n) ? val : n;
  }
  return val;
};

// ###########################################################################################################
// ДОДЕЛАТЬ ФУНКЦИИ
// ###########################################################################################################

function pfVideo(Performance, options = {}) {
  // https://docs.ozon.ru/api/performance/#operation/VideoCampaignsSubmitRequest
  const start = CONFIG.func.start();
  const script = pfVideo.name;

  try {
    validateAut(Performance.authorizationInfo);

    const performance = CONFIG.methods.performance;
    const video = performance.video;

    const {
      sheetName,
      debug = context?.debug,
      formulas = [],
      api,
      raw,
      emptyCols,
    } = options;

    const sheet = setSheetNew(
      sheetName || video.sheet,
      performance.sheetColor,
      ss,
    );

    // options.json = true;
    const response = JSON.parse(Performance.video(options));
    debugLog("Ответ:", response, 1);

    let headers = media.header;
    if (formulas.length > 0) {
      headers = headers.concat(formulas);
    }

    setSheetHead(sheet, true);
    sheet.appendRow(headers);

    // if (response?.rows?.length) {
    //   const result = response.rows.map((el) => {
    //     const {
    //       id,
    //       title,
    //       objectType,
    //       status,
    //       dailyBudget,
    //       budget,
    //       priority,
    //       moneySpent,
    //       views,
    //       clicks,
    //       avgBid,
    //       viewPrice,
    //       ctr,
    //       clickPrice,
    //       orders,
    //       ordersMoney,
    //       drr,
    //     } = el;

    //     return [
    //       id,
    //       title,
    //       campaignObjectType[objectType] || objectType,
    //       productState[status] || status,
    //       dailyBudget,
    //       budget,
    //       productPriority[priority] || priority,
    //       parseFloat(moneySpent.toFixed(3)),
    //       views,
    //       clicks,
    //       parseFloat(avgBid.toFixed(3)),
    //       parseFloat(viewPrice.toFixed(3)),
    //       parseFloat(ctr.toFixed(3)),
    //       parseFloat(clickPrice.toFixed(3)),
    //       orders,
    //       ordersMoney,
    //       drr,
    //     ];
    //   });
    debugLog("Обработанный:", result, 1);
    //   result.unshift(header);

    //   setSheetHead(sheet, true);

    //   addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script);

    //   if (formulasRange && formulas)
    //     setArrayFormulasToSheetHeader(sheet, formulasRange, formulas);

    //   CONFIG.func.endScript({
    //     script,
    //     start,
    //     sheet,
    //     emptyCols,
    //   });
    // } else {
    //   CONFIG.func.endScript({
    //     script,
    //     start,
    //     message: "Нет данных",
    //     messageType: 2,
    //   });
    // }
  } catch (e) {
    CONFIG.func.endScript({
      script,
      start,
      error: e,
    });
  }
}

// проверить пагинацию
function pfReportsList(Performance, options = {}) {
  const response = Performance.reportsList(options);
  console.log(JSON.stringify(response, null, 5));
}

function pfMedia(Performance, options = {}) {
  const start = CONFIG.func.start();
  const script = pfMedia.name;

  try {
    validateAut(Performance.authorizationInfo);

    const performance = CONFIG.methods.performance;
    const media = performance.media;

    const {
      sheetName,
      debug = context?.debug,
      formulas = [],
      api,
      raw,
      emptyCols,
    } = options;

    const sheet = setSheetNew(
      sheetName || media.sheet,
      performance.sheetColor,
      ss,
    );

    options.json = true;
    const response = JSON.parse(Performance.media(options));
    if (debug) console.log(JSON.stringify(response, null, 2));

    let headers = media.header;
    if (formulas.length > 0) {
      headers = headers.concat(formulas);
    }

    setSheetHead(sheet, true);
    sheet.appendRow(headers);

    // if (response?.rows?.length) {
    //   const result = response.rows.map((el) => {
    //     const {
    //       id,
    //       title,
    //       objectType,
    //       status,
    //       dailyBudget,
    //       budget,
    //       priority,
    //       moneySpent,
    //       views,
    //       clicks,
    //       avgBid,
    //       viewPrice,
    //       ctr,
    //       clickPrice,
    //       orders,
    //       ordersMoney,
    //       drr,
    //     } = el;

    //     return [
    //       id,
    //       title,
    //       campaignObjectType[objectType] || objectType,
    //       productState[status] || status,
    //       dailyBudget,
    //       budget,
    //       productPriority[priority] || priority,
    //       parseFloat(moneySpent.toFixed(3)),
    //       views,
    //       clicks,
    //       parseFloat(avgBid.toFixed(3)),
    //       parseFloat(viewPrice.toFixed(3)),
    //       parseFloat(ctr.toFixed(3)),
    //       parseFloat(clickPrice.toFixed(3)),
    //       orders,
    //       ordersMoney,
    //       drr,
    //     ];
    //   });

    //   result.unshift(header);
    debugLog("Обработанный:", result, 2);
    //   setSheetHead(sheet, true);

    //   addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script);

    //   if (formulasRange && formulas)
    //     setArrayFormulasToSheetHeader(sheet, formulasRange, formulas);

    //   CONFIG.func.endScript({
    //     script,
    //     start,
    //     sheet,
    //     emptyCols,
    //   });
    // } else {
    //   CONFIG.func.endScript({
    //     script,
    //     start,
    //     message: "Нет данных",
    //     messageType: 2,
    //   });
    // }
  } catch (e) {
    CONFIG.func.endScript({
      script,
      start,
      error: e,
    });
  }
}

/**
 * @typedef {{
 *   campaignIds?: string[]; // список ID кампаний, для которых необходимо подготовить отчёт
 *   dateFrom?: string; // дата периода отчёта в формате ГГГГ-ММ-ДД
 *   dateTo?: string; // дата периода отчёта в формате ГГГГ-ММ-ДД
 *   from?: string; // дата периода отчёта в формате RFC 3339
 *   to?: string; // дата периода отчёта в формате RFC 3339
 *   groupBy?: StatGroupBy; // группировка по категориям
 * }} SkuAttributionOptions
 */

/**
 * Отчёт по заказам по товарным кампаниям
 * @see {@link https://docs.ozon.ru/api/performance/#operation/AttributionSubmitRequest Ozon Performance API}
 * @param {Performance} Performance объект класса Performance
 * @param {SkuAttributionOptions} [options] параметры запроса
 */
function pfSkuAttribution(Performance, options = {}) {
  const start = CONFIG.func.start();
  const script = pfSkuAttribution.name;

  try {
    validateAut(Performance.authorizationInfo);

    const pf = CONFIG.methods.performance;
    const main = pf.skuAttribution;
    const {
      sheetName,
      formulas = [],
      debug = context?.debug,
      api,
      raw,
      emptyCols,
    } = options;

    const sheet = setSheetNew(sheetName || main.sheet, pf.sheetColor, ss);

    options.json = true;
    const response = JSON.parse(Performance.skuAttribution(options));
    if (debug) console.log(JSON.stringify(response, null, 2));

    let headers = main.header;
    if (formulas.length > 0) {
      headers = headers.concat(formulas);
    }

    setSheetHead(sheet, true);
    sheet.appendRow(headers);

    if (response?.rows?.length) {
      const pretiod = `${options.dateFrom}|${options.dateTo}`;
      const result = response.rows.map((el) => {
        const {
          id,
          title,
          objectType,
          status,
          dailyBudget,
          budget,
          priority,
          moneySpent,
          views,
          clicks,
          avgBid,
          viewPrice,
          ctr,
          clickPrice,
          orders,
          ordersMoney,
          drr,
        } = el;

        return [
          pretiod,
          id,
          title,
          CampaignObjectType[objectType] || objectType,
          ProductState[status] || status,
          dailyBudget,
          budget,
          ProductPriority[priority] || priority,
          isNumeric(moneySpent) ? Number(moneySpent) : moneySpent,
          views,
          clicks,
          isNumeric(avgBid) ? Number(avgBid) : avgBid,
          isNumeric(viewPrice) ? Number(viewPrice) : viewPrice,
          isNumeric(ctr) ? Number(ctr) : ctr,
          isNumeric(clickPrice) ? Number(clickPrice) : clickPrice,
          orders,
          isNumeric(ordersMoney) ? Number(ordersMoney) : ordersMoney,
          drr,
        ];
      });

      debugLog("Обработанный:", result, 1);

      addDataToSheetFirstRow_(api ? 1 : 0, result, sheet, raw, script, 2);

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

// ###########################################################################################################
// CSV ФУНКЦИИ
// ###########################################################################################################

function mediaCsv(Performance, options = {}) {
  const formats = CONFIG.formats;
  const performance = CONFIG.methods.performance;
  const media = performance.media;
  const header = media.header;
  const { sheetName } = options;
  const sheet = setSheetNew(
    sheetName || media.sheet,
    performance.sheetColor,
    ss,
  );

  const response = Performance.media(options);
  if (!response) return;

  const data = parseCsv(response.getBlob().getDataAsString(), ";");
  //   let head = data.shift();
  //   data = data.map((r) => r.map((c) => (isNumeric(c) ? Number(c) : c)));
  //   data.unshift(head);

  setSheetHead(sheet, true);
  sheet.getRange(1, 1, data.length, data[0].length).setValues(data);
}

function productCsv(Performance, options = {}) {
  const formats = CONFIG.formats;
  const performance = CONFIG.methods.performance;
  const product = performance.product;
  const header = product.header;
  const { sheetName } = options;
  const sheet = setSheetNew(
    sheetName || product.sheet,
    performance.sheetColor,
    ss,
  );

  const response = Performance.product(options);
  if (!response) return;
  let data = parseCsv(response.getBlob().getDataAsString(), ";");
  let head = data.shift();
  data = data.map((r) => r.map((c) => (isNumeric(c) ? Number(c) : c)));
  data.unshift(head);
  setSheetHead(sheet, true);
  sheet.getRange(1, 1, data.length, data[0].length).setValues(data);
}

function expenseCsv(Performance, options = {}) {
  const performance = CONFIG.methods.performance;
  const expense = performance.expense;
  const { sheetName } = options;
  const sheet = setSheetNew(
    sheetName || expense.sheet,
    performance.sheetColor,
    ss,
  );
  const response = Performance.expense(options);
  if (!response) return;
  const data = parseCsv(response.getBlob().getDataAsString(), ";");
  setSheetHead(sheet, true);
  sheet.getRange(1, 1, data.length, data[0].length).setValues(data);
}

function dailyCsv(Performance, options = {}) {
  const performance = CONFIG.methods.performance;
  const daily = performance.daily;
  const { sheetName } = options;
  const sheet = setSheetNew(
    sheetName || daily.sheet,
    performance.sheetColor,
    ss,
  );
  const response = Performance.daily(options);
  if (!response) return;
  const data = parseCsv(response.getBlob().getDataAsString(), ";");
  setSheetHead(sheet, true);
  sheet.getRange(1, 1, data.length, data[0].length).setValues(data);
}

function statFromCsv(campaigns, response) {
  let result = [];
  if (campaigns.length > 1) {
    //  && campaigns.length <= 10
    const files = getZipFileContents(response.getBlob());
    console.log(JSON.stringify(files, null, 5));
    files.forEach((report, item) => {
      const campaiId = report.name.split("_")[0];
      let data = parseCsv(report.content, ";");
      // console.log(JSON.stringify(data, null, 5));
      data.shift();
      let head = data.shift();
      // data = data.map((r) => r.map((c) => (isNumeric(c) ? Number(c) : c)));
      data = data.map((r) => {
        r.unshift(campaiId);
        return r; //.map(c => (isNumeric(c) ? parseFloat(c.replace(",", ".")) : c));
      });
      if (item === 0) data.unshift(["ID", ...head]);
      data.pop();
      result.push(...data);
    });
  }
  console.log(JSON.stringify(result, null, 2));
  let data = parseCsv(response.getBlob().getDataAsString(), ";");
  data.shift();
  let head = data.shift();
  data = data.map((r) => r.map((c) => (isNumeric(c) ? Number(c) : c)));
  data.unshift(head);
  data.pop();

  return data;
}
