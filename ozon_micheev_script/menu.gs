const menuConfig = {
  "title": "📚 MENU",
  "type": "menu",
  "items": [
    {
      "type": "item", "title": "🔄 Запросить обновление данных", "functionName": "menu__btlz_api__ss_datasets_update",
      "functionProperties": {
        "function": btlzApi.name,
        "params": {
          url: "/ss/datasets/update",
          payload: { ssId: SS_ID }
        }
      },
    },

    // { "type": "separator" },

    // {
    //   "type": "subMenu", "title": "🧰 Сервис", "items": [
    //     {
    //       "type": "subMenu", "title": `🔧 Лист "Ozon+"`, "items": [
    //         { "type": "item", "title": `🔧 Cбросить форматирование`, "functionName": ozonPlusSheet_resetFormats.name },
    //         { "type": "item", "title": `🔧 Удалить форматирование`, "functionName": ozonPlusSheet_dropFormats.name },
    //         { "type": "item", "title": `🔧 Cбросить числовые форматы`, "functionName": ozonPlusSheet_setNumberFormats.name },
    //       ]
    //     }],
    // },
  ]
}

// console.log(JSON.stringify(menuConfig, null, 2))
MenuParser.bindFunctions(menuConfig, globalThis)
function onOpen() {
  MenuParser.parseMenu(menuConfig);
}


function btlzApi({ url, payload }) {

  const response = UrlFetchApp.fetch("https://mp.btlz-api.ru/api" + url, {
    'method': 'post',
    'contentType': 'application/json',
    'muteHttpExceptions': false,
    'payload': JSON.stringify(payload)
  })
  response.responseCode = response.getResponseCode();
  response.contentText = response.getContentText();
  return JSON.parse(response.contentText);
}

function testUpdate() {
  console.log(btlzApi({ url: "/ss/datasets/update", payload: { ssId: SS_ID } }));
}

function showBtlzModal({ url, ssId = SS_ID, width = 1346, height = 750, title = 'Модальное окно' }) {

  let htmlOutput = HtmlService.createHtmlOutput(`<iframe src="https://mp.btlz-api.ru/${url}?ssId=${ssId}" width="100%" height="100%" style="border: 0px solid red;"></iframe>`)
  htmlOutput.setWidth(width)
  htmlOutput.setHeight(height)

  SpreadsheetApp.getUi().showModalDialog(htmlOutput, title);
}

function menu__btlz_api__ss_datasets_update(){
  btlzApi({ url: "/ss/datasets/update", payload: { ssId: SS_ID } })
}

// Обновляет столбцы листа "ПЛАН название месяца"
function updatePlanMonthOzon() {
  ozon10xMain.updatePlanMonthOzon(SS, SS_ID);
}