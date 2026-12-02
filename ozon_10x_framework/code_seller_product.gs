// ###########################################################################################################
// ТОВАРЫ
// ###########################################################################################################

/**
 * @typedef {{
 *  offer_id?: string;
 *  product_id?: number;
 *  sku?: number;
 * }} Ozon.ProductInfo
 */

/**
 * @typedef {{
 *  offer_id?: boolean; // true, offer_id else product_id
 *  data: [any]; // массив offer_id или product_id
 *  sheetName?: string; // название листа для вставки данных
 *  api?: boolean; // использовать Sheets API v4
 *  raw?: boolean; // вставлять данные в RAW формате
 *  emptyCols?: boolean; // true, удалить пустые столбцы
 * }} ProductInfoOptions
 */

/**
 * Фото товаров
 * @see {@link https://docs.ozon.ru/api/seller/#operation/ProductAPI_GetProductInfoV2 Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {ProductInfoOptions} options параметры запроса
 */
function productsPhoto(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = productsPhoto.name;

  try {
    const {
      offer_id,
      product_id,
      getSkus,
      sheetDataName,
      formulas = [],
      sheetName,
      emptyCols,
      api,
      raw,
      setHead = false,
    } = /** @type {ProductInfoOptions} */ options;

    const main = CONFIG.methods.seller;
    const photo = main.all.productPhoto;
    const formatDate = CONFIG.formats.datehhmmss;
    const shName = sheetName || photo.sheet;
    const sheet = setSheetNew(shName, photo.sheetColor, ss);

    setSheetHead(sheet, true);

    let headers = photo.header;
    if (sheet.getLastRow() === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
    }

    const results = [];

    if (offer_id || product_id) {
      const sheetData = setSheetNew(
        main.reports.csv.products.sheet || sheetDataName,
        null,
        ss,
      );

      const dataRange = sheetData
        .getDataRange()
        .getValues()
        .slice(1)
        .filter((e) => e[0]);

      let data = offer_id
        ? dataRange.map((item) => {
            return item[0];
          })
        : dataRange.map((item) => {
            return item[1];
          });

      if (data.length === 0)
        return CONFIG.func.endScript({
          script,
          start,
          message: "Выгрузите 'Отчёт по товарам'",
          messageType: 2,
        });

      const uniqueArray = [...new Set(data)];
      chunkArray(uniqueArray, 1000).forEach((array) => {
        const productInfoOptions = offer_id
          ? { offer_id: array }
          : { product_id: array };

        results.push(...Seller.productListInfo(productInfoOptions));
      });
    } else {
      const products = Seller.productsList({});
      const offerIds = products.map(({ offer_id }) => offer_id);
      const uniqueArray = [...new Set(offerIds)];
      chunkArray(uniqueArray, 1000).forEach((offer_id) => {
        const productInfoOptions = { offer_id };
        results.push(...Seller.productListInfo(productInfoOptions));
      });
    }

    debugLog("Ответ:", results, 5);

    if (getSkus)
      return results.reduce((acc, { sources }) => {
        sources
          .filter(({ source }) => source === "sds")
          .forEach(({ sku }) => acc.push(sku));
        return acc;
      }, []);

    if (!results.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных - Фото товаров",
        messageType: 2,
      });
    }

    debugSaveFileToDrive(script, results);

    const result = [];
    results.forEach(
      ({
        id: product_id,
        offer_id,
        name,
        primary_image,
        images,
        visibility_details,
        barcodes,
        statuses,
        updated_at,
        vat,
        volume_weight,
        stocks,
        old_price,
        price,
        min_price,
        sources,
      }) => {
        // if (debug)
        //   console.log({
        //     offer_id,
        //     name,
        //     barcodes,
        //     sources,
        //   });

        if (sources.length === 0) return;

        const [[sku, quant_code]] = sources
          .filter(({ source }) => source === "sds")
          .map(({ sku, quant_code }) => [sku, quant_code]);

        const image = `=HYPERLINK("https://www.ozon.ru/product/${sku}";IMAGE("${primary_image}"))`;
        const link = `https://www.ozon.ru/product/${sku}`;

        // Создаем объект для хранения данных по source
        const sourceData = {
          fbo: { present: null, reserved: null },
          fbs: { present: null, reserved: null },
          // discounted: { present: null, reserved: null },
          // crossborder: { present: null, reserved: null },
        };

        // Заполняем данные по каждому source
        stocks?.stocks.forEach(({ present, reserved, source }) => {
          if (sourceData[source] !== undefined) {
            sourceData[source].present = present;
            sourceData[source].reserved = reserved;
          }
        });

        // if (debug) console.log({ sku, quant_code });

        if (barcodes.length && sources.length) {
          const barcode = barcodes[0];
          // barcodes.forEach((barcode) => {
          result.push([
            product_id,
            image,
            link,
            sku,
            quant_code,
            offer_id,
            barcode,
            name,
            visibility_details.has_price,
            visibility_details.has_stock,
            statuses.status_name,
            statuses.status_description,
            statuses?.status_tooltip,
            dateStrToFormatDate(updated_at, formatDate),
            +vat,
            volume_weight,
            +old_price,
            +price,
            +min_price,
            sourceData.fbo.present || 0, // fbo present
            sourceData.fbo.reserved || 0, // fbo reserved
            sourceData.fbs.present || 0, // fbs present
            sourceData.fbs.reserved || 0, // fbs reserved
            // sourceData.discounted.present || 0, // discounted present
            // sourceData.discounted.reserved || 0, // discounted reserved
            // sourceData.crossborder.present || 0, // crossborder present
            // sourceData.crossborder.reserved || 0, // crossborder reserved
            // images && images?.length ? images.join(";\n") : null,
            [primary_image, ...(images || [])].join(";"),
          ]);
          // });
        } else {
          result.push([
            product_id,
            image,
            link,
            sku,
            quant_code,
            offer_id,
            null,
            name,
            visibility_details.has_price,
            visibility_details.has_stock,
            statuses.status_name,
            statuses.status_description,
            statuses?.status_tooltip,
            dateStrToFormatDate(updated_at, formatDate),
            +vat,
            volume_weight,
            +old_price,
            +price,
            +min_price,
            sourceData.fbo.present || 0, // fbo present
            sourceData.fbo.reserved || 0, // fbo reserved
            sourceData.fbs.present || 0, // fbs present
            sourceData.fbs.reserved || 0, // fbs reserved
            // sourceData.discounted.present || 0, // discounted present
            // sourceData.discounted.reserved || 0, // discounted reserved
            // sourceData.crossborder.present || 0, // crossborder present
            // sourceData.crossborder.reserved || 0, // crossborder reserved
            images && images?.length ? images.join(";") : null,
          ]);
        }
      },
    );

    debugLog("Обработанный:", result, 1);

    addDataToSheetOptimized({
      fromRow: 1,
      lastRow: 1,
      sheet,
      result,
      api,
      raw,
      setHead,
      script,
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
 * Получить список товаров по идентификаторам
 * @see {@link https://docs.ozon.ru/api/seller/#operation/ProductAPI_GetProductInfoListV2 Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {ProductInfoOptions} options параметры запроса
 */
function productsList(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = productsList.name;

  try {
    const {
      offer_id = true,
      formulas = [],
      sheetDataName,
      sheetName,
      emptyCols,
      api = true,
      raw,
      setHead,
    } = /** @type {ProductInfoOptions} */ options;

    const main = CONFIG.methods.seller.all.productsList;
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, main.sheetColor, ss);

    setSheetHead(sheet, true);

    let headers = main.header;
    if (sheet.getLastRow() === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
    }

    const sheetData = setSheetNew(
      CONFIG.methods.seller.reports.csv.products.sheet || sheetDataName,
      null,
      ss,
    );

    const dataRange = sheetData
      .getDataRange()
      .getValues()
      .slice(1)
      .filter((e) => e[0]);

    let data = offer_id
      ? dataRange.map((item) => {
          return item[0];
        })
      : dataRange.map((item) => {
          return item[1];
        });

    if (data.length === 0)
      return CONFIG.func.endScript({
        script,
        start,
        message: "Выгрузите 'Отчёт по товарам'",
        messageType: 2,
      });

    let results = [];
    if (offer_id && data.length) {
      const uniqueArray = [...new Set(data)];
      chunkArray(uniqueArray, 1000).forEach((array) => {
        const productInfoOptions = offer_id
          ? { offer_id: array }
          : { product_id: array };

        results = results.concat(Seller.productListInfo(productInfoOptions));
      });
    } else {
      const products = Seller.productsList({});
      const offerIds = products.map(({ offer_id }) => offer_id);
      const uniqueArray = [...new Set(offerIds)];
      chunkArray(uniqueArray, 1000).forEach((offer_id) => {
        const productInfoOptions = { offer_id };
        results = results.concat(Seller.productListInfo(productInfoOptions));
      });
    }

    debugLog("Ответ:", results, 1);

    if (!results.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const result = results.map(
      ({
        id,
        name,
        offer_id,
        barcode,
        barcodes, // []
        buybox_price,
        description_category_id,
        type_id,
        created_at,
        sku,
        images, // []
        currency_code,
        min_ozon_price,
        min_price,
        old_price,
        price,
        sources, // []
        has_discounted_item,
        is_discounted,
        discounted_stocks, // = {
        // coming,
        // present,
        // reserved,
        // },
        state,
        stocks,
        //  = {
        //   coming,
        //   present,
        //   reserved,
        // },
        errors, // []
        updated_at,
        vat,
        visible,
        // visibility_details = {
        //   has_price,
        //   has_stock,
        //   active_product,
        //   reasons, // { }
        // },
        // price_indexes= {
        // external_index_data = {
        // minimal_price,
        // minimal_price_currency,
        // price_index_value,
        // },
        // ozon_index_data= {
        // minimal_price,
        // minimal_price_currency,
        // price_index_value,
        // },
        price_index,
        // self_marketplaces_index_data = {
        // minimal_price,
        // minimal_price_currency,
        // price_index_value,
        // }
        // },
        images360, // []
        is_kgt,
        color_image,
        primary_image,
        service_type,
        rating,

        // status = {
        //   state,
        //   state_failed,
        //   moderate_status,
        //   decline_reasons, // []
        //   validation_state,
        //   state_name,
        //   state_description,
        //   is_failed,
        //   is_created,
        //   state_tooltip,
        //   item_errors, // []
        //   state_updated_at,
        // },
      }) => {
        // if (sources.length > 0) {
        //   return sources.flatMap((source) => {
        //     return [
        //       id,
        //       sku,
        //       source.is_enabled,
        //       source.sku,
        //       source.source,
        //       offer_id,
        //       name,
        //       barcode,
        //       barcodes.join(","), // []
        //       +buybox_price,
        //       description_category_id,
        //       type_id,
        //      dateStrToFormatDate(
        //         created_at,
        //         CONFIG.formats.datehhmm
        //       ),
        //       images.join("\n"), // []
        //       currency_code,
        //       +min_ozon_price,
        //       +min_price,
        //       +old_price,
        //       +price,

        //       has_discounted_item,
        //       is_discounted,

        //       discounted_stocks.coming,
        //       discounted_stocks.present,
        //       discounted_stocks.reserved,

        //       state,
        //       stocks.coming,
        //       stocks.present,
        //       stocks.reserved,

        //       errors.join(","), // []
        //       dateStrToFormatDate(
        //         updated_at,
        //         CONFIG.formats.datehhmm
        //       ),
        //       +vat,
        //       visible,

        //       images360.join(","), // []
        //       is_kgt,
        //       color_image,
        //       primary_image,
        //       service_type,
        //       rating,
        //       +price_index,
        //     ];
        //   });
        // } else {
        return [
          id,
          sku,
          JSON.stringify(sources, null, 2), // source
          offer_id,
          name,
          barcode,
          barcodes.join(","), // []
          +buybox_price,
          description_category_id,
          type_id,
          dateStrToFormatDate(created_at, CONFIG.formats.datehhmm),
          images.join("\n"), // []
          currency_code,
          +min_ozon_price,
          +min_price,
          +old_price,
          +price,

          has_discounted_item,
          is_discounted,

          discounted_stocks.coming,
          discounted_stocks.present,
          discounted_stocks.reserved,

          state,
          stocks.coming,
          stocks.present,
          stocks.reserved,

          errors.join(","), // []
          dateStrToFormatDate(updated_at, CONFIG.formats.datehhmm),
          +vat,
          visible,

          images360.join(","), // []
          is_kgt,
          color_image,
          primary_image,
          service_type,
          rating,
          +price_index,
        ];
        // }
      },
    );

    debugLog("Обработанный:", result, 1);

    addDataToSheetOptimized({
      fromRow: 1,
      lastRow: 1,
      sheet,
      result,
      api,
      raw,
      setHead,
      script,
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

// ####################################################################################################################################
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ####################################################################################################################################

function produtsInfo(Seller, options = {}) {
  // Возвращает информацибю по товарам
  const { objectType } = options;
  const productsList = Seller.productsList({});
  const offerIds = productsList.map(({ offer_id }) => offer_id);

  const products = [];
  chunkArray([...new Set(offerIds)], 1000).forEach((offer_id) => {
    const productInfoOptions = { offer_id };
    products.push(...Seller.productListInfo(productInfoOptions));
  });

  if (objectType === "product_id") {
    return products.reduce(
      (acc, { sources, offer_id, id: product_id, name, barcodes }) => {
        // barcodes.map((barcode) =>
        const barcode = barcodes[0];
        sources.map(({ sku, source, quant_code, shipment_type }) => {
          if (source === "sds")
            acc[product_id] = {
              sku,
              offer_id,
              name,
              barcode,
              quant_code,
              shipment_type,
            };
        });
        // );

        return acc;
      },
      {},
    );
  } else if (objectType === "sku") {
    return products.reduce(
      (acc, { sources, offer_id, id: product_id, name, barcodes }) => {
        // barcodes.map((barcode) =>
        const barcode = barcodes[0];
        sources.map(({ sku, source, quant_code, shipment_type }) => {
          if (source === "sds")
            acc[sku] = {
              product_id,
              offer_id,
              name,
              barcode,
              quant_code,
              shipment_type,
            };
        });
        // );

        return acc;
      },
      {},
    );
  } else if (objectType === "offer_id") {
    return products.reduce(
      (acc, { sources, offer_id, id: product_id, name, barcodes }) => {
        // barcodes.map((barcode) =>
        const barcode = barcodes[0];
        sources.map(({ sku, source, quant_code, shipment_type }) => {
          if (source === "sds")
            acc[offer_id] = {
              product_id,
              sku,
              name,
              barcode,
              quant_code,
              shipment_type,
            };
        });
        // );

        return acc;
      },
      {},
    );
  } else if (objectType === "barcode") {
    return products.reduce(
      (acc, { sources, offer_id, id: product_id, name, barcodes }) => {
        // barcodes.map((barcode) =>
        const barcode = barcodes[0];
        sources.map(({ sku, source, quant_code, shipment_type }) => {
          if (source === "sds")
            acc[barcode] = {
              product_id,
              offer_id,
              sku,
              offer_id,
              name,
              quant_code,
              shipment_type,
            };
        });
        // );

        return acc;
      },
      {},
    );
  } else {
    console.log("Неверно указан objectType");
  }
}
