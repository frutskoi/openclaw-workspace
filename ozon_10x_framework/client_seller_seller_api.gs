/**
 * Обёртка для работы с Ozon Seller API в Google Apps Script
 * @description Предоставляет удобный интерфейс для работы с API Ozon в среде Google Apps Script
 * {@link https://docs.ozon.ru/api/seller/ Ozon Seller API}
 * @author Mikhail Nosaev <m.nosaev@gmail.com>
 * @see {@link https://t.me/nosaev_m Telegram } разработка Google таблиц и GAS скриптов
 * @license MIT
 */
class Seller extends _Client {
  /**
   * Создает экземпляр класса Seller
   * @constructor
   * @param {Object} options - Параметры инициализации
   * @param {number|string} options.clientId - Client ID в формате: 12xxxxx
   * @param {string} options.apiKey - API-ключ в формате: d5bc0xxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   * @param {boolean} [options.useTestCircuit=false] - Использовать тестовый API с демо-данными
   * @param {boolean} [options.requestLog=false] - Печать URL и OPTIONS запроса при выполнении
   * @param {string} [options.service] - Название сервиса
   * @throws {Error} Если не указан clientId или apiKey
   */
  constructor({
    clientId,
    apiKey,
    useTestCircuit = false,
    requestLog = false,
    service,
  } = {}) {
    // Проверяем обязательные параметры перед вызовом родительского конструктора
    if (!clientId || !apiKey) {
      throw new Error("Не указан clientId и apiKey обязательны");
    }
    // Вызываем родительский конструктор
    super({ clientId, apiKey, useTestCircuit, requestLog, service });

    this.ItemsInAct = ItemsInAct; // для акта
    this.ItemUpdatePrices = ItemUpdatePrices; // для изменения цен
    this.ItemUpdateStocksByWarehousesFbs = ItemUpdateStocksByWarehousesFbs; // для изменения остатков на складах FBS
    this.ItemActionActivate = ItemActionActivate; // для добавления товаров в доступную акцию
    this.ItemActionDiscountsTaskApprove = ItemActionDiscountsTaskApprove; // для согласования заявки на скидку
    this.ItemActionDiscountsTaskDecline = ItemActionDiscountsTaskDecline; // для отклонения заявки на скидку
    this.ProductExemplar = ProductExemplar; // для сборки отправлений FBS
    this.OrderBody = OrderBody; // для сборки отправлений FBO

    // Если указан тестовый режим, сразу включаем его
    if (useTestCircuit) {
      this.useTestCircuit();
    }
  }

  /**
   * Получает информацию о текущей конфигурации класса
   * @returns {Object} Объект с информацией о конфигурации
   */
  info() {
    const info = {
      description: "Методы Ozon Seller API",
      baseUrl: this.baseUrl,
      methods: this.getMethods(Seller),
      isTestMode: this.baseUrl === TestCircuit.baseUrl,
    };
    return console.log(info);
  }

  /**
   * Переключает API в тестовый режим
   * @description Заменяет учетные данные и URL на тестовые
   */
  useTestCircuit() {
    this.clientId_ = String(TestCircuit.clientId);
    this.apiKey_ = TestCircuit.apiKey;
    this.baseUrl = TestCircuit.baseUrl;
  }

  // ###########################################################################################################
  // КЛЮЧИ API
  // ###########################################################################################################

  /**
   * Получить список ролей и методов по API-ключу
   * @description Метод для получения информации и ролях и методах, привязанных к API-ключу.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/AccessAPI_RolesByToken Ozon Seller API}
   */
  apiKeyRoles() {
    const response = this.request({
      endpoint: Methods.API_KEYS.ROLES,
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response) || []
      : [];
  }

  /**
   * Информация о кабинете продавца
   * @see {@link https://docs.ozon.ru/api/seller/#operation/SellerAPI_SellerInfo Ozon Seller API}
   */
  infoSeller() {
    const response = this.request({
      endpoint: Methods.INFO.SELLER,
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response) || {}
      : {};
  }

  /**
   * Информация о подключении Ozon Логистики
   * @see {@link https://docs.ozon.ru/api/seller/#operation/SellerAPI_SellerOzonLogisticsInfo Ozon Seller API}
   */
  infoLogistic() {
    const response = this.request({
      endpoint: Methods.INFO.LOGOSTIC,
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response) || {}
      : {};
  }

  // ###########################################################################################################
  // СХЕМА FBO
  // ###########################################################################################################

  /**
   * Список отправлений FBO
   * @description Возвращает список отправлений за указанный период времени.
   * Дополнительно можно отфильтровать отправления по их статусу.
   * @see {@link https://docs.ozon.ru/api/seller/?__rr=1&abt_att=1#operation/PostingFboList Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {Date} [params.since] - Дата начала периода
   * @param {Date} [params.to] - Дата окончания периода
   * @param {[string]} [order_numbers] - Номера заказов, к которым относятся отправления (не более 1000)
   * @param {[string]} [posting_numbers] - Идентификаторы отправлений (не более 1000)
   * @param {[FboPostingStatus|string]} [params.statuses] - Статусы отправлений, по умолчанию - все
   * @param {boolean} [params.analytics_data] - Включить аналитические данные, по умолчанию - false
   * @param {boolean} [params.financial_data] - Включить финансовые данные, по умолчанию - false
   * @param {boolean} [params.legal_info] - Включить юридическую информацию, по умолчанию - false
   * @param {boolean} [params.translit] - Транслитерация данных, по умолчанию - false
   * @param {string} [params.cursor] - Указатель для выборки следующих данных
   * @param {number} [params.limit=100] - Количество записей в ответе (максимум 100)
   * @param {Dir} [params.dir=ASC] - Направление сортировки, по умолчанию - ASC
   * @returns {Array} Массив отправлений
   */
  fboPostingList({
    since = filterDateFromStartYear,
    to = filterDateTomorrow,
    order_numbers = null,
    posting_numbers = null,
    statuses = null,
    analytics_data = null,
    financial_data = null,
    legal_info = null,
    translit = false,
    cursor = null,
    limit = 100,
    sort_dir = Dir.ASC,
  } = {}) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_LIMIT = 100;
    const pageLimit = Math.min(limit, MAX_LIMIT);
    let requestCount = 1;

    do {
      const response = this.request({
        endpoint: Methods.FBO.POSTING.LIST,
        body: {
          sort_dir,
          filter: {
            since,
            to,
            statuses,
            order_numbers,
            posting_numbers,
          },
          limit: pageLimit,
          cursor,
          translit,
          with: {
            analytics_data,
            financial_data,
            legal_info,
          },
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response.getContentText("UTF-8"));
        const postings = main?.postings || [];
        const len = postings.length;

        if (len) result.push(...postings);

        console.log(
          `Запрос: ${requestCount} строк: ${len} всего: ${result.length}`,
        );
        // Проверяем условия выхода
        if (len < pageLimit || !main?.has_next) {
          break;
        }

        cursor = main.cursor;
        requestCount++;
      }
    } while (true);
    return result;
  }

  /**
   * Информация об одном отправлении FBO
   * @description Возвращает информацию об отправлении по его идентификатору
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_GetFboPosting Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {string} params.posting_number - ID отправления
   * @param {boolean} [params.analytics_data] - Включить аналитические данные, по умолчанию - false
   * @param {boolean} [params.financial_data] - Включить финансовые данные, по умолчанию - false
   * @param {boolean} [params.legal_info] - Включить юридическую информацию, по умолчанию - false
   * @param {boolean} [params.translit] - Транслитерация данных, по умолчанию - false
   */
  fboPostingGetByPostingNumber({
    posting_number,
    analytics_data = null,
    financial_data = null,
    legal_info = null,
    translit = null,
  }) {
    if (!posting_number)
      throw new Error("posting_number номер отправления обязателен");

    const response = this.request({
      endpoint: Methods.FBO.POSTING.GET,
      body: {
        posting_number,
        translit,
        with: {
          analytics_data,
          financial_data,
          legal_info,
        },
      },
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.result || {}
      : {};
  }

  /**
   * Причины отмены отправлений по схеме FBO
   * @description Возвращает список причин отмены для всех FBO-отправлений.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_GetPostingFboCancelReasonList Ozon Seller API}
   *
   */
  fboPostingCancelReasonList() {
    const response = this.request({
      endpoint: Methods.FBO.POSTING.CANCEL_REASON_LIST,
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.result || []
      : [];
  }

  /**
   * Информация о кластерах и их складах FBO
   * @param {Object} params - Параметры запроса
   * @param {Array<string>} [params.cluster_ids] - ID кластеров
   * @param {ClusterType} [params.cluster_type] - тип кластера, по умолчанию - CLUSTER_TYPE_OZON
   */
  fboClusterList({
    cluster_ids = null,
    cluster_type = ClusterType.CLUSTER_TYPE_OZON,
  }) {
    const response = this.request({
      endpoint: Methods.FBO.CLUSTER_LIST,
      body: {
        cluster_ids,
        cluster_type,
      },
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.clusters || []
      : [];
  }

  /**
   * Получить информацию о макролокальных кластерах FBO
   */
  fboClusterMacroList() {
    const response = this.request({
      endpoint: Methods.FBO.CLUSTER_MACRO_LIST,
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.result || []
      : [];
  }

  // ###########################################################################################################
  // СХЕМЫ FBS И rFBS
  // ###########################################################################################################

  /**
   * Список необработанных отправлений (версия 4)
   * @description Возвращает список необработанных отправлений с возможностью фильтрации
   * @see {@link https://docs.ozon.ru/api/seller/?__rr=1&abt_att=1#operation/PostingFbsUnfulfilledList Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {Date} [params.cutoff_from] - Дата начала периода отсечки
   * @param {Date} [params.cutoff_to] - Дата окончания периода отсечки
   * @param {Date} [params.delivering_date_from] - Дата начала периода доставки
   * @param {Date} [params.delivering_date_to] - Дата окончания периода доставки
   * @param {number} [params.delivery_method_ids] - IDs методов доставки (не более 1000)
   * @param {Date} [params.changed_status_from] - Дата начала изменения статуса
   * @param {Date} [params.changed_status_to] - Дата окончания изменения статуса
   * @param {number} [params.provider_ids] - IDs поставщиков (не более 1000)
   * @param {number} [params.warehouse_ids] - IDs складов (не более 1000)
   * @param {[FbsUnfulfilledStatus|string]} [params.statuses] - Статусы отправлений
   * @param {boolean} [params.analytics_data] - Включить аналитические данные, по умолчанию - false
   * @param {boolean} [params.financial_data] - Включить финансовые данные, по умолчанию - false
   * @param {boolean} [params.legal_info] - Включить юридическую информацию, по умолчанию - false
   * @param {boolean} [params.barcodes=true] - Включить штрих-коды, по умолчанию - true
   * @param {boolean} [params.translit=false] - Транслитерация данных, по умолчанию - false
   * @param {number} [params.cursor] - Указатель для выборки следующих данных
   * @param {number} [params.limit=100] - Количество записей в ответе (максимум 100)
   * @param {Dir} [params.sort_dir=ASC] - Направление сортировки
   * @returns {Array} Массив необработанных отправлений
   */
  fbsUnfulfilledList({
    cutoff_from = null,
    cutoff_to = null,
    delivering_date_from = null,
    delivering_date_to = null,
    delivery_method_ids = null,
    changed_status_from = null,
    changed_status_to = null,
    provider_ids = null,
    statuses = null,
    warehouse_ids = null,
    analytics_data = null,
    financial_data = null,
    legal_info = null,
    barcodes = true,
    translit = false,
    cursor = null,
    limit = 100,
    sort_dir = Dir.ASC,
  } = {}) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_LIMIT = 100;
    const pageLimit = Math.min(limit, MAX_LIMIT);
    let requestCount = 1;

    do {
      const response = this.request({
        endpoint: Methods.FBS.POSTING.UNFULFILLED_LIST,
        body: {
          dir: sort_dir,
          filter: {
            cutoff_from,
            cutoff_to,
            delivering_date_from,
            delivering_date_to,
            statuses,
            last_changed_status_date: {
              from: changed_status_from,
              to: changed_status_to,
            },
            delivery_method_ids,
            provider_ids,
            warehouse_ids,
          },
          limit: pageLimit,
          cursor,
          translit,
          with: {
            analytics_data,
            financial_data,
            legal_info,
            barcodes,
          },
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response.getContentText("UTF-8"));
        const postings = main?.postings || [];
        const len = postings.length;

        if (len) result.push(...postings);

        console.log(
          `Запрос: ${requestCount} строк: ${len} всего: ${result.length}`,
        );
        // Проверяем условия выхода
        if (len < pageLimit || !main?.has_next) {
          break;
        }

        cursor = main.cursor;
        requestCount++;
      }
    } while (true);
    return result;
  }

  /**
   * Список отправлений (версия 4)
   * @description Возвращает список отправлений за указанный период времени — он должен быть не больше одного года.
   * @see {@link https://docs.ozon.ru/api/seller/?__rr=1&abt_att=1#operation/PostingFbsList Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {Date} [params.since] - Дата начала периода
   * @param {Date} [params.to] - Дата окончания периода
   * @param {Date} [params.changed_status_from] - Дата начала изменения статуса
   * @param {Date} [params.changed_status_to] - Дата окончания изменения статуса
   * @param {string} [params.order_id] - ID заказа
   * @param {[string]} [order_numbers] - Номера заказов, к которым относятся отправления (не более 1000)
   * @param {[number]} [params.provider_ids] - IDs поставщика (не более 1000)
   * @param {[number]} [params.delivery_method_ids] - IDs службы доставки (не более 1000)
   * @param {boolean} [params.is_blr_traceable] - Товар отслеживаемый
   * @param {[number]} [params.warehouse_ids] - IDs складов (не более 1000)
   * @param {[FbsPostingStatus|string]} [params.statuses] - Статусы отправлений, по умолчанию - все
   * @param {boolean} [params.analytics_data] - Включить аналитические данные, по умолчанию - false
   * @param {boolean} [params.financial_data] - Включить финансовые данные, по умолчанию - false
   * @param {boolean} [params.legal_info] - Включить юридическую информацию, по умолчанию - false
   * @param {boolean} [params.barcodes=true] - Включить штрих-коды, по умолчанию - true
   * @param {boolean} [params.translit=false] - Транслитерация данных, по умолчанию - false
   * @param {number} [params.cursor] - Указатель для выборки следующих данных
   * @param {number} [params.limit=100] - Количество записей в ответе (максимум 100)
   * @param {Dir} [params.sort_dir=ASC] - Направление сортировки
   * @returns {Array} Массив отправлений
   */
  fbsPostingList({
    since = filterDateFromStartYear,
    to = filterDateToNow,
    changed_status_from = null,
    changed_status_to = null,
    order_id = null,
    order_numbers = null,
    provider_ids = null,
    delivery_method_ids = null,
    is_blr_traceable = null,
    warehouse_ids = null,
    statuses = null,
    analytics_data = null,
    financial_data = null,
    legal_info = null,
    barcodes = true,
    translit = false,
    cursor = null,
    limit = 100,
    sort_dir = Dir.ASC,
  } = {}) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_LIMIT = 100;
    const pageLimit = Math.min(limit, MAX_LIMIT);
    let requestCount = 1;

    do {
      const response = this.request({
        endpoint: Methods.FBS.POSTING.LIST,
        body: {
          sort_dir,
          filter: {
            since,
            to,
            statuses,
            last_changed_status_date: {
              from: changed_status_from,
              to: changed_status_to,
            },
            order_id,
            order_numbers,
            provider_ids,
            delivery_method_ids,
            is_blr_traceable,
            warehouse_ids,
          },
          limit: pageLimit,
          cursor,
          translit,
          with: {
            analytics_data,
            financial_data,
            legal_info,
            barcodes,
          },
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response.getContentText("UTF-8"));
        const postings = main?.postings || [];
        const len = postings.length;

        if (len) result.push(...postings);

        console.log(
          `Запрос: ${requestCount} строк: ${len} всего: ${result.length}`,
        );
        // Проверяем условия выхода
        if (len < pageLimit || !main?.has_next) {
          break;
        }

        cursor = main.cursor;
        requestCount++;
      }
    } while (true);
    return result;
  }

  /**
   * Получить информацию об отправлении по идентификатору
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_GetFbsPostingV3 Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {string} params.posting_number - ID отправления
   * @param {boolean} [params.product_exemplars] - Получить товарные экземпляры
   * @param {boolean} [params.related_postings] - Получить связанные отправления
   * @param {boolean} [params.analytics_data] - Включить аналитические данные, по умолчанию - false
   * @param {boolean} [params.financial_data] - Включить финансовые данные, по умолчанию - false
   * @param {boolean} [params.legal_info] - Включить юридическую информацию, по умолчанию - false
   * @param {boolean} [params.barcodes=true] - Включить штрих-коды, по умолчанию - true
   * @param {boolean} [params.translit=false] - Транслитерация данных, по умолчанию - false
   */
  fbsPostingGetByPostingNumber({
    posting_number,
    analytics_data = null,
    financial_data = null,
    legal_info = null,
    barcodes = true,
    translit = false,
    product_exemplars,
    related_postings,
  }) {
    if (!posting_number)
      throw new Error("posting_number номер отправления обязателен");

    const response = this.request({
      endpoint: Methods.FBS.POSTING.GET_BY_POSTING_NUMBER,
      body: {
        posting_number: String(posting_number),
        with: {
          analytics_data,
          financial_data,
          legal_info,
          barcodes,
          translit,
          product_exemplars,
          related_postings,
        },
      },
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.result || {}
      : {};
  }

  /**
   * Получить информацию об отправлении по штрихкоду
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_GetFbsPostingByBarcode Ozon Seller API}
   * @param {string} barcode - barcode товара
   */
  fbsPostingGetByBarcode(barcode) {
    if (!barcode) throw new Error("barcode обязателен");

    const response = this.request({
      endpoint: Methods.FBS.POSTING.GET_BY_BARCODE,
      body: {
        barcode: String(barcode),
      },
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.result || {}
      : {};
  }

  /**
   * Причины отмены отправлений по схеме FBS
   * @description Возвращает список причин отмены для всех отправлений..
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_GetPostingFbsCancelReasonList Ozon Seller API}
   */
  fbsPostingCancelReasonList() {
    const response = this.request({
      endpoint: Methods.FBS.POSTING.CANCEL_REASON_LIST,
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.result || []
      : [];
  }

  /**
   * Список доступных стран-изготовителей
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_ListCountryProductFbsPostingV2 Ozon Seller API}
   * @param {string} name_search фильтрация по строке
   */
  fbsPostingProductCountryList(name_search) {
    const response = this.request({
      endpoint: Methods.FBS.POSTING.PRODUCT_COUNTRY_LIST,
      body: {
        name_search,
      },
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.result || []
      : [];
  }

  /**
   * Добавить информацию о стране-изготовителе товара
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_SetCountryProductFbsPostingV2 Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {string} params.ountry_iso_code - Двухбуквенный код добавляемой страны по стандарту ISO_3166-1 (/v2/posting/fbs/product/country/list)
   * @param {string} params.posting_number - Номер отправления
   * @param {number} params.product_id - ID продукта
   */
  fbsPostingProductCountrySet({
    country_iso_code,
    posting_number,
    product_id,
  }) {
    if (!(country_iso_code && posting_number && product_id))
      throw new Error(
        "country_iso_code, posting_number, product_id обязателены",
      );

    const response = this.request({
      endpoint: Methods.FBS.POSTING.PRODUCT_COUNTRY_SET,
      body: {
        country_iso_code: String(country_iso_code),
        posting_number: String(posting_number),
        product_id: Number(product_id),
      },
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200 ? JSON.parse(response) : {};
  }

  // ###########################################################################################################
  // СБОРКА ЗАКАЗОВ
  // ###########################################################################################################

  /**
   * Валидация кодов маркировки
   * @description Метод для проверки кодов на соответствие требованиям системы «Честный ЗНАК» по количеству и составу символов.
   * Если у вас нет номера грузовой таможенной декларации (ГТД), вы можете его не указывать.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_FbsPostingProductExemplarValidate Ozon Seller API}
   * @param {ProductExemplar} obj type "validate", posting_number, products: [{ product_id, exemplars: [{ gtd, mandatory_mark, jw_uin, rnpt}]}]
   */
  fbsPostingProductExemplarValidate(obj) {
    let response;
    do {
      response = this.request({
        endpoint: Methods.DIGITAL_CODES.PRODUCT_EXEMPLAR_VALIDATE,
        body: obj,
      });
    } while (this.HTTP_RESPONSE_STATUS_CODE !== 200);
    return JSON.parse(response)?.result;
  }

  /**
   * Проверить и сохранить данные экземпляров
   * @description Асинхронный метод:
   * - для проверки наличия экземпляров в обороте в системе «Честный ЗНАК»;
   * - для сохранения данных экземпляров.
   *
   * Чтобы получить результаты проверок, используйте метод /v4/fbs/posting/product/exemplar/status.
   * При необходимости укажите номер грузовой таможенной декларации в параметре gtd.
   * Если его нет, передайте значение is_gtd_absent = true.
   * Если у вас несколько одинаковых товаров в отправлении, укажите один product_id и
   * массив exemplars для каждого товара из отправления.
   * Всегда передавайте полный набор данных по экземплярам и продуктам.
   * Например, в вашей системе 10 экземпляров. Вы передали их для проверки и сохранения.
   * Потом добавили в своей системе ещё 60 экземпляров.
   * При повторной передаче экземпляров для проверки и сохранения укажите все экземпляры: и старые, и только что добавленные.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_SetProductExemplar Ozon Seller API}
   * @param {ProductExemplar} obj type "set", posting_number, products: [{ product_id, exemplars: [{ gtd, mandatory_mark, jw_uin, rnpt}]}]
   */
  fbsPostingProductExemplarSet(obj) {
    let response;
    do {
      response = this.request({
        endpoint: Methods.DIGITAL_CODES.PRODUCT_EXEMPLAR_SET_V4,
        body: obj,
      });
    } while (this.HTTP_RESPONSE_STATUS_CODE !== 200);
    return JSON.parse(response)?.result;
  }

  /**
   * Получить статус проверки экземпляров
   * @description Метод для получения статусов проверки экземпляров, переданных в методе /v4/fbs/posting/product/exemplar/set.
   * Также возвращает данные по этим экземплярам.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_GetProductExemplarStatus Ozon Seller API}
   * @param {string} posting_number номер отправления
   */
  fbsPostingProductExemplarStatus(posting_number) {
    let response;
    do {
      response = this.request({
        endpoint: Methods.DIGITAL_CODES.PRODUCT_EXEMPLAR_STATUS,
        body: {
          posting_number: posting_number,
        },
      });
    } while (this.HTTP_RESPONSE_STATUS_CODE !== 200);
    return JSON.parse(response);
  }

  /**
   * Собрать заказ (версия 4)
   * @description Делит заказ на отправления и переводит его в статус awaiting_deliver.
   * Каждый элемент в packages может содержать несколько элементов products или отправлений.
   * Каждый элемент в products — это товар, включённый в данное отправление.
   * Разделить заказ нужно, если:
   * - товары не помещаются в одну упаковку,
   * - товары нельзя сложить в одну упаковку.
   *
   * Чтобы внести информацию по экземплярам, используйте метод /v5/fbs/posting/product/exemplar/set.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_ShipFbsPostingV4 Ozon Seller API}
   * @param {object} obj packages, posting_number
   */
  shipPostingV4(obj, requestsPerSecond) {
    let response;
    do {
      response = this.request({
        endpoint: Methods.DIGITAL_CODES.SHIP,
        body: obj,
      });
      if (requestsPerSecond)
        Utilities.sleep(1000 / Number(requestsPerSecond) || 2);
    } while (this.HTTP_RESPONSE_STATUS_CODE !== 200);
    return JSON.parse(response)?.result;
  }

  /** НУЖНА ПРОВЕРКА !!!!
   * Частичная сборка отправления (версия 4)
   * @description Если передать часть продуктов из отправления, то первичное отправление разделится на две части.
   * В первичном несобранном отправлении останется часть продуктов, которую не передали в запросе.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_ShipFbsPostingPackage Ozon Seller API}
   * @param {object} obj packages, posting_number
   */
  shipPostingPackageV4(obj, requestsPerSecond) {
    let response;
    do {
      response = this.request({
        endpoint: Methods.DIGITAL_CODES.SHIP_PACKEGE,
        body: obj,
      });

      if (requestsPerSecond)
        Utilities.sleep(1000 / Number(requestsPerSecond) || 2);
    } while (this.HTTP_RESPONSE_STATUS_CODE !== 200);
    return JSON.parse(response);
  }

  // ###########################################################################################################
  // ОТПРАВЛЕНИЯ
  // ###########################################################################################################

  /**
   * Напечатать этикетку
   * @description Генерирует PDF-файл с маркировкой для указанных отправлений. В одном запросе можно передать не больше 20 идентификаторов.
   *
   * Если хотя бы для одного отправления возникнет ошибка, маркировка не будет подготовлена для всех отправлений в запросе.
   *
   * Ошибка: The next postings aren't ready означает, что маркировка ещё не готова, повторить запрос позднее.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_PostingFBSPackageLabel Ozon Seller API}
   * @param {Array.<string>} posting_number номера отправлений, для которых нужны этикетки
   */
  fbsPostingPackageLabel(posting_number) {
    return this.request({
      endpoint: Methods.FBS.POSTING.PACKAGE_LABEL.GET,
      body: {
        posting_number,
      },
    });
  }

  /**
   * Напечатать этикетку
   * @description Генерирует PDF-файл с маркировкой для указанных отправлений. В одном запросе можно передать не больше 20 идентификаторов.
   *
   * Если хотя бы для одного отправления возникнет ошибка, маркировка не будет подготовлена для всех отправлений в запросе.
   *
   * Ошибка: The next postings aren't ready означает, что маркировка ещё не готова, повторить запрос позднее.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_PostingFBSPackageLabel Ozon Seller API}
   * @param {Array.<string>} posting_number номера отправлений, для которых нужны этикетки
   */
  async fbsPostingPackageLabeslAsync(...posting_number) {
    return new Promise((resolve, reject) => {
      if (Array.isArray(posting_number[0])) posting_number = posting_number[0];
      const response = this.request({
        endpoint: Methods.FBS.POSTING.PACKAGE_LABEL.GET,
        body: {
          posting_number,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE in this.HTTP_CODES.SUCCESS)
        resolve(response);
      else reject(response);
    });
  }

  /**
   * Создать задание на выгрузку этикеток
   * @description Метод для создания задания на асинхронное формирование этикеток.
   * Для получения этикеток, созданных в результате вызова метода, используйте /v1/posting/fbs/package-label/get.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_CreateLabelBatch Ozon Seller API}
   * @param {Array.<string>} posting_number номера отправлений, для которых нужны этикетки
   */
  fbsPostingPackageLabelsLoadCreate(posting_number) {
    const response = this.request({
      endpoint: Methods.FBS.POSTING.PACKAGE_LABEL.TASK_LOAD_CREATE,
      body: {
        posting_number,
      },
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.result?.task_id
      : null;
  }

  /**
   * Создать задание на формирование этикеток
   * @description Метод для создания задания на асинхронное формирование этикеток.
   * Метод может вернуть несколько заданий: на формирование маленькой и большой этикетки.
   * Для получения этикеток, созданных в результате вызова метода, используйте /v1/posting/fbs/package-label/get.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_CreateLabelBatchV2 Ozon Seller API}
   * @param {Array.<string>} posting_number номера отправлений, для которых нужны этикетки
   */
  fbsPostingPackageLabelsCreate(posting_number) {
    const response = this.request({
      endpoint: Methods.FBS.POSTING.PACKAGE_LABEL.CREATE,
      body: {
        posting_number,
      },
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.result?.tasks || []
      : [];
  }

  /**
   * Получить файл с этикетками
   * @description Метод для получения этикеток после вызова /v1/posting/fbs/package-label/create.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_PostingFBSPackageLabel Ozon Seller API}
   * @param {number} task_id номер задания на формирование этикеток из ответа метода /v1/posting/fbs/package-label/create.
   */
  fbsPostingPackageLabelGet(task_id) {
    const response = this.request({
      endpoint: Methods.FBS.POSTING.PACKAGE_LABEL.GET_FILE,
      body: {
        task_id,
      },
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.result || {}
      : {};
  }

  /**
   * Подтвердить отгрузку и создать документы
   * @description Запускает процедуру формирования передаточных документов: акта приёма-передачи и транспортной накладной
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_PostingFBSActCreate Ozon Seller API}
   * @param {Array.<number|string>} containers_count кол-во грузовых мест
   * Используйте параметр, если вы подключены к доверительной приёмке и отгружаете заказы грузовыми местами, иначе пропустите его
   * @param {Array.<number|string>} delivery_method_id идентификатор метода доставки
   * @param {Array.<number|string>} departure_date дата отгрузки
   * @return {number} номер задания на формирование документов из метода
   */
  fbsActCreate(arr) {
    const { containers_count, delivery_method_id, departure_date } =
      Array.isArray(arr[0]) ? arr[0] : arr;

    const response = this.request({
      endpoint: Methods.FBS.POSTING.ACT.CREATE,
      body: {
        containers_count: containers_count
          ? Number.parseInt(containers_count)
          : null,
        delivery_method_id: delivery_method_id
          ? Number.parseInt(delivery_method_id)
          : null,
        departure_date: departure_date ? String(departure_date) : null,
      },
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? Number.parseInt(JSON.parse(response)?.result?.id)
      : null;
  }

  /**
   * Список методов доставки и отгрузок
   * @description Метод для получения перевозок, для которых нужно распечатать акт приёма-передачи и транспортную накладную
   * @see {@link https://docs.ozon.ru/api/seller/#operation/CarriageAPI_CarriageDeliveryListV2 Ozon Seller API}
   * @param {number} delivery_method_id фильтр по методу доставки
   * @param {string} departure_date дата отгрузки, по умолчанию — текущая дата
   */
  fbsCarriageListGet(delivery_method_id, departure_date, cursor, limit = 1000) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_LIMIT = 1000;
    const pageLimit = Math.min(limit, MAX_LIMIT);

    do {
      const response = this.request({
        endpoint: Methods.FBS.POSTING.CARRIAGE_DELYVERY_LIST,
        body: {
          cursor,
          filter: {
            delivery_method_id,
            departure_date,
          },
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response);
        const methods = main?.methods || [];
        const len = methods.length;

        if (len) result.push(...methods);

        console.log(
          `Запрос: ${cursor || 1} строк: ${len} всего: ${result.length}`,
        );

        if (len < pageLimit || !main?.has_next) {
          break;
        }

        cursor = main.cursor;
      }
    } while (true);
    return result;
  }

  /**
   * Этикетки для грузового места
   * @description Метод создает этикетки для грузового места
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PostingAPI_PostingFBSActGetContainerLabels Ozon Seller API}
   * @param {number} id номер задания на формирование документов (также идентификатор перевозки) из метода POST /v2/posting/fbs/act/create
   */
  fbsContainerLabelsGet(id) {
    const response = this.request({
      endpoint: Methods.FBS.POSTING.CONTAINER_LABELS_GET,
      body: {
        id: Number.parseInt(id),
      },
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200 ? JSON.parse(response) : null;
  }

  // ###########################################################################################################
  // СКЛАДЫ
  // ###########################################################################################################

  /**
   * Список складов FBS и rFBS.
   * @description Возвращает список складов FBS и rFBS.
   * Чтобы получить список складов FBO, используйте метод /v1/cluster/list.
   * Метод можно использовать 1 раз в минуту.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/WarehouseAPI_WarehouseList Ozon Seller API}
   */
  warehouseList({ warehouse_ids, cursor, limit = 200 } = {}) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_LIMIT = 200;
    const pageLimit = Math.min(limit, MAX_LIMIT);

    do {
      const response = this.request({
        endpoint: Methods.WAREHOUSES.LIST,
        body: {
          warehouse_ids,
          cursor,
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response)?.result || [];
        const len = main.length;

        if (len) result.push(...main);

        console.log(
          `Запрос: ${cursor || 1} строк: ${len} всего: ${result.length}`,
        );

        // Проверяем условия выхода
        if (len < pageLimit || !main?.has_next) {
          break;
        }

        cursor = main.cursor;
      }
    } while (true);
    return result;
  }

  /**
   * Список методов доставки склада
   * @see {@link https://docs.ozon.ru/api/seller/#operation/WarehouseAPI_DeliveryMethodListV2 Ozon Seller API}
   */
  warehouseDeliveryMethodList({
    delivery_method_ids,
    provider_ids,
    status,
    warehouse_ids,
    sort_dir,
    cursor,
    limit = 100,
  }) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_LIMIT = 100;
    const pageLimit = Math.min(limit, MAX_LIMIT);

    do {
      const response = this.request({
        endpoint: Methods.WAREHOUSES.DELIVERY_METODS_LIST,
        body: {
          cursor,
          filter: {
            delivery_method_ids,
            provider_ids,
            status,
            warehouse_ids,
          },
          limit: pageLimit,
          sort_dir,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response);
        const delivery_methods = JSON.parse(response)?.delivery_methods || [];
        const len = delivery_methods.length;

        if (len) result.push(...delivery_methods);

        console.log(
          `Запрос: ${cursor || 1} строк: ${len} всего: ${result.length}`,
        );

        if (len < pageLimit || !main?.has_next) {
          break;
        }

        cursor = main.cursor;
      }
    } while (true);
    return result;
  }

  /**
   * Загруженность складов Ozon
   * @description Метод возвращает список активных складов Ozon с информацией об их средней загруженности на ближайшее время.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/SupplierAPI_SupplierAvailableWarehouses Ozon Seller API}
   */
  warehousesAvailable() {
    const response = this.request({
      method: "GET",
      endpoint: Methods.FBO.SUPPLIER_AVAILABLE_WAREHOUSES,
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.result || []
      : [];
  }

  // ###########################################################################################################
  // КВАНТЫ
  // ###########################################################################################################

  /**
   * Список эконом-товаров
   * @see {@link https://docs.ozon.ru/api/seller/#operation/QuantProductList Ozon Seller API}
   */
  quantProductList({ cursor = "", limit = 1000, visibility }) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_LIMIT = 1000;
    const pageLimit = Math.min(limit, MAX_LIMIT);

    do {
      const response = this.request({
        endpoint: Methods.FBS.QUANTS.PRODUCT_LIST,
        body: {
          cursor,
          limit: pageLimit,
          visibility: visibility || "ALL",
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response);
        const products = main?.products || [];
        const len = products.length;

        if (len) result.push(...products);

        console.log(
          `Запрос: ${cursor || 1} строк: ${len} всего: ${result.length}`,
        );

        cursor = main?.cursor;

        if (len < pageLimit || !cursor) {
          break;
        }
      }
    } while (true);
    return result;
  }

  /**
   * Информация об эконом-товаре
   * @see {@link https://docs.ozon.ru/api/seller/#operation/QuantGetInfo Ozon Seller API}
   */
  quantProductInfo(quant_code) {
    const response = this.request({
      endpoint: Methods.FBS.QUANTS.PRODUCT_INFO,
      body: {
        quant_code,
      },
    });

    return JSON.parse(response)?.items;
  }

  /**
   * Список квантов
   * @see {@link https://docs.ozon.ru/api/seller/#operation/QuantGetList Ozon Seller API}
   */
  quantList({
    cursor,
    created_at_from,
    created_at_to,
    cutoff_from,
    cutoff_to,
    limit,
    destination_place_id,
    inv_quant_ids,
    offer_id,
    sku_name,
    statuses,
    warehouse_id,
    sort,
    sort_dir,
  }) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_LIMIT = 1000;
    const pageLimit = Math.min(limit, MAX_LIMIT);

    do {
      const response = this.request({
        endpoint: Methods.FBS.QUANTS.LIST,
        body: {
          cursor,
          filter: {
            created_at: {
              from: created_at_from,
              to: created_at_to,
            },
            cutoff: {
              from: cutoff_from,
              to: cutoff_to,
            },
            destination_place_id,
            inv_quant_ids,
            offer_id,
            sku_name,
            statuses,
            warehouse_id,
          },
          limit: pageLimit,
          sort,
          sort_dir,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response)?.result;
        const quants = main?.quants || [];
        const len = quants.length;

        if (len) result.push(...quants);

        console.log(
          `Запрос: ${cursor || 1} строк: ${len} всего: ${result.length}`,
        );

        if (len < pageLimit || !main?.has_next) {
          break;
        }
        cursor = main?.cursor;
      }
    } while (true);
    return result;
  }

  /**
   * Информация о кванте и его отправлениях
   * @see {@link https://docs.ozon.ru/api/seller/#operation/QuantGet Ozon Seller API}
   */
  quantInfo(inv_quant_id) {
    const response = this.request({
      endpoint: Methods.FBS.QUANTS.INFO,
      body: {
        inv_quant_id,
      },
    });

    return JSON.parse(response)?.result;
  }

  // ###########################################################################################################
  // СТРАТЕГИИ ЦЕНООБРАЗОВАНИЯ
  // ###########################################################################################################

  /**
   * Список конкурентов
   * @description Метод для получения списка конкурентов — продавцов с похожими товарами в других интернет-магазинах и маркетплейсах.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/pricing_competitors Ozon Seller API}
   */
  pricingStrategyCompetitorsList({ page = 1, limit = 49 }) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 49;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.PRICING_STRATEGY.COMPETITORS_LIST,
        body: {
          page,
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response);
        const competitor = main?.competitor;
        const len = competitor.length;

        if (len) result.push(...competitor);

        console.log(`Запрос: ${page} строк: ${len} всего: ${result.length}`);

        if (len < pageLimit) {
          break;
        }

        page++;
      }
    } while (true);
    return result;
  }

  // ###########################################################################################################
  // ЗАГРУЗКА И ОБНОВЛЕНИЕ ТОВАРОВ
  // ###########################################################################################################

  /**
   * Список товаров
   * @param {Array.<string>} [offer_id] фильтр по offer_id, можно передавать список значений
   * @param {Array.<number>} [product_id] фильтр по product_id, можно передавать список значений до 1000
   * @param {ProductFilterVisibility} [visibility[] по умолчанию "ALL"
   * @param {string} last_id идентификатор последнего значения на странице
   * @param {number} limit кол-во значений на странице (min - 1, max - 1000), по умолчанию 1000
   */
  productsList({
    offer_id,
    product_id,
    visibility = ProductFilterVisibility.ALL,
    last_id = "",
    limit = 1000,
  }) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 1000;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.PRODUCTS.LIST,
        body: {
          filter: {
            offer_id,
            product_id,
            visibility,
          },
          last_id,
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response)?.result;
        const items = main?.items || [];
        const len = items.length;

        if (len) result.push(...items);

        console.log(
          `Получение по last_id: ${last_id || 0} строк: ${len} всего: ${
            result.length
          }`,
        );

        last_id = main?.last_id;
        if (len < pageLimit || !last_id) {
          break;
        }
      }
    } while (true);
    return result;
  }

  /**
   * Получить список товаров по идентификаторам
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ProductAPI_GetProductInfoListV2 Ozon Seller API}
   * @param {Array.<string>} [offer_id] идентификатор товара в системе продавца — артикул
   * @param {Array.<number>} [product_id] идентификатор товара
   * @param {Array.<number>} [sku] идентификатор товара в системе Ozon — SKU
   */
  productListInfo({ offer_id, product_id, sku }) {
    const response = this.request({
      endpoint: Methods.PRODUCTS.LIST_INFO,
      body: {
        offer_id,
        product_id,
        sku,
      },
    });

    return response ? JSON.parse(response)?.items || [] : [];
  }

  /**
   * Получить описание товара
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ProductAPI_GetProductInfoDescription Ozon Seller API}
   * @param {string} [offer_id] идентификатор товара в системе продавца — артикул
   * @param {number} [product_id] идентификатор товара
   */
  productDescription({ offer_id, product_id }) {
    const response = this.request({
      endpoint: Methods.PRODUCTS.DESCRIPTION,
      body: {
        offer_id: offer_id ? String(offer_id) : null,
        product_id: product_id ? Number(product_id) : null,
      },
    });

    return JSON.parse(response)?.result;
  }

  // ###########################################################################################################
  // ОСТАТКИ ТОВАРОВ
  // ###########################################################################################################

  /**
   * Информация о количестве товаров
   * @description Возвращает информацию о ĸол-ве товаров на сĸладах: сĸольĸо единиц есть в наличии, сĸольĸо зарезервировано поĸупателями.
   * При задании page и limit, начинать запросы с первой страницы, последовательно запрашивая следующие или ошибка: BadRequest
   * @param {Array.<string>} offer_id фильтр по offer_id, можно передавать список значений
   * @param {Array.<number>} product_id фильтр по product_id, можно передавать список значений до 1000
   * @param {ProductFilterVisibility} visibility по умолчанию "ALL"
   * @param {string} cursor идентификатор последнего значения на странице
   * @param {number} limit кол-во значений на странице (min - 1, max - 1000), по умолчанию 1000
   */
  stocks({
    offer_id,
    product_id,
    visibility = ProductFilterVisibility.ALL,
    created,
    exists,
    cursor,
    limit = 1000,
  }) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 1000;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.PRICES_STOCKS.STOCKS.INFO,
        body: {
          cursor,
          filter: {
            offer_id,
            product_id,
            visibility,
            with_quant: {
              created,
              exists,
            },
          },
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response);
        const items = main?.items || [];
        const len = items.length;

        if (len) result.push(...items);

        console.log(
          `Запрос: ${cursor || 1} строк: ${len} всего: ${result.length}`,
        );

        cursor = main?.cursor;
        if (len < pageLimit || !cursor) {
          break;
        }
      }
    } while (true);
    return result;
  }

  /**
   * Информация об остатках на складах продавца (FBS и rFBS)
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ProductAPI_ProductStocksByWarehouseFbs Ozon Seller API}
   * @param {Array.<number>} sku SKU товара, который продаётся со склада продавца (схемы FBS и rFBS).
   * Получите fbs_sku в ответе методов /v2/product/info и /v2/product/info/list.
   * MAX SKU в 1 запросе — 1000.
   */
  stocksByWarehouseFbs({ sku, offer_id, cursor, limit = 1000 }) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 1000;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.PRICES_STOCKS.STOCKS.BY_WAREHUOSE_FBS,
        body: {
          cursor,
          sku,
          offer_id,
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response);
        const products = main?.products || [];
        const len = products.length;

        if (len) result.push(...products);

        console.log(
          `Запрос: ${cursor || 1} строк: ${len} всего: ${result.length}`,
        );

        if (len < pageLimit || !main?.has_next) {
          break;
        }

        cursor = main.cursor;
      }
    } while (true);
    return result;
  }

  /**
   * Обновить количество товаров на складах
   * @description Позволяет изменить информацию о количестве товара в наличии.
   * За один запрос можно изменить наличие для 100 товаров, 80 запросов в минуту.
   * Задать наличие товара возможно только после того, как его статус сменится на processed.
   * Остатки крупногабаритных товаров можно обновлять только на предназначенных для них складах.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ProductAPI_ProductsStocksV2 Ozon Seller API}
   * @param {Array.<ItemUpdateStocksByWarehousesFbs>} stocks
   */
  updateStocksByWarehousesFbs(stocks, requestsPerMinute) {
    const response = JSON.parse(
      this.request({
        endpoint: Methods.PRICES_STOCKS.STOCKS.UPDATE,
        body: {
          stocks,
        },
      }),
    );

    Utilities.sleep(60000 / Number(requestsPerMinute) || 80);

    return {
      updated: this.HTTP_RESPONSE_STATUS_CODE === 200 ? true : false,
      errors: this.extractUpdateErrors_(response),
    };
  }

  // ###########################################################################################################
  // ЦЕНЫ ТОВАРОВ
  // ###########################################################################################################

  /**
   * Получить информацию о цене товара
   * @description Позволяет получить информацию о ценах, комиссиях и скидках на товары.
   * При задании page и page_size, начинать запросы с первой страницы, последовательно запрашивая следующие или ошибка: BadRequest
   * Значение поля page_size не должно превышать 1000 строк
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ProductAPI_GetProductInfoPricesV4 Ozon Seller API}
   * @param {Array.<string>} [offer_id] фильтр по offer_id, можно передавать список значений
   * @param {Array.<number>} [product_id] фильтр по product_id, можно передавать список значений до 1000
   * @param {ProductFilterVisibility} [visibility] фильтр по видимости товара, default: ALL
   * @param {string} [cursor] указатель для выборки следующих данных
   * @param {number} [limit] кол-во значений на странице (min - 1, max - 1000), по умолчанию 1000
   */

  prices({
    offer_id,
    product_id,
    visibility = ProductFilterVisibility.ALL,
    cursor,
    limit = 1000,
  }) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 1000;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.PRICES_STOCKS.PRICES.INFO,
        body: {
          cursor,
          filter: {
            offer_id,
            product_id,
            visibility,
          },
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response);
        const items = main?.items || [];
        const len = items.length;

        if (len) result.push(...items);

        console.log(
          `Запрос: ${cursor || 1} строк: ${len} всего: ${result.length}`,
        );

        cursor = main?.cursor;
        if (len < pageLimit || !cursor) {
          break;
        }
      }
    } while (true);
    return result;
  }

  /**
   * Обновить цены
   * @description Позволяет изменить цену нескольких товаров.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ProductAPI_ImportProductsPrices Ozon Seller API}
   * @param {ItemUpdatePrices} prices объект для обновления цен. За один запрос можно изменить цены для 1000 товаров.
   */
  pricesUpdate(prices, requestsPerSecond) {
    const response = JSON.parse(
      this.request({
        endpoint: Methods.PRICES_STOCKS.PRICES.UPDATE,
        body: {
          prices,
        },
      }),
    );

    if (requestsPerSecond)
      Utilities.sleep(1000 / Number(requestsPerSecond) || 2);

    return {
      updated: this.HTTP_RESPONSE_STATUS_CODE === 200 ? true : false,
      errors: this.extractUpdateErrors_(response),
    };
  }

  /**
   * Узнать информацию об уценке и основном товаре по SKU уценённого товара
   * @description Метод для получения информации о состоянии и дефектах уценённого товара по его SKU. Также метод возвращает SKU основного товара.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ProductAPI_GetProductInfoDiscounted Ozon Seller API}
   * @param {Array.<number|string>} discounted_skus cписок SKU уценённых товаров
   */
  async productsDiscountedInfoAsync(discounted_skus) {
    if (!Array.isArray(discounted_skus))
      return new Error("Передайте массив SKU уценённых товаров");
    return new Promise((resolve, reject) => {
      const response = this.request({
        endpoint: Methods.PRICES_STOCKS.PRICES.DISCOUNTED,
        body: {
          discounted_skus: discounted_skus,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE in this.HTTP_CODES.SUCCESS) {
        const condition = {
          1: "Удовлетворительное",
          2: "Хорошее",
          3: "Очень хорошее",
          4: "Отличное",
          5: "Как новый",
          6: "Как новый",
          7: "Как новый",
        };

        let result = [];
        JSON.parse(response).result.items.map((item) =>
          result.push([
            item.discounted_sku,
            item.sku,
            item.condition_estimation && item.condition_estimation in condition
              ? condition[item.condition_estimation]
              : null,
            item.packaging_violation,
            item.warranty_type,
            item.reason_damaged,
            item.comment_reason_damaged,
            item.defects,
            item.mechanical_damage,
            item.package_damage,
            item.shortage,
            item.repair,
            item.condition,
          ]),
        );
        resolve(result);
      } else {
        reject(response);
      }
    });
  }

  // ###########################################################################################################
  // ВОЗВРАТЫ ТОВАРОВ FBO, FBS И rFBS
  // ###########################################################################################################

  /**
   * Информация о возвратах FBO и FBS
   * @description Позволяет получить информацию о возвращённых товарах, которые продаются со склада Ozon
   * @see {@link https://docs.ozon.ru/api/seller/#operation/returnsList Ozon Seller API}
   * @param {number} last_id идентификатор последнего значения на странице
   * @param {number} limit кол-во значений в ответе, по умолчанию 1000
   */
  fboFbsReturnsList({
    logistic_return_date_time_from,
    logistic_return_date_time_to,
    storage_tariffication_start_date_time_from,
    storage_tariffication_start_date_time_to,
    visual_status_change_moment_time_from,
    visual_status_change_moment_time_to,
    order_id,
    posting_numbers,
    product_name,
    offer_id,
    visual_status_name,
    warehouse_id,
    barcode,
    return_schema,
    compensation_status_id,
    last_id = 0,
    limit = 500,
  }) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 500;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    do {
      var response = this.request({
        endpoint: Methods.RETURNS.LIST,
        body: {
          filter: {
            logistic_return_date: {
              time_from: logistic_return_date_time_from,
              time_to: logistic_return_date_time_to,
            },
            storage_tariffication_start_date: {
              time_from: storage_tariffication_start_date_time_from,
              time_to: storage_tariffication_start_date_time_to,
            },
            visual_status_change_moment: {
              time_from: visual_status_change_moment_time_from,
              time_to: visual_status_change_moment_time_to,
            },
            order_id,
            posting_numbers,
            product_name,
            offer_id,
            visual_status_name,
            warehouse_id,
            barcode,
            return_schema: return_schema ? return_schema.toUpperCase() : null,
            compensation_status_id,
          },
          last_id,
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response);
        const returns = main?.returns || [];
        const len = returns?.length;

        if (len) result.push(...returns);

        console.log(
          `Получение по last_id: ${last_id} строк: ${len} всего: ${result.length}`,
        );

        if (len < pageLimit || !main?.has_next) {
          break;
        }

        last_id = returns[len - 1]?.id;
      }
    } while (true);
    return result;
  }

  /**
   * Список заявок на возврат rFBS
   * @see {@link https://docs.ozon.ru/api/seller/#operation/RFBSReturnsAPI_ReturnsRfbsListV2 Ozon Seller API}
   * @param {string} from дата начала периода
   * @param {string} to дата окончания периода
   * @param {string} offer_id идентификатор товара в системе продавца — артикул
   * @param {string} posting_number идентификатор отправления
   * @param {RfbsGroupState|Array.<string>} group_state фильтр по статусам заявок
   * @param {number} last_id идентификатор последнего значения на странице
   * @param {number} limit кол-во значений в ответе, по умолчанию 1000
   */
  rfbsReturns({
    from,
    to,
    offer_id,
    posting_number,
    group_state,
    last_id = 0,
    limit = 300,
  }) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 300;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.RETURNS.RFBS,
        body: {
          filter: {
            offer_id: offer_id || null,
            posting_number: posting_number || null,
            group_state: group_state || [RfbsGroupState.ALL],
            created_at: {
              from: from || null,
              to: to || null,
            },
          },
          last_id,
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response);
        const returns = main?.returns || [];
        const len = returns.length;

        if (len) result.push(...returns);

        console.log(
          `Получение по last_id: ${last_id} строк: ${len} всего: ${result.length}`,
        );

        last_id = main?.last_id || returns[len - 1]?.return_id;

        if (len < limit || !last_id) {
          break;
        }
      }
    } while (true);
    return result;
  }

  // ###########################################################################################################
  // МЕТОДЫ FBO ДЛЯ ПОЛУЧЕНИЯ ДАННЫХ ПО ЗАЯВКАМ НА ПОСТАВКУ НА СКЛАД OZON
  // ###########################################################################################################

  /**
   * Количество заявок по статусам
   * @description Возвращает количество заявок в конкретном статусе.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/SupplyOrderAPI_SupplyOrderStatusCounter Ozon Seller API}
   */
  fboSupplyOrderCount() {
    const response = this.request({
      endpoint: Methods.FBO.SUPPLY_ORDER.COUNTER,
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.items || []
      : [];
  }

  /**
   * Список заявок на поставку на склад Ozon
   * @description Метод для получения списка заявок на поставку.
   * Учитываются заявки с поставкой на конкретный склад и через виртуальный распределительный центр (вРЦ)
   * @see {@link https://docs.ozon.ru/api/seller/#operation/SupplyOrderList Ozon Seller API}
   */
  fboSupplyOrderList({
    dropoff_warehouse_ids,
    order_number_search,
    states,
    from,
    to,
    timeslot_filter_type,
    last_id,
    limit = 100,
    sort_by,
    sort_dir,
  }) {
    const result = [];

    if (order_number_search && order_number_search.length < 3) {
      throw new Error("order_number_search должен быть >= 3 символа");
    }

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 100;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    const _ = Object.keys(SupplyStates);

    do {
      const response = this.request({
        endpoint: Methods.FBO.SUPPLY_ORDER.LIST,
        body: {
          filter: {
            dropoff_warehouse_ids,
            order_number_search,
            states: states || _.slice(1, _.length - 1),
            timeslot_from_range: {
              from,
              to,
              timeslot_filter_type,
            },
          },
          last_id,
          limit: pageLimit,
          sort_by: sort_by || SupplySortBy.ORDER_CREATION,
          sort_dir: sort_dir || Dir.DESC,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response);
        const order_ids = main?.order_ids || [];
        const len = order_ids.length;

        if (len) result.push(...order_ids);

        console.log(
          `Получение по last_id: ${last_id || 0} строк: ${len} всего: ${
            result.length
          }`,
        );

        last_id = main?.last_id;

        if (!last_id) {
          break;
        }
      }
    } while (true);
    return result;
  }

  /**
   * Информация о заявке на поставку на склад Ozon
   * @description Учитываются заявки с поставкой на конкретный склад и через виртуальный распределительный центр (вРЦ).
   * @see {@link https://docs.ozon.ru/api/seller/#operation/SupplyOrderGet Ozon Seller API}
   * @param {array.<string>} order_ids идентификатор заявки на поставку в системе Ozon
   */
  fboSupplyOrderInfo({ order_ids }) {
    if (order_ids && !Array.isArray(order_ids)) {
      throw new Error("order_ids должен быть массивом не более 50 штук");
    }

    if (Array.isArray(order_ids) && order_ids.length > 50) {
      throw new Error("order_ids максимум 50 штук");
    }

    const response = this.request({
      endpoint: Methods.FBO.SUPPLY_ORDER.INFO,
      body: { order_ids },
    });

    return JSON.parse(response)?.orders || [];
  }

  /**
   * Состав поставки или заявки на поставку
   * @see {@link https://docs.ozon.ru/api/seller/#operation/SupplyOrderBundle Ozon Seller API}
   */
  fboSupplyOrderBundle({
    bundle_ids,
    is_asc,
    dropoff_warehouse_id,
    storage_warehouse_ids,
    last_id,
    limit = 100,
    query,
    sort_field,
  }) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 100;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.FBO.SUPPLY_ORDER.BUNDLE,
        body: {
          bundle_ids,
          is_asc,
          item_tags_calculation: {
            dropoff_warehouse_id,
            storage_warehouse_ids,
          },
          last_id,
          limit: pageLimit,
          query,
          sort_field: sort_field || SupplyBundleSortField.SKU,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response);
        const items = main?.items || [];
        const len = items.length;

        if (len) result.push(...items);

        console.log(
          `Получение по last_id: ${last_id || 0} строк: ${len} всего: ${
            result.length
          }`,
        );

        if (!main?.has_next) {
          break;
        }

        last_id = main?.last_id;
      }

      Utilities.sleep(500);
    } while (true);
    return result;
  }

  // ###########################################################################################################
  // МЕТОДЫ ДЛЯ РАБОТЫ С АКЦИЯМИ
  // ###########################################################################################################

  /**
   * Список акций
   * @description Метод для получения списка акций, в которых можно участвовать
   * @see {@link https://docs.ozon.ru/api/seller/#operation/Promos Ozon Seller API}
   */
  actionsList({ json, idsList }) {
    const response = this.request({
      method: "GET",
      endpoint: Methods.ACTIONS.PRODUCTS.LIST,
    });

    const result = JSON.parse(response)?.result;
    if (json) return result;
    if (idsList) {
      return result.map((action) => action.id);
    }
  }

  /**
   * Список доступных для акции товаров
   * @description Метод для получения списка товаров, которые могут участвовать в акции, по её идентификатору
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PromosCandidates Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {number} params.action_id - Идентификатор акции
   * @param {string} [params.last_id] - ID последней записи для пагинации
   * @param {number} [params.limit=100] - Количество записей на странице, по умолчанию — (100 max.)
   * @returns {Array} Массив доступных товаров
   */
  actionsCandidates({ action_id, last_id = null, limit = 100 }) {
    if (!action_id) {
      throw new Error("action_id идентификатор акции обязателен");
    }

    const result = [];
    let currentLastId = last_id;
    let totalItems = 0;

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 100;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.ACTIONS.PRODUCTS.CANDIDATES,
        body: {
          action_id: Number(action_id),
          last_id: currentLastId,
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response)?.result;
        const products = main?.products || [];
        const len = products.length;

        if (len) result.push(...products);

        // Обновляем total только при первом запросе
        if (!totalItems) {
          totalItems = main?.total;
        }

        console.log(
          `Получено строк: ${len} всего: ${result.length} из: ${totalItems}`,
        );

        // Проверяем условия выхода
        if (len < pageLimit || result.length >= totalItems) {
          break;
        }

        currentLastId = main?.last_id;
      }
    } while (currentLastId);
    return result;
  }

  /**
   * Список участвующих в акции товаров
   * @description Метод для получения списка товаров, участвующих в акции, по её идентификатору
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PromosProducts Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {number} params.action_id - ID акции
   * @param {string} [params.last_id] - ID последней записи для пагинации
   * @param {number} [params.limit=100] - Количество записей на странице, по умолчанию — (100 max.)
   * @returns {Array} Массив продуктов
   */
  actionsProducts({ action_id, last_id = null, limit = 100 }) {
    if (!action_id) {
      throw new Error("action_id идентификатор акции обязателен");
    }

    const result = [];
    let currentLastId = last_id;
    let totalItems = 0;

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 100;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.ACTIONS.PRODUCTS.PRODUCTS_LIST,
        body: {
          action_id: Number(action_id),
          last_id: currentLastId,
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response)?.result;
        const products = main?.products || [];
        const len = products.length;

        if (len) result.push(...products);

        // Обновляем total только при первом запросе
        if (!totalItems) {
          totalItems = main?.total;
        }

        console.log(
          `Получено строк: ${len} всего: ${result.length} из: ${totalItems}`,
        );

        // Проверяем условия выхода
        if (len < pageLimit || result.length >= totalItems) {
          break;
        }

        currentLastId = main?.last_id;
      }
    } while (currentLastId);
    return result;
  }

  /**
   * Добавить товар в акцию
   * @description Метод для добавления товаров в доступную акцию
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PromosProductsActivate Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {number} params.action_id - ID акции
   * @param {Array.<ItemActionActivate>} products cписок товаров { product_id, action_price, stock }
   */
  actionsActivate({ action_id, products }) {
    if (!action_id || !products) {
      throw new Error(
        "action_id идентификатор акции и products cписок товаров { product_id, action_price, stock } обязателены",
      );
    }

    return JSON.parse(
      this.request({
        endpoint: Methods.ACTIONS.PRODUCTS.ACTIVATE,
        body: {
          action_id,
          products,
        },
      }),
    );
  }

  /**
   * Удалить товары из акции
   * @description Метод для удаления товаров из акции
   * @see {@link https://docs.ozon.ru/api/seller/#operation/PromosProductsDeactivate Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {number} params.action_id - ID акции
   * @param {Array.<number>} params.product_ids - Список идентификаторов товаров
   */
  actionsDeactivate({ action_id, product_ids }) {
    if (!action_id || !product_ids) {
      throw new Error(
        "action_id идентификатор акции и product_ids cписок идентификаторов товаров обязателены",
      );
    }

    return JSON.parse(
      this.request({
        endpoint: Methods.ACTIONS.PRODUCTS.DEACTIVATE,
        body: {
          action_id,
          product_ids,
        },
      }),
    );
  }

  // ###########################################################################################################
  // МЕТОДЫ ДЛЯ РАБОТЫ С ЗАЯВКАМИ НА СКИДКУ
  // ###########################################################################################################

  /**
   * Список заявок на скидку
   * @description Метод для получения списка товаров, которые покупатели хотят купить со скидкой.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/promos_task_list Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {ActionsDiscountsStatus} params.status - Статус заявки на скидку
   * @param {number} [params.page=1] - Номер страницы
   * @param {number} [params.limit=50] - Количество элементов на странице, по умолчанию — (50 max.)
   * @returns {Array} Массив заявок на скидку
   */
  actionDiscountsTaskList({ status, page = 1, limit = 50 } = {}) {
    const result = [];
    let currentPage = page;

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 50;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.ACTIONS.DISCOUNTS.TASK_LIST,
        body: {
          status,
          page: currentPage,
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response)?.result || [];
        const len = main.length;

        if (len) result.push(...main);

        console.log(`Получено строк: ${len} всего: ${result.length}`);

        if (len < pageLimit) {
          break;
        }

        currentPage++;
      }
    } while (true);
    return result;
  }

  actionDiscountsTaskListV2({ status, last_id = "", limit = 50 } = {}) {
    const result = [];
    let currentLastId = last_id;

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 50;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.ACTIONS.DISCOUNTS.TASK_LIST_V2,
        body: {
          status,
          last_id: currentLastId,
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response)?.tasks || [];
        const len = main.length;

        if (len) result.push(...main);

        console.log(`Получено строк: ${len} всего: ${result.length}`);

        if (len < pageLimit) {
          break;
        }

        currentLastId = main[main.length - 1].id;
      }
    } while (true);
    return result;
  }

  /**
   * Согласовать заявку на скидку
   * @description Вы можете согласовывать заявки в статусах: NEW — новые, SEEN — просмотренные.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/promos_task_approve Ozon Seller API}
   * @param {Array.<ItemActionDiscountsTaskApprove>} tasks cписок идентификаторов товаров
   */
  actionDiscountsTaskApprove(tasks) {
    return JSON.parse(
      this.request({
        endpoint: Methods.ACTIONS.DISCOUNTS.TASK_APPROVE,
        body: {
          tasks,
        },
      }),
    );
  }

  /**
   * Отклонить заявку на скидку
   * @description Вы можете отклонить заявки в статусах: NEW — новые, SEEN — просмотренные.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/promos_task_decline Ozon Seller API}
   * @param {Array.<ItemActionDiscountsTaskDecline>} tasks cписок идентификаторов товаров
   */
  actionDiscountsTaskDecline(tasks) {
    return JSON.parse(
      this.request({
        endpoint: Methods.ACTIONS.DISCOUNTS.TASK_DECLINE,
        body: {
          tasks,
        },
      }),
    );
  }

  // ###########################################################################################################
  // МЕТОДЫ ДЛЯ РАБОТЫ С ЧАТАМИ
  // ###########################################################################################################

  /**
   * Создать новый чат
   * @description Создает новый чат с покупателем по отправлению. Например, чтобы уточнить адрес или модель товара.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ChatAPI_ChatStart Ozon Seller API}
   * @param {string} posting_number идентификатор отправления
   * @return {string>} chat_id идентификатор чата
   */
  chatCreate(posting_number) {
    const response = this.request({
      endpoint: Methods.CHATS.START,
      body: {
        posting_number,
      },
    });

    return JSON.parse(response)?.result?.chat_id;
  }

  /**
   * Список чатов
   * @description Возвращает информацию о чатах по указанным фильтрам.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ChatAPI_ChatListV2 Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {ChatStatus} [params.chat_status] - Статус чата
   * @param {boolean} [params.unread_only] - Возвращать только непрочитанные сообщения
   * @param {number} [params.offset=0] - Номер начального элемента
   * @param {number} [params.limit=1000] - Количество элементов на странице, по умолчанию — (1000 max.)
   * @returns {Array} Массив чатов
   */
  chatList({
    chat_status = ChatStatus.ALL,
    unread_only = null,
    offset = 0,
    limit = 1000,
  }) {
    const result = [];
    let currentOffset = offset;

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_LIMIT = 1000;
    const pageLimit = Math.min(limit, MAX_LIMIT);

    do {
      const response = this.request({
        endpoint: Methods.CHATS.LIST,
        body: {
          filter: {
            chat_status,
            unread_only,
          },
          offset: currentOffset,
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response);
        const chats = main?.chats || [];
        const len = chats.length;

        if (len) result.push(...chats);

        console.log(`Получено строк: ${len} всего: ${result.length}`);

        // Проверяем условия выхода
        if (len < pageLimit || !main?.has_next) {
          break;
        }

        currentOffset += pageLimit;
      }
    } while (true);
    return result;
  }

  /**
   * История чата
   * @description Возвращает историю сообщений чата. По умолчанию от самого нового сообщения к старым.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ChatAPI_ChatHistoryV2 Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {string} params.chat_id - ID чата
   * @param {ChatHistoryDirection} [params.direction] - Направление сортировки сообщений
   * @param {Array<number>} [params.message_ids] - ID сообщений
   * @param {string} [params.from_message_id] - ID сообщения, с которого начать вывод истории чата, по умолчанию — последнее видимое сообщение
   * @param {number} [params.limit=1000] - Количество сообщений в ответе, по умолчанию — (1000 max.)
   */
  chatHistory({
    chat_id,
    direction = ChatHistoryDirection.BACKWARD,
    message_ids,
    from_message_id,
    limit = 1000,
  }) {
    if (!chat_id) {
      throw new Error("chat_id обязателен");
    }

    const result = [];
    let currentMessageId = from_message_id;

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_LIMIT = 1000;
    const pageLimit = Math.min(limit, MAX_LIMIT);

    do {
      const response = this.request({
        endpoint: Methods.CHATS.HISTORY,
        body: {
          chat_id,
          direction,
          filter: {
            message_ids,
          },
          from_message_id: currentMessageId,
          limit: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response);
        const messages = main?.messages || [];
        const len = messages.length;

        if (len) result.push(...messages);

        console.log(`Получено строк: ${len} всего: ${result.length}`);

        // Проверяем условия выхода
        if (len < pageLimit || !main?.has_next) {
          break;
        }

        // Обновляем ID последнего сообщения для следующей итерации
        currentMessageId = messages[len - 1].messageId;
      }
    } while (true);
    return result;
  }

  /**
   * Отправить сообщение в существующий чат
   * @description Отправляет сообщение в существующий чат по его идентификатору.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ChatAPI_ChatSendMessage Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {string} params.chat_id - ID чата
   * @param {string} params.text - Текст cообщения
   */
  chatSendMessage({ chat_id, text }) {
    const response = this.request({
      endpoint: Methods.CHATS.SEND_MESSAGE,
      body: {
        chat_id,
        text,
      },
    });

    return JSON.parse(response)?.result;
  }

  /**
   * Отправить файл в существующий чат
   * @description Отправляет файл в существующий чат по его идентификатору.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ChatAPI_ChatSendFile Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {string} params.chat_id - ID чата
   * @param {string} params.base64_content - Файл в виде строки base64
   * @param {string} params.name - Название файла с расширением
   */
  chatSendFile({ chat_id, base64_content, name }) {
    const response = this.request({
      endpoint: Methods.CHATS.SEND_FILE,
      body: {
        chat_id,
        base64_content,
        name,
      },
    });

    return JSON.parse(response)?.result;
  }

  /**
   * Отметить сообщения как прочитанные
   * @description Метод для отметки выбранного сообщения и сообщений до него прочитанными.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ChatAPI_ChatReadV2 Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {string} params.chat_id - ID чата
   * @param {string} [params.from_message_id] - ID сообщения
   */
  chatRead({ chat_id, from_message_id }) {
    const response = this.request({
      endpoint: Methods.CHATS.READ,
      body: {
        chat_id,
        from_message_id,
      },
    });

    return JSON.parse(response)?.unread_count;
  }

  // ###########################################################################################################
  // МЕТОДЫ ДЛЯ РАБОТЫ С ОТЗЫВАМИ
  // ###########################################################################################################

  /**
   * Количество отзывов по статусам
   */
  rewiewsCount() {
    return JSON.parse(
      this.request({
        endpoint: Methods.REWIEWS.COUNT,
        body: {},
      }),
    );
  }

  /**
   * Получить список отзывов
   */
  rewiewsList({ sort_dir, status, last_id, limit = 100 }) {
    const result = [];

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_LIMIT = 100;
    const pageLimit = Math.min(limit, MAX_LIMIT);

    do {
      const response = this.request({
        endpoint: Methods.REWIEWS.LIST,
        body: {
          last_id,
          limit: pageLimit,
          sort_dir: sort_dir || Dir.DESC,
          status: status || ReviewsStatuses.ALL,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response);
        const reviews = main?.reviews || [];
        const len = reviews.length;

        if (len) result.push(...reviews);

        console.log(`Получено строк: ${len} всего: ${result.length}`);

        if (len < pageLimit || !main?.has_next) {
          break;
        }

        last_id = main?.last_id;
      }
    } while (true);
    return result;
  }

  /**
   * Получить информацию об отзыве
   */
  rewiewsInfo(review_id) {
    return JSON.parse(
      this.request({
        endpoint: Methods.REWIEWS.INFO,
        body: {
          review_id,
        },
      }),
    );
  }

  /**
   * Оставить комментарий на отзыв
   * @return {string>} comment_id идентификатор комментария
   */
  rewiewsCommentCreate({
    mark_review_as_processed,
    parent_comment_id,
    review_id,
    text,
  }) {
    const response = this.request({
      endpoint: Methods.REWIEWS.COMMENT_CREATE,
      body: {
        mark_review_as_processed,
        parent_comment_id,
        review_id,
        text,
      },
    });

    return JSON.parse(response)?.comment_id;
  }

  /**
   * Удалить комментарий на отзыв
   * @return {string>} comment_id идентификатор комментария
   */
  rewiewsCommentDelete(comment_id) {
    return JSON.parse(
      this.request({
        endpoint: Methods.REWIEWS.COMMENT_DELETE,
        body: {
          comment_id,
        },
      }),
    );
  }

  /**
   * Изменить статус отзывов
   */
  rewiewsCommentChangeStatus({ review_ids, status }) {
    const response = this.request({
      endpoint: Methods.REWIEWS.CHANGE_STATUS,
      body: {
        review_ids,
        status, // PROCESSED — обработанный, UNPROCESSED — необработанный.
      },
    });

    if (this.HTTP_RESPONSE_STATUS_CODE === 200) return "OK";
    else return JSON.parse(response);
  }

  /**
   * Список комментариев на отзыв
   */
  rewiewsCommentList({ sort_dir, review_id, offset = 0, limit = 100 }) {
    const result = [];
    let currentOffset = offset;

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_LIMIT = 100;
    const pageLimit = Math.min(limit, MAX_LIMIT);

    do {
      const response = this.request({
        endpoint: Methods.REWIEWS.COMMENT_LIST,
        body: {
          review_id,
          limit: pageLimit,
          offset: currentOffset,
          sort_dir: sort_dir || Dir.DESC,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response);
        const comments = main?.comments || [];
        const len = comments.length;

        if (len) result.push(...comments);

        console.log(`Получено строк: ${len} всего: ${result.length}`);

        if (len < pageLimit) {
          break;
        }

        currentOffset += pageLimit;
      }
    } while (true);
    return result;
  }

  // ###########################################################################################################
  // МЕТОДЫ ДЛЯ РАБОТЫ С CSV ОТЧЕТАМИ
  // ###########################################################################################################

  /**
   * Получить cписок отчётов
   * @description Возвращает список отчётов, которые были сформированы раньше.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_ReportList Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {number} [params.page=1] - Номер страницы
   * @param {number} [params.page_size=1000] - Количество записей на странице (максимум 1000)
   * @param {ReportTypes<string>} [params.report_type=ALL] - Тип отчёта
   * @returns {Array} Массив отчётов
   */
  reportsList({
    page = 1,
    page_size = 1000,
    report_type = ReportTypes.ALL,
  } = {}) {
    const result = [];
    let currentPage = page;

    // Убеждаемся, что page_size не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 1000;
    const pageLimit = Math.min(page_size, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.REPORTS.LIST,
        body: {
          page: currentPage,
          page_size: pageLimit,
          report_type,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response)?.result;
        const reports = main?.reports || [];
        const total = main?.total;
        const len = reports.length;

        if (len) result.push(...reports);

        console.log(
          `Получение записей страницы: ${currentPage} отчётов: ${total} всего: ${result.length}`,
        );

        // Проверяем условия выхода
        if (len < pageLimit || !total) {
          break;
        }

        currentPage++;
      }
    } while (true);
    return result;
  }

  /**
   * Информация об отчёте
   * @description Возвращает информацию о созданном ранее отчёте по его идентификатору.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_ReportInfo Ozon Seller API}
   * @param {string} code ID отчёта
   */
  reportInfo(code) {
    const response = this.request({
      endpoint: Methods.REPORTS.INFO,
      body: {
        code: code,
      },
    });

    const result = JSON.parse(response)?.result;
    console.log(JSON.stringify(result, null, 5));
    return result;
  }

  /**
   * Создать CSV отчёт
   * @description Выполняет запрос на создание отчёта в формате CSV и возвращает код созданного отчёта.
   * @param {string} endpoint - URL-адрес API для создания отчёта.
   * @param {Object} [body={}] - Тело запроса, содержащее параметры для создания отчёта.
   * @returns {string} Код созданного отчёта.
   */
  _createCsvReport(endpoint, body = {}) {
    const response = this.request({
      endpoint,
      body,
    });
    console.log(response.getContentText());

    const _ = JSON.parse(response);
    const code = _?.result?.code || _?.code;
    console.log(JSON.stringify(code, null, 5));
    return code;
  }

  /**
   * Получить отчёт
   * @param {string} file ссылка на отчет
   */
  getReportData({ url, withoutAuthorization, hedersDelete }) {
    return this.request({
      method: "GET",
      accept:
        "text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7;",
      url,
      withoutAuthorization,
      hedersDelete,
    });
  }

  /**
   * Получить отчёт из csv
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_ReportInfo Ozon Seller API}
   * @param {string} code идентификатор отчёта
   */
  reportGet(code, sleep = 240000, requestsPerMinute) {
    if (!code) {
      throw new Error("Не верный запрос");
    }
    const { delayPerMinutes } = calculateDelay({
      requestsPerMinute: requestsPerMinute || 1,
    });

    Utilities.sleep(delayPerMinutes);

    let result = this.reportInfo(code);
    if (
      result.status !== ReportStates.SUCCESS &&
      (!result.file || result.error)
    ) {
      Utilities.sleep(sleep);
      result = this.reportInfo(code);
    }

    if (
      result.status !== ReportStates.SUCCESS &&
      (!result.file || result.error)
    ) {
      console.log(
        "[INFO] Отчёт создается больше отведённого времени на скрипт или сбой на сервере:\n",
        JSON.stringify(result, null, 5),
      );
      ss.toast(
        `[INFO] Отчёт создается больше отведённого времени на скрипт или сбой на сервере:\n${JSON.stringify(
          result,
          null,
          2,
        )}\nПопробуйте повторить запрос позже`,
        "⚠️ ATTENTION",
        15,
      );
      return result;
    }

    const file = result?.file;
    const fileType = /\.xlsx\b/g.test(file)
      ? "xlsx"
      : /\.csv\b/g.test(file)
        ? "csv"
        : file.split(".").pop();

    const data = this.getReportData({
      url: file,
      hedersDelete: true,
    });

    if (fileType === "xlsx") return convertXlsxToSpreadsheet(data);
    else if (fileType === "csv")
      return parseCsv(data.getBlob().getDataAsString(), ";");
    else return data;
  }

  getXlsxLink_(originalUrl) {
    const xlsxRegex = /(.+\.xlsx)\b/;
    const match = originalUrl.match(xlsxRegex);
    const xlsxUrl = match ? match[1] : null;
    return xlsxUrl;
  }

  /**
   * Отчёт по товарам
   * @description Метод для получения отчёта с данными о товарах. Например, Ozon ID, количества товаров, цен, статуса.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_CreateCompanyProductsReport Ozon Seller API}
   * @param {Language} language язык ответа: Language.RU — русский, Language.EN — английский
   */
  reportProductsCreate({
    sku = null, // array
    offer_id = null, // array
    search = null, // string
    visibility = ReportCreateVisibility.ALL,
    language = Language.DEFAULT,
  } = {}) {
    return this._createCsvReport(Methods.REPORTS.PRODUCTS, {
      offer_id,
      search,
      sku,
      visibility,
      language,
    });
  }

  /**
   * Отчёт о возвратах FBO и FBS (версия 2)
   * @description Метод для получения отчёта о возвратах FBO и FBS
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_ReportReturnsCreate Ozon Seller API}
   * @param {Language} language язык ответа: Language.RU — русский, Language.EN — английский
   */
  reportReturnsCreate({
    delivery_schema = "ALL",
    date_from = null,
    date_to = null,
    status = null,
    language = Language.DEFAULT,
  }) {
    return this._createCsvReport(Methods.REPORTS.RETURNS, {
      filter: {
        delivery_schema,
        date_from,
        date_to,
        status,
      },
      language,
    });
  }

  /**
   * Отчёт об отправлениях
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_CreateCompanyPostingsReport Ozon Seller API}
   * @param {string} processed_at_from начальная дата, "2021-09-02T17:10:54.861Z"
   * @param {string} processed_at_to конечная дата, "2021-11-02T17:10:54.861Z"
   * @param {Language} language язык ответа: Language.RU — русский, Language.EN — английский
   */
  reportPostingsCreate({
    processed_at_from = filterDatefinanceTransactionListFromOld,
    processed_at_to = filterDateToNow,
    status_alias = [],
    delivery_schema,
    sku = [],
    cancel_reason_id = [],
    offer_id,
    statuses = [],
    title = null,
    warehouse_id = [],
    delivery_method_id = [],
    is_express,
    language = Language.DEFAULT,
    additional_data = false,
    analytics_data = false,
    customer_data = false,
    jewelry_codes = false,
  }) {
    return this._createCsvReport(Methods.REPORTS.POSTINGS, {
      filter: {
        processed_at_from,
        processed_at_to,
        delivery_schema: [delivery_schema] || ["fbo"],
        sku, // null,
        cancel_reason_id, // null,
        offer_id: offer_id ? String(offer_id) : null,
        status_alias, // null,
        statuses, // null,
        title,
        warehouse_id,
        delivery_method_id,
        is_express,
      },
      language,
      with: {
        additional_data,
        analytics_data,
        customer_data,
        jewelry_codes,
      },
    });
  }

  /**
   * Финансовый отчёт
   * @description Возвращает финансовый отчёт за указанный период
   * @see {@link https://docs.ozon.ru/api/seller/#operation/FinanceAPI_FinanceCashFlowStatementList Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {string} [params.from] - Начальная дата в формате YYYY-MM-DD (по умолчанию: начало текущего года)
   * @param {string} [params.to] - Конечная дата в формате YYYY-MM-DD (по умолчанию: текущая дата)
   * @param {boolean} [params.with_details=false] - Добавить дополнительные параметры в ответ
   * @param {number} [params.page=1] - Номер страницы
   * @param {number} [params.page_size=1000] - Количество записей на странице (максимум 1000)
   * @returns {Array} Массив финансовых отчётов
   */
  reportCashFlowStatement({
    from = filterDateFromStartYearMsc,
    to = filterDateToday,
    with_details = false,
    page = 1,
    page_size = 1000,
  } = {}) {
    const result = [];
    let currentPage = page;

    // Убеждаемся, что page_size не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 1000;
    const pageLimit = Math.min(page_size, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.REPORTS.FINANCE_CF,
        body: {
          date: { from, to },
          with_details,
          page: currentPage,
          page_size: pageLimit,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response)?.result;
        const cashFlows = main?.cash_flows || [];
        const pageCount = main?.page_count;
        const len = cashFlows.length;

        if (len) result.push(main);

        console.log(
          `Получение записей: ${len} страницы: ${currentPage} из страниц: ${pageCount}`,
        );

        // Проверяем условия выхода
        if (currentPage >= pageCount) {
          break;
        }

        currentPage++;
      }
    } while (true);
    return result;
  }

  /**
   * Выпуск отчёта об уценённых товарах
   * @description Запускает генерацию отчёта по уценённым товарам на складе Ozon.
   * Ozon может сам уценить товар, например, при повреждении.
   * В результате запроса будет не сам отчёт, а его уникальный идентификатор.
   * Чтобы получить отчёт, отправьте идентификатор в запросе метода /v1/report/discounted/info.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_CreateDiscountedReport Ozon Seller API}
   */
  reportDiscountedCreate() {
    return this._createCsvReport(Methods.REPORTS.DISCOUNTED);
  }

  /**
   * Отчёт об остатках на FBS-складе
   * @description Отчёт с информацией о количестве доступных и зарезервированных единиц товара на складе.
   * В результате запроса будет не сам отчёт, а его уникальный идентификатор.
   * Чтобы получить отчёт, отправьте идентификатор в запросе метода /v1/report/info.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_CreateStockByWarehouseReport Ozon Seller API}
   * @param {Array.<number>} warehouseId идентификаторы складов, max 50
   * @param {Language} [language] язык ответа: Language.RU — русский, Language.EN — английский
   */
  reportWarehouseStockCreate({ warehouseId, language = Language.DEFAULT }) {
    return this._createCsvReport(Methods.REPORTS.WHAREHOUSE_STOCK, {
      warehouseId,
      language,
    });
  }

  /**
   * Получить отчёт о стоимости размещения по товарам
   * @description Соответствует разделу FBO → Стоимость размещения в личном кабинете. Максимальный период — 31 день, не больше 5 раз в день.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/CreatePlacementByProductsReport Ozon Seller API}
   * @param {String} date_from дата начала отчётного периода в формате YYYY-MM-DD.
   * @param {String} date_to дата окончания отчётного периода в формате YYYY-MM-DD.
   * @param {Language} [language] язык ответа: Language.RU — русский, Language.EN — английский
   */
  reportPlacementByProductsCreate({
    date_from,
    date_to,
    language = Language.DEFAULT,
  }) {
    return this._createCsvReport(Methods.REPORTS.PLACEMENT_BY_PRODUCTS, {
      date_from,
      date_to,
      language,
    });
  }

  /**
   * Получить отчёт о стоимости размещения по поставкам
   * @description Соответствует разделу FBO → Стоимость размещения в личном кабинете. Максимальный период — 31 день, не больше 5 раз в день.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/CreatePlacementBySuppliesReport Ozon Seller API}
   * @param {String} date_from дата начала отчётного периода в формате YYYY-MM-DD.
   * @param {String} date_to дата окончания отчётного периода в формате YYYY-MM-DD.
   * @param {Language} [language] язык ответа: Language.RU — русский, Language.EN — английский
   */
  reportPlacementBySuppliesCreate({
    date_from,
    date_to,
    language = Language.DEFAULT,
  }) {
    return this._createCsvReport(Methods.REPORTS.PLACEMENT_BY_SUPPLIES, {
      date_from,
      date_to,
      language,
    });
  }

  // ###########################################################################################################
  // МЕТОДЫ ДЛЯ РАБОТЫ С АНАЛИТИЧЕСКИМИ ОТЧЕАМИ
  // ###########################################################################################################

  /**
   * Данные аналитики
   * @description Возвращает данные аналитики за указанный период с возможностью фильтрации и сортировки
   * @see {@link https://docs.ozon.ru/api/seller/#tag/AnalyticsAPI Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {string} params.date_from - Начальная дата в формате YYYY-MM-DD (обязательный)
   * @param {string} params.date_to - Конечная дата в формате YYYY-MM-DD (обязательный)
   * @param {Array.<string>} params.metrics - Метрики для анализа (обязательный)
   * @param {Array.<string>} params.dimension - Размерности для группировки (обязательный)
   * @param {Array.<Object>} [params.filters=[]] - Фильтры [{ key: string, op: string, value: string }]
   * @param {string} [params.key] - Ключ для сортировки
   * @param {Dir} [params.order=Dir.ASC] - Направление сортировки
   * @param {number} [params.limit=1000] - Количество записей на странице (максимум 1000)
   * @param {number} [params.offset=0] - Смещение для пагинации
   * @param {number} [params.sleep=25000] - Задержка между запросами в миллисекундах (обязательная, минимум 25000)
   * @returns {Array} Массив данных аналитики
   * @throws {Error} Если не указаны обязательные параметры
   */
  analyticsDataReport({
    date_from,
    date_to,
    metrics,
    dimension,
    filters = [],
    key,
    order = Dir.ASC,
    limit = 1000,
    offset = 0,
    sleep = 25000,
  } = {}) {
    // Проверяем обязательные параметры
    if (!date_from) {
      throw new Error("Не указан date_from");
    }
    if (!date_to) {
      throw new Error("Не указан date_to");
    }
    if (!metrics?.length) {
      throw new Error("Не указаны metrics");
    }
    if (!dimension?.length) {
      throw new Error("Не указаны dimension");
    }

    const result = [];
    let currentOffset = offset;

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_LIMIT = 1000;
    const pageLimit = Math.min(limit, MAX_LIMIT);

    // Убеждаемся, что задержка не меньше минимально допустимой
    const minSleep = 25000;
    const actualSleep = Math.max(sleep, minSleep);

    // Устанавливаем максимальное время выполнения (5 минут)
    const MAX_EXECUTION_TIME = 5 * 60 * 1000; // 5 минут в миллисекундах
    const startTime = new Date().getTime();

    do {
      // Проверяем, не превышено ли максимальное время выполнения
      const currentTime = new Date().getTime();
      const elapsedTime = currentTime - startTime;

      if (elapsedTime > MAX_EXECUTION_TIME) {
        throw new Error(
          `Превышен лимит времени выполнения (${
            MAX_EXECUTION_TIME / 1000
          } секунд). ` +
            `Уменьшите период запроса или увеличьте задержку между запросами. ` +
            `Текущее время выполнения: ${Math.round(elapsedTime / 1000)} секунд`,
        );
      }

      const response = this.request({
        endpoint: Methods.PREMIUM.DATA,
        body: {
          date_from,
          date_to,
          filters,
          metrics,
          dimension,
          sort: key ? [{ key, order }] : null,
          limit: pageLimit,
          offset: currentOffset,
        },
      });

      // Проверяем успешность ответа
      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response)?.result?.data || [];
        const len = main.length;

        if (len) result.push(...main);

        const page = Math.floor(currentOffset / pageLimit) + 1;
        console.log(
          `Запрос: ${page} строк: ${len} всего: ${
            result.length
          } (время выполнения: ${Math.round(elapsedTime / 1000)} сек)`,
        );

        // Проверяем условия выхода
        if (len < pageLimit) {
          break;
        }

        currentOffset += pageLimit;
      }
      // Обязательная задержка между запросами
      if (this.requestLog) console.log(`Sleep ... ${actualSleep} ms`);
      Utilities.sleep(actualSleep);
    } while (true);
    return result;
  }

  /**
   * Отчёт по остаткам и товарам (версия 2)
   * @description Возвращает информацию об остатках товаров на складах Ozon
   * @see {@link https://docs.ozon.ru/api/seller/?utm_source=tg_seller_bot#operation/AnalyticsAPI_AnalyticsGetStockOnWarehousesV2 Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {WarehouseType} [params.warehouse_type=ALL] - Фильтр по типу склада:
   * * EXPRESS_DARK_STORE — склады Ozon с доставкой Fresh;
   * * NOT_EXPRESS_DARK_STORE — склады Ozon без доставки Fresh;
   * * ALL — все склады Ozon.
   * @param {number} [params.offset=0] - Количество элементов, которое будет пропущено в ответе
   * @param {number} [params.limit=1000] - Количество значений в ответе (min: 1, max: 1000)
   * @returns {Array} Массив данных об остатках на складах
   */
  analyticsStockOnWarehousesReport({
    warehouse_type = WarehouseType.ALL,
    offset = 0,
    limit = 1000,
  } = {}) {
    const result = [];
    let currentOffset = offset;

    // Убеждаемся, что limit не превышает максимально допустимое значение
    const MAX_LIMIT = 1000;
    const pageLimit = Math.min(limit, MAX_LIMIT);

    do {
      const response = this.request({
        endpoint: Methods.ANALYTICS.STOCK_ON_WAREHOUSES,
        body: {
          limit: pageLimit,
          offset: currentOffset,
          warehouse_type,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response)?.result?.rows || [];
        const len = main.length;

        if (len) result.push(...main);

        const page = Math.floor(currentOffset / pageLimit) + 1;
        console.log(`Запрос: ${page} строк: ${len} всего: ${result.length}`);

        // Проверяем условия выхода
        if (len < pageLimit) {
          break;
        }

        currentOffset += pageLimit;
      }
    } while (true);
    return result;
  }

  /**
   * Оборачиваемость товара
   * @see {@link https://docs.ozon.ru/api/seller/#operation/AnalyticsAPI_StocksTurnover Ozon Seller API}
   * @param {Array.<string>} [sku] идентификаторы товаров в системе Ozon — SKU
   * @param {number} offset кол-во элементов, которое будет пропущено в ответе
   * @param {number} limit кол-во значений в ответе min 1 max 1000, по умолчанию 100
   */
  analyticsTurnoverStocksReport({ sku, offset = 0, limit = 1000 }) {
    const result = [];
    let currentOffset = offset;

    // Убеждаемся, что page_size не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 1000;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.ANALYTICS.TURNOVER_STOCKS,
        body: {
          limit: pageLimit,
          offset: currentOffset,
          sku,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response)?.items || [];
        const len = main.length;

        if (len) result.push(...main);

        console.log(
          `Получение записей: ${
            Math.floor(currentOffset / pageLimit) + 1
          } строк: ${len} всего: ${result.length}`,
        );

        if (len < pageLimit || len === 0) {
          break;
        }

        currentOffset += pageLimit;
      }
    } while (true);
    return result;
  }

  /**
   * Управление остатками
   * @see {@link https://docs.ozon.ru/api/seller/#operation/AnalyticsAPI_StocksTurnover Ozon Seller API}
   * @param {Array.<string>} [skus] идентификаторы товаров в системе Ozon — SKU
   * @param {string} [stock_types] тип оставшегося на складе товара
   * @param {Array.<string>} [warehouse_ids] идентификаторы складов
   * @param {number} offset кол-во элементов, которое будет пропущено в ответе
   * @param {number} limit кол-во значений в ответе min 1 max 1000, по умолчанию 100
   */
  analyticsManageStocks({
    skus,
    stock_types,
    warehouse_ids,
    offset = 0,
    limit = 1000,
  }) {
    const result = [];
    let currentOffset = offset;

    // Убеждаемся, что page_size не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 1000;
    const pageLimit = Math.min(limit, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.ANALYTICS.MANAGE_STOCKS,
        body: {
          filter: {
            skus,
            stock_types,
            warehouse_ids,
          },
          limit: pageLimit,
          offset: currentOffset,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response)?.items || [];
        const len = main.length;

        if (len) result.push(...main);

        const page = Math.floor(currentOffset / pageLimit) + 1;
        console.log(`Запрос: ${page} строк: ${len} всего: ${result.length}`);

        if (len < pageLimit || len === 0) {
          break;
        }

        currentOffset += pageLimit;
      }

      Utilities.sleep(30000);
    } while (true);
    return result;
  }

  /**
   * Получить аналитику по остаткам
   * @see {@link https://docs.ozon.ru/api/seller/#operation/AnalyticsAPI_AnalyticsStocksr Ozon Seller API}
   * @param {Array.<string>} skus идентификаторы товаров в системе Ozon — SKU, max 1000
   * @param {Array.<string>} [warehouse_ids] идентификаторы складов
   * @param {Array.<string>} [cluster_ids] идентификаторы кластеров
   * @param {Array.<string>} [item_tags] фильтр по тегам товара
   * @param {Array.<string>} [turnover_grades] фильтр по статусу ликвидности товаров
   */
  analyticsStocks({
    skus,
    warehouse_ids,
    cluster_ids,
    item_tags,
    turnover_grades,
  }) {
    const response = this.request({
      endpoint: Methods.ANALYTICS.STOCKS,
      body: {
        skus,
        warehouse_ids,
        cluster_ids,
        item_tags,
        turnover_grades,
      },
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.items || []
      : [];
  }

  // ###########################################################################################################
  // МЕТОДЫ ДЛЯ РАБОТЫ С ФИНАНСОВЫМИ ОТЧЕАМИ
  // ###########################################################################################################

  /**
   * Отчёт о реализации товаров
   * @description Отчёт о реализации доставленных и возвращённых товаров за месяц
   * Отмены и невыкупы не включаются
   * @see {@link https://docs.ozon.ru/api/seller/#operation/FinanceAPI_GetRealizationReportV2 Ozon Seller API}
   * @param {string} date отчётный период в формате YYYY-MM-DD
   */
  financeRealizations({ date }) {
    const [year, month] = date.split("-");
    const response = this.request({
      endpoint: Methods.FINANCE.REALIZATIONS,
      body: {
        year: Number(year),
        month: Number(month),
      },
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.result || []
      : [];
  }

  /**
   * Отчёт о реализации товаров за день
   * @description Метод возвращает данные о суммах реализации из отчёта о реализации товаров за день.
   * Отмены и невыкупы не включаются.
   * Данные доступны не более чем за 32 календарных дня от текущей даты.
   * Метод доступен только с подпиской Premium Plus.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/FinanceAPI_GetRealizationReportV2 Ozon Seller API}
   * @param {string} date отчётный период в формате YYYY-MM-DD
   */
  financeRealizationsByDay({ date }) {
    const [year, month, day] = date.split("-");
    const response = this.request({
      endpoint: Methods.PREMIUM.REALIZATIONS_BY_DAY,
      body: {
        day: Number(day),
        month: Number(month),
        year: Number(year),
      },
    });

    return this.HTTP_RESPONSE_STATUS_CODE === 200
      ? JSON.parse(response)?.rows || []
      : [];
  }

  /**
   * Позаказный отчёт о реализации товаров
   * @description Отчёт о реализации доставленных и возвращённых товаров с детализацией по каждому заказу.
   * Отмены и невыкупы не включаются.
   * Отчёт доступен с настоящего времени по август 2023 года включительно.
   * @see {@link https://docs.ozon.ru/api/seller/?__rr=1#operation/FinanceAPI_GetRealizationReportV1 Ozon Seller API}
   * @param {string} date отчётный период в формате YYYY-MM-DD
   */
  financeRealizationsPostings({ date }) {
    const [year, month] = date.split("-");
    return JSON.parse(
      this.request({
        endpoint: Methods.FINANCE.REALIZATIONS_POSTINGS,
        body: {
          year: Number(year),
          month: Number(month),
        },
      }),
    );
  }

  /**
   * Список транзакций (версия 3)
   * @description Возвращает подробную информацию по всем начислениям.
   * Максимальный период, за который можно получить информацию в одном запросе — 1 календарный месяц
   * (например с «2023-03-01T00:00:00.000Z» по «2023-03-31T23:59:59.999Z»).
   * Если не указывать posting_number, в ответе будут все отправления за указанный период или отправления
   * определённого типа.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/FinanceAPI_FinanceTransactionListV3 Ozon Seller API}
   * @param {Object} params - Параметры запроса
   * @param {string} [params.from] - Начальная дата в формате YYYY-MM-DD (по умолчанию: filterDatefinanceTransactionListFrom)
   * @param {string} [params.to] - Конечная дата в формате YYYY-MM-DD (по умолчанию: filterDateToNow)
   * @param {string} [params.operation_type=null] - Тип операции
   * @param {string} [params.posting_number=null] - Номер отправления
   * @param {number} [params.page=1] - Номер страницы
   * @param {number} [params.page_size=1000] - Количество записей на странице (максимум 1000)
   * @param {FinanceTransactionType} [params.transaction_type=ALL] - Тип транзакции
   * @returns {Array} Массив транзакций
   */
  financeTransactionList({
    from = filterDatefinanceTransactionListFrom,
    to = filterDateToNow,
    operation_type = null,
    posting_number = null,
    page = 1,
    page_size = 1000,
    transaction_type = FinanceTransactionType.ALL,
  } = {}) {
    const result = [];
    let currentPage = page;

    // Убеждаемся, что page_size не превышает максимально допустимое значение
    const MAX_PAGE_SIZE = 1000;
    const pageLimit = Math.min(page_size, MAX_PAGE_SIZE);

    do {
      const response = this.request({
        endpoint: Methods.FINANCE.TRANSACTIONS_LIST,
        body: {
          filter: {
            date: { from, to },
            operation_type,
            posting_number,
            transaction_type,
          },
          page: currentPage,
          page_size: pageLimit,
        },
      });

      // Проверяем успешность ответа
      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        // Парсим ответ один раз
        const main = JSON.parse(response)?.result;
        const operations = main?.operations || [];
        const pageCount = main?.page_count;
        const rowCount = main?.row_count;
        const len = operations?.length;

        if (len) result.push(...operations);

        // debugSaveFileToDrive(
        //   `financeTransactionList_${result.length}`,
        //   result,
        // );

        console.log(
          `Страница: ${currentPage} из: ${pageCount}, получено строк: ${len}, всего: ${result.length} из ${rowCount}`,
        );

        // Проверяем условия выхода
        if (len < pageLimit || pageCount === 0) {
          break;
        }

        currentPage++;
      }
    } while (true);
    return result;
  }

  /**
   * Суммы транзакций
   * @description Возвращает итоговые суммы по транзакциям за указанный период
   * @see {@link https://docs.ozon.ru/api/seller/#operation/FinanceAPI_FinanceTransactionTotalV3 Ozon Seller API}
   */
  financeTransactionTotals({
    from = filterDateFromStartYearMsc,
    to = filterDateToNow,
    posting_number,
    transaction_type = FinanceTransactionType.ALL,
  }) {
    const response = this.request({
      endpoint: Methods.FINANCE.TRANSACTIONS_TOTALS,
      body: {
        date: { from, to },
        posting_number: posting_number ? Number(posting_number) : null,
        transaction_type,
      },
    });

    return JSON.parse(response)?.result;
  }

  /**
   * Реестр продаж юридическим лицам
   * @description Используйте метод, чтобы получить отчёт по продажам юридическим лицам.
   * Соответствует разделу Финансы → Документы → Реестр продаж юр. лицам в личном кабинете.
   */
  financeB2bSales({ date, language = Language.DEFAULT, json = true }) {
    if (json) {
      const response = this.request({
        endpoint: Methods.FINANCE.DOCUMENT_B2B_SALES + "/json",
        body: {
          date: date.length > 7 ? date.slice(0, 7) : date,
          language,
        },
      });

      return JSON.parse(response);
    }

    return this._createCsvReport(Methods.FINANCE.DOCUMENT_B2B_SALES, {
      date: date.length > 7 ? date.slice(0, 7) : date,
      language,
    });
  }

  /**
   * Отчёт о взаиморасчётах
   * @description Используйте метод, чтобы получить отчёт о взаиморасчетах.
   * Соответствует разделу Финансы → Документы → Аналитические отчеты → Отчет о взаиморасчетах в личном кабинете.
   */
  financeMutualSettlementCreate({ date, language = Language.DEFAULT }) {
    return this._createCsvReport(Methods.FINANCE.MUTUAL_SETTLEMENT, {
      date: date.length > 7 ? date.slice(0, 7) : date,
      language,
    });
  }

  /**
   * Отчёт о выкупленных товарах
   * @description Возвращает отчёт о товарах, которые выкупил Ozon для продажи в ЕАЭС и другие страны.
   * Соответствует разделу Финансы → Документы → УПД по сделкам с юр. лицами → УПД по выкупленным товарам в личном кабинете.
   * Максимальный период — 31 день.
   */
  financeBuyout({ date_from, date_to }) {
    return JSON.parse(
      this.request({
        endpoint: Methods.FINANCE.BUYOUT,
        body: {
          date_from,
          date_to,
        },
      }),
    );
  }

  /**
   * Отчёт о компенсациях
   * @description Метод для получения отчёта о компенсациях.
   * Соответствует отчёту из раздела Финансы → Документы → Компенсации и прочие начисления в личном кабинете.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_GetCompensationReport Ozon Seller API}
   * @param {string} date отчётный период в формате YYYY-MM
   * @param {Language} [language] язык ответа: Language.RU — русский, Language.EN — английский
   */
  financeCompensation({ date, language = Language.DEFAULT }) {
    return this._createCsvReport(Methods.FINANCE.COMPENSATION, {
      date: date.length > 7 ? date.slice(0, 7) : date,
      language,
    });
  }

  /**
   * Отчёт о декомпенсациях
   * @description Метод для получения отчёта о декомпенсациях.
   * Соответствует отчёту из раздела Финансы → Документы → Компенсации и прочие начисления в личном кабинете.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_GetCompensationReport Ozon Seller API}
   * @param {string} date отчётный период в формате YYYY-MM
   * @param {Language} [language] язык ответа: Language.RU — русский, Language.EN — английский
   */
  financeDecompensation({ date, language = Language.DEFAULT }) {
    return this._createCsvReport(Methods.FINANCE.COMPENSATION, {
      date: date.length > 7 ? date.slice(0, 7) : date,
      language,
    });
  }

  /**
   * Получить справочник начислений
   * @description Метод для получения справочника начислений.
   */
  financeAccrualTypes() {
    do {
      const response = this.request({
        endpoint: Methods.FINANCE.ACCRUAL_TYPES,
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        return JSON.parse(response)?.accrual_types || [];
      }
    } while (true);
  }

  /**
   * Получить начисления по отправлениям
   * @description Метод для получения начислений по отправлениям.
   */
  financeAccrualPostings({ posting_numbers }) {
    do {
      const response = this.request({
        endpoint: Methods.FINANCE.ACCRUAL_POSTINGS,
        body: {
          posting_numbers, // Массив номеров отправлений max 200
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        return JSON.parse(response)?.posting_accruals || [];
      }
    } while (true);
  }

  /**
   * Получить начисления за день
   * @description Метод для получения начислений за день.
   */
  financeAccrualByDay({ date, last_id = "" }) {
    const result = [];

    do {
      const response = this.request({
        endpoint: Methods.FINANCE.ACCRUAL_BY_DAY,
        body: {
          date,
          last_id,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response);
        const accruals = main?.accruals || [];
        const len = accruals.length;

        if (len) result.push(...accruals);

        console.log(
          `Получено строк: ${len} всего: ${result.length} ${last_id}`,
        );

        if (len < 1000 || !main?.last_id) {
          break;
        }

        last_id = main?.last_id;
      }
    } while (true);
    return result;
  }

  /**
   * Получить подробную информацию о ценах товаров
   * @description Доступно для продавцов с подпиской Premium Pro.
   * @see {@link https://docs.ozon.ru/api/seller/#operation/ReportAPI_GetCompensationReport Ozon Seller API}
   * @param {[]} skus массив SKU товаров
   */
  premiumPrices({ skus }) {
    const result = [];

    // Максимально допустимое значение
    const MAX_PAGE_SIZE = 1000;

    if (skus && Array.isArray(skus) && skus.length > MAX_PAGE_SIZE) {
      throw new Error(
        `skus должен быть массивом и содержать не более ${MAX_PAGE_SIZE} элементов, текущая длина: ${skus.length}`,
      );
    }

    do {
      const response = this.request({
        endpoint: Methods.PREMIUM.PRICES,
        body: {
          skus,
        },
      });

      if (this.HTTP_RESPONSE_STATUS_CODE === 200) {
        const main = JSON.parse(response);
        const items = main?.prices || [];
        const len = items.length;

        if (len) result.push(...items);

        console.log(`Строк: ${len} всего: ${result.length}`);

        if (len < MAX_PAGE_SIZE) {
          break;
        }
      }
    } while (true);
    return result;
  }
}

/**
 * Вызываете методы для работы с
 * {@link https://docs.ozon.ru/api/seller/ Ozon Seller API}
 * @param {Object} options
 * @param {number|string} options.clientId Client ID в формате: 12xxxxx
 * @param {string} options.apiKey API-ключ: d5bc0xxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
 * @param {boolean} [options.useTestCircuit=false] - Использовать тестовый аккаунт
 * @param {boolean} [options.requestLog=false] - Печать URL и OPTIONS запроса при выполнении
 * @param {PropertiesService} [options.service] - GAS PropertiesService
 * @returns {Seller} конструктор класса
 * @throws {Error} Если не указан clientId или apiKey
 */
function sellerApi({
  clientId,
  apiKey,
  useTestCircuit = false,
  requestLog = false,
  service = null,
}) {
  if (!clientId || !apiKey) {
    throw new Error("Не указан clientId и apiKey обязательны");
  }

  return new Seller({
    clientId,
    apiKey,
    useTestCircuit,
    requestLog,
    service,
  });
}

class ItemsInAct {
  /**
   * @constructor
   * @param {array.<number|string>} "[delivery_method_id, containers_count, departure_date]"
   * @returns {ItemsInAct}
   */
  constructor([delivery_method_id, containers_count, departure_date]) {
    this.delivery_method_id = String(delivery_method_id);
    this.containers_count = Number(containers_count);
    this.departure_date = departure_date ? String(departure_date) : null;
  }
}

class ItemUpdateStocksByWarehousesFbs {
  /**
   * @constructor создает объект для запроса на изменение остатков на складах для FBO
   * @param {array.<string|number>} data - Массив в формате [offer_id, product_id, stock, warehouse_id]
   * @returns {ItemUpdateStocksByWarehousesFbs}
   */
  constructor([offer_id, product_id, stock, warehouse_id]) {
    if (!offer_id && !product_id) {
      throw new Error(
        "Требуется указать хотя бы один идентификатор: offer_id или product_id",
      );
    }

    if (offer_id && product_id) {
      // offer_id — обязателен, если нет product_id
      this.offer_id = String(offer_id);
    } else {
      // offer_id — обязателен, если нет product_id
      if (offer_id) this.offer_id = String(offer_id);
      // product_id — обязателен, если нет offer_id
      if (product_id) this.product_id = Number(product_id);
    }

    // stock — количество на складе
    const numStock = Number(stock);
    if (isNaN(numStock) || numStock < 0) {
      throw new Error("Stock должен быть неотрицательным числом");
    }
    this.stock = numStock;

    // warehouse_id — идентификатор склада
    const numWarehouseId = Number(warehouse_id);
    if (isNaN(numWarehouseId) || numWarehouseId <= 0) {
      throw new Error("Warehouse_id должен быть положительным числом");
    }
    this.warehouse_id = numWarehouseId;
  }
}

class ItemUpdatePrices {
  /**
   * @constructor создает объект для запроса на изменение цен
   * @param {object} options - An object containing the following properties:
   *   - product_id (number)
   *   - offer_id (string)
   *   - price (string)
   *   - old_price (string)
   *   - min_price (string)
   *   - currency_code (any type)
   *   - auto_action_enabled (boolean or string)
   *   - price_strategy_enabled (boolean or string)
   *   - vat (string)
   *   - quant_size (number)
   * @returns {ItemUpdatePrices}
   */
  constructor([
    product_id,
    offer_id,
    price,
    old_price,
    min_price,
    currency_code,
    min_price_for_auto_actions_enabled,
    auto_add_to_ozon_actions_list_enabled,
    price_strategy_enabled,
    vat,
    quant_size,
  ]) {
    this.product_id = Number(product_id);
    this.offer_id = String(offer_id);
    this.price = String(price);
    this.old_price = String(old_price);
    if (min_price) this.min_price = String(min_price);

    this.auto_add_to_ozon_actions_list_enabled = [
      "ENABLED",
      "DISABLED",
    ].includes(auto_add_to_ozon_actions_list_enabled)
      ? auto_add_to_ozon_actions_list_enabled
      : "UNKNOWN";

    this.price_strategy_enabled = ["ENABLED", "DISABLED"].includes(
      price_strategy_enabled,
    )
      ? price_strategy_enabled
      : "UNKNOWN";

    if (
      (min_price_for_auto_actions_enabled === "TRUE" ||
        this.price_strategy_enabled === "ENABLED") &&
      min_price
    ) {
      this.min_price_for_auto_actions_enabled = true;
    }

    this.currency_code = currency_code || "RUB";

    if (vat >= 0) this.vat = String(vat);
    if (quant_size && typeof quant_size === "number")
      this.quant_size = Number(quant_size);
  }
}

class ItemActionActivate {
  /**
   * @constructor создает объект для добавления товаров в доступную акцию
   * @param {array.<number>} "[product_id, action_price, stock]"
   * @returns {ItemActionActivate}
   */
  constructor([product_id, action_price, stock]) {
    this.product_id = Number(product_id);
    this.action_price = Number(action_price);
    this.stock = Number(stock);
  }
}

/**
 * Функция для обработки ошибок
 * @param {object} item ответ сервера
 */
function extractResponseErr_(item) {
  return [item.code, item.message, item.details];
}

class ItemProduct {
  /**
   * Initializes a new instance of the constructor.
   *
   * @param {Object} args - the arguments to pass to the constructor.
   * @param {number} args.product_id - the Ozon SKU id of the product
   * @param {number} args.quantity - the quantity of the product
   */
  constructor(args) {
    const { product_id, quantity } = args;
    this.product_id = product_id;
    this.quantity = quantity;
  }
}

class ItemActionDiscountsTaskApprove {
  /**
   * @constructor создает объект для согласования заявки на скидку
   * @param {array}
   * @returns {ItemActionDiscountsTaskApprove}
   */
  constructor(
    id,
    seller_comment,
    approved_price,
    approved_quantity_min,
    approved_quantity_max,
  ) {
    this.id = Number(id);
    this.approved_price = Number(approved_price);
    this.seller_comment = String(seller_comment);
    this.approved_quantity_min = Number(approved_quantity_min);
    this.approved_quantity_max = Number(approved_quantity_max);
  }
}

class ItemActionDiscountsTaskDecline {
  /**
   * @constructor создает объект для отклонения заявки на скидку
   * @param {array}
   * @returns {ItemActionDiscountsTaskDecline}
   */
  constructor(id, seller_comment) {
    this.id = Number(id);
    this.seller_comment = String(seller_comment);
  }
}

class OrderBody {
  /**
   * @constructor Создает объединенный объект для запроса на сбор отправлений
   * @param {object} args - the arguments for creating the OrderBody object
   * @param {Array<object>} args.packages - the packages to be sent
   * @param {string} args.posting_number - the posting number
   * @param {boolean} args.additional_data - whether to include additional data (optional)
   * @returns {OrderBody} - the created OrderBody object.
   */
  constructor(args) {
    const { packages, posting_number, additional_data } = args;
    this.packages = packages.map((product) => {
      const { products } = product;
      return {
        products: products.map((item) => new ItemProduct(item)),
      };
    });

    this.posting_number = posting_number;
    this.with = {
      additional_data: additional_data ?? false,
    };
  }
}

/**
 * Создает объединенный объект для запроса на сбор отправлений
 * @param {array} arr [product_id, quantity, posting_number, mandatory_mark, gtd]
 *
 * {
      "packages": [
        {
          "products": [
            {
              "exemplar_info": [
                {
                  "gtd": "string",
                  "is_gtd_absent": true,
                  "mandatory_mark": "string"
                }
              ],
              "product_id": 247511971,
              "quantity": 1
            }
          ]
        }
      ],
      "posting_number": "57195475-0050-3",
      "with": false
    }
 *
 */
function createOrderBodyV3(arr, with_flag = false) {
  let body = {};
  let packages = {};

  let items = {
    products: arr.map((x) => [
      {
        exemplar_info: [
          {
            gtd: x[4] ? String(x[4]) : null,
            is_gtd_absent: x[4] ? false : true,
            rnpt: x[5] ? String(x[5]) : null,
            is_rnpt_absent: x[5] ? false : true,
            mandatory_mark: x[3] ? x[3].split("❤️").join(", ") : null,
          },
        ],
        product_id: Number(x[1]),
        quantity: Number(x[0]),
      },
    ]),
  };

  body.packages = [(packages.packages = items)];
  body.posting_number = String(arr[0][2]);
  body.with = {
    additional_data: Boolean(with_flag),
  };

  const p = {
    ...body,
  };

  p.packages = body.packages.map((package) => {
    package.products = package.products.reduce((a, item) => {
      a.push(...item);
      return a;
    }, []);
    return package;
  });

  return p;
}

class ItemProductExemplar {
  /**
   * @constructor создает объект для валидации кодов маркировки
   * @param {object} args - the arguments for creating the ItemProductExemplar object
   * @param {string} args.gtd - the gtd value (optional)
   * @param {string} args.mandatory_mark - the mandatory_mark value (optional)
   * @param {string} args.jw_uin - the jw_uin value (optional)
   * @param {string} args.rnpt - the rnpt value (optional)
   * @returns {ItemProductExemplar} - the created ItemProductExemplar object
   */
  constructor(args) {
    const { gtd = "", mandatory_mark = "", jw_uin = "", rnpt = "" } = args;
    this.gtd = gtd;
    this.mandatory_mark = mandatory_mark;
    this.jw_uin = jw_uin;
    this.rnpt = rnpt;
  }
}

class ItemProductExemplarSet extends ItemProductExemplar {
  /**
   * @constructor создает объект для проверки и сохранения данных экземпляров
   * @param {object} args - the arguments for creating the ItemProductExemplarSet object
   * @param {string} args.gtd - the gtd value (optional)
   * @param {string} args.mandatory_mark - the mandatory_mark value (optional)
   * @param {string} args.jw_uin - the jw_uin value (optional)
   * @param {string} args.rnpt - the rnpt value (optional)
   * @returns {ItemProductExemplarSet} - the created ItemProductExemplarSet object
   */
  constructor(args) {
    super(args);
    const { gtd = "", rnpt = "" } = args;
    this.is_gtd_absent = !gtd;
    this.is_rnpt_absent = !rnpt;
  }
}

class ProductExemplar {
  /**
   * @constructor создает объект для валиадации или проверки и сохранения экземпляров для сбора заказов
   * @param {object} args
   * @param {string} args.posting_number - the posting number
   * @param {string} args.type - the type of the exemplar
   * @param {Array<object>} args.products
   * @returns {ProductExemplar}
   */
  constructor(args) {
    const { type, posting_number, products } = args;
    this.posting_number = posting_number;
    this.products = products.map((product) => {
      const { product_id, exemplars } = product;
      const mappedExemplars = exemplars.map((item) => {
        if (type === "valdate") {
          return new ItemProductExemplar(item);
        } else if (type === "set") {
          return new ItemProductExemplarSet(item);
        } else {
          throw new Error(
            "Invalid exemplar type. Use one of types 'valdate' or 'set'",
          );
        }
      });
      return {
        exemplars: mappedExemplars,
        product_id: product_id, // the Ozon SKU id of the product
      };
    });
  }
}

class SplitOrderBody {
  /**
   * @constructor Создает объединенный объект для запроса на сбор отправлений
   * @param {object} args - the arguments for creating the OrderBody object
   * @param {Array<object>} args.packages - the packages to be sent
   * @param {string} args.posting_number - the posting number
   * @param {boolean} args.additional_data - whether to include additional data (optional)
   * @returns {OrderBody} - the created OrderBody object.
   */
  constructor(args) {
    const { packages, posting_number, additional_data } = args;
    this.packages = packages.map((product) => {
      const { products } = product;
      return {
        products: products.map((item) => new ItemProduct(item)),
      };
    });

    this.posting_number = posting_number;
    this.with = {
      additional_data: additional_data ?? false,
    };
  }
}

/**
 * Создает разделённый items по отправлениям объект для запроса на сбор отправлений по 1 артикул 1 отправление
 * @param {array} arr масcисв с packages, posting_number
 */
function createSplitOrderBody(arr) {
  let body = {};
  let packages = {};
  let items = [];

  arr.map((x) =>
    items.push({
      items: [
        {
          mandatory_mark: x[3] ? x[3].split("❤️") : [],
          quantity: String(x[0]),
          sku: String(x[1]),
        },
      ],
    }),
  );

  body.packages = packages.packages = items;
  body.posting_number = String(arr[0][2]);

  const p = {
    ...body,
  };

  return p;
}

/**
 * Создает объединенный объект для запроса на сбор отправлений
 * @param {array} arr масcисв с packages, posting_number
 */
function createOrderBodyV2(arr) {
  let body = {};
  let packages = {};

  let items = {
    items: arr.map((x) => [
      {
        // mandatory_mark: x[3] ? [String(x[3])] : [],
        mandatory_mark: x[3] ? x[3].split("❤️") : [],
        quantity: String(x[0]),
        sku: String(x[1]),
      },
    ]),
  };

  body.packages = [(packages.packages = items)];
  body.posting_number = String(arr[0][2]);

  const p = {
    ...body,
  };

  p.packages = body.packages.map((package) => {
    package.items = package.items.reduce((a, item) => {
      a.push(...item);
      return a;
    }, []);
    return package;
  });

  return p;
}

// const createOrderBodyV4 = (arr, with_flag = false) => {
//   const orderBody = new OrderBody(arr, with_flag);
//   return orderBody.getBody();
// };

/**
 * Создает объединенный объект для запроса на сбор отправлений
 * @param {array} arr [product_id, quantity, posting_number]
 *
 * {
  "packages": [
    {
      "products": [
        {
          "product_id": 185479045,
          "quantity": 1
        }
      ]
    }
  ],
  "posting_number": "89491381-0072-1",
  "with": {
    "additional_data": true
  }
}
 *
 */

function createOrderBodyV4(arr, with_flag = false) {
  const products = arr.map(([quantity, product_id]) => ({
    product_id: Number(product_id),
    quantity: Number(quantity),
  }));

  const body = {
    packages: [
      {
        products,
      },
    ],
    posting_number: String(arr[0][2]),
    with: {
      additional_data: Boolean(with_flag),
    },
  };

  return {
    ...body,
    packages: body.packages.map((package) => ({
      ...package,
      products: package.products.flat(),
    })),
  };
}

function createOrderBodyV42(arr, with_flag = false) {
  let body = {};
  let packages = {};

  let items = {
    products: arr.map((x) => [
      {
        product_id: Number(x[1]),
        quantity: Number(x[0]),
      },
    ]),
  };

  body.packages = [(packages.packages = items)];
  body.posting_number = String(arr[0][2]);
  body.with = {
    additional_data: Boolean(with_flag),
  };

  const p = {
    ...body,
  };

  p.packages = body.packages.map((package) => {
    package.products = package.products.reduce((a, item) => {
      a.push(...item);
      return a;
    }, []);
    return package;
  });

  return p;
}
