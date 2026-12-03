/**
 * @param { string } message
 * @param { string } title
 * @param { number } timeout - seconds
 */
function showToast(message, title = undefined, timeout = undefined) {
  if (title) {
    if (timeout) {
      SpreadsheetApp.getActive().toast(message, title, timeout);
      return
    }
    SpreadsheetApp.getActive().toast(message, title);
    return
  } else {
    SpreadsheetApp.getActive().toast(message);
  }
}

/**
 * Попытка запроса к гугл-таблице по sheetsAPI
 * 
 * @param { Object } params
 * @param { string } params.ssId
 * @param { string } params.requestType
 * @param { string } params.range
 * @param { any } params.requestBody
 * @returns { any[] }
 */ 
function ssRequestAttempt({ ssId, requestType, range, requestBody }) {
  for (let a = 1; a <= 5; a++) {
    if (a === 5) {
      console.log("Сервер не ответил после 5 попыток");
      return null;
    }

    try {
      if (requestType === "SpreadsheetsValuesGet"){
        if (requestBody) return Sheets.Spreadsheets.Values.get(ssId, range, requestBody).values;
        return Sheets.Spreadsheets.Values.get(ssId, range).values;
      }
      if (requestType === "SpreadsheetsGet"){
        if (requestBody) return Sheets.Spreadsheets.get(ssId, requestBody);
        return Sheets.Spreadsheets.get(ssId);
      }

      if (requestType === "SpreadsheetsValuesBatchGet") return Sheets.Spreadsheets.Values.batchGet(ssId, requestBody).valueRanges;
      if (requestType === "SpreadsheetsValuesBatchUpdate") {
        Sheets.Spreadsheets.Values.batchUpdate(requestBody, ssId);
        return;
      }
      if (requestType === "SpreadsheetsBatchUpdate") {
        Sheets.Spreadsheets.batchUpdate(requestBody, ssId);
        return;
      }
      if (requestType === "SpreadsheetsValuesBatchClear") {
        Sheets.Spreadsheets.Values.batchClear(requestBody, ssId);
        return;
      }

    } catch (e) {
      console.error(e);
      Utilities.sleep(10000);
      continue;
    }
  }
}