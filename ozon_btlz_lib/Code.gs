/**
 * @param { Object } params - параметры
 * @param { string } params.url - часть url после корневой api
 * @param { Object } params.payload - часть url после корневой api
 * @param { string } [params.method] - по умолчание - post
 * @param { strting } [host]  - адрес хоста для тестирования через localtunnel
 * @returns{ UrlFetchApp.HTTPResponse }
 */
function fetch({ url, payload, method = 'post', token }, host = "https://mp.btlz-api.ru/api") {
  const options = {
    method,
    'contentType': 'application/json',
    'muteHttpExceptions': true,
    'headers': {},
  }
  if (payload) options.payload = JSON.stringify(payload)
  if (token)
    options["headers"]['Authorization'] = `Bearer ${token}`;
  const response = UrlFetchApp.fetch(host + url, options);
  return response;
}

// /**
//  * Показать окно управления токенами
//  * @param { string } ssId - id обращающейся таблицы
//  * @param { string } title - заголовок, по умолчанию 'Токены WB'
//  * @param { string } ssId - id обращающейся таблицы
//  */
// function showWbTokensModal({ ssId, width = 1346, height = 750, title = 'Токены WB' }) {
//   let htmlOutput = HtmlService.createHtmlOutput(`<iframe src="https://btlz-api.ru/mp/wb/tokens/?ssId=${ssId}" width="100%" style="border: 0px solid red; height: ${height - 50}px; min-height: 11rem"></iframe>`)
//   htmlOutput.setWidth(width)
//   htmlOutput.setHeight(height)
//   SpreadsheetApp.getUi().showModalDialog(htmlOutput, title);
// }

/**
 * @param { UrlFetchApp.HTTPResponse } response
 */
function handleResponse(response) {
  const contentText = response.getContentText();
  const data = JSON.parse(contentText);
  return data
}


function admin(token) {

  function user({ id }) {
    function spreadsheets() {
      return {
        /** @returns { ssFullItem[] } */
        read: () => handleResponse(fetch({ token, method: "get", url: `/admin/user/${id}/ss/` })),

        /** @returns { ssFullItem } */
        create: ({ spreadsheet_id, is_active }) => handleResponse(fetch({ token, method: "post", url: `/admin/user/${id}/ss/`, payload: { spreadsheet_id, is_active } })),
      }
    }

    function spreadsheet({ spreadsheet_id }) {
      const dataset_url = `/admin/user/${id}/ss/${spreadsheet_id}/dataset`
      const dataset = {
        /** @returns { datasetItem } */
        read: ({ sheet_name }) => handleResponse(fetch({ token, url: `${dataset_url}/${sheet_name}`, method: 'get' })),

        /** @returns { {success:boolean, result:datasetItem} } */
        create: ({ sheet_name, dataset, values = {}, is_active = false, batch = 10, priority = 10, update_types = ["any"] }) => {
          return handleResponse(fetch({ token, method: "post", url: dataset_url, payload: { sheet_name, dataset, values, is_active, batch, priority, update_types } }))
        },

        /** @returns { datasetItem } */
        delete: ({ sheet_name, dataset }) => {
          /** @returns { datasetItem } */
          return handleResponse(fetch({ token, method: "delete", url: `${dataset_url}/${sheet_name}`, payload: { dataset } }))
        },

        /** @returns { {success:boolean, result:datasetItem} } */
        update: ({ sheet_name, dataset, values = undefined, is_active = undefined, batch = undefined, priority = undefined, update_types = undefined }) => {
          const payload = {};
          if (values) payload.values = values;
          if (is_active === true || is_active === false) payload.is_active = is_active;
          if (batch) payload.batch = batch;
          if (priority) payload.priority = priority;
          if (update_types) payload.update_types = update_types;
          if (!Object.keys(payload).length) throw Error("[datasets]: update payload is empty")
          payload.dataset = dataset;
          return handleResponse(fetch({ token, method: "patch", url: `${dataset_url}/${sheet_name}`, payload: { dataset, values, is_active, batch, priority, update_types } }))
        },
      }
      const datasets = {
        /** @returns { datasetItem[] } */
        read: () => handleResponse(fetch({ token, url: dataset_url, method: 'get' })),
      }
      return {
        /** @returns { ssFullItem } */
        read: () => handleResponse(fetch({ token, url: `/admin/user/${id}/ss/${spreadsheet_id}/`, method: 'get' })),

        /** @returns { ssItem } */
        update: ({ is_active }) => handleResponse(fetch({ token, url: `/admin/user/${id}/ss/${spreadsheet_id}/`, method: 'patch', payload: { is_active } })),

        /** @returns { ssItem } */
        delete: () => handleResponse(fetch({ token, url: `/admin/user/${id}/ss/${spreadsheet_id}/`, method: 'delete' })),
        dataset,
        datasets,
      }
    }
    const wbToken = {
      /** @returns { wbTokenItem } */
      read: () => handleResponse(fetch({ token, url: `/admin/user/${id}/wb/token`, method: 'get' })),

      /** @returns { wbTokenItem } */
      create: ({ token: wbToken }) => handleResponse(fetch({ token, url: `/admin/user/${id}/wb/token`, method: 'post', payload: { token: wbToken } })),

      /** @returns { wbTokenItem } */
      delete: ({ token: wbToken }) => handleResponse(fetch({ token, url: `/admin/user/${id}/wb/token`, method: 'delete', payload: { token: wbToken } })),
    }
    const ozonApiKey = {
      /** 
       * @param { ozonApiKeyItem }
       * @returns { ozonApiKeyItem } 
       */
      read: () => handleResponse(fetch({ token, url: `/admin/user/${id}/ozon/apikey`, method: 'get' })),

      /**
       * @param { ozonApiKeyItem }
       * @returns { ozonApiKeyItem } 
       */
      create: (apiKey) => handleResponse(fetch({ token, url: `/admin/user/${id}/ozon/apikey`, method: 'post', payload: apiKey })),

      /** 
       * @param { ozonApiKeyItem }
       * @returns { ozonApiKeyItem } 
       */
      delete: (apiKey) => handleResponse(fetch({ token, url: `/admin/user/${id}/ozon/apikey`, method: 'delete', payload: apiKey })),
    }
    return {
      /** @returns { userItem } */
      read: () => handleResponse(fetch({ token, url: `/admin/user/${id}/`, method: 'get' })),

      /** @returns { userItem } */
      update: ({ email = undefined, name = undefined, password = undefined, is_active = undefined }) => handleResponse(fetch({ token, url: `/admin/user/${id}/`, method: 'patch', payload: { email, name, password, is_active } })),
      spreadsheets,
      spreadsheet,
      wb: { token: wbToken },
      ozon: { apikey: ozonApiKey },
    }
  }
  return {
    user,
    users: {
      /** @returns { userItem []} */
      read: () => handleResponse(fetch({ token, url: `/admin/user/`, method: 'get' })),

      /** @returns { userItem } */
      create: ({ email, name = null, password = null, roles = ["client"] }) => handleResponse(fetch({ token, url: `/admin/user/`, method: 'post', payload: { email, name, password, roles } })),
    },
  }
}
function test() {
  const spreadsheet_id = "1l1gIeKiH2cVRVe6LXtRtyMB51vh5liXzZfUFGHROt64";
  const token = ""
  const wbToken = ""
  const api = admin(token);
  const userReadResult = api.user({ id: 83 }).read();
  console.log(userReadResult)

  // const usersReadResult = api.users.read();
  // console.log(usersReadResult)

  // const userUpdateResult = api.user({ id: 39 }).update({ name: "prost_home", is_active: true });
  // console.log(userUpdateResult)

  // const userCreateResult = api.users.create({ email: "create_client_test", roles: ["client"] })
  // console.log(userCreateResult)

  // const wbTokenCreateResult = api.user({ id: 83 }).wb.token.create({ token: wbToken })
  // console.log(wbTokenCreateResult)

  // const wbTokenReadResult = api.user({ id: 83 }).wb.token.read({ token: wbToken })
  // console.log(wbTokenReadResult)

  // const wbTokenDeleteResult = api.user({ id: 83 }).wb.token.delete({ token: wbToken })
  // console.log(wbTokenDeleteResult)

  // const spreadsheetsGetResult = api.user({ id: 39 }).spreadsheets().get();
  // console.log(spreadsheetsGetResult)

  // const spreadsheetGetResult = api.user({ id: 39 }).spreadsheet({ spreadsheet_id }).get();
  // console.log(spreadsheetGetResult)

  // const spreadsheetCreateResult = api.user({ id: 39 }).spreadsheets().create({ spreadsheet_id, is_active: false });
  // console.log(spreadsheetCreateResult)

  // const spreadsheetDeleteResult = api.user({ id: 1 }).spreadsheet({ spreadsheet_id }).delete();
  // console.log(spreadsheetDeleteResult)

  // const datasetsReadResult = api.user({ id: 39 }).spreadsheet({ spreadsheet_id }).dataset.read();
  // console.log(datasetsReadResult)

  // const datasetReadResult = api.user({ id: 39 }).spreadsheet({ spreadsheet_id }).dataset.read({ sheet_name: "ce" });
  // console.log(datasetReadResult)

  // const datasetCreateResult = api.user({ id: 39 }).spreadsheet({ spreadsheet_id }).dataset.create({ dataset: "wbCardsData_v1", sheet_name: "ce", is_active: false });
  // console.log(datasetCreateResult)

  // const datasetUpdateResult = api.user({ id: 39 }).spreadsheet({ spreadsheet_id }).dataset.update({ dataset: "wbCardsData_v1", sheet_name: "ce", is_active: true });
  // console.log(datasetUpdateResult)

  // const datasetDeleteResult = api.user({ id: 39 }).spreadsheet({ spreadsheet_id }).dataset.delete({ dataset: "wbCardsData_v1", sheet_name: "ce" });
  // console.log(datasetDeleteResult)
}

/**
 * @typedef { Object } ssItem
 * @property { number } client_id
 * @property { string } spreadsheet_id
 * @property { Date } updated_at
 * @property { boolean } is_active
 * @property { Object|null } params.update_results
 */
/**
 * @typedef { Object } userItem
 * @property { number } id
 * @property { string } email
 * @property { string } name
 * @property { string } password
 * @property { roles } roles
 * @property { boolean } is_active
 * @property { string } activation_link
 * @property { Date } created_at
 * @property { string[] } spreadsheets
 */
/**
 * @typedef { Object } ssFullItem
 * @property { number } client_id
 * @property { string } spreadsheet_id
 * @property { Date } updated_at
 * @property { boolean } is_active
 * @property { Object|null } params.update_results
 * @property { import("#ssDatasets/ssDatasets.types.js").spreadsheetDatasetItem[] } datasets
 */
/**
 * @typedef { Object } ssItem
 * @property { number } client_id
 * @property { string } spreadsheet_id
 * @property { Date } updated_at
 * @property { boolean } is_active
 * @property { Object|null } params.update_results
 */
/**
 * @typedef { Object } wbTokenItem
 * @property { string } token
 * @property { string } description
 * @property { Date } exp
 * @property { string } sid
 * @property { number } [iid]
 * @property { number } [uid]
 * @property { boolean } content
 * @property { boolean } analytics
 * @property { boolean } prices
 * @property { boolean } marketplace
 * @property { boolean } statistics
 * @property { boolean } adverts
 * @property { boolean } questions
 * @property { boolean } recommendations
 * @property { boolean } read_only
 */
/**
 * @typedef { Object } ozonApiKeyItem
 * @property { number } seller_client_id
 * @property { string } seller_api_key
 * @property { string } performance_client_id
 * @property { string } performance_client_secret
 * @property { string } name
 */

// todo удалить
/**
 * @param { Object } params - параметры
 * @param { string } params.url - часть url после корневой api
 * @param { Object } params.payload - часть url после корневой api
 * @param { string } [params.method] - по умолчание - post
 * @returns{ UrlFetchApp.HTTPResponse }
 */
function test() {
  const { url, payload, method = 'post', token }  = {"url":"/ss/datasets/data","payload":{"spreadsheet_id":"1KZSwoxm_VThDLvINX1kbA2irhsA9xZOZJ7baghg8bkM","dataset":{"name":"wbJamClusters_v1","values":{"date_from":"2025-04-20","date_to":"2025-05-15","nm_ids":[220197678]}}}}
  const options = {
    method,
    'contentType': 'application/json',
    'muteHttpExceptions': true,
    'headers': {},
  }
  if (payload) options.payload = JSON.stringify(payload)
  if (token)
    options["headers"]['Authorization'] = `Bearer ${token}`;
  console.log("https://mp.btlz-api.ru/api" + url)
  
  console.log(options)
  // const response = UrlFetchApp.fetch("https://mp.btlz-api.ru/api" + url, options);
  // return response;
}