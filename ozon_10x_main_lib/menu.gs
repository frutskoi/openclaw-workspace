/**
 * @param { Object } params - параметры
 * @param { string } params.url - часть url после корневой api
 * @param { Object } params.payload - часть url после корневой api
 * @param { string } [params.method] - по умолчание - post
 * @returns{ UrlFetchApp.HTTPResponse }
 */
function btlzApi(params) {
  let response, responseCode, responceContent;
  for (let a = 1; a <= 5; a++) {
    if (a === 5) {
      console.log("Сервер не ответил после 5 попыток");
      return null;
    }

    try {
      response = BtlzApi.fetch(params);
      responseCode = response.getResponseCode();
      responceContent = JSON.parse(response.getContentText());
      // console.log(responceContent)
      if (responceContent.message && responceContent.message === 'Spreadsheet is not found') {
        return 'spreadsheet_not_found'
      }
    } catch (e) {
      console.error(e);
      Utilities.sleep(10000);
      continue;
    }
    if (responseCode === 200) break;
    Utilities.sleep(250);
  }

  if (responseCode !== 200) {
    const title = `API`;
    const messages = []
    if (responseCode === 429) {
      messages.push(`Ошибка получения данных, слишком частые запросы`)
    } else {
      messages.push(responceContent.message)
    }
    showMessage(title, messages)
    return
  }
  if (responceContent.message) console.log(responceContent.message)
  return responceContent
}

// /**
//  * @param { Object } params - параметры
//  * @param { string } params.url - часть url после корневой api
//  * @param { Object } params.payload - часть url после корневой api
//  * @param { string } [params.method] - по умолчание - post
//  * @returns{ UrlFetchApp.HTTPResponse }
//  */
// function btlzApi(params) {
//   let response, responseCode, responceContent;
//   for (let a = 1; a <= 5; a++) {
//     response = BtlzApi.fetch(params);
//     responseCode = response.getResponseCode();
//     responceContent = JSON.parse(response.getContentText())
//     if (responseCode === 200) break;
//     Utilities.sleep(250);
//   }

//   if (responseCode !== 200) {
//     const title = `API`;
//     const messages = []
//     if (responseCode === 429) {
//       messages.push(`Ошибка получения данных, слишком частые запросы`)
//     } else {
//       messages.push(responceContent.message)
//     }
//     showMessage(title, messages)
//     return
//   }
//   if (responceContent.message) console.log(responceContent.message)
//   return responceContent
// }