// ####################################################################################################################################
// ЧАТЫ
// ####################################################################################################################################

function rewiewsCount(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = rewiewsCount.name;

  try {
    const { debug } = options;
    const response = Seller.rewiewsCount(options);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    if (!response?.total) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const message = `Всего: ${response.total}\nОбработано: ${response.processed}\nНе обработано: ${response.unprocessed}`;

    SpreadsheetApp.getUi().alert(
      `✅ SUCCESS`,
      message,
      SpreadsheetApp.getUi().ButtonSet.OK
    );
  } catch (error) {
    CONFIG.func.endScript({
      script,
      start,
      error,
    });
  }
}

function rewiewsList(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = rewiewsList.name;

  try {
    const {
      workingWithReviews,
      formatDate,
      isNegative,
      formulas = [],
      sheetName,
      api,
      raw,
      emptyCols,
      debug = context?.debug,
    } = options;

    const timeZone = CONFIG.settings.time.timeZone;
    const formats = CONFIG.formats;
    const rewiews = CONFIG.methods.seller.rewiews;
    const main = rewiews.list;
    const shName = sheetName || main.sheet;

    const response = Seller.rewiewsList(options);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    let result = response.map((row) => {
      const rewiew = [
        row.id,
        dateStrToFormatDate(
          row.published_at,
          formatDate || formats.datehhmmss
        ),

        // row.published_at?.replace(/[TZ]|(\..+)/g, " "),
        ReviewsStatus[row.status] || row.status,
        row?.text || null,
        row.rating,
        row.comments_amount,
        row.photos_amount,
        row.videos_amount,
        row.sku,
        ReviewsOrdersStatuses[row.order_status] || row.order_status,
        row?.is_rating_participant ? "Да" : "Нет",
      ];

      if (workingWithReviews) {
        rewiew.push(null, false, false, false, false);
      }

      return rewiew;
    });

    if (isNegative) result = result.filter((el) => el[4] < 5);

    debugLog("Обработанный:", result);

    if (!response.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const sheet = setSheetNew(shName, rewiews.sheetColor, ss);

    if (workingWithReviews)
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

    setSheetHead(sheet);

    let lastRow = sheet.getLastRow();
    let headers = Object.values(
      workingWithReviews ? main.headerWorkingWithReviews : main.header
    );

    if (lastRow === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }
      sheet.appendRow(headers);
    }

    sheet.getRange(2, 1, result.length, result[0].length).setValues(result);
    sheet.getRangeList(main.rangesDates).setNumberFormat(formats.datehhmm);

    if (workingWithReviews) {
      sheet
        .getRange(main.rangeCheckboxes + sheet.getLastRow())
        .insertCheckboxes();

      sheet.getRange(main.rangeWarning).setBackground("#ff0000");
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

function rewiewsCommentList(Seller, options = {}) {
  const start = CONFIG.func.start();
  const script = rewiewsCommentList.name;

  try {
    const {
      sheetName,
      workingWithComments,
      formatDate,
      api,
      raw,
      formulas = [],
      emptyCols,
      debug = context?.debug,
    } = options;

    const timeZone = CONFIG.settings.time.timeZone;
    const formats = CONFIG.formats;
    const rewiews = CONFIG.methods.seller.rewiews;
    const main = rewiews.commentList;
    const shName = sheetName || main.sheet;

    const response = Seller.rewiewsCommentList(options);

    debugLog("Ответ:", response, 1);
    debugSaveFileToDrive(script, response);

    const result = response.map((row) => {
      const comment = [
        row.id,
        row?.parent_comment_id || null,
        dateStrToFormatDate(
          row.published_at,
          formatDate || formats.datehhmmss
        ),
        row?.text || null,
        row?.is_official ? "Официальное лицо" : "Покупатель",
        row?.is_owner ? "Продавец" : "Покупатель",
      ];

      if (workingWithComments) {
        comment.push(null, false, false);
      }

      return comment;
    });

    debugLog("Обработанный:", result);

    if (!result.length) {
      return CONFIG.func.endScript({
        script,
        start,
        message: "Нет данных",
        messageType: 2,
      });
    }

    const sheet = setSheetNew(shName, rewiews.sheetColor, ss);

    if (workingWithComments)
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

    setSheetHead(sheet);

    let lastRow = sheet.getLastRow();
    let headers = Object.values(
      workingWithComments ? main.headerWorkingWithComments : main.header
    );

    if (lastRow === 0) {
      if (formulas.length > 0) {
        headers = headers.concat(formulas);
      }
      sheet.appendRow(headers);
    }

    sheet.getRange(2, 1, result.length, result[0].length).setValues(result);
    sheet.getRangeList(main.rangesDates).setNumberFormat(formats.datehhmm);

    if (workingWithComments) {
      sheet
        .getRange(main.rangeCheckboxes + sheet.getLastRow())
        .insertCheckboxes();

      sheet.getRange(main.rangeWarning).setBackground("#ff0000");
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
