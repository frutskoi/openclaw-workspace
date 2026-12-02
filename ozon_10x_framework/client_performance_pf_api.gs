class Performance {
  /**
   * Constructor for setting up API access.
   *
   * @param {object} options - The options object containing access_token, token_type, requestLog, and service
   * @return {void}
   */
  constructor(options) {
    const {
      client_id,
      client_secret,
      access_token,
      token_type,
      service,
      requestLog,
    } = options;

    /** @private @let {!Client_id} */
    this.client_id_ = client_id;
    /** @private @let {!Client_secret} */
    this.client_secret_ = client_secret;

    /** @protected @const {!BaseUrl} */
    this.baseUrl = "https://api-performance.ozon.ru:443";
    // this.baseUrl = "https://api-performance.ozon.ru";

    this.requestLog = requestLog || context?.requestLog || false;
    this.service =
      context?.storage ||
      (service && setStorage({ service, serviceType: context?.serviceType })) ||
      null;

    /** @private @let {!Aut} */
    this.aut_ = this.service ? this.credentials : null;
    /** @private @let {!Access_token} */
    this.access_token_ = access_token || this.aut_?.access_token;
    /** @private @let {!Token_type} */
    this.token_type_ = token_type || this.aut_?.token_type || "Bearer";

    this.HTTP_RESPONSE_STATUS_CODE = null;
    this.HTTP = HTTPResponseStatusCodes;
    this.HTTP_STATUS = this.HTTP.STATUS;
  }

  /**
   * Retrieves the authorization information.
   *
   * @return {object} The authorization information object.
   */
  get authorizationInfo() {
    const info = {
      access_token: this.access_token_,
      token_type: this.token_type_,
      client_id: this.client_id_,
      client_secret: this.client_secret_,
    };
    return info;
  }

  validateCredentials(client_id, client_secret) {
    if (!(client_id && client_secret)) {
      throw new Error(
        `\nДобавьте Client ID и Client Secret:\n⚙️ Настройки > (🔑 Добавить ключи API) 🔑 Performance API.\n
        Подробнее https://docs.ozon.ru/api/performance/#tag/Intro\n`,
      );
    }
    return true;
  }

  validateClientId(client_id) {
    const regex = /^\d{1,20}-\d{1,20}@advertising\.performance\.ozon\.ru$/;
    if (!regex.test(client_id)) {
      throw new Error(`\nНе верный Client ID:
    ${client_id}
    Должен быть в формате:
    xxxxxxxx-xxxxxxxxxxxxxxxx@advertising.performance.ozon.ru\n
    Подробнее: https://docs.ozon.ru/api/performance/#tag/Intro\n`);
    }
  }

  validateClientSecret(client_secret) {
    // Check if token is not a string
    if (typeof client_secret !== "string") {
      throw new ValidationError(
        `\nClient Secret недействителен! Должен быть тип «str», у вас тип ${typeof client_secret}.\nПодробнее https://docs.ozon.ru/api/performance/#tag/Intro\n`,
      );
    }

    // Check if token contains spaces
    if (client_secret.includes(" ")) {
      throw new ValidationError(
        "\nClient Secret недействителен! Не может содержать пробелов.\nПодробнее https://docs.ozon.ru/api/performance/#tag/Intro\n",
      );
    }

    // Return true if token is valid
    return true;
  }

  /**
   * Getter for retrieving credentials.
   *
   * @return {Object} The credentials for accessing the service.
   */
  get credentials() {
    if (!this.client_id_ && !this.client_secret_) {
      const { client_id, client_secret } = this.service.get();
      this.client_id_ = client_id;
      this.client_secret_ = client_secret;
    }

    return this.getCredentials();
  }

  /**
   * Retrieves credentials using the provided client ID and client secret.
   *
   * @param {type} client_id - The client ID
   * @param {type} client_secret - The client secret
   * @param {type} requestLog - Whether to log the request
   * @return {type} The response containing the credentials
   */
  getCredentials(client_id, client_secret) {
    const credentials = this.service.getProperty("pf_credentials");

    if (
      credentials?.to &&
      !credentials.error &&
      new Date().getTime() < credentials.to
    ) {
      if (this.requestLog) console.log("use service credentials");
      return credentials;
    }

    const url = this.baseUrl + PerformanceMethods.TOKEN;
    const requestOptions = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      payload: JSON.stringify({
        client_id: client_id || this.client_id_,
        client_secret: client_secret || this.client_secret_,
        grant_type: "client_credentials",
      }),
      muteHttpExceptions: true,
      host: url.match(/(https?:\/\/[^\/]+)\//i)[1],
    };

    const response = JSON.parse(UrlFetchApp.fetch(url, requestOptions));
    if (response.hasOwnProperty("error")) return;

    const { expires_in } = response;
    response.to = new Date().getTime() + expires_in * 1000; // - 300000; // уменьшаем на 5 минту
    this.service.refresh({ pf_credentials: response });

    if (this.requestLog)
      console.log(
        "update credentials >>>\n",
        JSON.stringify(response, null, 5),
      );

    return response;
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
      (property) => typeof classObj.prototype[property] === "function",
    );
  }

  /**
   * Retrieves information about the API including its version, description, link,
   * base URL, and supported methods.
   *
   * @return {Object} The information about the API.
   */
  info() {
    const info = {
      description: "Методы Ozon Performance API",
      link: "https://docs.ozon.ru/api/performance/",
      baseUrl: this.baseUrl,
      methods: this.getMethods(Performance),
    };
    return console.log(info);
  }

  /**
   * Sleeps for the specified delay in milliseconds and logs the
   * duration if logging is enabled.
   *
   * @param {number} delay - The number of milliseconds to sleep.
   */
  sleepWithLogging(delay) {
    if (this.requestLog) {
      console.log("Sleeping %s mseconds...", delay);
    }
    Utilities.sleep(delay);
  }

  isJsonObject(response) {
    try {
      // Пытаемся распарсить ответ как JSON
      const parsedResponse = JSON.parse(response);

      // Проверяем, является ли распарсенный ответ объектом
      if (typeof parsedResponse === "object" && parsedResponse !== null) {
        return true;
      } else {
        return false;
      }
    } catch (error) {
      // Если произошла ошибка при парсинге, значит ответ не является JSON
      return false;
    }
  }

  /**
   * Builds a query string from params object
   * @param {object} params - Object with query string parameters
   * @param {string} fullUrl - Full URL without query string
   * @returns {string} URL with query string
   */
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
   * This function makes a request to a specified endpoint with the given parameters and options.
   *
   * @param {object} options - The options for the request, including method, endpoint, contentType, muteHttpExceptions, params, body, and url.
   * @return {object} The response from the request.
   */
  request({
    method = "POST",
    endpoint = "",
    contentType,
    accept,
    muteHttpExceptions = true,
    params,
    body,
    url,
  }) {
    let fullUrl = url ? url : `${this.baseUrl}${endpoint}`;
    if (params) fullUrl = this.queryString(params, fullUrl);

    const credentials = this.service.getProperty("pf_credentials");
    if (credentials?.to && !credentials.error && Date.now() >= credentials.to) {
      this.aut_ = this.credentials; // refresh token
    }

    this.access_token_ = this.aut_?.access_token;
    this.token_type_ = this.aut_?.token_type || "Bearer";

    const requestOptions = {
      method,
      headers: {
        Authorization: `${this.token_type_} ${this.access_token_}`,
        "Content-Type": contentType || "application/json",
        Accept: accept || "application/json",
        // "User-Agent":
        //   "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
      },
      // Host: new UrlParser(fullUrl).host,
      muteHttpExceptions,
      validateHttpsCertificates: true,
      followRedirects: true,
    };

    if (body) requestOptions.payload = JSON.stringify(this.removeEmpty(body));

    if (this.requestLog)
      console.log(
        `URL >>> ${fullUrl}\nOPTIONS >>>\n ${JSON.stringify(
          requestOptions,
          null,
          2,
        )}`,
      );
    else console.log(`URL >>> ${fullUrl}`);

    let response;
    try {
      response = UrlFetchApp.fetch(fullUrl, requestOptions);
    } catch (e) {
      console.log(`ERROR 1 >>>\n${e.stack}`);
      try {
        console.log(`TRYING 2 >>> ${fullUrl}`);
        Utilities.sleep(30000); // 30 sec
        response = UrlFetchApp.fetch(fullUrl, requestOptions);
      } catch (e) {
        console.log(`ERROR 2 >>>\n${e.stack}`);
        response = e;
      }
    }

    this.HTTP_RESPONSE_STATUS_CODE = response.getResponseCode();

    if (
      [this.HTTP_STATUS.FORBIDDEN_403].includes(this.HTTP_RESPONSE_STATUS_CODE)
    ) {
      // const was = this.aut_;
      this.aut_ = this.credentials; // refresh token
      // console.log("REFRESH TOKEN >>>", { was, new: this.aut_ });

      this.access_token_ = this.aut_?.access_token;
      this.token_type_ = this.aut_?.token_type || "Bearer";

      requestOptions.headers.Authorization = `${this.token_type_} ${this.access_token_}`;

      try {
        response = UrlFetchApp.fetch(fullUrl, requestOptions);
      } catch (e) {
        console.log(`ERROR 1 >>>\n${e.stack}`);
        try {
          console.log(`TRYING 2 >>> ${fullUrl}`);
          Utilities.sleep(30000); // 30 sec
          response = UrlFetchApp.fetch(fullUrl, requestOptions);
        } catch (e) {
          console.log(`ERROR 2 >>>\n${e.stack}`);
          response = e;
        }
      }
    }

    this.HTTP_RESPONSE_STATUS_CODE = response.getResponseCode();
    const code = this.HTTP.message(this.HTTP_RESPONSE_STATUS_CODE);

    if (this.HTTP.SUCCESS[this.HTTP_RESPONSE_STATUS_CODE]) {
      return response;
    }

    console.log(`RESPONSE >>> ${code}\n${response.getContentText()}`);

    if (
      [this.HTTP_STATUS.UNAUTHORIZED_401].includes(
        this.HTTP_RESPONSE_STATUS_CODE,
      )
    ) {
      if (this.requestLog)
        console.log(
          `RESPONSE >>> ${code}\n${JSON.stringify(
            response.getHeaders(),
            null,
            5,
          )}\n${response.getContentText()}`,
        );

      throw new Error(typeError(response, this.constructor.name));
    } else if (
      [this.HTTP_STATUS.TOO_MANY_REQUESTS_429].includes(
        this.HTTP_RESPONSE_STATUS_CODE,
      )
    ) {
      if (this.requestLog) console.log(`RESPONSE >>> ${code}`);
      Utilities.sleep(5000);
    } else if (
      [this.HTTP_STATUS.NOT_FOUND_404].includes(this.HTTP_RESPONSE_STATUS_CODE)
    ) {
      if (this.requestLog)
        console.log(
          `RESPONSE >>> ${code}\n${JSON.stringify(
            response.getHeaders(),
            null,
            5,
          )}\n${response.getContentText()}`,
        );
    } else if (
      [this.HTTP_STATUS.TEMPORARY_REDIRECT_307].includes(
        this.HTTP_RESPONSE_STATUS_CODE,
      )
    ) {
      if (this.requestLog)
        console.log(
          `RESPONSE >>> ${code}\n${JSON.stringify(
            response.getHeaders(),
            null,
            5,
          )}\n${response.getContentText()}`,
        );

      const responseHeaders = response.getAllHeaders();
      const redirectUrl = responseHeaders["Location"];
      const cookies = responseHeaders["Set-Cookie"];

      if (redirectUrl && cookies) {
        requestOptions["Cookie"] = cookies;
        return UrlFetchApp.fetch(redirectUrl, requestOptions);
      }

      throw new Error(typeError(response, this.constructor.name));
    } else {
      console.log(
        `RESPONSE (else) >>> ${code}\n${JSON.stringify(
          this.headers,
          null,
          2,
        )}\n${response.getContentText()}`,
      );
      return new Error(typeError(response, this.constructor.name));
    }
  }

  // ###########################################################################################################
  // КАМПАНИИ И РЕКЛАМИРУЕМЫЕ ОБЪЕКТЫ
  // ###########################################################################################################

  /**
   * Список кампаний
   * @see {@link https://docs.ozon.ru/api/performance/#operation/ListCampaigns Ozon Performance API}
   * @param {Array.<string>} [campaignIds] список идентификаторов кампаний, для которых необходимо вывести информацию
   * @param {CampaignObjectType} [advObjectType] тип рекламируемой кампании
   * @param {CampaignState} [state] состояние кампании
   */
  campaign({ campaigns, advObjectType, state }) {
    const response = JSON.parse(
      this.request({
        method: "GET",
        endpoint: PerformanceMethods.CAMPAIGN,
        params: {
          campaigns: campaigns ? campaigns.join(",") : null,
          advObjectType,
          state,
        },
      }),
    );

    return response.list;
  }

  /**
   * Список продвигаемых объектов в кампании
   * @description Метод для получения списка продвигаемых объектов в кампаниях
   * «Трафареты», «Брендовая полка», «Баннеры» и «Видеобаннеры».
   * Чтобы получить товары в кампании «Продвижение в поиске»,
   * используйте POST /api/client/campaign/{campaignId}/search_promo/products.
   * @see {@link https://docs.ozon.ru/api/performance/#operation/ListCampaignObjects Ozon Performance API}
   * @param {Array.<string>} campaignId идентификатор кампании
   */
  campaignIdObjects(campaignId) {
    const response = JSON.parse(
      this.request({
        method: "GET",
        endpoint: PerformanceMethods.OBJECTS.replace(
          "%CAMPAIGNID%",
          campaignId,
        ),
      }),
    );

    return response.list;
  }

  /**
   * Лимиты ставок для инструментов продвижения
   * @see {@link https://docs.ozon.ru/api/performance/#operation/ListCampaigns Ozon Performance API}
   */
  limitsList() {
    const response = JSON.parse(
      this.request({
        method: "GET",
        endpoint: PerformanceMethods.LIMITS_LIST,
      }),
    );

    return response.limits;
  }

  // ###########################################################################################################
  // ПОЛУЧЕНИЕ АСИНХРОННЫХ СТАТИСТИЧЕСКИХ ОТЧЕТОВ
  // ###########################################################################################################

  /**
   * Статистика по кампании
   * @description Максимальный период, за который можно получить отчёт — 62 дня.
   * @see {@link https://docs.ozon.ru/api/performance/#operation/SubmitRequest Ozon Performance API}
   * @param {Array.<string>} campaigns список идентификаторов кампаний, для которых необходимо вывести информацию
   * @param {string} [from] начальная дата периода отчёта в формате RFC 3339
   * @param {string} [to] конечная дата периода отчёта в формате RFC 3339
   * @param {string} [dateFrom] начальная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {string} [dateTo] конечная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {StatGroupBy} [groupBy] тип группировки по времени
   * @param {boolean} [json] тип отчета, по умолчанию csv
   */
  statistics({ campaigns, dateFrom, dateTo, from, to, groupBy, json = true }) {
    let code;
    let content;

    const requestConfig = {
      endpoint: json
        ? PerformanceMethods.STATISTICS_JSON
        : PerformanceMethods.STATISTICS,
      contentType: json ? "application/json" : "text/csv",
      body: {
        campaigns: campaigns,
        from: from || null,
        to: to || null,
        dateFrom: dateFrom || null,
        dateTo: dateTo || null,
        groupBy: groupBy || StatGroupBy.DATE,
      },
    };

    do {
      const response = this.request(requestConfig);

      if (!response) continue;
      code = this.HTTP_RESPONSE_STATUS_CODE || response?.getResponseCode();

      if (code === this.HTTP_STATUS.OK_200) {
        content = json
          ? JSON.parse(response.getContentText("UTF-8"))
          : response;
        if (this.requestLog) console.log(JSON.stringify(content, null, 5));
      } else {
        if (this.requestLog)
          console.log(JSON.stringify(response.getContentText(), null, 5));
      }
    } while (![this.HTTP_STATUS.OK_200].includes(code));

    return content?.UUID;
  }

  /**
   * Статистика по показам видеобаннера
   * @see {@link https://docs.ozon.ru/api/performance/#operation/VideoCampaignsSubmitRequest Ozon Performance API}
   * @param {Array.<string>} campaigns список идентификаторов кампаний, для которых необходимо вывести информацию
   * @param {string} [dateFrom] начальная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {string} [dateTo] конечная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {extstatGroupBy} [groupBy] тип группировки по времени
   * @param {boolean} [json] тип отчета, по умолчанию csv
   */
  video({ campaigns, dateFrom, dateTo, json = true }) {
    let response = this.request({
      endpoint: json ? PerformanceMethods.VIDEO_JSON : PerformanceMethods.VIDEO,
      contentType: json ? "application/json" : "text/csv",
      body: {
        campaigns: campaigns,
        dateFrom: dateFrom || null,
        dateTo: dateTo || null,
      },
    });

    if (!response || response instanceof Error) return null;
    response = JSON.parse(response.getContentText("UTF-8"));
    if (this.requestLog) console.log(JSON.stringify(response, null, 5));
    return response?.UUID;
  }

  /**
   * Отчёт по заказам
   * @description Метод для получения отчёта по заказам на баннеры и брендовые полки.
   * В запросе укажите временной промежуток с помощью полей from и to или dateFrom и dateTo.
   * Если заполнены все четыре поля, в ответе будет статистика по временному промежутку из полей dateFrom и dateTo.
   * @see {@link https://docs.ozon.ru/api/performance/#operation/AttributionSubmitRequest Ozon Performance API}
   * @param {Array.<string>} campaigns список идентификаторов кампаний, для которых необходимо вывести информацию
   * @param {string} [from] начальная дата периода отчёта в формате RFC 3339
   * @param {string} [to] конечная дата периода отчёта в формате RFC 3339
   * @param {string} [dateFrom] начальная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {string} [dateTo] конечная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {extstatGroupBy} [groupBy] тип группировки по времени
   * @param {boolean} [json] тип отчета, по умолчанию csv
   */
  skuAttribution({
    campaigns,
    dateFrom,
    dateTo,
    from,
    to,
    groupBy,
    json = true,
  }) {
    let response = this.request({
      endpoint: json
        ? PerformanceMethods.SKU_ATTRIBUTION_JSON
        : PerformanceMethods.SKU_ATTRIBUTION,
      contentType: json ? "application/json" : "text/csv",
      body: {
        campaigns: campaigns || null,
        from: from || null,
        to: to || null,
        dateFrom: dateFrom || null,
        dateTo: dateTo || null,
        groupBy: groupBy || null,
      },
    });

    if (!response || response instanceof Error) return null;
    response = JSON.parse(response.getContentText("UTF-8"));
    if (this.requestLog) console.log(JSON.stringify(response, null, 5));
    return response?.UUID;
  }

  /**
   * Получить отчёт по заказам в оплате за заказ — выбранные товары
   * @description Если в запросе не указаны значения полей dateFrom и dateTo, то в ответе будет статистика за последние 7 дней.
   * @see {@link https://docs.ozon.ru/api/performance/#operation/SearchPromoOrdersReportSubmitRequest Ozon Performance API}
   * @param {string} dateFrom начальная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {string} dateTo конечная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {boolean} [json] тип отчета, по умолчанию csv
   */
  searchPromoOrders({ dateFrom, dateTo, json = true }) {
    let response = this.request({
      endpoint: json
        ? PerformanceMethods.SEARCH_PROMO_ORDERS_JSON
        : PerformanceMethods.SEARCH_PROMO_ORDERS,
      contentType: json ? "application/json" : "text/csv",
      body: {
        from: dateFrom,
        to: dateTo,
      },
    });

    if (!response || response instanceof Error) return null;
    response = JSON.parse(response.getContentText("UTF-8"));
    if (this.requestLog) console.log(JSON.stringify(response, null, 5));
    return response?.UUID;
  }

  /**
   * Получить отчёт по товарам в оплате за заказ — выбранные товары
   * @description Если в запросе не указаны значения полей dateFrom и dateTo, то в ответе будет статистика за последние 7 дней.
   * @see {@link https://docs.ozon.ru/api/performance/#operation/SearchPromoProductsReportSubmitRequest Ozon Performance API}
   * @param {string} dateFrom начальная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {string} dateTo конечная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {boolean} [json] тип отчета, по умолчанию csv
   */
  searchPromoProducts({ dateFrom, dateTo, json = true }) {
    let response = this.request({
      endpoint: json
        ? PerformanceMethods.SEARCH_PROMO_PRODUCTS_JSON
        : PerformanceMethods.SEARCH_PROMO_PRODUCTS,
      contentType: json ? "application/json" : "text/csv",
      body: {
        from: dateFrom ,
        to: dateTo ,
      },
    });

    if (!response || response instanceof Error) return null;
    response = JSON.parse(response.getContentText("UTF-8"));
    if (this.requestLog) console.log(JSON.stringify(response, null, 5));
    return response?.UUID;
  }

  /**
   * Получить отчёт по заказам в оплате за заказ — все товары
   * @see {@link https://docs.ozon.ru/api/performance/#operation/GenerateAllSkuPromoOrdersReport Ozon Performance API}
   * @param {string} dateFrom начальная дата периода отчёта в формате RFC 3339
   * @param {string} dateTo конечная дата периода отчёта в формате RFC 3339
   * @param {boolean} [json] тип отчета, по умолчанию csv
   */
  promoOrdersAll({ dateFrom, dateTo, json = true }) {
    let response = this.request({
      method: "GET",
      endpoint: json
        ? PerformanceMethods.PROMO_ORDERS_ALL_JSON
        : PerformanceMethods.PROMO_ORDERS_ALL,
      contentType: json ? "application/json" : "text/csv",
      params: {
        "timeBounds.from": dateFrom ,
        "timeBounds.to": dateTo ,
      },
    });

    if (!response || response instanceof Error) return null;
    response = JSON.parse(response.getContentText("UTF-8"));
    if (this.requestLog) console.log(JSON.stringify(response, null, 5));
    return response?.UUID;
  }

  /**
   * Получить отчёт по товарам в оплате за заказ — все товары
   * @see {@link https://docs.ozon.ru/api/performance/#operation/GenerateAllSkuPromoProductsReport Ozon Performance API}
   * @param {string} dateFrom начальная дата периода отчёта в формате RFC 3339
   * @param {string} dateTo конечная дата периода отчёта в формате RFC 3339
   * @param {boolean} [json] тип отчета, по умолчанию csv
   */
  promoProductsAll({ dateFrom, dateTo, json = true }) {
    let response = this.request({
      method: "GET",
      endpoint: json
        ? PerformanceMethods.PROMO_PRODUCTS_ALL_JSON
        : PerformanceMethods.PROMO_PRODUCTS_ALL,
      contentType: json ? "application/json" : "text/csv",
      params: {
        "timeBounds.from": dateFrom,
        "timeBounds.to": dateTo,
      },
    });

    if (!response || response instanceof Error) return null;
    response = JSON.parse(response.getContentText("UTF-8"));
    if (this.requestLog) console.log(JSON.stringify(response, null, 5));
    return response?.UUID;
  }

  // ###########################################################################################################
  // ПОЛУЧЕНИЕ СТАТИСТИЧЕСКИХ ОТЧЕТОВ
  // ###########################################################################################################

  /**
   * Список отчётов
   * @description Метод для получения списка отчётов, которые сгенерированы сервисными аккаунтами.
   * @see {@link https://docs.ozon.ru/api/performance/#operation/ListReports Ozon Performance API}
   * @param {number} page номер страницы
   * @param {number} pageSize размер страницы
   */
  reportsInterfaceList({ page, pageSize }) {
    const result = [];

    while (true) {
      const response = this.request({
        method: "GET",
        endpoint: PerformanceMethods.REPORTS_INTERFACE_LIST,
        params: {
          pageSize: (pageSize = void 0 === pageSize ? 1e3 : pageSize),
          page: (page = void 0 === page ? 1 : page),
        },
      });

      const main = JSON.parse(response)?.items;
      result.push(...main);
      const len = main.length;

      console.log(
        `Получение записей: ${
          page === 1 ? page : page / 1e3 + 1
        } строк: ${len} всего : ${result.length}`,
      );

      if (len < pageSize || len === 0) {
        break;
      }

      page += 1e3;

      Utilities.sleep(200);
    }
    return result;
  }

  /**
   * Список отчётов
   * @description Метод для получения списка отчётов, которые сгенерированы сервисными аккаунтами.
   * @see {@link https://docs.ozon.ru/api/performance/#operation/ListReports Ozon Performance API}
   * @param {number} page номер страницы
   * @param {number} pageSize размер страницы
   */
  reportsApiList({ page, pageSize }) {
    const result = [];

    while (true) {
      const response = this.request({
        method: "GET",
        endpoint: PerformanceMethods.REPORTS_API_LIST,
        params: {
          pageSize: (pageSize = void 0 === pageSize ? 1e3 : pageSize),
          page: (page = void 0 === page ? 1 : page),
        },
      });

      const main = JSON.parse(response)?.items;
      result.push(...main);
      const len = main.length;

      console.log(
        `Получение записей: ${
          page === 1 ? page : page / 1e3 + 1
        } строк: ${len} всего : ${result.length}`,
      );

      if (len < pageSize || len === 0) {
        break;
      }

      page += 1e3;

      Utilities.sleep(200);
    }
    return result;
  }

  /**
   * Cтатус отчёта
   * @see {@link https://docs.ozon.ru/api/performance/#operation/StatisticsCheck Ozon Performance API}
   * @param {string} uuid уникальный идентификатор запроса
   */
  reportStatus(uuid) {
    let code;
    let content;
    let count = 0;

    if(!uuid) return { state: "ERROR", error: "UUID is required" };

    const requestConfig = {
      method: "GET",
      endpoint: PerformanceMethods.REPORT_STATUS.replace("%UUID%", uuid),
    };

    do {
      const response = this.request(requestConfig);

      if (!response) break;

      code = this.HTTP_RESPONSE_STATUS_CODE || response?.getResponseCode();

      if (count > 2) break;
      if (code === 200) {
        if (this.isJsonObject(response)) {
          content = JSON.parse(response.getContentText("UTF-8"));
          const { state, request } = content;
          console.log(
            "State: %s campaigns: %s",
            state,
            request?.campaigns ? request.campaigns : "Без конкретных компаний",
          );
        } else {
          console.log(
            "Invalid JSON string: %s",
            JSON.stringify(
              {
                response: response.getContentText(),
              },
              null,
              2,
            ),
          );
        }
        break;
      }

      count++;
    } while (![200].includes(code));

    return content || { state: "ERROR" };
  }

  /**
   * Получить отчёты
   * @description При успешном запросе отчёт в формате CSV можно скачать с помощью относительный ссылки из поля contentDisposition.
   * Формат отчёта в ответе указан в поле contentType. Формат зависит от того,
   * сколько кампаний в поле campaigns исходного запроса:
   * - CSV — если в списке одна кампания.
   * - ZIP архив — если в списке несколько кампаний. Каждый файл соответствует одной кампании из списка.
   * Имя файла вида <идентификатор кампании>.csv.
   * @see {@link https://docs.ozon.ru/api/performance/#operation/DownloadStatistics Ozon Performance API}
   * @param {string} uuid уникальный идентификатор запроса
   */
  reportGet(uuid) {
    const response = this.request({
      method: "GET",
      endpoint: PerformanceMethods.REPORT_DOWNLOAD,
      params: { UUID: uuid },
    });

    if (this.isJsonObject(response)) {
      return JSON.parse(response);
    } else {
      if (this.requestLog)
        console.log(
          "Invalid JSON string: %s",
          JSON.stringify(
            {
              response: response.getContentText(),
            },
            null,
            2,
          ),
        );
      return [];
    }
  }

  // ###########################################################################################################
  // ПОЛУЧЕНИЕ JSON ОТЧЕТОВ
  // ###########################################################################################################

  /**
   * Статистика по медийным кампаниям
   * @description  В запросе укажите временной промежуток с помощью полей from и to или dateFrom и dateTo.
   * Если заполнены все четыре поля, в ответе будет статистика по временному промежутку из полей dateFrom и dateTo.
   * @see {@link https://docs.ozon.ru/api/performance/#operation/MediaCampaignList Ozon Performance API}
   * @param {Array.<string>} [campaignIds] список идентификаторов кампаний, для которых необходимо вывести информацию
   * @param {string} [from] начальная дата периода отчёта в формате RFC 3339
   * @param {string} [to] конечная дата периода отчёта в формате RFC 3339
   * @param {string} [dateFrom] начальная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {string} [dateTo] конечная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {boolean} [json] тип отчета, по умолчанию csv
   */
  media({ campaignIds, dateFrom, dateTo, from, to, json = true }) {
    const response = this.request({
      method: "GET",
      endpoint: json ? PerformanceMethods.MEDIA_JSON : PerformanceMethods.MEDIA,
      contentType: json ? "application/json" : "text/csv",
      params: {
        campaignIds: campaignIds ? campaignIds.join(",") : null,
        from: from || null,
        to: to || null,
        dateFrom: dateFrom || null,
        dateTo: dateTo || null,
      },
    });

    return response;
  }

  /**
   * Статистика по товарным кампаниям
   * @description  В запросе укажите временной промежуток с помощью полей from и to или dateFrom и dateTo.
   * Если заполнены все четыре поля, в ответе будет статистика по временному промежутку из полей dateFrom и dateTo.
   * @see {@link https://docs.ozon.ru/api/performance/#operation/ProductCampaignList Ozon Performance API}
   * @param {Array.<string>} [campaignIds] список идентификаторов кампаний, для которых необходимо вывести информацию
   * @param {string} [from] начальная дата периода отчёта в формате RFC 3339
   * @param {string} [to] конечная дата периода отчёта в формате RFC 3339
   * @param {string} [dateFrom] начальная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {string} [dateTo] конечная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {boolean} [json] тип отчета, по умолчанию csv
   */
  skuProduct({ campaignIds, dateFrom, dateTo, from, to, json = true }) {
    const response = this.request({
      method: "GET",
      contentType: json ? "application/json" : "text/csv",
      endpoint: json
        ? PerformanceMethods.SKU_PRODUCT_JSON
        : PerformanceMethods.SKU_PRODUCT,
      params: {
        campaignIds: campaignIds ? campaignIds.join(",") : null,
        from: from || null,
        to: to || null,
        dateFrom: dateFrom || null,
        dateTo: dateTo || null,
      },
    });

    return response;
  }

  /**
   * Статистика по расходу кампаний
   * @description Если в запросе не указаны значения полей dateFrom и dateTo, то в ответе будет статистика за последние 7 дней.
   * @see {@link https://docs.ozon.ru/api/performance/#operation/GetCampaignExpense Ozon Performance API}
   * @param {Array.<string>} [campaignIds] список идентификаторов кампаний, для которых необходимо вывести информацию
   * @param {string} [dateFrom] начальная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {string} [dateTo] конечная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {boolean} [json] тип отчета, по умолчанию csv
   */
  expense({ campaignIds, dateFrom, dateTo, json = true }) {
    const response = this.request({
      method: "GET",
      contentType: json ? "application/json" : "text/csv",
      endpoint: json
        ? PerformanceMethods.EXPENSE_JSON
        : PerformanceMethods.EXPENSE,
      params: {
        campaignIds: campaignIds ? campaignIds.join(",") : null,
        dateFrom: dateFrom || null,
        dateTo: dateTo || null,
      },
    });

    return response;
  }

  /**
   * Дневная статистика по кампаниям
   * @description Если в запросе не указаны значения полей dateFrom и dateTo, то в ответе будет статистика за последние 7 дней.
   * @see {@link https://docs.ozon.ru/api/performance/#operation/GetCampaignDailyStats Ozon Performance API}
   * @param {Array.<string>} [campaignIds] список идентификаторов кампаний, для которых необходимо вывести информацию
   * @param {string} [dateFrom] начальная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {string} [dateTo] конечная дата периода отчёта в формате ГГГГ-ММ-ДД
   * @param {boolean} [json] тип отчета, по умолчанию csv
   */
  daily({ campaignIds, dateFrom, dateTo, json = true }) {
    const response = this.request({
      method: "GET",
      endpoint: json ? PerformanceMethods.DAYLY_JSON : PerformanceMethods.DAYLY,
      contentType: json ? "application/json" : "text/csv",
      params: {
        campaignIds: campaignIds ? campaignIds.join(",") : null,
        dateFrom: dateFrom || null,
        dateTo: dateTo || null,
      },
    });

    return response;
  }

  // Отчёт с аналитикой внешнего трафика
  vendors({ dateFrom, dateTo, type }) {
    let response = this.request({
      endpoint: PerformanceMethods.VENDORS,
      body: {
        dateFrom: dateFrom, // Дата должна быть не ранее 1 января 2022 года.
        dateTo: dateTo || null, // за 3 месяца с даты, указанной в dateFrom
        type: type || vendorTypes.ORDERS,
      },
    });

    if (response) response = JSON.parse(response);
    if (this.requestLog) console.log(JSON.stringify(response, null, 5));
    return response?.UUID;
  }
}

/**
 * Creates a new instance of the Ozon Performance API.
 *
 * @param {Object} options - The configuration options for the API.
 * @param {string} options.client_id - The client ID for authentication.
 * @param {string} options.client_secret - The client secret for authentication.
 * @param {string} [options.access_token]
 * @param {string} [options.token_type]
 * @param {object} [options.service]
 * @param {boolean} [options.requestLog] - Whether to log each API request.
 * @return {Performance} The new instance of the Performance API.
 */
function performanceApi(options) {
  const {
    client_id,
    client_secret,
    access_token,
    token_type,
    service,
    requestLog,
  } = options;

  if (client_id && client_secret && !service) {
    // console.log("1 Получение токена доступа...");
    const credentials = getPerformanceCredentials(
      client_id,
      client_secret,
      requestLog,
    );
    return new Performance({
      ...credentials,
      client_id,
      client_secret,
      // service,
      requestLog,
    });
  }

  if (access_token && token_type && !service) {
    // console.log("2 есть access_token");
    return new Performance({
      access_token,
      token_type,
      // service,
      requestLog,
    });
  }

  // console.log("3 вариант");
  return new Performance({
    client_id,
    client_secret,
    access_token,
    token_type,
    service,
    requestLog,
  });
}

// ###########################################################################################################
// ФУНКЦИИ ВАЛИДАЦИИ
// ###########################################################################################################

function validateAut(credentials) {
  const { access_token, token_type, client_id, client_secret } = credentials;

  validateCredentials(client_id, client_secret);
  validateClientId(client_id);
  validateClientSecret(client_secret);
  validateAcsess(access_token);

  return true;
}

function validateAcsess(access_token) {
  if (!access_token) {
    throw new Error(
      `\nОшибка при получении доступа.\n
      Обратитесь в поддержку: https://t.me/nosaev_m.\n`,
    );
  }

  return true;
}

function validateCredentials(client_id, client_secret) {
  if (!(client_id && client_secret)) {
    throw new Error(
      `\nДобавьте Client ID и Client Secret:\n⚙️ Настройки > (🔑 Добавить ключи API) 🔑 Performance API.\n
      Подробнее: https://docs.ozon.ru/api/performance/#tag/Intro\n`,
    );
  }

  return true;
}

function validateClientId(client_id) {
  const regex = /^\d{1,20}-\d{1,20}@advertising\.performance\.ozon\.ru$/;
  if (!regex.test(client_id)) {
    throw new Error(`\nНе верный Client ID:
  ${client_id}
  Должен быть в формате:
  xxxxxxxx-xxxxxxxxxxxxxxxx@advertising.performance.ozon.ru\n
  Подробнее: https://docs.ozon.ru/api/performance/#tag/Intro\n`);
  }

  return true;
}

function validateClientSecret(client_secret) {
  // Check if token is not a string
  if (typeof client_secret !== "string") {
    throw new ValidationError(
      `\nClient Secret недействителен! Должен быть тип «str», у вас тип ${typeof client_secret}.\nПодробнее: https://docs.ozon.ru/api/performance/#tag/Intro\n`,
    );
  }

  // Check if token contains spaces
  if (client_secret.includes(" ")) {
    throw new ValidationError(
      `\nClient Secret недействителен! Не может содержать пробелов.\nПодробнее: https://docs.ozon.ru/api/performance/#tag/Intro\n`,
    );
  }

  // Return true if token is valid
  return true;
}

// ###########################################################################################################
// JSON ФУНКЦИИ
// ###########################################################################################################

/**
 * Retrieves performance credentials for the client using the provided client ID and client secret.
 *
 * @param {string} client_id - The client ID for authentication
 * @param {string} client_secret - The client secret for authentication
 * @param {boolean} requestLog - Indicates whether to log the request or not
 * @return {object} The response containing the performance credentials
 */
function getPerformanceCredentials(client_id, client_secret, requestLog) {
  const url = PerformanceMethods.GET_TOKEN;

  const options = {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
    },
    payload: JSON.stringify({
      client_id,
      client_secret,
      grant_type: "client_credentials",
    }),
    muteHttpExceptions: true,
    host: url.match(/(https?:\/\/[^\/]+)\//i)[1],
  };

  const response = JSON.parse(UrlFetchApp.fetch(url, options));
  if (requestLog)
    console.log(
      "get new credentials (no service) >>>",
      JSON.stringify(response, null, 2),
    );
  return response;
}
