/**
 * Количество заявок по статусам
 * @description Возвращает количество заявок в конкретном статусе.
 * @see {@link https://docs.ozon.ru/api/seller/#operation/SupplyOrderAPI_SupplyOrderStatusCounter Ozon Seller API}
 */
function fboSupplyOrderCount(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = fboSupplyOrderCount.name;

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
    const supply = CONFIG.methods.seller.supply;
    const main = supply.count;
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, supply.sheetColor, ss);

    setSheetHead(sheet, true);

    let headers = Object.values(main.header);

    if (sheet.getLastRow() === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
    }

    const response = Seller.fboSupplyOrderCount();
    debugLog("Ответ:", response, 5);
    debugSaveFileToDrive(script, response);

    if (!response.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const updated_at = dateStrToFormatDate(new Date(), formats.datehhmmss);

    const result = response.map(({ order_state, count }) => {
      return [
        updated_at,
        SupplyStates[order_state.replace("ORDER_STATE_", "")] || order_state,
        count,
      ];
    });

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

    sheet.getRangeList(main.dateRange).setNumberFormat(formats.datehhmm);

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
 *  states?: FboSupplyStates|string|Array.<string>; // фильтр по статусу поставки по заявке
 *  supply_order_id?: number|Array.<number>; // идентификатор заявки на поставку
 *  sheetName?: string; // название листа для вставки данных
 *  api?: boolean; // использовать Sheets API v4
 *  raw?: boolean; // вставлять данные в RAW формате
 *  emptyCols?: boolean; // true, удалить пустые столбцы
 * }} FboSupplyOrderOptions
 */

/**
 * Список заявок на поставку на склад и Информация о заявке на поставку  Ozon
 * @see {@link https://docs.ozon.ru/api/seller/#operation/SupplyOrderAPI_GetSupplyOrdersList Ozon Seller API}
 * @description Метод для получения списка заявок на поставку.
 * Учитываются заявки с поставкой на конкретный склад и через виртуальный распределительный центр (вРЦ).
 * @param {Seller} Seller объект класса Seller
 * @param {FboSupplyOrderOptions} options параметры запроса
 */
function fboSupplyOrderList(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = fboSupplyOrderList.name;

  const {
    formulas = [],
    sheetName,
    api = true,
    raw = true,
    setHead = false,
    emptyCols,
  } = /** @type {FboSupplyOrderOptions} */ options;

  try {
    const formats = CONFIG.formats;
    const supply = CONFIG.methods.seller.supply;
    const main = supply.info;
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, supply.sheetColor, ss);

    setSheetHead(sheet, true);

    let headers = Object.values(main.header);

    if (sheet.getLastRow() === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
    }

    const supply_order_ids = Seller.fboSupplyOrderList(options);
    debugLog("Ответ [supply_order_ids]:", supply_order_ids, 5);

    if (!supply_order_ids.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const response = [];
    const order_ids = [...new Set(supply_order_ids)];
    chunkArray(order_ids, 50).forEach((order_ids) => {
      response.push(
        ...Seller.fboSupplyOrderInfo({
          order_ids,
        }),
      );
    });

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    const updated_at = dateStrToFormatDate(new Date(), formats.datehhmmss);

    const result = [];
    response.forEach(
      ({
        order_id,
        order_number,
        created_date,
        state: order_state,
        state_updated_date,
        data_filling_deadline,
        drop_off_warehouse,
        order_tags,
        timeslot,
        supplies,
      }) => {
        const {
          warehouse_id: drop_off_warehouse_id,
          name: drop_off_warehouse_name,
        } = drop_off_warehouse || {};

        const timeZone = timeslot?.timezone_info?.iana_name;
        const timeFrom = timeslot?.timeslot?.from;
        const timeTo = timeslot?.timeslot?.to;

        supplies.forEach(
          ({
            supply_id,
            bundle_id,
            state: supply_state,
            storage_warehouse,
            supply_tags,
            is_crossdock,
          }) => {
            result.push([
              updated_at,
              dateStrToFormatDate(created_date, formats.date),
              dateStrToFormatDate(state_updated_date, formats.datehhmm),
              order_id,
              order_number,
              SupplyStates[order_state] || order_state,
              data_filling_deadline,
              dateStrToFormatDate(timeFrom, formats.datehhmm, timeZone),
              dateStrToFormatDate(timeTo, formats.datehhmm, timeZone),
              timeZone,
              supply_id,
              SupplyStates[supply_state] || supply_state,
              bundle_id,

              storage_warehouse?.warehouse_id,
              storage_warehouse?.name,
              drop_off_warehouse_id,
              drop_off_warehouse_name,

              order_tags?.is_super_fbo,
              order_tags?.product_super_fbo,
              order_tags?.is_quant,
              order_tags?.is_econom,
              order_tags?.is_virtual,
              order_tags?.is_pickup,
              order_tags?.seller_warehouse_id,
              order_tags?.original_supply_id,

              supply_tags?.freeze_stock_for_marking,
              supply_tags?.is_ettn_required,
              supply_tags?.is_evsd_required,
              supply_tags?.is_jewelry,
              supply_tags?.is_marking_possible,
              supply_tags?.is_marking_required,
              supply_tags?.is_utd,
              is_crossdock,
            ]);
          },
        );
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

    const ranges = [
      {
        range: main.dateRange,
        format: formats.date,
      },
      {
        range: main.dateTimeRange,
        format: formats.datehhmm,
      },
      {
        range: main.numberRange,
        format: formats.number_short,
      },
    ];

    ranges.forEach(({ range, format }) => {
      if (range) {
        sheet.getRangeList(range).setNumberFormat(format);
      }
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
 * @typedef {{
 *  bundle_ids: Идентификаторы товарного состава поставки. Минимум — 1, максимум — 1000. Можно получить в методе /v2/supply-order/get.
 *  is_asc?: boolean // true, чтобы сортировать по возрастанию
 *  last_id?: string // Идентификатор последнего значения на странице
 *  limit?: number // Количество значений на странице. Минимум — 1, максимум — 100.
 *  query?: string // Поисковый запрос, например: по названию, артикулу или SKU.
 *  sort_field?: SupplyBundleSortField // Сортировка по параметрам
 *  sheetName?: string; // название листа для вставки данных
 *  api?: boolean; // использовать Sheets API v4
 *  raw?: boolean; // вставлять данные в RAW формате
 *  emptyCols?: boolean; // true, удалить пустые столбцы
 * }} FboSupplyOrderBundleOptions
 */

/**
 * Состав поставки или заявки на поставку
 * @see {@link https://docs.ozon.ru/api/seller/#operation/SupplyOrderBundle Ozon Seller API}
 * @param {Seller} Seller объект класса Seller
 * @param {FboSupplyOrderBundleOptions} options параметры запроса
 */
function fboSupplyOrderBundle(Seller, options) {
  const start = CONFIG.func.start();
  const script = arguments.callee.name;

  try {
    const {
      bundle_info,
      formulas = [],
      sheetName,
      api = true,
      raw = true,
      setHead = false,
      emptyCols,
      debug = context?.debug,
    } = /** @type {FboSupplyOrderBundleOptions} */ options;

    const supply = CONFIG.methods.seller.supply;
    const main = supply.bundle;
    const shName = sheetName || main.sheet;
    const sheet = setSheetNew(shName, supply.sheetColor, ss);

    setSheetHead(sheet, true);
    let headers = Object.values(main.header);

    if (sheet.getLastRow() === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
    }

    if (debug) console.log({ count: bundle_info.length, bundle_info });

    if (bundle_info.some((innerArray) => innerArray.includes("#N/A"))) {
      throw new Error(
        `Product bundle id has invalid format.\nExpected format is XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX.\nTransferred: ${JSON.stringify(
          bundle_info,
        )}`,
      );
    }

    const uniqueItems = [...new Set(bundle_info)];

    // const _ = [];
    // uniqueItems.forEach(([supply_id, bundle_id]) => {
    //   _.push(bundle_id);
    // });

    // const response = [];
    // chunkArray(_, 100).forEach((chunkBundleIds) => {
    //   console.log({ bundle_ids: chunkBundleIds });

    //   // Создаём массив: в порядке chunkBundleIds!
    //   const bundles = chunkBundleIds
    //     .map((bundle_id) => {
    //       const found = uniqueItems.find(
    //         ([supply_id, bid]) => bid === bundle_id
    //       );
    //       return found ? { supply_id: found[0], bundle_id: found[1] } : null;
    //     })
    //     .filter(Boolean);

    //   console.log({ bundles });

    //   const tmp = Seller.fboSupplyOrderBundle({
    //     bundle_ids: chunkBundleIds,
    //   });

    //   debugLog("Ответ:", tmp, 100);

    //   tmp.forEach((item, index) => {
    //     response.push({
    //       ...item,
    //       supply_id: bundles[index]?.supply_id ?? null,
    //       bundle_id: bundles[index]?.bundle_id ?? null,
    //     });
    //   });
    // });

    const count = uniqueItems.length;

    const response = [];
    uniqueItems.forEach(([supply_id, bundle_id], index) => {
      console.log(`${index + 1} / ${count}: ${supply_id} | ${bundle_id}`);
      Seller.fboSupplyOrderBundle({ bundle_ids: [bundle_id] }).map((item) =>
        response.push({
          ...item,
          supply_id,
          bundle_id,
        }),
      );
    });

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
    response.map(
      ({
        supply_id,
        bundle_id,
        product_id,
        sku,
        offer_id,
        barcode,
        name,
        quantity,
        quant,
        is_quant_editable,
        volume_in_litres,
        total_volume_in_litres,
        sfbo_attribute,
        shipment_type,
        icon_path,
        tags,
        placement_zone,
      }) => {
        result.push([
          supply_id,
          bundle_id,
          product_id,
          sku,
          offer_id,
          barcode,
          name,
          quantity,
          quant,
          is_quant_editable,
          volume_in_litres,
          total_volume_in_litres,
          SupplyBundleSuperAttribute[sfbo_attribute] || sfbo_attribute,
          SupplyBundleShipmentType[shipment_type] || shipment_type,
          tags
            ? tags.map((name) => SupplyBundleTags[name] || name).join(",")
            : null,
          SupplyBundlePlacementZone[placement_zone] || placement_zone,
          icon_path,
        ]);
      },
    );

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

/**
 * Retrieves the clusters from the "Кластеры FBO" sheet and returns them as an object.
 *
 * @return {Object} An object containing the clusters, where the keys are the lowercase values from column A and
 * the values are the corresponding values from column B.
 */
function clustersFbo(Seller) {
  const response = [];

  [
    "CLUSTER_TYPE_OZON", // кластер в России
    "CLUSTER_TYPE_CIS", // кластер в СНГ
  ].map((cluster_type) =>
    response.push(...Seller.fboClusterList({ cluster_type })),
  );

  let values = [];
  response.map(({ logistic_clusters, name: cluster_name }) => {
    if (logistic_clusters.length) {
      logistic_clusters.forEach((item) => {
        item?.warehouses.forEach(({ name: warehouse_name }) => {
          values.push([warehouse_name, cluster_name]);
        });
      });
    }
  });

  return values.reduce((acc, [key, value]) => {
    acc[key.toLowerCase()] = value;
    return acc;
  }, {});
}

/**
 * Retrieves the clusters from the "Кластеры FBO v2" sheet and returns them as an object.
 *
 * @return {Object} An object containing the clusters, where the keys are the lowercase values from column A and
 * the values are the corresponding values from column B.
 */
function clustersMacroFbo(Seller) {
  const response = Seller.fboClusterMacroList();

  let values = [];
  response.map(({ data: { fulfillments, macrolocal_cluster } }) => {
    if (fulfillments.length) {
      fulfillments.forEach(({ name: warehouse_name }) => {
          values.push([warehouse_name, macrolocal_cluster.name]);
      });
    }
  });

  return values.reduce((acc, [key, value]) => {
    acc[key.toLowerCase()] = value;
    return acc;
  }, {});
}

function fboClusterList(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = fboClusterList.name;

  try {
    const {
      formatUpdatedDate,
      sheetName,
      emptyCols,
      api = true,
      raw = true,
      setHead = false,
      formulas = [],
    } = options;

    const format = CONFIG.formats;
    const main = CONFIG.methods.seller.supply.clusterList;

    const sheet = setSheetNew(sheetName || main.sheet, main.sheetColor, ss);

    setSheetHead(sheet, true);

    let headers = Object.values(main.header);
    if (sheet.getLastRow() === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
    }

    const response = [];

    [
      "CLUSTER_TYPE_OZON", // кластер в России
      "CLUSTER_TYPE_CIS", // кластер в СНГ
    ].map((cluster_type) =>
      response.push(...Seller.fboClusterList({ cluster_type })),
    );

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
      formatUpdatedDate || format.datehhmmss,
    );

    let result = [];
    response.map(
      ({
        logistic_clusters,
        id: cluster_id,
        name: cluster_name,
        type: cluster_type,
        macrolocal_cluster_id,
      }) => {
        if (logistic_clusters.length) {
          logistic_clusters.forEach((item) => {
            item?.warehouses.forEach(
              ({
                warehouse_id,
                name: warehouse_name,
                type: warehouse_type,
              }) => {
                result.push([
                  updated_at,
                  cluster_id,
                  cluster_name,
                  ClusterHumanType[cluster_type] || cluster_type,
                  warehouse_id,
                  warehouse_name,
                  ClusterWerehouseType[warehouse_type] || warehouse_type,
                  macrolocal_cluster_id,
                ]);
              },
            );
          });
        }
      },
    );

    debugLog("Обработанный:", result);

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
      .setNumberFormat(formatUpdatedDate || format.datehhmm);
    sheet.getRangeList(main.rangeNumber).setNumberFormat(format.number_short);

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

function fboClusterMacroList(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = fboClusterMacroList.name;

  try {
    const {
      formatUpdatedDate,
      sheetName,
      emptyCols,
      api = true,
      raw = true,
      setHead = false,
      formulas = [],
    } = options;

    const format = CONFIG.formats;
    const main = CONFIG.methods.seller.supply.clusterMacroList;

    const sheet = setSheetNew(sheetName || main.sheet, main.sheetColor, ss);

    setSheetHead(sheet, true);

    let headers = Object.values(main.header);
    if (sheet.getLastRow() === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }

      sheet.appendRow(headers);
    }

    const response = Seller.fboClusterMacroList();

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

    const updated_at = dateStrToFormatDate(
      new Date(),
      formatUpdatedDate || format.datehhmmss,
    );

    let result = [];
    response.map(
      ({
        data: { fulfillments, macrolocal_cluster },
        macrolocal_cluster_id,
      }) => {
        if (fulfillments.length) {
          fulfillments.forEach(({ warehouse_id, name: warehouse_name }) => {
            result.push([
              updated_at,
              macrolocal_cluster_id,
              macrolocal_cluster.name,
              macrolocal_cluster.country.uid,
              macrolocal_cluster.country.name,
              warehouse_id,
              warehouse_name,
            ]);
          });
        }
      },
    );

    debugLog("Обработанный:", result);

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
      .setNumberFormat(formatUpdatedDate || format.datehhmm);
    sheet.getRangeList(main.rangeNumber).setNumberFormat(format.number_short);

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
 * Загруженность складов Ozon
 * @description Метод возвращает список активных складов Ozon с информацией об их средней загруженности на ближайшее время.
 * @see {@link https://docs.ozon.ru/api/seller/#operation/SupplierAPI_SupplierAvailableWarehouses Ozon Seller API}
 */
function warehousesAvailable(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = warehousesAvailable.name;

  try {
    const {
      sheetName,
      api = true,
      raw = true,
      setHead = false,
      emptyCols,
    } = options;

    const formats = CONFIG.formats;

    const warehouses = CONFIG.methods.seller.supply.warehousesAvailable;
    const shName = sheetName || warehouses.sheet;
    const sheet = setSheetNew(shName, warehouses.sheetColor, ss);
    const header = Object.values(warehouses.header);

    setSheetHead(sheet, true);
    const response = Seller.warehousesAvailable();

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (!response.length) {
      sheet.appenRow(header);
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const result = response.flatMap(
      ({ warehouse: { id, name }, schedule: { capacity, date } }) =>
        capacity.map(({ start, end, value }) => [
          id,
          name,
          `${date?.toString().replace(/[TZ]/gi, " ")}`,
          `${start?.toString().replace(/[TZ]/gi, " ")}`,
          `${end?.toString().replace(/[TZ]/gi, " ")}`,
          value,
        ]),
    );

    debugLog("Обработанный:", result, 2);

    result.unshift(header);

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

    sheet
      .getRangeList(warehouses.pasteDateRanges)
      .setNumberFormat(formats.date);
    sheet
      .getRangeList(warehouses.pasteNumberRange)
      .setNumberFormat(formats.number_short);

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
