/**
 * Формирует данные для запроса данных по API
 * Делает запрос для получения датасета wb10xMain_planMonth_v1
 * Вставляет данные на текущий лист с планом
 */
function updatePlanMonthOzon(SS, SS_ID) {

  // Активный лист с планом
  const sheet_plan = SS.getActiveSheet();
  const dataSheetName = sheet_plan.getName();
  const _showToast = (message, delayTime) => showToast(message, dataSheetName, delayTime);

  try {
    _showToast("Подготовка параметров для запроса", -1);

    // Строка, с которой начинаются данные на листе
    const PLAN_SHEET_ROW_START = 7

    const datasetUpdateFields = [
      "avg_price"
      , "days_in_stock"
      , "checklist_orders_sum"
      , "checklist_orders_count"
      , "checklist_buyouts_sum"
      , "checklist_buyouts_count"

      , "adv_sum_auto_search"
      , "stocks_fbo"
      , "stocks_fbs"
      , "buyout_percent"

      , "sebes_rub"
      , "markirovka_rub"
      , "perc_mp"
      , "delivery_mp_with_buyout_rub"
      , "hranenie_rub"
      , "acquiring_perc"
      , "tax_total_perc"
      , "additional_costs"
      , "priemka_rub"
      , "spp"
    ]

    // Получение dateFrom и dateTo
    const MILLIS_PER_DAY = 1000 * 60 * 60 * 24;
    const dateInput = new Date(sheet_plan.getRange("A2").getValue());
    let dateInputMinusDay = new Date(dateInput.getTime() - 1 * MILLIS_PER_DAY);
    dateInputMinusDay = Utilities.formatDate(dateInputMinusDay, Session.getScriptTimeZone(), "yyyy-MM-dd");

    let dateInputMinus30Days = new Date(dateInput.getTime() - 30 * MILLIS_PER_DAY);
    dateInputMinus30Days = Utilities.formatDate(dateInputMinus30Days, Session.getScriptTimeZone(), "yyyy-MM-dd");

    const today = new Date();
    const todayDt = Utilities.formatDate(today, Session.getScriptTimeZone(), "yyyy-MM-dd");
    let todayMinusDay = new Date(today.getTime() - 1 * MILLIS_PER_DAY);
    todayMinusDay = Utilities.formatDate(todayMinusDay, Session.getScriptTimeZone(), "yyyy-MM-dd");

    let todayMinus30Days = new Date(today.getTime() - 30 * MILLIS_PER_DAY);
    todayMinus30Days = Utilities.formatDate(todayMinus30Days, Session.getScriptTimeZone(), "yyyy-MM-dd");

    let dateFrom = dateInputMinus30Days;
    let dateTo = dateInputMinusDay;
    if (dateInputMinusDay >= todayDt) {
      dateFrom = todayMinus30Days
      dateTo = todayMinusDay
    }

    // Получение списка sku
    const planDataRange = `'${dataSheetName}'!A1:ZZ`;
    // const sheets = Sheets.Spreadsheets.Values;
    // const planData = sheets.get(SS_ID, planDataRange).values;
    const planData = ssRequestAttempt({
      requestType: "SpreadsheetsValuesGet"
      , ssId: SS_ID
      , range: planDataRange
    });

    const headerIndexes = planData[0];
    const skusIndex = headerIndexes.indexOf("sku");

    if (skusIndex === -1) {
      _showToast(`Технические столбцы не найдены`, 5);
      return
    }

    const planskusColumn = planData.map(row => Number(row[skusIndex])); // Перевод в одномерный массив
    const planskusArr = planskusColumn.slice(PLAN_SHEET_ROW_START - 1); // Берём только значащие строки
    const planskusArrFiltered = planskusArr.filter(el => el); // Фильтрация пустых значений
    const skus = [... new Set(planskusArrFiltered)]; // Оставляем только уникальные значения массива

    if (!skus.length) {
      _showToast(`Нет данных для обновления`);
      console.log(skus);
      return
    }

    let getDataRequestPayload = {
      url: "/ss/datasets/data",
      payload: {
        "spreadsheet_id": SS_ID,
        "dataset": {
          "name": "ozon10xMain_planMonth_v1",
          "values": {
            "date_from": dateFrom,
            "date_to": dateTo,
            "skus": skus
          }
        }
      }
    };
    _showToast("Запрос данных для обновления");

    const data = btlzApi(getDataRequestPayload);
    if (!data) {
      _showToast(`Не удалось получить данные`);
      console.log(data)
      return
    }
    if (!data?.length) {
      _showToast(`Нет данных для обновления`);
      console.log(data)
      return
    }

    const skusDataToInsert = planskusArr.map(sku => data.find(row => row.sku === sku));

    let updates = [];
    for (let field of datasetUpdateFields) {

      const columnIndex = headerIndexes.indexOf(field);
      if (columnIndex === -1) {
        _showToast(`Технические столбцы не найдены`, 5);
        return
      }

      const columnLetter = letter(columnIndex + 1);
      const col_range = `'${dataSheetName}'!${columnLetter}${PLAN_SHEET_ROW_START}:${columnLetter}`;
      const col_values = skusDataToInsert.map(row => {

        if (row && row.sku) {
          if (row[field]) {
            return [row[field]]
          } else {
            return [0]
          }
        } else {
          return [""]
        }

      })

      updates.push({
        "range": col_range,
        "values": col_values
      })
    }

    // Sheets.Spreadsheets.Values.batchUpdate(
    //   {
    //     data: updates.map((update) => ({
    //       range: update.range,
    //       values: update.values,
    //     })),
    //     valueInputOption: "USER_ENTERED",
    //   },
    //   SS_ID
    // );
    ssRequestAttempt({
      requestType: "SpreadsheetsValuesBatchUpdate"
      , ssId: SS_ID
      , requestBody: {
        data: updates.map((update) => ({
          range: update.range,
          values: update.values,
        })),
        valueInputOption: "USER_ENTERED",
      }
    });

    _showToast(`Обновление успешно завершено`, 5);
  } catch (e) {
    _showToast("Ошибка: что-то пошло не так", -1);
    console.log(e);
  }
}

/**
 * Преобразует числовой индекс колонки в буквенный.
 * 
 * @param {number} columnIndex - Индекс колонки (начинается с 1).
 * @returns {string} - Буквенное представление колонки (например, 1 -> A, 27 -> AA).
 */
function letter(columnIndex) {
  var letter = "";
  while (columnIndex > 0) {
    var temp = (columnIndex - 1) % 26;
    letter = String.fromCharCode(temp + 65) + letter;
    columnIndex = (columnIndex - temp - 1) / 26;
  }
  return letter;
}