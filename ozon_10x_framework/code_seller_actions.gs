// ###########################################################################################################
// АКЦИИ https://docs.ozon.ru/api/seller/#tag/Promos
// ###########################################################################################################

/**
 * @typedef {{
 *   sheetName?: string; // название листа для вставки данных
 *   emptyCols?: boolean; // true, удалить пустые столбцы
 * }} ActionsOptions
 */

/**
 * Список акций
 * @param {Seller} Seller объект класса Seller
 * @param {ActionsOptions} [options] параметры запроса
 */
function actionsList(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = actionsList.name;

  try {
    const {
      getActionInfo,
      sheetName,
      api = true,
      raw = true,
      setHead = false,
      emptyCols,
    } = options;

    const formats = CONFIG.formats;
    const main = CONFIG.methods.seller.actions.list;
    const header = Object.values(main.header);
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);

    const response = Seller.actionsList({ json: true });

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (getActionInfo)
      return response.reduce(
        (acc, { id, title, action_type, discount_type }) => {
          return {
            ...acc,
            [id]: {
              title,
              action_type,
              discount_type,
            },
          };
        },
        {},
      );

    setSheetHead(sheet, true);
    if (!response.length) {
      sheet.appendRow(header);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных - Список акций",
        messageType: 2,
      });
    }

    const result = response.map((action) => {
      return [
        action.id,
        action.title,
        action.action_type,
        action.description,
        action?.date_start?.toString().split("T")[0],
        action?.date_end?.toString().split("T")[0],
        action?.freeze_date?.toString().split("T")[0],
        action.potential_products_count,
        action.participating_products_count,
        action.is_participating,
        action.is_voucher_action,
        action.banned_products_count,
        action.with_targeting,
        action.order_amount,
        action.discount_type,
        action.discount_value,
      ];
    });

    result.unshift(header);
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

    sheet.getRangeList(main.rangesDates).setNumberFormat(formats.date);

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
 * Список доступных для акции товаров
 * @param {Seller} Seller объект класса Seller
 * @param {ActionsOptions} [options] параметры запроса
 */
function actionsCandidates(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = actionsCandidates.name;

  try {
    const {
      sheetName,
      api = true,
      raw = true,
      setHead = false,
      emptyCols,
      debug = context?.debug,
    } = options;

    const main = CONFIG.methods.seller.actions.candidates;
    let headers = Object.values(main.header);
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);

    rangeClear({
      sheet,
      dataValidations: true,
      clearRange: main.rangeDataValidations,
    });

    setSheetHead(sheet, true);
    sheet.getRange(main.rangeWarning).setBackground("#ff0000");
    SpreadsheetApp.flush();

    const productInfo = produtsInfo(Seller, { objectType: "product_id" });

    const actionInfo = actionsList(Seller, { getActionInfo: true });

    debugLog("Ответ:", actionInfo, 1);
    debugSaveFileToDrive(script, actionInfo);

    if (!Object.keys(actionInfo).length) {
      sheet.appendRow(headers);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных - Список доступных для акции товаров",
        messageType: 2,
      });
    }

    let result = [];
    Object.keys(actionInfo).forEach((action_id) => {
      result = result.concat(
        Seller.actionsCandidates({ action_id }).map((action) => {
          if (debug) console.log(JSON.stringify(action, null, 2));
          return [
            action_id,
            action.id,
            action.price,
            action.action_price,
            action.max_action_price,
            action.alert_max_action_price,
            action?.alert_max_action_price_failed ? "Да" : "Нет",
            ActionsAddMode[action?.add_mode] || action?.add_mode,
            action?.stock,
            action?.min_stock,

            action?.current_boost,
            action?.price_min_elastic,
            action?.price_max_elastic,
            action?.min_boost,
            action?.max_boost,

            null,
            null,
            null,
            productInfo[action.id]?.offer_id,
            productInfo[action.id]?.name,
            actionInfo[String(action_id)]?.title,
          ];
        }),
      );
    });

    result.unshift(headers);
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

    sheet
      .getRange(main.rangeCheckboxes + sheet.getLastRow())
      .insertCheckboxes();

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
 * Список участвующих в акции товаров
 * @param {Seller} Seller объект класса Seller
 * @param {ActionsOptions} [options] параметры запроса
 */
function actionsProducts(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = actionsProducts.name;

  try {
    const {
      sheetName,
      api = true,
      raw = true,
      setHead = false,
      emptyCols,
      debug = context?.debug,
    } = options;

    const main = CONFIG.methods.seller.actions.products;
    let headers = Object.values(main.header);
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);

    rangeClear({
      sheet,
      dataValidations: true,
      clearRange: main.rangeDataValidations,
    });

    setSheetHead(sheet, true);
    sheet.getRange(main.rangeWarning).setBackground("#ff0000");
    SpreadsheetApp.flush();

    const productInfo = produtsInfo(Seller, { objectType: "product_id" });

    const actionInfo = actionsList(Seller, { getActionInfo: true });

    debugLog("Ответ:", actionInfo, 1);
    debugSaveFileToDrive(script, actionInfo);

    if (!Object.keys(actionInfo).length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных - Список участвующих в акции товаров",
        messageType: 2,
      });
    }

    let result = [];
    Object.keys(actionInfo).forEach((action_id) => {
      result = result.concat(
        Seller.actionsProducts({ action_id }).map((action) => {
          if (debug) console.log(JSON.stringify(action, null, 2));
          return [
            action_id,
            action?.id,
            action?.price,
            action?.action_price,
            action?.max_action_price,
            action.alert_max_action_price,
            action?.alert_max_action_price_failed ? "Да" : "Нет",
            ActionsAddMode[action?.add_mode] || action?.add_mode,
            action?.stock,
            action?.min_stock,

            action?.current_boost,
            action?.price_min_elastic,
            action?.price_max_elastic,
            action?.min_boost,
            action?.max_boost,

            null,
            productInfo[action.id]?.offer_id,
            productInfo[action.id]?.name,
            actionInfo[String(action_id)]?.title,
          ];
        }),
      );
    });

    if (!result.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных - Список участвующих в акции товаров",
        messageType: 2,
      });
    }

    result.unshift(headers);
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

    sheet
      .getRange(main.rangeCheckboxes + sheet.getLastRow())
      .insertCheckboxes();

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
 * Добавить товары в акцию
 * @param {Seller} Seller объект класса Seller
 * @param {ActionsOptions} [options] параметры запроса
 */
function actionsActivate(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = actionsActivate.name;

  try {
    const { sheetName } = options;

    const main = CONFIG.methods.seller.actions.candidates;
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);

    const values = sheet
      .getDataRange()
      .getValues()
      .slice(1)
      .filter((e) => e[0] && e[1] && e[15] && e[16] && e[17]);

    if (values && values.length) {
      const InfoMap = new Map();
      values.forEach((info) => {
        const [
          action_id,
          id,
          price,
          action_price,
          max_action_price,
          alert_max_action_price,
          alert_max_action_price_failed,
          add_mode,
          stock,
          min_stock,
          current_boost,
          price_min_elastic,
          price_max_elastic,
          min_boost,
          max_boost,
          stockUpdate,
          new_action_price,
        ] = info;

        InfoMap.set(action_id, [
          ...(InfoMap.get(action_id) || []),
          [id, new_action_price, stockUpdate],
        ]);
      });

      InfoMap.forEach((productsArray, action_id) => {
        chunkArray(productsArray, 100).forEach((array) => {
          const products = array.map((item) => {
            return new Seller.itemActionActivate([...item]);
          });

          console.log(
            JSON.stringify(
              Seller.actionsActivate({
                action_id: action_id,
                products: products,
              }),
              null,
              5,
            ),
          );

          Utilities.sleep(2000);
        });
      });

      CONFIG.func.endScript({
        script,
        start,
        message: "Добавили товары в акции",
        messageType: 1,
      });
    } else {
      CONFIG.func.endScript({
        script,
        start,
        message:
          "Для добавления товаров в акций: введите кол-во в столбце I и установите галки J",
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
 * Удалить товары из акции
 * @param {Seller} Seller объект класса Seller
 * @param {ActionsOptions} [options] параметры запроса
 */
function actionsDeactivate(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = actionsDeactivate.name;

  try {
    const { sheetName } = options;

    const main = CONFIG.methods.seller.actions.products;
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);

    const values = sheet
      .getDataRange()
      .getValues()
      .slice(1)
      .filter((e) => e[0] && e[1] && e[15]);

    if (values && values.length) {
      const InfoMap = new Map();
      values.forEach((info) => {
        const [action_id, id] = info;
        InfoMap.set(action_id, [...(InfoMap.get(action_id) || []), id]);
      });

      InfoMap.forEach((product_ids, action_id) => {
        console.log(action_id, product_ids);
        chunkArray(product_ids, 100).forEach((ids) => {
          console.log(
            JSON.stringify(
              Seller.actionsDeactivate({
                action_id: action_id,
                product_ids: ids,
              }),
              null,
              5,
            ),
          );

          Utilities.sleep(2000);
        });
      });

      CONFIG.func.endScript({
        script,
        start,
        message: "Удалили товары из акций",
        messageType: 1,
      });
    } else {
      CONFIG.func.endScript({
        script,
        start,
        message: "Для удаления товаров из акций, установите галки в столбце J",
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
// МЕТОДЫ ДЛЯ РАБОТЫ С ЗАЯВКАМИ НА СКИДКУ
// ###########################################################################################################

/**
 * Список заявок на скидку
 * @param {Seller} Seller объект класса Seller
 * @param {ActionsOptions} [options] параметры запроса
 */
function actionDiscountsTaskList(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = actionDiscountsTaskList.name;

  try {
    const {
      sheetName,
      api = true,
      raw = true,
      setHead = false,
      emptyCols,
    } = options;

    const formats = CONFIG.formats;
    const timeZone = CONFIG.settings.time.timeZone;

    const main = CONFIG.methods.seller.actions.discountsTask.list;
    const header = Object.values(main.header);
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);

    rangeClear({
      sheet,
      dataValidations: true,
      clearRange: main.rangeDataValidations,
    });

    setSheetHead(sheet, true);
    sheet.getRangeList(main.rangeWarning).setBackground("#ff0000");
    SpreadsheetApp.flush();

    const response = Seller.actionDiscountsTaskList(options);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (!response.length) {
      sheet.appendRow(header);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const result = response.map((discount) => [
      false,
      discount?.id,

      discount?.seller_comment,
      discount?.approved_price,
      discount?.approved_quantity_min,
      discount?.approved_quantity_max,

      discount?.requested_price,
      discount?.requested_quantity_min,
      discount?.requested_quantity_max,

      Utilities.formatDate(
        new Date(discount?.created_at),
        timeZone,
        formats.datehhmmss,
      ),
      Utilities.formatDate(
        new Date(discount?.end_at),
        timeZone,
        formats.datehhmmss,
      ),
      discount?.edited_till === "1970-01-01T00:00:00Z"
        ? null
        : Utilities.formatDate(
            new Date(discount?.edited_till),
            timeZone,
            formats.datehhmmss,
          ),
      ActionsDiscountsStatusResult[discount?.status] || discount?.status,
      discount?.customer_name,
      discount?.sku,
      discount?.offer_id,
      discount?.user_comment,

      discount?.original_price,
      discount?.discount,
      discount?.discount_percent,
      discount?.base_price,
      discount?.min_auto_price,
      discount?.prev_task_id,
      discount?.is_damaged,
      discount?.moderated_at === "1970-01-01T00:00:00Z"
        ? null
        : Utilities.formatDate(
            new Date(discount?.moderated_at),
            timeZone,
            formats.datehhmmss,
          ),
      discount?.approved_discount,
      discount?.approved_discount_percent,
      discount?.is_purchased,
      discount?.is_auto_moderated,
      discount?.email,
      discount?.last_name,
      discount?.first_name,
      discount?.patronymic,

      discount?.requested_price_with_fee,
      discount?.approved_price_with_fee,
      discount?.approved_price_fee_percent,
    ]);

    result.unshift(header);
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

    sheet.getRangeList(main.rangesDates).setNumberFormat(formats.datehhmm);
    sheet.getRangeList(main.rangeNumber).setNumberFormat(formats.number_short);
    sheet
      .getRange(main.rangeCheckboxes + sheet.getLastRow())
      .insertCheckboxes();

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
 * Список заявок на скидку
 * @param {Seller} Seller объект класса Seller
 * @param {ActionsOptions} [options] параметры запроса
 */
function actionDiscountsTaskListV2(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = actionDiscountsTaskListV2.name;

  try {
    const {
      sheetName,
      api = true,
      raw = true,
      setHead = false,
      emptyCols,
    } = options;

    const formats = CONFIG.formats;
    const timeZone = CONFIG.settings.time.timeZone;

    const main = CONFIG.methods.seller.actions.discountsTask.list;
    const header = Object.values(main.header);
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);

    rangeClear({
      sheet,
      dataValidations: true,
      clearRange: main.rangeDataValidations,
    });

    setSheetHead(sheet, true);
    sheet.getRangeList(main.rangeWarning).setBackground("#ff0000");
    SpreadsheetApp.flush();

    const response = Seller.actionDiscountsTaskList(options);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (!response.length) {
      sheet.appendRow(header);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const result = response.map((discount) => [
      false,
      discount?.id,

      discount?.seller_comment,
      discount?.approved_price,
      discount?.approved_quantity_min,
      discount?.approved_quantity_max,

      discount?.requested_price,
      discount?.requested_quantity_min,
      discount?.requested_quantity_max,

      Utilities.formatDate(
        new Date(discount?.created_at),
        timeZone,
        formats.datehhmmss,
      ),
      Utilities.formatDate(
        new Date(discount?.end_at),
        timeZone,
        formats.datehhmmss,
      ),
      discount?.edited_till === "1970-01-01T00:00:00Z"
        ? null
        : Utilities.formatDate(
            new Date(discount?.edited_till),
            timeZone,
            formats.datehhmmss,
          ),
      ActionsDiscountsStatusResult[discount?.status] || discount?.status,
      discount?.customer_name,
      discount?.sku,
      discount?.offer_id,
      discount?.user_comment,

      discount?.original_price,
      discount?.discount,
      discount?.discount_percent,
      discount?.base_price,
      discount?.min_auto_price,
      discount?.prev_task_id,
      discount?.is_damaged,
      discount?.moderated_at === "1970-01-01T00:00:00Z"
        ? null
        : Utilities.formatDate(
            new Date(discount?.moderated_at),
            timeZone,
            formats.datehhmmss,
          ),
      discount?.approved_discount,
      discount?.approved_discount_percent,
      discount?.is_purchased,
      discount?.is_auto_moderated,
      discount?.email,
      discount?.last_name,
      discount?.first_name,
      discount?.patronymic,

      discount?.requested_price_with_fee,
      discount?.approved_price_with_fee,
      discount?.approved_price_fee_percent,
    ]);

    result.unshift(header);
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

    sheet.getRangeList(main.rangesDates).setNumberFormat(formats.datehhmm);
    sheet.getRangeList(main.rangeNumber).setNumberFormat(formats.number_short);
    sheet
      .getRange(main.rangeCheckboxes + sheet.getLastRow())
      .insertCheckboxes();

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
 * Согласовать заявку на скидку
 * @param {Seller} Seller объект класса Seller
 * @param {ActionsOptions} [options] параметры запроса
 */
function actionDiscountsTaskApprove(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = actionDiscountsTaskApprove.name;

  try {
    const { sheetName } = options;

    const main = CONFIG.methods.seller.actions.discountsTask.list;
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);

    const values = sheet
      .getDataRange()
      .getValues()
      .slice(1)
      .filter((e) => e[0] && e[1] && e[2] && e[3] && e[4] && e[5])
      .map((e) => [e[1], e[2], e[3], e[4], e[5]]);

    if (values && values.length) {
      const result = Seller.actionDiscountsTaskApprove(
        values.map((e) => new ItemActionDiscountsTaskApprove(...e)),
      );

      console.log(JSON.stringify(result, null, 5));

      // console.log(
      //   JSON.stringify(
      //     values.map((e) => new ItemActionDiscountsTaskApprove(...e)),
      //     null,
      //     5
      //   )
      // );

      CONFIG.func.endScript({
        script,
        start,
        message: "Согласовали заявки на скидку",
        messageType: 1,
      });
    } else {
      CONFIG.func.endScript({
        script,
        start,
        message:
          "Для согласования заявок, установите галки в столбце A, укажите (C-F): комментарий, согласованную цену, min и max кол-во",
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
 * Отклонить заявку на скидку
 * @param {Seller} Seller объект класса Seller
 * @param {ActionsOptions} [options] параметры запроса
 */
function actionDiscountsTaskDecline(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = actionDiscountsTaskDecline.name;

  try {
    const { sheetName } = options;

    const main = CONFIG.methods.seller.actions.discountsTask.list;
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);

    const values = sheet
      .getDataRange()
      .getValues()
      .slice(1)
      .filter((e) => e[0] && e[1] && e[2])
      .map((e) => [e[1], e[2]]);

    if (values && values.length) {
      const result = Seller.actionDiscountsTaskDecline(
        values.map((e) => new ItemActionDiscountsTaskDecline(...e)),
      );

      console.log(JSON.stringify(result, null, 5));

      // console.log(
      //   JSON.stringify(
      //     values.map((e) => new ItemActionDiscountsTaskDecline(...e)),
      //     null,
      //     5
      //   )
      // );

      CONFIG.func.endScript({
        script,
        start,
        message: "Отменили согласование заявок на скидку",
        messageType: 1,
      });
    } else {
      CONFIG.func.endScript({
        script,
        start,
        message:
          "Для отмены согласования заявок, установите галки в столбце A, укажите комментарий к заявке столбце C",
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
