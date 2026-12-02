// ###########################################################################################################
// ВОЗВРАТЫ
// ###########################################################################################################

/**
 * @typedef {{
 *  status?: Array.<string>;
 *  posting_number?: string;
 *  last_id?: number;
 *  limit?: number;
 *  raw?: boolean; // вставлять данные в RAW формате
 *  emptyCols?: boolean; // true, удалить пустые столбцы, если false, не удлаять столбцы
 * }} FboReturnsInfoOptions
 */

/**
 * Информация о возвратах FBO и FBS
 * @see {@link https://docs.ozon.ru/api/seller/#operation/ReturnsAPI_GetReturnsCompanyFbo Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {FboReturnsInfoOptions} [options] параметры запроса
 */
function fboFbsReturnsList(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = fboFbsReturnsList.name;

  try {
    const {
      msk = true,
      sheetName,
      api = true,
      raw = true,
      setHead = false,
      emptyCols,
      formulas = [],
    } = options;

    const formats = CONFIG.formats;
    const main = CONFIG.methods.seller.returns.fobFbsList;
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);
    let headers = Object.values(main.header);

    setSheetHead(sheet, true);

    if (sheet.getLastRow() === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
    }

    const response = Seller.fboFbsReturnsList(options);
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

    const exlude_dates = ["0001-01-01T00:00:00Z", "1970-01-01T00:00:00Z"];

    const result = [];
    response.map(
      ({
        id,
        // company_id,
        return_reason_name,
        type,
        schema,
        // order_id,
        order_number,
        place,
        target_place,
        storage,
        product,
        logistic,
        visual,
        // exemplars, // list of exemplars
        additional_info,
        clearing_id,
        posting_number,
        return_clearing_id,
        source_id,
        compensation_status,
      }) => {
        const {
          //  id: place_id ,
          name: place_name,
          // address: place_address
        } = place;

        const {
          // id: target_place_id,
          name: target_place_name,
          // address: target_place_address,
        } = target_place;

        const {
          sum: {
            // currency_code: sum_currency_code,
            price: sum_price,
          },
          // tariffication_first_date,
          // tariffication_start_date,
          // arrived_moment,
          days,
          utilization_sum: {
            // currency_code: utilization_sum_currency_code,
            price: utilization_sum_price,
          },
          // utilization_forecast_date,
        } = storage;

        const {
          sku,
          offer_id,
          name: product_name,
          price: {
            // currency_code: product_price_currency_code,
            price: product_price_price,
          },
          price_without_commission: {
            // currency_code: product_price_without_commission_currency_code,
            price: product_price_without_commission,
          },
          commission_percent,
          commission: {
            // currency_code: product_commission_currency_code,
            price: product_commission_price,
          },
        } = product;

        const {
          technical_return_moment,
          final_moment,
          cancelled_with_compensation_moment,
          return_date,
          // barcode: logistic_barcode,
        } = logistic;

        const {
          status: {
            // id: visual_status_id,
            display_name: visual_status_display_name,
            // sys_name: visual_status_sys_name,
          },
          // change_moment,
        } = visual;

        const { is_opened, is_super_econom } = additional_info;
        const { display_name: compensation_status_name } =
          compensation_status?.status || {};

        result.push([
          id,
          // company_id,

          ReturnsType[type] || type,
          return_reason_name,
          schema ? schema.toLowerCase() : null,

          // order_id,
          order_number,
          posting_number,

          // place_id,
          place_name,
          // place_address,

          // target_place_id,
          target_place_name,
          // target_place_address,

          // sum_currency_code,
          sum_price,
          // tariffication_first_date,
          // tariffication_start_date,
          // arrived_moment,
          days,
          // utilization_sum_currency_code,
          utilization_sum_price,
          // utilization_forecast_date,

          sku,
          String(offer_id),
          product_name,
          // product_price_currency_code,
          product_price_price,
          // product_price_without_commission_currency_code,
          product_price_without_commission,
          commission_percent ? commission_percent / 100 : 0,
          // product_commission_currency_code,
          product_commission_price,

          technical_return_moment &&
          !exlude_dates.includes(technical_return_moment)
            ? msk
              ? dateStrToFormatDate(technical_return_moment, formats.datehhmmss)
              : technical_return_moment?.replace(/[TZ]/gi, " ").trim()
            : null, // +
          final_moment && !exlude_dates.includes(final_moment)
            ? msk
              ? dateStrToFormatDate(final_moment, formats.datehhmmss)
              : final_moment?.replace(/[TZ]/gi, " ").trim()
            : null, // +

          cancelled_with_compensation_moment &&
          !exlude_dates.includes(cancelled_with_compensation_moment)
            ? msk
              ? dateStrToFormatDate(
                  cancelled_with_compensation_moment,
                  formats.datehhmmss,
                )
              : cancelled_with_compensation_moment
                  ?.replace(/[TZ]/gi, " ")
                  .trim()
            : null, // +

          return_date && !exlude_dates.includes(return_date)
            ? msk
              ? dateStrToFormatDate(return_date, formats.datehhmmss)
              : return_date?.replace(/[TZ]/gi, " ").trim()
            : null, // +

          // logistic_barcode,

          // visual_status_id,
          visual_status_display_name,
          // ReturnsVisualStatus[visual_status_sys_name] || visual_status_sys_name,
          // change_moment,

          is_opened,
          is_super_econom,

          // exemplars
          //   ? exemplars.map((exemplar) => exemplar.id.toString()).join("; ")
          //   : null,

          clearing_id,
          return_clearing_id,
          source_id,
          compensation_status_name,
        ]);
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

    sheet.getRangeList(main.rangeDate).setNumberFormat(formats.datehhmm);
    // sheet.getRangeList(main.rangeText).setNumberFormat(formats.text);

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
 *  from?: string;
 *  to?: string;
 *  offer_id?: string;
 *  posting_number?: string;
 *  group_state?: RfbsGroupState|Array.<string>;
 *  last_id?: number;
 *  limit?: number;
 *  raw?: boolean; // вставлять данные в RAW формате
 *  emptyCols?: boolean; // true, удалить пустые столбцы, если false, не удлаять столбцы
 * }} RfbsReturnsListOptions
 */

/**
 * Список заявок на возврат rFBS
 * @see {@link https://docs.ozon.ru/api/seller/#operation/RFBSReturnsAPI_ReturnsRfbsListV2 Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {RfbsReturnsListOptions} [options] параметры запроса
 */
function rfbsReturns(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = rfbsReturns.name;

  try {
    const {
      formulas = [],
      sheetName,
      api = true,
      raw = true,
      setHead = false,
      emptyCols,
    } = options;

    const formats = CONFIG.formats;
    const main = CONFIG.methods.seller.returns.rfbs;
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);
    let headers = Object.values(main.header);

    setSheetHead(sheet, true);

    if (sheet.getLastRow() === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
    }

    const response = Seller.rfbsReturns(options);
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

    const result = [];
    response.map((item) => {
      const {
        client_name,
        created_at,
        order_number,
        posting_number,
        product,
        return_id,
        return_number,
        state,
      } = item;

      const { name, offer_id, currency_code, price, sku } = product;

      const {
        group_state,
        money_return_state_name,
        state: state_,
        state_name,
      } = state;

      result.push([
        client_name,
        dateStrToFormatDate(created_at, formats.datehhmmss),
        // created_at?.toString().replace(/[TZ]/gi, " ").replace(/\..+/g, ""),
        order_number,
        posting_number,
        name,
        offer_id,
        currency_code,
        price,
        sku,
        String(return_id),
        return_number,
        group_state,
        money_return_state_name,
        state_,
        state_name,
      ]);
    });

    debugLog("Обработанный:", result, 2);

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

    sheet.getRangeList(main.datesRange).setNumberFormat(formats.datehhmm);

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
