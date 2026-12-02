// ###########################################################################################################
// ДАННЫЕ ПО ОТПРАВЛЕНИЯМ
// ###########################################################################################################

/**
 * @typedef {{
 *   filterCutoffDateTo?: string;
 *   msk?: boolean; // use MSK timezone
 *   markUse?: boolean;
 *   service?: PropertiesService; // the script properties service object
 * }} ToAssemblyOptions
 */

/**
 * @param {Seller} Seller объект класса Seller
 * @param {ToAssemblyOptions} [options] параметры запроса
 */
function ToAssembly(Seller, options = {}) {
  // Обновить лист К сборке
  const start = CONFIG.func.start();
  const script = ToAssembly.name;

  try {
    const {
      markUse,
      filterCutoffDateTo,
      msk,
      service,
      debug = context?.debug,
    } = options;

    const formats = CONFIG.formats;
    const timeZone = CONFIG.settings.time.timeZone; // Session.getScriptTimeZone();
    const timeZoneOffset = msk ? 3 : 0; // userTimeZoneUTC(true);

    const fbsMethods = CONFIG.methods.seller.fbs;
    const assembly = fbsMethods.postingList.assembly;
    const sheet = setSheet(assembly.sheet, assembly.sheetColor);
    const shMark = CONFIG.base.sheets.mark;

    if (filterCutoffDateTo) options.cutoff_to = filterDateCutoffTo; //filterDateCutoffTo;

    options.cutoff_from = filterDateFromStartYear;

    options.status = assembly.status;
    const response = Seller.fbsUnfulfilledList(options);

    if (debug) {
      console.log(JSON.stringify(response, null, 2));
    }

    let result = [];
    response.map((item) => {
      const {
        order_number,
        posting_number,
        in_process_at,
        shipment_date,
        status,
        requirements,
        products,
      } = item;

      const {
        products_requiring_gtd,
        products_requiring_country,
        products_requiring_mandatory_mark,
        products_requiring_rnpt,
      } = requirements;

      const info = [
        order_number,
        posting_number,
        fbsMethods.statuses[status] || status,
        msk
          ? Utilities.formatDate(
              new Date(in_process_at),
              timeZone,
              formats.datehhmmss
            )
          : in_process_at?.replace(/[TZ]/gi, " ").trim(),
        msk
          ? Utilities.formatDate(
              new Date(shipment_date),
              timeZone,
              formats.datehhmmss
            )
          : shipment_date?.replace(/[TZ]/gi, " ").trim(),
      ];

      const barcodes = [
        item.barcodes.lower_barcode
          ? item.barcodes.lower_barcode
          : item.barcodes.map((bar) => bar.lower_barcode),
      ];

      products.forEach((product) => {
        const { sku, offer_id, mandatory_mark, name, price, quantity } =
          product;

        //@deprecated
        const productMandatoryMark = mandatory_mark?.filter((e) => e)?.length
          ? mandatory_mark.join("; ")
          : null;

        const productName = name.toString().replaceAll(/\r?\n/g, "").trim();

        if (Number(quantity) > 1) {
          for (let i = 0; i < quantity; i++) {
            result.push([
              ...info,
              sku,
              offer_id,
              productMandatoryMark,
              productName,
              1,
              parseFloat(price),
              Number(1 * parseFloat(price)),
              ...barcodes,
              null,
              null,
              products_requiring_gtd.length ? true : null,
              products_requiring_country.length ? true : null,
              products_requiring_mandatory_mark.length ? true : null,
              products_requiring_rnpt.length ? true : null,
            ]);
          }
        } else {
          result.push([
            ...info,
            sku,
            offer_id,
            productMandatoryMark,
            productName,
            quantity,
            parseFloat(price),
            Number(quantity * parseFloat(price)),
            ...barcodes,
            null,
            null,
            products_requiring_gtd.length ? true : null,
            products_requiring_country.length ? true : null,
            products_requiring_mandatory_mark.length ? true : null,
            products_requiring_rnpt.length ? true : null,
          ]);
        }
      });
    });

    if (markUse) {
      const markNeed = [...result.filter((e) => e[17]).map((e) => e[0])];

      if (markingsLeft().length < markNeed.length) {
        return CONFIG.func.endScript({
          script,
          start,
          message: "Не хватает маркировок, добавьте на лист Маркировка",
          messageType: 2,
        });
      } else {
        const shm = setSheet(shMark);
        let mark = shm
          .getDataRange()
          .getValues()
          .filter((e) => e[1] === false)
          .map((col) => col[0]);

        if (mark.length) {
          result.forEach((item) => {
            if (!item[7] && item[9] === 1 && item[17]) item[7] = mark.pop();
          });
        } else {
          return ss.toast(
            `[INFO] Добавьте маркировку на лист ${shMark}`,
            "⚠️ ATTENTION",
            7
          );
        }
      }
    }

    setSheetHead(sheet, true);
    result.unshift(assembly.header);

    if (result.length > 1) {
      updateDataInSheet_(result, sheet, assembly.sheet, true);

      function func(sh) {
        sh.getRangeList([assembly.pasteRanges[0]]).setNumberFormat(
          CONFIG.formats.datehhmm
        );
        sh.getRange(assembly.pasteRanges[1] + sh.getLastRow())
          .insertCheckboxes()
          .check();
        sh.getRange(assembly.pasteRanges[2] + sh.getLastRow())
          .insertCheckboxes()
          .uncheck();
      }

      CONFIG.func.endScript({
        script,
        start,
        sheet,
        func: func(sheet),
      });
    } else {
      sheet.appendRow(...result);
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
 *   sheetName?: string;
 *   store?: string;
 *   cutoffDateFrom?: string;
 *   cutoffDateTo?: string;
 *   deliveringDateFrom?: string;
 *   deliveringDateTo?: string;
 *   msk?: boolean;
 *   markUse?: boolean;
 *   emptyCols?: boolean; // true, удалить пустые столбцы
 * }} DoneListOptions
 */

/**
 * @param {Seller} Seller объект класса Seller
 * @param {DoneListOptions} [options] параметры запроса
 */
function DoneList(Seller, options = {}) {
  // Обновить лист Готовые (только Ожидает отгрузки, для печати этикеток)
  const start = CONFIG.func.start();
  const script = DoneList.name;

  try {
    const {
      sheetName,
      store,
      cutoffDateFrom,
      cutoffDateTo,
      deliveringDateFrom,
      deliveringDateTo,
      msk,
      emptyCols,
      debug = context?.debug,
    } = options;

    const formats = CONFIG.formats;
    const timeZone = CONFIG.settings.time.timeZone; // Session.getScriptTimeZone();
    const timeZoneOffset = msk ? 3 : 0; // userTimeZoneUTC(true);

    const posting = CONFIG.methods.seller.fbs.postingList;
    const postingList = posting.done;
    const sheet = setSheetNew(
      sheetName || postingList.sheet,
      postingList.sheetColor,
      ss
    );

    if (cutoffDateFrom || cutoffDateTo) {
      options.cutoff_from = cutoffDateFrom || filterDateFromStartYear;
      options.cutoff_to = cutoffDateTo || filterDateToNow;
    } else if (deliveringDateFrom || deliveringDateTo) {
      options.delivering_date_from =
        deliveringDateFrom || filterDateFromStartYear;
      options.delivering_date_to = deliveringDateTo || filterDateToNow;
    }

    options.status = postingList.status;
    const response = Seller.fbsUnfulfilledList(options);

    if (debug) {
      console.log(JSON.stringify(response, null, 2));
    }

    let result = [];
    response.map((item) => {
      const {
        order_number,
        posting_number,
        shipment_date,
        requirements,
        products,
      } = item;

      const {
        products_requiring_gtd,
        products_requiring_country,
        products_requiring_mandatory_mark,
        products_requiring_rnpt,
      } = requirements;

      const info = [
        order_number,
        posting_number,
        msk
          ? Utilities.formatDate(
              new Date(shipment_date),
              timeZone,
              formats.datehhmmss
            )
          : shipment_date?.replace(/[TZ]/gi, " ").trim(),
      ];

      products.forEach((product) => {
        const { name, sku, offer_id, mandatory_mark } = product;
        result.push([
          ...info,
          sku,
          mandatory_mark?.filter((e) => e)?.length
            ? mandatory_mark.join("; ")
            : null,
          offer_id,
          name.toString().replaceAll(/\r?\n/g, "").trim(),
          null,
          null,
          null,
          products_requiring_gtd.length ? true : null,
          products_requiring_country.length ? true : null,
          products_requiring_mandatory_mark.length ? true : null,
          products_requiring_rnpt.length ? true : null,
          store || null,
        ]);
      });
    });

    result.sort((a, b) => a[6] - b[6]);
    result = result.map((subArray) => {
      if (subArray[subArray.length - 1] === "") {
        return subArray.slice(0, subArray.length - 1);
      }
      return subArray;
    });

    result.unshift(
      store ? postingList.header.concat("Аккаунт") : postingList.header
    );

    setSheetHead(sheet, true);

    if (result.length > 1) {
      updateDataInSheet_(result, sheet, sheetName || postingList.sheet, true);

      sheet
        .getRangeList(postingList.pasteRanges)
        .setNumberFormat(formats.datehhmm);
      sheet
        .getRange(postingList.insertCheckboxRange + sheet.getLastRow())
        .insertCheckboxes()
        .check();

      CONFIG.func.endScript({
        script,
        start,
        sheet,
        emptyCols,
      });
    } else {
      sheet.appendRow(...result);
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
 * @param {Seller} Seller объект класса Seller
 * @param {DoneListOptions} [options] параметры запроса
 */
function DoneListAll(Seller, options = {}) {
  // Обновить лист Все готовые (без Готов к сборке и Отменено)
  const start = CONFIG.func.start();
  const script = DoneListAll.name;

  try {
    const { msk, debug = context?.debug } = options;

    const formats = CONFIG.formats;
    const timeZone = CONFIG.settings.time.timeZone; // Session.getScriptTimeZone();
    const timeZoneOffset = msk ? 3 : 0; // userTimeZoneUTC(true);

    const posting = CONFIG.methods.seller.fbs.postingList;
    const statuses = posting.status;

    const postingList = posting.doneAll;
    const sheet = setSheetNew(postingList.sheet, postingList.sheetColor, ss);

    const response = Seller.fbsPostingList({
      since: filterDateFromStartYear,
      dir: Dir.DESC,
    });

    if (debug) {
      console.log(JSON.stringify(response, null, 2));
    }

    let result = [];
    if (response) {
      response.map((item) => {
        const {
          order_number,
          posting_number,
          in_process_at,
          shipment_date,
          delivering_date,
          status,
          requirements,
          products,
        } = item;

        const info = [
          order_number,
          posting_number,
          statuses[status] || status,
          msk
            ? Utilities.formatDate(
                new Date(in_process_at),
                timeZone,
                formats.datehhmmss
              )
            : in_process_at?.replace(/[TZ]/gi, " ").trim(), // +

          msk
            ? Utilities.formatDate(
                new Date(shipment_date),
                timeZone,
                formats.datehhmmss
              )
            : shipment_date?.replace(/[TZ]/gi, " ").trim(), // +

          delivering_date && msk
            ? Utilities.formatDate(
                new Date(delivering_date),
                timeZone,
                formats.datehhmmss
              )
            : delivering_date?.replace(/[TZ]/gi, " ").trim(), // +
        ];

        const barcodes = [
          item.barcodes ? item.barcodes.upper_barcode : null,
          item.barcodes ? item.barcodes.lower_barcode : null,
        ];

        products.forEach((product) => {
          const { sku, offer_id, mandatory_mark, name, price, quantity } =
            product;

          result.push([
            ...info,
            sku,
            offer_id,
            mandatory_mark?.filter((e) => e)?.length
              ? mandatory_mark.join("; ")
              : null,
            name.toString().replaceAll(/\r?\n/g, "").trim(),
            Number(quantity),
            parseFloat(price),
            Number(quantity * parseFloat(price)),
            ...barcodes,
          ]);
        });
      });

      result = result.filter(
        (e) => !["Отменено", "Ожидает упаковки"].includes(e[2])
      );

      setSheetHead(sheet, true);

      result.unshift(postingList.header);
      appendData({
        sheet: new Sheet(ss.getId(), postingList.sheet, postingList.range),
        data: result,
        insertDataOption: "OVERWRITE",
      });

      sheet
        .getRangeList(postingList.pasteRanges)
        .setNumberFormat(CONFIG.formats.datehhmm);

      CONFIG.func.endScript({
        script,
        start,
        sheet,
      });
    } else {
      sheet.appendRow(postingList.header);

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
// СБОКА ОТПРАВЛЕНИЙ
// ###########################################################################################################

/**
 * @param {Seller} Seller объект класса Seller
 * @param {ToAssemblyOptions} [options] параметры запроса
 */
function AddAndSetInShip(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = AddAndSetInShip.name;

  try {
    const { markUse, debug = context?.debug } = options;
    const service = Seller.getServise();
    const fbsMethods = CONFIG.methods.seller.fbs;
    const assembly = fbsMethods.postingList.assembly;
    const sh = setSheet(assembly.sheet, assembly.sheetColor);
    const data = sh.getDataRange().getValues().slice(1);

    const result = data.filter((e) => e[13]); //  || e[14]

    if (markUse) {
      const markNeed = [...result.filter((e) => e[17]).map((e) => e[0])];
      if (markingsLeft().length < markNeed.length) {
        return CONFIG.func.endScript({
          script,
          start,
          message: "Не хватает маркировок, добавьте на лист Маркировка",
          messageType: 2,
        });
      }
    }

    const jsonShip = {};
    const jsonExemplar = {};
    for (let i = 0; i < result.length; i++) {
      const [
        order_number,
        posting_number,
        statuse,
        in_process_at,
        shipment_date,
        sku,
        offer_id,
        mandatory_mark,
        name,
        quantity,
        price,
        amount,
        barcode,
        collect,
        divide,
        _,
      ] = result[i];

      if (collect) {
        if (!(posting_number in jsonShip)) {
          jsonShip[posting_number] = {
            packages: [
              {
                products: [
                  {
                    product_id: sku,
                    quantity: quantity,
                  },
                ],
              },
            ],
          };

          jsonExemplar[posting_number] = {
            products: [
              {
                product_id: sku,
                exemplars: [{ mandatory_mark: mandatory_mark }],
              },
            ],
          };
        } else {
          const index = jsonShip[posting_number].packages[0].products.findIndex(
            (item) => item.product_id === sku
          );

          if (index !== -1) {
            jsonShip[posting_number].packages[0].products[index].quantity +=
              quantity;
          } else {
            jsonShip[posting_number].packages[0].products.push({
              product_id: sku,
              quantity: quantity,
            });
          }

          const existingProduct = jsonExemplar[posting_number].products.find(
            (product) => product.product_id === sku
          );
          if (existingProduct) {
            existingProduct.exemplars.push({ mandatory_mark: mandatory_mark });
          } else {
            jsonExemplar[posting_number].products.push({
              product_id: sku,
              exemplars: [{ mandatory_mark: mandatory_mark }],
            });
          }
        }
      }
    }

    const shipPostings = [];
    for (const key in jsonShip) {
      const posting = Object.assign({ posting_number: key }, jsonShip[key]);
      shipPostings.push(new OrderBody(posting));
    }

    const initPostingsShip = Properties.init(service, "shipPostings");
    if (initPostingsShip.get()) initPostingsShip.delete();
    initPostingsShip.put(shipPostings);

    const exemplarsSet = [];
    for (const key in jsonExemplar) {
      const exemplar = Object.assign(
        { save: false, type: "set", posting_number: key },
        jsonExemplar[key]
      );
      exemplarsSet.push(new ProductExemplar(exemplar));
    }

    // console.log(exemplarsSet);

    const initExemplarsSet = Properties.init(service, "exemplarsSet");
    if (initExemplarsSet.get()) initExemplarsSet.delete();
    initExemplarsSet.put(exemplarsSet);

    Properties.init(service, "inProcess").put(true);

    ss.toast(`[INFO] Добавили товары для сборки`, "✅ SUCCESS", 7);
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

/**
 * Generates a JSON representation of shipment data based on the provided input data.
 *
 * @return {Object} the JSON representation of shipment data
 */
function jsonShip() {
  const start = CONFIG.func.start();
  const script = jsonShip.name;

  try {
    const fbsMethods = CONFIG.methods.seller.fbs;
    const assembly = fbsMethods.postingList.assembly;
    const sh = setSheet(assembly.sheet, assembly.sheetColor);
    const data = sh.getDataRange().getValues().slice(1);
    const result = data.filter((e) => e[13] || e[14]);
    const jsonShip = {};
    for (let i = 0; i < result.length; i++) {
      const [
        order_number,
        posting_number,
        statuse,
        in_process_at,
        shipment_date,
        sku,
        offer_id,
        mandatory_mark,
        name,
        quantity,
        price,
        amount,
        barcode,
        collect,
        divide,
        _,
      ] = result[i];

      if (collect) {
        if (!(posting_number in jsonShip)) {
          jsonShip[posting_number] = {
            products: [
              {
                product_id: sku,
                quantity: quantity,
                mandatory_mark: mandatory_mark,
              },
            ],
          };
        } else {
          jsonShip[posting_number].products.push({
            product_id: sku,
            quantity: quantity,
            mandatory_mark: mandatory_mark,
          });
        }
      }
    }

    return jsonShip;
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

/**
 * @param {Seller} Seller объект класса Seller
 * @param {ToAssemblyOptions} [options] параметры запроса
 */
function ProductExemplarValidate(Seller, options = {}) {
  //  Метод /v4/fbs/posting/product/exemplar/validate только валидирует маркировку, на товар он ее не добавляет.
  const start = CONFIG.func.start();
  const script = ProductExemplarValidate.name;

  try {
    const service = Seller.getServise();
    const inProcess = Properties.init(service, "inProcess").get();
    const initExemplarsSet = Properties.init(service, "exemplarsSet");
    const exemplarsSet = initExemplarsSet.get();

    const isValide = {};
    if (inProcess && exemplarsSet) {
      // console.log(exemplarsSet);
      exemplarsSet.forEach((obj) => {
        Seller.fbsPostingProductExemplarValidate(obj).products.forEach(
          ({ product_id, valid, error }) => {
            if (obj.posting_number in isValide) {
              isValide[obj.posting_number].push({
                product_id,
                valid,
                error,
              });
            } else {
              isValide[obj.posting_number] = [
                {
                  product_id,
                  valid,
                  error,
                },
              ];
            }
          }
        );
      });

      console.log(isValide);
    } else {
      return ss.toast(
        `[INFO] Получите данные, нажмите ✅ Добавить в сборку, повторите запрос`,
        "⚠️ ATTENTION",
        15
      );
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
 * @param {Seller} Seller объект класса Seller
 * @param {ToAssemblyOptions} [options] параметры запроса
 */
function ProductExemplarSet(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = ProductExemplarSet.name;

  try {
    // const { service } = options;
    const service = Seller.getServise();
    const inProcess = Properties.init(service, "inProcess").get();

    if (inProcess) {
      const initExemplarsSet = Properties.init(service, "exemplarsSet");
      const exemplarsSet = initExemplarsSet.get();

      const exemplarsSetSave = [];
      for (const exemplar of exemplarsSet) {
        // console.log(JSON.stringify(exemplar, null, 5));
        const save = Seller.fbsPostingProductExemplarSet(exemplar); // запрос на создание и созранение экземпляра
        exemplar.save = save;
        exemplarsSetSave.push(exemplar);
      }

      initExemplarsSet.delete();
      initExemplarsSet.put(exemplarsSetSave);

      // console.log(initExemplarsSet.get());

      console.log(checkAnyFalseInObjectValues(initExemplarsSet.get(), true));

      ss.toast(`[INFO] Сохранили данные экземпляров`, "✅ SUCCESS", 10);
    } else {
      ss.toast(
        `[INFO] Получите данные, нажмите ✅ Добавить в сборку, повторите запрос`,
        "⚠️ ATTENTION",
        15
      );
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
 * @param {Seller} Seller объект класса Seller
 * @param {ToAssemblyOptions} [options] параметры запроса
 */
function ProductExemplarStatus(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = ProductExemplarStatus.name;

  try {
    // const { service } = options;
    const service = Seller.getServise();
    const inProcess = Properties.init(service, "inProcess").get();

    if (inProcess) {
      const exemplarsSet = Properties.init(service, "exemplarsSet").get();
      const exemplarsStatus = Properties.init(service, "exemplarsStatus");
      exemplarsStatus.delete();

      const statuses = exemplarsSet.reduce((acc, exemplars) => {
        if (exemplars.save === true) {
          const { posting_number } = exemplars;
          const status =
            Seller.fbsPostingProductExemplarStatus(posting_number)?.status;
          acc[posting_number] = status === "ship_available" ? true : false;
        }
        return acc;
      }, {});

      exemplarsStatus.put(statuses);
      const satets = exemplarsStatus.get();
      console.log(checkAnyFalseInObjectValues(satets));
      // console.log(satets);

      if (checkAnyFalseInObjectValues(satets)) {
        ss.toast(`[INFO] Все готово к сборке`, "✅ SUCCESS", 10);
      } else {
        ss.toast(
          `[INFO] Не готово, повторите проверку, через минуту`,
          "⚠️ ATTENTION",
          15
        );
      }
    } else {
      ss.toast(
        `[INFO] Получите данные и нажмите ✅ Добавить в сборку, ▶️ Сохранить данные экземпляров`,
        "⚠️ ATTENTION",
        15
      );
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
 * @param {Seller} Seller объект класса Seller
 * @param {ToAssemblyOptions} [options] параметры запроса
 */
function ShipOrders(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = ShipOrders.name;
  // const script = arguments.callee.name;
  const { debug = context?.debug } = options;

  /*

Вам нужно передавать информацию по экземплярам методом, после проверять статус методом
https://docs.ozon.ru/api/seller/#operation/PostingAPI_GetProductExemplarStatus,
а уже после собирать товара.
В product кладутся товары которые должны быть в одном отправлении.
Если нужно разделить заказ, то в packages описывается количество отправлений.
Если нет маркировки, селлер все равно должен отправить информацию по экземплярам методом v4/fbs/posting/product/exemplar/set,
просто не указывать там маркировку.
Пример разделения заказа на два отправления:
 {
   packages: [
     {
       products: [{ product_id: 179657511, quantity: 4 }],
     },
     {
       products: [{ product_id: 179657512, quantity: 4 }],
     },
   ],
   posting_number: "82751773-0013-1",
 };

 В products нужно положить информацию о товарах, которые вы хотите собрать.
 */
  // В статус Готов к отправке

  // var lock = LockService.getDocumentLock();
  // lock.waitLock(360000); // ждем 6 минут, прежде чем признать поражение

  try {
    const service = Seller.getServise();
    const inProcess = Properties.init(service, "inProcess").get();

    if (inProcess) {
      const exemplarsStatus = Properties.init(service, "exemplarsStatus").get();
      let shipPostings = Properties.init(service, "shipPostings").get();
      const shipPostingsSave = jsonShip();

      const done = {};
      const mandatoryMarksDone = [];

      for (const posting of shipPostings) {
        const posting_number = posting.posting_number;
        if (exemplarsStatus?.[posting_number] === true) {
          const result = Seller.shipPostingV4(posting);

          console.log(posting_number, ">>>", result);

          if (result && result.length) {
            delete exemplarsStatus[posting_number];
            if (posting_number in shipPostingsSave) {
              const products = shipPostingsSave[posting_number].products;
              for (const product of products) {
                const { product_id, quantity, mandatory_mark } = product;
                mandatoryMarksDone.push([
                  posting_number,
                  product_id,
                  quantity,
                  mandatory_mark,
                ]);
              }
            }

            done[posting_number] = true;
          }
        } else done[posting_number] = false;
        // Utilities.sleep(40);
      }

      if (debug) {
        console.log(exemplarsStatus);
        console.log(done);
      }

      shipPostings = shipPostings.filter((posting) => {
        const posting_number = posting.posting_number;
        return done?.[posting_number] !== true;
      });

      if (debug) {
        console.log(shipPostings);
        console.log("done >>>", mandatoryMarksDone);
      }

      if (mandatoryMarksDone.length) {
        const base = CONFIG.base;
        const shp = setSheet(base.sheets.doneMark, base.sheetColor);
        lr = lastRow(shp, "A") + 1;
        shp
          .getRange(
            lr,
            1,
            mandatoryMarksDone.length,
            mandatoryMarksDone[0].length
          )
          .setValues(mandatoryMarksDone);
        mandatoryMarkUpdate_();
      }

      if (shipPostings.length === 0 && !isNotEmpty(exemplarsStatus)) {
        Properties.init(service, "exemplarsSet").delete();
        Properties.init(service, "inProcess").put(false);
      }

      Properties.init(service, "exemplarsStatus").put(exemplarsStatus);
      Properties.init(service, "shipPostings").put(shipPostings);

      ToAssembly(Seller, options);

      CONFIG.func.endScript({
        script,
        start,
        message:
          "Заказы собраны. Обновите Готовые и Все готовые, для проверки.",
      });
    } else {
      ss.toast(
        `[INFO] Получите данные и нажмите ✅ Добавить в сборку, ▶️ Сохранить данные экземпляров`,
        "⚠️ ATTENTION",
        15
      );
    }
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
  // finally {
  //   lock.releaseLock();
  // }
}

// ###########################################################################################################
// ЭТИКЕТКИ
// ###########################################################################################################

/**
 * Create labels URL for the given seller and posting numbers, and insert the URL into the spreadsheet.
 *
 * @param {Object} Seller - the seller object
 * @param {number} delay - the delay in milliseconds
 * @param {string} [columnPaste="J"] - the column to paste the URL
 * @param {string} [postingNumbersRange="B2:H"] - the range of posting numbers
 */
function CreateLabelsUrlDeprecated(Seller, options = {}) {
  try {
    const {
      delay = 15000,
      columnPaste = "J",
      postingNumbersRange = "B2:H",
      debug = context?.debug,
    } = options;

    const sheet = setSheet(CONFIG.base.sheets.done, CONFIG.base.sheetColor);

    const postings = sheet
      .getRange(postingNumbersRange + sheet.getLastRow())
      .getValues()
      .filter((e) => e[6])
      .map((r) => r[0]);
    const uniquePostings = [...new Set(postings)];

    const taskId = Seller.fbsPostingPackageLabelsLoadCreate(uniquePostings);
    if (debug) console.log(taskId);

    if (!taskId)
      return ss.toast(`[INFO] Номер задания не получен ...`, "⚠️ ATTENTION", 7);

    Utilities.sleep(delay);

    let result;
    do {
      result = Seller.fbsPostingPackageLabelGet(taskId);
    } while (result?.status !== "completed");

    if (debug) console.log({ result });

    const link = SpreadsheetApp.newRichTextValue()
      .setText("Ссылка на файл")
      .setLinkUrl(result?.file_url)
      .build();

    sheet.getRange(columnPaste + 2).setRichTextValue(link); // вставляем ссылку
    ss.toast("[INFO] Ссылка на этикетки получена", "✅ SUCCESS", 7);
  } catch (error) {
    console.log(error.stack);
  }
}

/**
 * Create labels URL for the given seller and posting numbers, and insert the URL into the spreadsheet.
 *
 * @param {Object} Seller - the seller object
 * @param {number} delay - the delay in milliseconds
 * @param {string} [columnPaste="J"] - the column to paste the URL
 * @param {string} [postingNumbersRange="B2:H"] - the range of posting numbers
 */
function CreateLabelsUrl(Seller, options = {}) {
  try {
    const {
      delay = 15000,
      columnPaste = "J",
      postingNumbersRange = "B2:H",
      debug = context?.debug,
    } = options;
    const sheet = setSheet(CONFIG.base.sheets.done, CONFIG.base.sheetColor);

    const postings = sheet
      .getRange(postingNumbersRange + sheet.getLastRow())
      .getValues()
      .filter((e) => e[6])
      .map((r) => r[0]);
    const uniquePostings = [...new Set(postings)];

    if (debug) console.log({ uniquePostings });

    const response = Seller.fbsPostingPackageLabelsCreate(uniquePostings);

    if (debug) console.log({ response });

    const taskIdSmallLabel = response.filter(
      ({ task_type }) => task_type === "small_label"
    )[0]?.task_id;

    const taskIdBigLabel = response.filter(
      ({ task_type }) => task_type === "big_label"
    )[0]?.task_id;

    if (debug)
      console.log({
        taskIdBigLabel,
        taskIdSmallLabel,
      });

    if (taskIdBigLabel || taskIdSmallLabel) {
      Utilities.sleep(delay);

      let result;
      do {
        result = Seller.fbsPostingPackageLabelGet(
          taskIdSmallLabel || taskIdBigLabel
        );
      } while (result?.status !== "completed");

      if (debug) console.log({ result });

      const link = SpreadsheetApp.newRichTextValue()
        .setText("Ссылка на файл")
        .setLinkUrl(result?.file_url)
        .build();

      sheet.getRange(columnPaste + 2).setRichTextValue(link); // вставляем ссылку
      ss.toast("[INFO] Ссылка на этикетки получена", "✅ SUCCESS", 7);
    } else
      return ss.toast(`[INFO] Номер задания не получен ...`, "⚠️ ATTENTION", 7);
  } catch (error) {
    console.log(error.stack);
  }
}

/**
 * Creates labels of 20 each in the file, folder connection is mandatory in the settings.
 *
 * @param {Object} Seller - description of parameter
 * @param {string} folderId - description of parameter
 * @param {string} store - description of parameter
 * @param {Object} sheet - description of parameter
 * @param {string} [columnPaste="J"] - description of parameter
 * @param {number} [numRowAfterHead=2] - description of parameter
 * @param {string} [postingNumbersRange="B2:H"] - description of parameter
 * @return {type} description of return value
 */
function CreateLabels(
  Seller,
  folderId,
  store,
  sheet,
  columnPaste = "J",
  numRowAfterHead = 2,
  postingNumbersRange = "B2:H"
) {
  // Создает этикетки по 20 шт в файле, обязательно подключение папки в Настройках

  if (!folderId)
    return SpreadsheetApp.getUi().alert(
      `⚠️ ATTENTION`,
      `В Настройках не добавлен ID папки, в которую будут сохраняться .pdf файлы!!!`,
      SpreadsheetApp.getUi().ButtonSet.OK
    );

  const sh = setSheet(sheet || CONFIG.base.sheets.done, CONFIG.base.sheetColor);
  let lr = sh.getLastRow();

  let n = numRowAfterHead;
  const postings = sh
    .getRange(postingNumbersRange + lr)
    .getValues()
    .filter((e) => e[6])
    .map((r) => r[0]);

  const uniquePostings = chunkArray([...new Set(postings)], 20);

  try {
    uniquePostings.forEach((item, i) => {
      Seller.fbsPostingPackageLabeslAsync(item)
        .then((response) => {
          console.log(
            "Строка в массиве >>> (%s)\nposting_number >>> %s\nвставляем в строку >>> %s",
            i + 1,
            item,
            n
          );

          const text = store ? `${store}_${i + 1}` : `${i + 1}_${item}`;
          const blob = response.getBlob().setName(`${text}.pdf`);
          const folder = DriveApp.getFolderById(folderId);
          const file = folder.createFile(blob);
          const pdf = file
            .getUrl()
            .replace(
              "https://docs.google.com/open?id=",
              "https://docs.google.com/document/u/0/export?format=pdf&id="
            );

          const link = SpreadsheetApp.newRichTextValue()
            .setText(text)
            .setLinkUrl(pdf)
            .build();

          sh.getRange(columnPaste + n + ":" + columnPaste + n).setRichTextValue(
            link
          ); // вставляем ссылку
          n += 1;
        })
        .catch((e) => {
          console.log("Ошибка 1", e.stack);
        });
    });

    ss.toast("[INFO] Этикетки добавлены", "✅ SUCCESS", 7);
  } catch (err) {
    console.log(err.stack);
  }
}

// ###########################################################################################################
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ###########################################################################################################

function updateDataInSheet_(result, sh, sheetName, raw) {
  const dataRange = getRangeA1NotationApiV4(sh, result);
  const len =
    Number(dataRange.replace(/[a-zA-Z]+/g, "").split(":")[1]) - sh.getMaxRows();

  if (len > 0) {
    sh.insertRowsAfter(sh.getMaxRows(), len);
  }

  console.log(`Добавление строк: ${len}`);
  const sheet = new Sheet(ss.getId(), sheetName, dataRange);
  let dataOptions = {
    sheet: sheet,
    data: result,
    valueInputOption: raw ? "RAW" : undefined,
    responseDateTimeRenderOption: "FORMATTED_STRING",
  };

  updateData(dataOptions);
  setSheetHead(sh, false);
}

function mandatoryMarkUpdate_() {
  // Обновить лист Маркировка
  const { markings, sheet, base } = markingsLeft();
  markings.unshift([base.sheets.mark]);
  sheet.getDataRange().clearContent();
  sheet.getRange(1, 1, markings.length, 1).setValues(markings);
  sheet.getRange("B1").setFormula(base.formulas.doneMark);
  SpreadsheetApp.flush();
}

function markingsLeft() {
  const base = CONFIG.base;
  const sheet = setSheet(base.sheets.mark, base.sheetColor);
  const values = sheet.getDataRange().getValues();
  const markings = values
    .filter((row) => row[1] === false)
    .map((row) => [row[0]]);
  return { markings, length: markings.length, base, sheet };
}
/**
 * Checks if any value in the object is false.
 *
 * @param {object} obj - The object to check for false values
 * @return {boolean} Returns true if all values are truthy, false otherwise
 */
function checkAnyFalseInObjectValues(obj, isSaved = false) {
  if (isSaved) {
    return obj.every((item) => item.save);
  } else {
    for (const key in obj) {
      if (obj[key] === false) {
        return false;
      }
    }
    return true;
  }
}

// @deprecated
// function CollectOrders(Seller) {
//   // В статус Готов к отправке 150 шт за раз

//   var lock = LockService.getDocumentLock();
//   lock.waitLock(360000); // ждем 6 минут, прежде чем признать поражение

//   const start = CONFIG.func.start();
//   const script = arguments.callee.name;
//   const sh = setSheet(CONFIG.base.sheets.orders, CONFIG.base.sheetColor);

//   try {
//     const ui = SpreadsheetApp.getUi();
//     const response = ui.alert(
//       `⚠️ ATTENTION`,
//       `За один запуск скрипта будет обработано 300 строк.
//      Cнимите галки с красных Номеров отправлениий во избежание ошибок.`,
//       ui.ButtonSet.OK_CANCEL
//     );

//     if (response == ui.Button.OK) {
//       let values = sh
//         .getDataRange()
//         .getValues()
//         .filter((e) => e[13] === true)
//         .map((col) => [col[9], col[5], col[1], col[7]]);

//       let mandatoryMark = sh
//         .getDataRange()
//         .getValues() //
//         .map((col) => [col[7], col[1], col[4], col[6]])
//         .filter((e) => e[0] != "");

//       mandatoryMark.shift();

//       if (values.length) {
//         values = chunkArray(values, 300)[0];
//         mandatoryMark = chunkArray(mandatoryMark, 300)[0];

//         console.log(
//           "values len >>>",
//           values.length,
//           "mark len >>>",
//           mandatoryMark ? mandatoryMark.length : 0
//         );

//         let postingNumber = values.map((col) => [col[2]]).flat();
//         postingNumber = uniqueFromArrayUseSet(postingNumber);

//         let arr = [];
//         postingNumber.forEach((item) => {
//           let tmp = values.filter((e) => e[2] === item).map((r) => r);
//           arr.push(tmp);
//         });

//         // console.log(arr);

//         let data = [];
//         arr.forEach((item) => data.push(createOrderBodyV3(item)));
//         // console.log(JSON.stringify(data, null, 5));

//         let done = {};
//         data.forEach((item, i) => {
//           try {
//             Utilities.sleep(40);
//             // const result = Seller.shipPostingV4(item);
//             if (result && result.length) {
//               // console.log("result >>>", result);
//               // console.log("item >>>", item);
//               done[result[0]] = i;
//             }
//           } catch (error) {
//             CONFIG.func.endScript({
//               script,
//               start,
//               error
//             });
//           }
//         });

//         // console.log("done >>>", done);

//         ToAssembly(Seller, {
//           markUse: true,
//           filterCutoffDateTo: true,
//           msk: true,
//         });

//         if (mandatoryMark && Object.values(done).length) {
//           let mandatoryMarkDone = [];
//           mandatoryMark.forEach((item) => {
//             if (item[1] in done) {
//               mandatoryMarkDone.push(item);
//             }
//           });

//           console.log("done >>>", mandatoryMarkDone);

//           if (mandatoryMarkDone && mandatoryMarkDone.length) {
//             const shp = setSheet(
//               CONFIG.base.sheets.doneMark,
//               CONFIG.base.sheetColor
//             );
//             lr = lastRow(shp, "A") + 1;
//             shp
//               .getRange(
//                 lr,
//                 1,
//                 mandatoryMarkDone.length,
//                 mandatoryMarkDone[0].length
//               )
//               .setValues(mandatoryMarkDone);
//             mandatoryMarkUpdate_();
//           }

//           ss.toast(
//             `Заказы собраны.
//            Обновите Готовые и Все готовые, для проверки.`,
//             "✅ SUCCESS",
//             10
//           );
//           CONFIG.func.endScript({ script, start });
//         } else {
//           CONFIG.func.endScript({
//             script,
//             start,
//             message: "Нет данных",
//             messageType: 2,
//           });
//         }
//       } else {
//         CONFIG.func.endScript({
//           script,
//           start,
//           message: "Не выбраны заказы для сборки",
//           messageType: 2,
//         });
//       }
//     }
//   } catch (error) {
//     CONFIG.func.endScript({
//       script,
//       start,
//       error
//     });
//   } finally {
//     lock.releaseLock();
//   }
// }
