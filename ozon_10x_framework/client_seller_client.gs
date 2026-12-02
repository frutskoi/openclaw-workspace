// https://dmitriizhuk.ru/2021/08/15/%D0%B7%D0%B0%D0%BF%D1%83%D1%81%D0%BA%D0%B0%D0%B5%D0%BC-google-apps-script-%D0%B2-visual-studio/

// clasp login
// clasp clone "script id" --rootDir ./src
// clasp push

// https://docs.ozon.ru/api/seller/#tag/News

const TestCircuit = {
  apiKey: "0296d4f2-70a1-4c09-b507-904fd05567b9",
  clientId: "836",
  baseUrl: "http://cb-api.ozonru.me/",
};

/**
 * @author Mikhail Nosaev <m.nosaev@gmail.com>
 * @see {@link https://t.me/nosaev_m Telegram } разработка Google таблиц и GAS скриптов
 * @license MIT
 */
class _Client {
  /**
   * @constructor
   * @param {object} options
   * @param {number|string} options.clientId Client ID в формате: 12xxxxx
   * @param {string} options.apiKey API-ключ: d5bc0xxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   * @param {boolean} [options.useTestCircuit] True you can work with Ozon test API witn non-real data and items
   * @param {boolean} [options.requestLog] True печать URL и OPTIONS запроса при выполнении, по умочанию false
   */
  constructor({
    clientId,
    apiKey,
    useTestCircuit,
    service,
    requestLog,
    // check,
  }) {
    // if (check) checkToken(apiKey, clientId);
    /** @private @let {!ClientId} */
    this.clientId_ = "";
    /** @private @let {!ApiKey} */
    this.apiKey_ = "";
    this.useTestCircuit = useTestCircuit || false;
    /** @private} */
    this.build_ = this.builder_(clientId, apiKey, useTestCircuit);

    this.requestLog = requestLog || context?.requestLog || false;
    this.service =
      context?.storage ||
      (service && setStorage({ service, serviceType: context?.serviceType })) ||
      null;

    /** @protected @const {!BaseUrl} */
    this.baseUrl = "https://api-seller.ozon.ru/";

    this.headers = {};
    this.cookies = "";
    this.userAgent =
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/89.0.142.86 Safari/537.36";

    this.HTTP_RESPONSE_STATUS_CODE = null;
    this.HTTP = HTTPResponseStatusCodes;
    this.HTTP_STATUS = this.HTTP.STATUS;

    this.EXIT_STATES = [
      this.HTTP_STATUS.BAD_REQUEST_400,
      this.HTTP_STATUS.UNAUTHORIZED_401,
      this.HTTP_STATUS.FORBIDDEN_403,
      this.HTTP_STATUS.NOT_FOUND_404,
      this.HTTP_STATUS.METHOD_NOT_ALLOWED_405,
      this.HTTP_STATUS.GONE_410,
    ];

    this.RETRY_STATES = [
      this.HTTP_STATUS.INTERNAL_SERVER_ERROR_500,
      this.HTTP_STATUS.BAD_GATEWAY_502,
      this.HTTP_STATUS.SERVICE_UNAVAILABLE_503,
    ];

    this.SKIP_STATES = [
      this.HTTP_STATUS.TOO_MANY_REQUESTS_429,
      this.HTTP_STATUS.UNPROCESSABLE_ENTITY_422,
    ];

    this.SUCCESS_STATES = [
      this.HTTP_STATUS.OK_200,
      this.HTTP_STATUS.NO_CONTENT_204,
      this.HTTP_STATUS.ALREADY_REPORTED_208,
    ];

    this.RETRY_DELAY_SECONDS = 5;
    this.MAX_BACKOFF_SECONDS = 60; // Максимальная задержка в секундах
  }

  /**
   * @private
   * @param {number|string} clientId
   * @param {string} apiKey
   * @param {boolean} useTestCircuit
   */
  builder_(clientId, apiKey, useTestCircuit) {
    if (useTestCircuit) {
      this.clientId_ = String(TestCircuit.clientId);
      this.apiKey_ = TestCircuit.apiKey;
      this.baseUrl = TestCircuit.baseUrl;
      delete this.build_;
      return;
    }
    if (!(clientId && apiKey))
      throw new Error(
        `\nУкажите account id клиента и ключ API { clientId: "xxxxx", apiKey: "xxxxxxxxxxx" }:
        ⚙️ Настройки > (🔑 Добавить ключи API) 🔑 Seller API\n`
      );

    this.clientId_ = String(clientId);
    this.apiKey_ = apiKey;
    delete this.build_;
    return;
  }

  /**
   * Retrieves the authorization information.
   *
   * @return {object} The authorization information object.
   */
  get authorizationInfo() {
    const info = {
      clientId: this.clientId_,
      apiKey: this.apiKey_,
    };
    return info;
  }

  /**
   * Set the authorization options for the API.
   *
   * @param {object} options - The authorization options.
   * @param {string} clientId - The client ID.
   * @param {string} apiKey - The API key.
   */
  set authorization({ clientId, apiKey }) {
    this.clientId_ = String(clientId);
    this.apiKey_ = apiKey;
  }

  /**
   * getServise - A description of the entire function.
   *
   * @return {type} description of return value
   */
  getServise() {
    return this.service || new Error("Сервис не инициализирован");
  }

  /**
   * Retrieves the methods of a given class.
   *
   * @param {type} method - the class to retrieve the methods from
   * @return {type} the methods of the given class
   */
  getMethods(method) {
    return this.getMethodsOfClass_(method);
  }

  /**
   * Retrieves the methods of a given class.
   *
   * @param {object} classObj - The class to retrieve the methods from.
   * @return {array} An array of method names.
   */
  getMethodsOfClass_(classObj) {
    // список методов класса
    return Object.getOwnPropertyNames(classObj.prototype).filter(
      (property) => typeof classObj.prototype[property] === "function"
    );
  }

  /**
   * Builds a query string from params object
   * @param {object} params - Object with query string parameters
   * @param {string} fullUrl - Full URL without query string
   * @returns {string} URL with query string
   */
  // queryString(params, fullUrl) {
  //   if (!params) return fullUrl;

  //   if (params.join) {
  //     return `${fullUrl}?${params.join}`;
  //   }

  //   const paramStr = Object.entries(params)
  //     .filter(
  //       ([_, value]) => value !== null && value !== undefined && value !== ""
  //     )
  //     .map(([key, value]) => `${key}=${value}`)
  //     .join("&");

  //   return paramStr ? `${fullUrl}?${paramStr}` : fullUrl;
  // }

  queryString(params, fullUrl) {
    if (!params) return fullUrl;

    if (params.join) {
      return `${fullUrl}?${params.join}`;
    }

    const paramStr = Object.entries(params)
      .filter(
        ([_, value]) => value !== null && value !== undefined && value !== "",
      )
      .map(
        ([key, value]) =>
          `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
      )
      .join("&");

    return paramStr ? `${fullUrl}?${paramStr}` : fullUrl;
  }


  /**
   * Recursively removes properties with null, undefined, empty array, or empty object values from an object.
   *
   * @param {object} obj - The object from which empty properties are to be removed.
   * @return {object} The modified object with empty properties removed.
   */
  removeEmpty(obj) {
    Object.keys(obj).forEach((key) => {
      if (
        obj[key] === null ||
        obj[key] === undefined ||
        (Array.isArray(obj[key]) && obj[key].length === 0) ||
        (typeof obj[key] === "object" && Object.keys(obj[key]).length === 0)
      ) {
        delete obj[key];
      } else if (typeof obj[key] === "object") {
        this.removeEmpty(obj[key]);
        if (Object.keys(obj[key]).length === 0) {
          delete obj[key];
        }
      }
    });
    return obj;
  }

  /**
   * Processes the response from the server and updates the corresponding properties of the class.
   *
   * @param {object} response - The response object from the server.
   * @return {void} This function does not return anything.
   */
  processResponse(response) {
    this.HTTP_RESPONSE_STATUS_CODE = response.getResponseCode();
    const code = this.HTTP.message(this.HTTP_RESPONSE_STATUS_CODE);

    this.headers = response.getAllHeaders();
    var cookies = this.headers["Set-Cookie"];

    // Проверяем и обрабатываем куки
    if (cookies) {
      if (Array.isArray(cookies)) {
        // Если куки - это массив, объединяем их
        this.cookies = cookies.join("; ");
      } else if (typeof cookies === "string") {
        // Если куки - это строка, используем как есть
        this.cookies = cookies;
      }
    }

    if (this.HTTP.SUCCESS[this.HTTP_RESPONSE_STATUS_CODE]) {
      console.log("RESPONSE >>> %s", code);
      Utilities.sleep(100);
      return { ok: true };
    }

    console.log(`RESPONSE >>> ${code}\n${response.getContentText()}`);

    if (
      [
        this.HTTP_STATUS.UNAUTHORIZED_401,
        this.HTTP_STATUS.FORBIDDEN_403,
        this.HTTP_STATUS.NOT_FOUND_404,
        this.HTTP_STATUS.GONE_410,
      ].includes(this.HTTP_RESPONSE_STATUS_CODE) ||
      (this.HTTP_RESPONSE_STATUS_CODE === this.HTTP_STATUS.BAD_REQUEST_400 &&
        JSON.parse(response.getContentText())?.message?.includes(
          "MAX_OFFSET_EXCEEDED"
        ))
    ) {
      return { ok: true };
    }

    if (
      [
        this.HTTP_STATUS.BAD_REQUEST_400,
        this.HTTP_STATUS.INTERNAL_SERVER_ERROR_500,
        this.HTTP_STATUS.BAD_GATEWAY_502,
        this.HTTP_STATUS.SERVICE_UNAVAILABLE_503,
      ].includes(this.HTTP_RESPONSE_STATUS_CODE)
    ) {
      const { delaInXSeconds } = calculateDelay({
        requestInSeconds: this.RETRY_DELAY_SECONDS,
      });
      Utilities.sleep(delaInXSeconds);
      return { ok: false, retry: true };
    }

    if (
      this.HTTP_RESPONSE_STATUS_CODE === this.HTTP_STATUS.TOO_MANY_REQUESTS_429
    ) {
      console.log(
        `RESPONSE (429) >>> ${code}\n${JSON.stringify(this.headers, null, 2)}`
      );
      Utilities.sleep(500);
      return { ok: true };
    }

    console.log(
      `RESPONSE (else) >>> ${code}\n${JSON.stringify(
        this.headers,
        null,
        2
      )}\n${response.getContentText()}`
    );
    return new Error(typeError(response, this.constructor.name));
  }

  /**
   * Отправка запросов к Ozon API с указанным ключом авторизации
   * @param {object} options
   * @param {string} [options.method]
   * @param {string} options.endpoint
   * @param {string} [options.contentType]
   * @param {boolean} [options.muteHttpExceptions]
   * @param {object} [options.params]
   * @param {object} [options.body]
   * @param {object} [options.url]
   * @param {object} [options.withoutAuthorization]
   * @return {HttpResponse} the response from the request
   */
  request(options) {
    const {
      method = "POST",
      endpoint = "",
      contentType,
      accept,
      muteHttpExceptions = true,
      params,
      body,
      url,
      setAuthorization,
      withoutAuthorization,
      hedersDelete,
      maxRetries = 2,
    } = options;

    let fullUrl = url ? url : `${this.baseUrl}${endpoint}`;
    if (params) fullUrl = this.queryString(params, fullUrl);

    const requestOptions = this.buildRequestOptions({
      method,
      contentType,
      accept,
      muteHttpExceptions,
      body,
      setAuthorization,
      withoutAuthorization,
      hedersDelete,
    });

    if (this.requestLog) {
      console.log(
        `TRYING 1 URL >>> ${fullUrl}\nOPTIONS >>>\n ${JSON.stringify(
          requestOptions,
          null,
          2
        )}`
      );
    } else {
      console.log(`TRYING 1 URL >>> ${fullUrl}`);
    }

    let retryCount = 0;
    while (retryCount < maxRetries) {
      try {
        const response = UrlFetchApp.fetch(fullUrl, requestOptions);
        const processResult = this.processResponse(response);

        // Проверяем терминальные ошибки в первую очередь
        if (
          [
            this.HTTP_STATUS.UNAUTHORIZED_401,
            this.HTTP_STATUS.FORBIDDEN_403,
            this.HTTP_STATUS.NOT_FOUND_404,
            this.HTTP_STATUS.GONE_410,
          ].includes(this.HTTP_RESPONSE_STATUS_CODE) ||
          (this.HTTP_RESPONSE_STATUS_CODE ===
            this.HTTP_STATUS.BAD_REQUEST_400 &&
            JSON.parse(response.getContentText())?.message?.includes(
              "MAX_OFFSET_EXCEEDED"
            ))
        ) {
          // Для терминальных ошибок сразу выбрасываем исключение без повторных попыток
          const error = typeError(response, this.constructor.name);
          if (this.requestLog) console.log(`TERMINAL ERROR >>> ${error}`);
          throw new Error(error);
        }

        if (processResult?.ok) return response;
        if (processResult?.retry && retryCount < maxRetries - 1) {
          retryCount++;
          console.log(`TRYING ${retryCount + 1} >>> ${fullUrl}`);
          continue;
        }

        return response;
      } catch (err) {
        // Проверяем, является ли ошибка терминальной
        if (
          /Unauthorized|Forbidden|Not Found|MAX_OFFSET_EXCEEDED/.test(
            err.message
          )
        ) {
          throw err; // Пробрасываем терминальную ошибку дальше без повторных попыток
        }

        console.log(`ERROR ${retryCount + 1} >>>\n${err.stack}`);
        if (retryCount >= maxRetries - 1) {
          throw new Error(typeError(err, this.constructor.name));
        }
        retryCount++;
      }
    }
  }

  buildRequestOptions({
    method,
    contentType,
    accept,
    muteHttpExceptions,
    body,
    setAuthorization,
    withoutAuthorization,
    hedersDelete,
  }) {
    const requestOptions = {
      method,
      headers: {
        "Client-Id": this.clientId_,
        "Api-Key": this.apiKey_,
        "Content-Type": contentType || "application/json",
        // "User-Agent": this.userAgent,
        // Cookie: this.cookies ?? "",
      },
      muteHttpExceptions,
    };

    if (accept) requestOptions.headers["Accept"] = accept;
    if (body) requestOptions.payload = JSON.stringify(this.removeEmpty(body));

    if (withoutAuthorization) {
      delete requestOptions.headers["Client-Id"];
      delete requestOptions.headers["Api-Key"];
      delete requestOptions.headers["Content-Type"];
    }

    if (hedersDelete) {
      delete requestOptions.headers;
    }

    if (setAuthorization) {
      requestOptions.headers.Authorization = setAuthorization;
    }

    return requestOptions;
  }

  /**
   * @private
   * Извлечение ошибок из ответа от Ozon
   * @param {object} возвращает itemsWithErrors
   */
  extractUpdateErrors_(response) {
    let itemsWithErrors = response?.result.reduce((errorArr, item, i) => {
      if (item.errors.length) {
        let [err] = item.errors;
        errorArr.push([
          `${i + 1} ${item.offer_id} | ${err.code}: ${err.message}`,
        ]);
        return errorArr;
      }
      return errorArr;
    }, []);
    return itemsWithErrors;
  }

  /**
   * Отправляет пакет запросов к API
   * @param {Array} batch - Массив тел запросов
   * @param {Object} options - Параметры запроса
   * @returns {Array} Массив ответов
   */
  sendBatch(batch, options) {
    const { url, endpoint, apiKey, clientId, token, headersOptions } = options;
    const requests = batch.map((requestBody) => {
      const fullUrl = url ? url : `${this.baseUrl}${endpoint}`;
      const headers = this.buildBatchHeaders({
        apiKey,
        clientId,
        token,
        headersOptions,
      });

      return {
        url: fullUrl,
        method: "POST",
        headers,
        payload: JSON.stringify(requestBody),
        muteHttpExceptions: true,
      };
    });

    return UrlFetchApp.fetchAll(requests);
  }

  /**
   * Отправляет пакет GET-запросов к API
   * @param {Array} batch - Массив параметров запросов
   * @returns {Array} Массив ответов
   */
  getBatch(batch) {
    const requests = batch.map((options) => {
      const { url, endpoint, params, clientId, apiKey, token, headersOptions } =
        options;
      let fullUrl = url ? url : `${this.baseUrl}${endpoint}`;

      if (params) {
        fullUrl = this.queryString(params, fullUrl);
      }

      const headers = this.buildBatchHeaders({
        apiKey,
        clientId,
        token,
        headersOptions,
      });

      return {
        url: fullUrl,
        method: "GET",
        headers,
        muteHttpExceptions: true,
      };
    });

    if (this.requestLog) {
      console.log(`TRYING BATCH >>> ${JSON.stringify(requests, null, 2)}`);
    }

    return UrlFetchApp.fetchAll(requests);
  }

  /**
   * Создает заголовки для пакетного запроса
   * @private
   */
  buildBatchHeaders({ apiKey, clientId, token, headersOptions = {} }) {
    const headers = { ...headersOptions };

    if (token || apiKey) {
      headers.Authorization = `Bearer ${apiKey || token || this.apiKey_}`;
    }

    headers["Client-Id"] = clientId || this.clientId_;
    headers["Api-Key"] = apiKey || this.apiKey_;
    headers["Content-Type"] = "application/json";

    return headers;
  }
}

// ###########################################################################################################
// ОШИБКИ
// ###########################################################################################################

class OzonRequestError extends Error {
  constructor(response, statusCode, class_) {
    super(response);
    this.name = `${class_}RequestError` || "OzonRequestError";
    this.statusCode = HTTPResponseStatusCodes.message(statusCode);
    this.errorCode = response?.code;
    this.description = response?.message;
    this.details = response?.details;
  }

  info() {
    const nonNullValues = Object.keys(this)
      .filter((key) => this[key] !== null)
      .reduce((acc, key) => {
        acc[key] = this[key];
        return acc;
      }, {});
    return nonNullValues; // JSON.stringify(nonNullValues, null, 2);
  }
}

class OzonRequestErrorString {
  constructor(response, statusCode, class_) {
    this.name = `Ozon${class_}RequestErrorString` || "OzonRequestErrorString";
    this.statusCode = HTTPResponseStatusCodes.message(statusCode);
    this.details = response;
  }
}

class RequestErrorStringNotObject {
  constructor(requestError, statusCode, class_) {
    this.name =
      `${class_}RequestErrorStringNotObject` || "RequestErrorStringNotObject";
    this.statusCode = HTTPResponseStatusCodes.message(statusCode);
    this.message = requestError;
  }
}

class RequestErrorString {
  constructor(response, class_) {
    this.name = `${class_}RequestErrorString` || "RequestErrorString";
    this.message = response?.message;
  }
}

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}

function typeError(error, class_) {
  try {
    if (error instanceof Error || error?.name === "Exception") {
      return JSON.stringify(new RequestErrorString(error, class_), null, 2);
    } else if (
      !JSON.parse(error?.getContentText()) &&
      typeof error?.getContentText() === "string"
    ) {
      return JSON.stringify(
        new RequestErrorStringNotObject(
          error.getContentText(),
          error.getResponseCode(),
          class_
        ).info(),
        null,
        2
      );
    } else {
      return JSON.stringify(
        new OzonRequestError(
          JSON.parse(error.getContentText()),
          error.getResponseCode(),
          class_
        ),
        null,
        2
      );
    }
  } catch (e) {
    return JSON.stringify(
      new OzonRequestErrorString(
        error.getContentText(),
        error.getResponseCode(),
        class_
      ),
      null,
      2
    );
    return JSON.stringify(e.stack, null, 2);
  }
}

/**
 * Checks if a token is valid for accessing the HTTP Ozon API.
 *
 * @param {string} token - The token to be checked.
 * @throws {ValidationError} If the token is missing, not a string, or contains spaces.
 * @returns {boolean} Returns true if the token is valid.
 */
function checkToken(essence) {
  // Check if token is missing
  if (!essence) {
    throw new ValidationError(`Не указаны clientId или apiKey`);
  }

  const token =
    typeof essence !== "undefined" &&
    essence instanceof _Client &&
    typeof essence.apiKey_ === "string"
      ? essence.apiKey_
      : essence;

  // Check if token is not a string
  if (typeof token !== "string") {
    throw new ValidationError(
      `Токен недействителен! Должен быть тип «str», а не тип ${typeof token}.`
    );
  }
  // Check if token contains spaces
  if (token.includes(" ")) {
    throw new ValidationError(
      "Токен недействителен! Он не может содержать пробелов."
    );
  }

  // Return true if token is valid
  return true;
}
