// ###########################################################################################################
// ОТПРАВЛЕНИЯ
// ###########################################################################################################

/**
 * @typedef {{
 *   since?: string;
 *   to?: string;
 *   status?: string;
 *   analytics_data?: boolean;
 *   financial_data?: boolean;
 *   maxOffset?: boolean; // true, если ошибка MAX OFFSET
 *   lastDateColumn?: number; // номре столбца с датой
 *   minusDays?: number; // минус дней
 *   msk?: boolean; // использовать время МСК Europe/Moscow UTC+3
 *   indexesToDelete?: Array<number>; // список столбцов для удаление
 *   datesRange?: [string]; // столбцы к которым применить формат даты
 *   generalRange?: [string]; // столбцы к которым применить формат @
 *   numberShortRange?: [string]; // столбцы к которым применить формат 0
 *   sheetName?: string; // название листа для вставки данных
 *   raw?: boolean; // вставлять данные в RAW формате Sheets API v4
 *   emptyCols?: boolean; // true, удалить пустые столбцы
 *   accumulate?: boolean; // true, очистка перед вставкой
 *   firstUpload?: boolean; // true, очистка если первая загрузка
 * }} FboPostingListOptions
 */

/**
 * Список отправлений FBO v3
 * @description Версия с обходом MAX_OFFSET_EXCEEDED (деление периода пополам)
 * и upsert-логикой вставки (вставка новых + обновление строк с изменившимся статусом).
 * Старые данные не очищаются.
 * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingFboList Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {FboPostingListOptions} [options] параметры запроса
 */
function fboPostingList(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = fboPostingList.name;

  const {
    lastDateColumn,
    minusDays,
    msk,
    accumulate,
    indexesToDelete,
    formulas = [],
    datesRange,
    generalRange,
    numberShortRange,
    datesFormat,
    sheetName,
    api = true,
    raw = true,
    setHead = false,
    emptyCols,
    removeDuplicates,
    // Имена колонок для upsert — индексы вычисляются из заголовка листа,
    // поэтому indexesToDelete учитывается автоматически.
    upsertKeys = {
      keyColNames: ["Номер заказа", "Номер отправления"], // составной ключ
      statusColName: "Статус отправления",
    },
  } = options;

  const formats = CONFIG.formats;
  const posting = CONFIG.methods.seller.fbo.postingList;
  const postingList = posting.full;
  const shName = sheetName || posting.sheet;
  const sheet = setSheetNew(shName, posting.sheetColor, ss);
  const timeZoneOffset = msk ? 3 : 0;

  options.analytics_data = true;
  options.financial_data = true;

  options.since = options.since || filterDateFromStartYear;
  options.to = options.to || filterDateToday;

  try {
    if (!accumulate) sheetClear({ sheet });
    let lastRow = sheet.getLastRow();

    if (lastRow === 0) {
      let headers = [postingList.header];

      if (indexesToDelete && indexesToDelete.length > 0)
        headers = removeElementsByIndex(headers, indexesToDelete);

      if (formulas.length > 0) {
        headers = headers[0].concat(formulas);
      } else {
        headers = headers[0];
      }

      sheet.appendRow(headers);
      setSheetHead(sheet);
      console.log(`Даты запроса: с ${options.since} по ${options.to}`);
    }

    let numberRow = lastRow;
    if (lastRow > 1) {
      const _ = getUpdateDateRow(
        sheet,
        lastRow,
        minusDays || 30,
        lastDateColumn || 3,
        timeZoneOffset,
      );

      options.since = _.dateFrom || options.since;
      numberRow = _.numberRow;
    }

    const response /** @type {Array.<FboPostingv2>}*/ =
      Seller.fboPostingList(options);

    debugLog("Ответ:", response, 1);

    if (!response.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    debugSaveFileToDrive(script, response);

    let result = response.flatMap((item) => {
      const {
        // additional_data,
        analytics_data,
        // cancel_reason_id,
        cancellation,
        created_at,
        // external_order,
        financial_data,
        in_process_at,
        // legal_info,
        // order_id,
        order_number,
        posting_number,
        products,
        status,
        // substatus,
      } = item;

      const info = [
        // order_id,
        order_number,
        posting_number,

        msk
          ? dateStrToFormatDate(in_process_at, formats.datehhmmss)
          : in_process_at?.replace(/[TZ]/gi, " ").split(".")[0].trim(), // +
        msk
          ? dateStrToFormatDate(created_at, formats.datehhmmss)
          : created_at?.replace(/[TZ]/gi, " ").split(".")[0].trim(), // +
        posting.status[status] || status,
        // posting.substatus[substatus] || substatus,
        // additional_data.join(", "),
      ];

      const {
        city,
        // client_delivery_date_begin,
        client_delivery_date_end,
        delivery_type,
        is_legal,
        is_premium,
        payment_type_group_name,
        warehouse_id,
        warehouse_name,
      } = analytics_data;

      const analytics_data_tmp = [
        city,
        posting.deliveryType[delivery_type] || delivery_type,
        warehouse_id,
        warehouse_name,
        payment_type_group_name,
        is_premium ? "Да" : "Нет",
        is_legal ? "Да" : "Нет",
        // dateStrToFormatDate(client_delivery_date_begin, formats.datehhmmss),
        // dateStrToFormatDate(client_delivery_date_end, formats.datehhmmss),
      ];

      const cancellation_tmp = [
        // cancel_reason_id,
        cancellation?.cancel_reason || null,
        //  cancellation?.cancellation_type,
        cancellation?.cancellation_initiator || null,
      ];

      // const legal_info_tmp = [
      //   legal_info?.company_name || null,
      //   legal_info?.inn || null,
      //   legal_info?.kpp || null,
      // ];

      // const external_order_tmp = [
      //   external_order?.is_external ? "Да" : "Нет",
      //   external_order?.platform_name || null,
      // ];

      const cluster_from = financial_data?.cluster_from || null;
      const cluster_to = financial_data?.cluster_to || null;

      return products.flatMap((product, index) => {
        const p_price = product.price.amount;
        const p_currency = product.price.currency;
        const quantity = product.quantity;
        const product_tmp = [
          product.sku,
          product.offer_id,
          product.name,
          quantity,
          parseFloat(p_price),
          parseFloat(quantity * parseFloat(p_price)),
          p_currency,
          // product.is_marketplace_buyout ? "Да" : "Нет",
          // product.digital_codes.join(", "),
          cluster_from,
          cluster_to,
        ];

        const {
          actions,
          commission,
          old_price,
          payout,
          price,
          // product_id,
          total_discount_percent,
          total_discount_value,
        } = financial_data.products[index];

        const commission_amount = commission.amount;
        const commission_percent = commission.percent;
        // const commissions_currency = commission.currency;

        const financial_data_tmp = [
          // product_id,
          // commissions_currency,
          parseFloat(commission_amount),
          parseFloat(commission_percent) / 100,
          payout,
          old_price,
          price,
          parseFloat(total_discount_value),
          parseFloat(total_discount_percent) / 100,
          actions.join(", "),
        ];

        return [
          [
            ...info,
            ...product_tmp,
            ...analytics_data_tmp,
            ...financial_data_tmp,
            ...cancellation_tmp,
            // ...external_order_tmp,
            // ...legal_info_tmp,
          ],
        ];
      });
    });

    if (indexesToDelete && indexesToDelete.length > 0)
      result = removeElementsByIndex(result, indexesToDelete);

    debugLog("Обработанный:", result, 1);

    // --- Upsert ---
    const currentLastRow = sheet.getLastRow();
    const numCols = result[0].length;

    // Индексы из фактического заголовка листа (row 1) — учитывает indexesToDelete
    const { keyColNames, statusColName } = upsertKeys;
    const headerRow = sheet
      .getRange(1, 1, 1, sheet.getLastColumn())
      .getValues()[0];
    const keyCols = keyColNames.map((name) => headerRow.indexOf(name));
    const statusCol = headerRow.indexOf(statusColName);

    if (keyCols.some((i) => i === -1) || statusCol === -1) {
      throw new Error(
        `upsertKeys: не найдены колонки в заголовке листа.\n` +
          `keyCols: ${JSON.stringify(keyColNames)} -> ${JSON.stringify(keyCols)}\n` +
          `statusCol: "${statusColName}" -> ${statusCol}`,
      );
    }

    if (currentLastRow <= 1) {
      // Лист пуст (только заголовок или совсем пустой) — вставляем всё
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
    } else {
      // Читаем существующие строки данных
      const existingRows = sheet
        .getRange(2, 1, currentLastRow - 1, numCols)
        .getValues();

      // Составной ключ: order_number + "|" + posting_number
      const makeKey = (row) => keyCols.map((c) => String(row[c])).join("|");

      // Map: составной ключ -> { sheetRow (1-based), status }
      const existingMap = new Map();
      existingRows.forEach((row, i) => {
        existingMap.set(makeKey(row), {
          sheetRow: i + 2,
          status: row[statusCol],
        });
      });

      const toInsert = [];
      const toUpdate = []; // { sheetRow, data }

      result.forEach((newRow) => {
        const key = makeKey(newRow);
        const existing = existingMap.get(key);
        if (!existing) {
          toInsert.push(newRow);
        } else if (String(existing.status) !== String(newRow[statusCol])) {
          toUpdate.push({ sheetRow: existing.sheetRow, data: newRow });
        }
      });

      if (toUpdate.length) {
        console.log(`Обновляем статусы: ${toUpdate.length} строк`);
        toUpdate.forEach(({ sheetRow, data }) => {
          sheet.getRange(sheetRow, 1, 1, numCols).setValues([data]);
        });
      }

      if (toInsert.length) {
        console.log(`Вставляем новые: ${toInsert.length} строк`);
        const insertLastRow = sheet.getLastRow();
        addDataToSheetOptimized({
          fromRow: insertLastRow,
          lastRow: insertLastRow,
          sheet,
          result: toInsert,
          script,
          api,
          raw,
          setHead: false,
          start,
        });
      }

      if (!toInsert.length && !toUpdate.length) {
        return CONFIG.func.endScript({
          script,
          start,
          message: "Нет изменений",
          messageType: 2,
        });
      }
    }

    function func(sheet) {
      const ranges = [
        {
          range: generalRange || postingList.generalRanges,
          format: formats.general,
        },
        {
          range: numberShortRange || postingList.numberShortRanges,
          format: formats.number_short,
        },
        {
          range: datesRange || postingList.datesRanges,
          format: datesFormat || formats.datehhmm,
        },
      ];

      ranges.forEach(({ range, format }) => {
        if (range) {
          sheet.getRangeList(range).setNumberFormat(format);
        }
      });
    }

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      func: func(sheet),
      emptyCols,
      removeDuplicates,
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
 *   formatUpdatedDate?: string; // офрмат даты Обновлено, например:"dd.MM.yyyy"
 *   sheetName?: string; // название листа для вставки данных
 *   raw?: boolean; // вставлять данные в RAW формате Sheets API v4
 *   emptyCols?: boolean; // true, удалить пустые столбцы
 * }} FboPostingCancelReasonListOptions
 */

/**
 * Причины отмены отправлений по схеме FBO
 * @see {@link https://docs.ozon.ru/api/seller/?__rr=1&abt_att=1#operation/PostingAPI_GetPostingFboCancelReasonList Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {FboPostingCancelReasonListOptions} [options] параметры запроса
 */
function fboPostingCancelReasonList(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = fboPostingCancelReasonList.name;
  try {
    const {
      formatUpdatedDate,
      cancelReasonList = false,
      formulas = [],
      sheetName,
      api = true,
      raw = true,
      setHead = false,
      emptyCols,
    } = options;

    const formats = CONFIG.formats;
    const main = CONFIG.methods.seller.fbo.cancelReasonList;

    const response = Seller.fboPostingCancelReasonList(options);
    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (cancelReasonList) {
      return response.reduce(
        (acc, { id, title, type_id, is_available_for_cancellation }) => {
          acc[id] = {
            title,
            init: main.type[type_id],
            is_available_for_cancellation,
          };
          return acc;
        },
        {},
      );
    }

    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);

    setSheetHead(sheet, true);
    let headers = Object.values(main.header);
    if (sheet.getLastRow() === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
    }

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
      formatUpdatedDate || formats.datehhmmss,
    );

    const result = response.map(
      ({ id, title, type_id, is_available_for_cancellation }) => {
        return [
          updated_at,
          id,
          title,
          main.type[type_id],
          is_available_for_cancellation,
        ];
      },
    );

    debugLog("Обработанный:", result, 1);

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

    sheet
      .getRangeList(main.rangeDate)
      .setNumberFormat(formatUpdatedDate || formats.date);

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
 *   since?: string;
 *   to?: string;
 *   status?: string;
 *   analytics_data?: boolean;
 *   financial_data?: boolean;
 *   maxOffset?: boolean; // true, если ошибка MAX OFFSET
 *   lastDateColumn?: number; // номре столбца с датой
 *   minusDays?: number; // минус дней
 *   msk?: boolean; // использовать время МСК Europe/Moscow UTC+3
 *   indexesToDelete?: Array<number>; // список столбцов для удаление
 *   datesRange?: [string]; // столбцы к которым применить формат даты
 *   generalRange?: [string]; // столбцы к которым применить формат @
 *   numberShortRange?: [string]; // столбцы к которым применить формат 0
 *   sheetName?: string; // название листа для вставки данных
 *   raw?: boolean; // вставлять данные в RAW формате Sheets API v4
 *   emptyCols?: boolean; // true, удалить пустые столбцы
 *   accumulate?: boolean; // true, очистка перед вставкой
 *   firstUpload?: boolean; // true, очистка если первая загрузка
 * }} FbsPostingListOptions
 */

/**
 * Список отправлений FBS v4
 * @description Версия с обходом MAX_OFFSET_EXCEEDED (деление периода пополам)
 * и upsert-логикой вставки (вставка новых + обновление строк с изменившимся статусом).
 * Старые данные не очищаются.
 * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingFbsList Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {FbsPostingListOptions} [options] параметры запроса
 */
function fbsPostingList(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = fbsPostingList.name;

  const {
    lastDateColumn,
    minusDays,
    msk,
    accumulate,
    indexesToDelete,
    formulas = [],
    datesRange,
    generalRange,
    numberShortRange,
    datesFormat,
    sheetName,
    api = true,
    raw = true,
    setHead = false,
    emptyCols,
    removeDuplicates,
    // Имена колонок для upsert — индексы вычисляются из заголовка листа,
    // поэтому indexesToDelete учитывается автоматически.
    upsertKeys = {
      keyColNames: ["Номер заказа", "Номер отправления"], // составной ключ
      statusColName: "Статус",
    },
  } = options;

  const formats = CONFIG.formats;
  const posting = CONFIG.methods.seller.fbs.postingList;
  const postingList = posting.full;
  const shName = sheetName || posting.sheet;
  const sheet = setSheetNew(shName, posting.sheetColor, ss);
  const timeZoneOffset = msk ? 3 : 0;

  options.analytics_data = true;
  options.financial_data = true;

  options.since = options.since || filterDateFromStartYear;
  options.to = options.to || filterDateToday;

  try {
    if (!accumulate) sheetClear({ sheet });
    let lastRow = sheet.getLastRow();

    if (lastRow === 0) {
      let headers = [postingList.header];

      if (indexesToDelete && indexesToDelete.length > 0)
        headers = removeElementsByIndex(headers, indexesToDelete);

      if (formulas.length > 0) {
        headers = headers[0].concat(formulas);
      } else {
        headers = headers[0];
      }

      sheet.appendRow(headers);
      setSheetHead(sheet);
      console.log(`Даты запроса: с ${options.since} по ${options.to}`);
    }

    let numberRow = lastRow;
    if (lastRow > 1) {
      const _ = getUpdateDateRow(
        sheet,
        lastRow,
        minusDays || 30,
        lastDateColumn || 3,
        timeZoneOffset,
      );

      options.since = _.dateFrom;
      numberRow = _.numberRow;
    }

    const response /** @type {Array.<FboPostingv2>}*/ =
      Seller.fbsPostingList(options);

    debugLog("Ответ:", response, 1);

    if (!response.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    debugSaveFileToDrive(script, response);

    let result = response.flatMap((item) => {
      const {
        // addressee,
        analytics_data,
        // available_actions,
        barcodes,
        cancellation,
        // customer,
        // container,
        // container_sort_type,
        delivering_date,
        // delivery_method,
        // destination_place_id,
        // destination_place_name,
        // external_order,
        financial_data,
        in_process_at,
        // is_click_and_collect,
        // is_express,
        // is_multibox,
        // is_presortable,
        // legal_info,
        // multi_box_qty,
        // optional,
        // order_id,
        order_number,
        // parent_posting_number,
        // pickup_code_verified_at,
        posting_number,
        products,
        // prr_option,
        quantum_id,
        // require_blr_traceable_attrs,
        // requirements,
        shipment_date,
        // shipment_date_without_delay,
        status,
        substatus,
        // tariffication,
        // tariffication_steps,
        // tpl_integration_type,
        // tracking_number,
        // volume_weight,
      } = item;

      const info = [
        // order_id,
        order_number,
        posting_number,
        msk
          ? dateStrToFormatDate(
              in_process_at?.replace(/Z/, ".000Z"),
              formats.datehhmmss,
            )
          : in_process_at?.replace(/[TZ]/gi, " ").trim(), // +
        msk
          ? dateStrToFormatDate(
              shipment_date?.replace(/Z/, ".000Z"),
              formats.datehhmmss,
            )
          : shipment_date?.replace(/[TZ]/gi, " ").trim(), // +
        msk
          ? dateStrToFormatDate(
              delivering_date?.replace(/Z/, ".000Z"),
              formats.datehhmmss,
            )
          : delivering_date?.replace(/[TZ]/gi, " ").trim(), // +
        posting.status[status] || status,
        posting.substatus[substatus] || substatus,
        // parent_posting_number,
        // tracking_number,
        // posting.tplIntegrationType[tpl_integration_type] ||
        //  tpl_integration_type,
        // posting.prrOption[prr_option] || prr_option,
        // is_express ? "Да" : "Нет",
        // is_multibox ? "Да" : "Нет",
        // multi_box_qty,
        // available_actions.join(", "),
      ];

      const barcodes_tmp = [barcodes?.lower_barcode, barcodes?.upper_barcode];

      const cancellation_tmp = [
        //  cancellation?.cancel_reason_id,
        cancellation?.cancel_reason || null,
        //  cancellation?.cancellation_type,
        //  cancellation?.cancelled_after_ship ? "Да" : "Нет",
        //  cancellation?.affect_cancellation_rating ? "Да" : "Нет",
        cancellation?.cancellation_initiator || null,
      ];

      const {
        city,
        // client_delivery_date_begin,
        // client_delivery_date_end,
        delivery_date_begin,
        delivery_date_end,
        delivery_type,
        is_premium,
        is_legal,
        payment_type_group_name,
        region,
        tpl_provider,
        tpl_provider_id,
        warehouse,
        warehouse_id,
      } = analytics_data;

      const analytics_data_tmp = [
        region,
        city,
        posting.deliveryType[delivery_type] || delivery_type,
        msk
          ? dateStrToFormatDate(
              delivery_date_begin?.replace(/Z/, ".000Z"),
              formats.datehhmmss,
            )
          : delivery_date_begin?.replace(/[TZ]/gi, " ").trim(), // +
        msk
          ? dateStrToFormatDate(
              delivery_date_end?.replace(/Z/, ".000Z"),
              formats.datehhmmss,
            )
          : delivery_date_end?.replace(/[TZ]/gi, " ").trim(), // +
        tpl_provider_id,
        tpl_provider,
        warehouse_id,
        warehouse,
        payment_type_group_name,
        is_premium ? "Да" : "Нет",
        is_legal ? "Да" : "Нет",
      ];

      // const legal_info_tmp = [
      //   legal_info?.company_name || null,
      //   legal_info?.inn || null,
      //   legal_info?.kpp || null,
      // ];

      // const external_order_tmp = [
      //   external_order?.is_external ? "Да" : "Нет",
      //   external_order?.platform_name || null,
      // ];

      const cluster_from = financial_data?.cluster_from || null;
      const cluster_to = financial_data?.cluster_to || null;

      return products.flatMap((product, index) => {
        const p_price = product.price.amount;
        const p_currency = product.price.currency;
        const quantity = product.quantity;

        const product_tmp = [
          product.sku,
          product.offer_id,
          product.name,
          quantity,
          parseFloat(p_price),
          parseFloat(quantity * parseFloat(p_price)),
          p_currency,
          cluster_from,
          cluster_to,
          // product.product_color,
          // product.weight,
          // product.imei.join(", "),
          // product?.is_blr_traceable ? "Да" : "Нет",
          // product?.is_marketplace_buyout ? "Да" : "Нет",
        ];

        const {
          actions,
          commission,
          // customer_price,
          old_price,
          payout,
          price,
          // product_id,
          // quantity,
          total_discount_percent,
          total_discount_value,
        } = financial_data.products[index];

        const commission_amount = commission.amount;
        const commission_percent = commission.percent;
        // const commissions_currency = commission.currency;
        // const customer_price_amount = customer_price.amount;
        // const customer_price_currency = customer_price.currency;

        const financial_data_tmp = [
          // product_id,
          parseFloat(commission_amount),
          parseFloat(commission_percent) / 100,
          payout,
          // commissions_currency,
          old_price,
          price,
          parseFloat(total_discount_value),
          parseFloat(total_discount_percent) / 100,
          actions.join(", "),
          // quantity,
        ];

        return [
          [
            ...info,
            ...barcodes_tmp,
            ...product_tmp,
            ...analytics_data_tmp,
            ...financial_data_tmp,
            ...cancellation_tmp,
            quantum_id || null,
            // volume_weight,
            // delivery_schema,
          ],
        ];
      });
    });

    debugLog("Обработанный:", result, 1);

    if (indexesToDelete && indexesToDelete.length > 0)
      result = removeElementsByIndex(result, indexesToDelete);

    // --- Upsert ---
    const currentLastRow = sheet.getLastRow();
    const numCols = result[0].length;

    // Индексы из фактического заголовка листа (row 1) — учитывает indexesToDelete
    const { keyColNames, statusColName } = upsertKeys;
    const headerRow = sheet
      .getRange(1, 1, 1, sheet.getLastColumn())
      .getValues()[0];
    const keyCols = keyColNames.map((name) => headerRow.indexOf(name));
    const statusCol = headerRow.indexOf(statusColName);

    if (keyCols.some((i) => i === -1) || statusCol === -1) {
      throw new Error(
        `upsertKeys: не найдены колонки в заголовке листа.\n` +
          `keyCols: ${JSON.stringify(keyColNames)} -> ${JSON.stringify(keyCols)}\n` +
          `statusCol: "${statusColName}" -> ${statusCol}`,
      );
    }

    if (currentLastRow <= 1) {
      // Лист пуст (только заголовок или совсем пустой) — вставляем всё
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
    } else {
      // Читаем существующие строки данных
      const existingRows = sheet
        .getRange(2, 1, currentLastRow - 1, numCols)
        .getValues();

      // Составной ключ: order_number + "|" + posting_number
      const makeKey = (row) => keyCols.map((c) => String(row[c])).join("|");

      // Map: составной ключ -> { sheetRow (1-based), status }
      const existingMap = new Map();
      existingRows.forEach((row, i) => {
        existingMap.set(makeKey(row), {
          sheetRow: i + 2,
          status: row[statusCol],
        });
      });

      const toInsert = [];
      const toUpdate = []; // { sheetRow, data }

      result.forEach((newRow) => {
        const key = makeKey(newRow);
        const existing = existingMap.get(key);
        if (!existing) {
          toInsert.push(newRow);
        } else if (String(existing.status) !== String(newRow[statusCol])) {
          toUpdate.push({ sheetRow: existing.sheetRow, data: newRow });
        }
      });

      if (toUpdate.length) {
        console.log(`Обновляем статусы: ${toUpdate.length} строк`);
        toUpdate.forEach(({ sheetRow, data }) => {
          sheet.getRange(sheetRow, 1, 1, numCols).setValues([data]);
        });
      }

      if (toInsert.length) {
        console.log(`Вставляем новые: ${toInsert.length} строк`);
        const insertLastRow = sheet.getLastRow();
        addDataToSheetOptimized({
          fromRow: insertLastRow,
          lastRow: insertLastRow,
          sheet,
          result: toInsert,
          script,
          api,
          raw,
          setHead: false,
          start,
        });
      }

      if (!toInsert.length && !toUpdate.length) {
        return CONFIG.func.endScript({
          script,
          start,
          message: "Нет изменений",
          messageType: 2,
        });
      }
    }

    function func(sheet) {
      const ranges = [
        {
          range: generalRange || postingList.generalRanges,
          format: formats.general,
        },
        {
          range: numberShortRange || postingList.numberShortRanges,
          format: formats.number_short,
        },
        {
          range: datesRange || postingList.datesRanges,
          format: datesFormat || formats.datehhmm,
        },
      ];
      ranges.forEach(({ range, format }) => {
        if (range) {
          sheet.getRangeList(range).setNumberFormat(format);
        }
      });
    }

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      func: func(sheet),
      emptyCols,
      removeDuplicates,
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
 * Причины отмены отправлений по схеме FBS
 * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_GetPostingFbsCancelReasonList Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {FboPostingCancelReasonListOptions} [options] параметры запроса
 */
function fbsPostingCancelReasonList(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = fbsPostingCancelReasonList.name;

  try {
    const {
      formatUpdatedDate,
      cancelReasonList = false,
      formulas = [],
      sheetName,
      api = true,
      raw = true,
      setHead = false,
      emptyCols,
    } = options;

    const formats = CONFIG.formats;
    const main = CONFIG.methods.seller.fbs.cancelReasonList;
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);

    setSheetHead(sheet, true);
    let headers = Object.values(main.header);
    if (sheet.getLastRow() === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
    }

    const response = Seller.fbsPostingCancelReasonList(options);
    debugLog("Ответ:", response, 1);

    if (cancelReasonList) {
      return response.reduce(
        (acc, { id, title, type_id, is_available_for_cancellation }) => {
          acc[id] = {
            title,
            init: main.type[type_id],
            is_available_for_cancellation,
          };
          return acc;
        },
        {},
      );
    }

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
      formatUpdatedDate || formats.datehhmmss,
    );

    const result = response.map(
      ({ id, title, type_id, is_available_for_cancellation }) => {
        return [
          updated_at,
          id,
          title,
          main.type[type_id],
          is_available_for_cancellation,
        ];
      },
    );

    debugLog("Обработанный:", result, 1);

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

    sheet
      .getRangeList(main.rangeDate)
      .setNumberFormat(formatUpdatedDate || formats.date);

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
// ПРОЧЕЕ
// ###########################################################################################################

function fbsPostingDoneByStores(
  stores,
  cutoffDateFrom,
  cutoffDateTo,
  requestLog,
) {
  // Обновить лист Готовые (только Ожидает отгрузки, для печати этикеток)

  const start = CONFIG.func.start();
  const script = arguments.callee.name;

  const fbsMethods = CONFIG.methods.seller.fbs;
  const posting = fbsMethods.postingList;
  const postingList = posting.done;
  const sheet = setSheetNew(postingList.sheet, postingListsheetColor, ss);

  let result = [];
  Object.entries(stores).forEach((store) => {
    const Seller = sellerApi({
      clientId: String(store[0]),
      apiKey: String(store[1]),
      requestLog: requestLog ? requestLog : false,
    });

    const response = Seller.fbsUnfulfilledList({
      cutoff_from: cutoffDateFrom,
      cutoff_to: cutoffDateTo,
      status: FbsUnfulfilledStatus.AWAITING_DELIVER,
    });

    debugLog(`Ответ ${store[0]}:`, response, 1);

    response.map((item) => {
      result.push([
        item.order_number,
        item.posting_number,
        fbsMethods.statuses[item?.status] || item?.status,
        item?.in_process_at?.replace(/[TZ]/gi, " "),
        item?.shipment_date?.replace(/[TZ]/gi, " "),
        null,
        item.requirements?.products_requiring_gtd.length ? true : null,
        item.requirements?.products_requiring_country.length ? true : null,
        item.requirements?.products_requiring_mandatory_mark.length
          ? true
          : null,
        item.requirements?.products_requiring_rnpt.length ? true : null,
        String(store[0]),
      ]);
    });
  });

  debugLog("Обработанный:", result, 1);

  setSheetHead(sheet, true);

  if (result.length > 1) {
    result = [postingList.header.concat("Аккаунт")].concat(
      result.map((r) => r),
    );

    addDataToSheetOptimized({
      fromRow: 1,
      lastRow: 1,
      sheet,
      result,
      script,
      api: true,
      raw: true,
      setHead: false,
      start,
    });

    function func(sh) {
      sh.getRangeList(postingList.pasteRanges).setNumberFormat(
        CONFIG.formats.datehhmm,
      );
    }

    CONFIG.func.endScript({
      script,
      start,
      sheet,
      func: func(sheet),
    });
  } else {
    sheet
      .getRange(
        1,
        1,
        [postingList.header.concat("Аккаунт")].length,
        postingList.header.concat("Аккаунт").length,
      )
      .setValues([postingList.header.concat("Аккаунт")]);

    CONFIG.func.endScript({
      script,
      start,
      message: "Нет данных",
      messageType: 2,
      clear: true,
    });
  }
}

function createLabelAllByStores(
  FolderID,
  stores,
  requestLog,
  columnPaste = "F",
  numRowAfterHead = 2,
) {
  // Создает этикетки по 20 шт в файле, обязательно подключение папки в Настройках

  if (!FolderID)
    return SpreadsheetApp.getUi().alert(
      `⚠️ ATTENTION`,
      `В Настройках не добавлен ID папки, в которую будут сохраняться .pdf файлы`,
      SpreadsheetApp.getUi().ButtonSet.OK,
    );

  const sh = setSheetNew(CONFIG.base.sheets.done, CONFIG.base.sheetColor, ss);
  let n = numRowAfterHead;

  try {
    Object.entries(stores).forEach((store) => {
      const Seller = sellerApi({
        clientId: String(store[0]),
        apiKey: String(store[1]),
        requestLog: requestLog ? requestLog : false,
      });

      const data = sh
        .getDataRange()
        .getValues()
        .filter((e) => Number(e[10]) === Number(store[0]));

      if (data && data.length) {
        let posting_numbers = data.map((col) => [col[1]]);
        posting_numbers = chunkArray(posting_numbers.flat(), 20);

        posting_numbers.forEach((item, i) => {
          Seller.fbsPostingPackageLabelAsync(item)
            .then((response) => {
              console.log(
                "Строка в массиве >>> (%s)\nposting_number >>> %s\nвставляем в строку >>> %s",
                i + 1,
                item,
                n,
              );

              const text = `${store[0]}_${i + 1}`;
              const blob = response.getBlob().setName(`${text}.pdf`);
              const folder = DriveApp.getFolderById(FolderID);
              const file = folder.createFile(blob);
              const pdf = file
                .getUrl()
                .replace(
                  "https://docs.google.com/open?id=",
                  "https://docs.google.com/document/u/0/export?format=pdf&id=",
                );

              const link = SpreadsheetApp.newRichTextValue()
                .setText(text)
                .setLinkUrl(pdf)
                .build();

              sh.getRange(
                columnPaste + n + ":" + columnPaste + n,
              ).setRichTextValue(link); // вставляем ссылку
              n += 1;
              Utilities.sleep(2000);
            })
            .catch((e) => {
              console.log("Ошибка 1", e.stack);
            });
        });
      }
    });

    ss.toast("Этикетки добавлены", "✅ SUCCESS", 7);
  } catch (err) {
    console.log("Ошибка", err.stack);
  }
}
