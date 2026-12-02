/**
 * Методы поддерживаемые OZON
 * @see https://docs.ozon.ru/api/seller/
 */
const Methods = Object.freeze({
  // https://seller-edu.ozon.ru/document-manager-api.kms/api/v2/seller-edu/document/public/by-path?path=%2Ffbo%2Fwarehouses%2Ftable-klastery

  /**
   * Получить список ролей и методов по API-ключу
   * @see https://docs.ozon.ru/api/seller/#operation/AccessAPI_RolesByToken
   */

  API_KEYS: {
    ROLES: "v1/roles", // Получить список ролей и методов по API-ключу
  },

  INFO: {
    SELLER: "v1/seller/info", // Информация о кабинете продавца
    LOGOSTIC: "v1/seller/ozon-logistics/info", // Информация о подключении Ozon Логистики
  },

  SELLER: {
    INFO: "v1/seller/info", // Информация о продавце
    LOGISTICS: "v1/seller/ozon-logistics/info", // Информация о подключении Ozon Логистики
  },

  /**
   * Атрибуты и характеристики Ozon
   * @see https://docs.ozon.ru/api/seller/#tag/CategoryAPI
   */
  DESCRIPTION_CATEGORY: {
    TREE: "v1/description-category/tree", // Дерево категорий и типов товаров
    ATTRIBUTE: "v1/description-category/attribute", // Список характеристик категории
    ATTRIBUTE_VALUES: "v1/description-category/attribute/values", // Справочник значений характеристики
    ATTRIBUTE_VALUES_SEARCH: "v1/description-category/attribute/values/search", // Поиск по справочным значениям характеристики
  },

  /**
   * Загрузка и обновление товаров
   * @see https://docs.ozon.ru/api/seller/#tag/ProductAPI
   */
  PRODUCTS: {
    IMPORT: "v3/product/import", // Создать или обновить товар
    IMPORT_INFO: "v1/product/import/info", // Узнать статус добавления товара
    IMPORT_BY_SKU: "v1/product/import-by-sku", // Создать товар по Ozon ID
    PICTURES_IMPORT: "v1/product/pictures/import", // Загрузить или обновить изображения товара
    PICTURES_INFO: "v1/product/pictures/info", // Проверить статус загрузки изображений товара

    LIST: "v3/product/list", // Список товаров
    LIST_INFO: "v3/product/info/list", // Получить список товаров по идентификаторам

    RATING_BY_SKU: "v1/product/rating-by-sku", // Получить контент-рейтинг товаров по

    ATTRIBUTES: "v3/products/info/attributes", // Получить описание характеристик товара
    DESCRIPTION: "v1/product/info/description", // Получить описание товара
    LIMIT: "v4/product/info/limit", // Получить информацию о лимите на загрузку и обновление товаров
    UPDATE_OFFER_ID: "v1/product/update/offer-id", // Изменить артикулы товаров из системы продавца

    ARCIVE: "v1/product/archive", // Перенести товар в архив
    UNARCIVE: "v1/product/unarchive", // Вернуть товар из архива
    DELETE: "v2/products/delete", // Удалить товар без SKU из архива

    GEO_RISTRICTIONS: "v1/products/geo-restrictions-catalog-by-filter", // Получить список геоограничений для услуг
    UPLOAD_DIGITAL_CODES: "v1/product/upload_digital_codes", // Загрузить коды активации для услуг и цифровых товаров
    UPLOAD_DIGITAL_CODES_INFO: "v1/product/upload_digital_codes/info", // Статус загрузки кодов активации
    RELATED_SKU_GET_V1: "v1/product/related-sku/get", // Получить связанные SKU
  },

  /**
   * Цены и остатки товаров
   * @see https://docs.ozon.ru/api/seller/#tag/PricesandStocksAPI
   */
  PRICES_STOCKS: {
    STOCKS: {
      INFO: "v4/product/info/stocks", // Информация о количестве товаров
      BY_WAREHUOSE: "v1/product/info/warehouse/stocks", // Получить информацию по остаткам на складе FBS и rFBS
      BY_WAREHUOSE_FBS: "v2/product/info/stocks-by-warehouse/fbs", // Информация об остатках на складах продавца (FBS и rFBS)
      UPDATE: "v2/products/stocks", // Обновить количество товаров на складах
    },
    PRICES: {
      INFO: "v5/product/info/prices", // Получить информацию о цене товара
      UPDATE: "v1/product/import/prices", // Обновить цену
      DISCOUNTED: "v1/product/info/discounted", // Узнать информацию об уценке и основном товаре по SKU уценённого товара
    },
  },

  /**
   * Акции
   * @see https://docs.ozon.ru/api/seller/#tag/Promos
   */
  ACTIONS: {
    PRODUCTS: {
      LIST: "v1/actions", // Список акций GET
      CANDIDATES: "v1/actions/candidates", // Список доступных для акции товаров
      PRODUCTS_LIST: "v1/actions/products", // Список участвующих в акции товаров
      ACTIVATE: "v1/actions/products/activate", // Добавить товар в акцию
      DEACTIVATE: "v1/actions/products/deactivate", // Удалить товары из акции
    },

    DISCOUNTS: {
      TASK_LIST: "v1/actions/discounts-task/list", // Список заявок на скидку
      TASK_LIST_V2: "v2/actions/discounts-task/list", // Список заявок на скидку
      TASK_APPROVE: "v1/actions/discounts-task/approve", // Согласовать заявку на скидку
      TASK_DECLINE: "v1/actions/discounts-task/decline", // Отклонить заявку на скидку
    },
  },

  PRICING_STRATEGY: {
    COMPETITORS_LIST: "v1/pricing-strategy/competitors/list", // Список конкурентов
    LIST: "v1/pricing-strategy/list", // Список стратегий
    INFO: "v1/pricing-strategy/info", // Информация о стратегии
    CREATE: "v1/pricing-strategy/create", // Создать стратегию
    UPDATE: "v1/pricing-strategy/update", // Обновить стратегию
    DELETE: "v1/pricing-strategy/delete", // Удалить стратегию
    STATUS: "v1/pricing-strategy/status", // Изменить статус стратегии
    STRATEGY_IDS_LIST: "v1/pricing-strategy/strategy-ids-by-product-ids", // Список идентификаторов стратегий
    COMPETITORS_PRICE: "v1/pricing-strategy/product/info", // Цена товара у конкурента
    PRODUCTS_LIST: "v1/pricing-strategy/products/list", // Список товаров в стратегии
    PRODUCTS_ADD: "v1/pricing-strategy/products/add", // Добавить товары в стратегию
    PRODUCTS_DELETE: "v1/pricing-strategy/products/delete", // Удалить товары из стратегии
  },

  /**
   * Сертификаты брендов
   * @see https://docs.ozon.ru/api/seller/#tag/CertificationAPI
   */

  /**
   * Склады
   * @see https://docs.ozon.ru/api/seller/#tag/WarehouseAPI
   */
  WAREHOUSES: {
    LIST: "v2/warehouse/list", // Список складов есть "v2/warehouse/list"
    DELIVERY_METODS_LIST: "v2/delivery-method/list", // Список методов доставки склада
  },

  /**
   * Полигоны
   * @see https://docs.ozon.ru/api/seller/#tag/PolygonAPI
   */
  POLYGON: {
    CREATE: "v1/polygon/create", // Создайте полигон доставки
    BIND: "v1/polygon/bind", // Свяжите метод доставки с полигоном доставки
    DELETE: "v1/polygon/delete", // Удалите полигон
  },

  /**
   * Схема FBO
   * @see https://docs.ozon.ru/api/seller/#tag/FBO
   */
  FBO: {
    POSTING: {
      LIST: "v3/posting/fbo/list", // Список отправлений (версия 3)
      GET: "v2/posting/fbo/get", // Информация об отправлении (версия 2)
      CANCEL_REASON_LIST: "v1/posting/fbo/cancel-reason/list", // Причины отмены отправлений по схеме FBO
      UNPAID_LEGAL_PRODUCTS_LIST: "v1/posting/unpaid-legal/product/list", // Список неоплаченных товаров, заказанных юридическими лицами
    },

    SUPPLY_ORDER: {
      COUNTER: "v1/supply-order/status/counter", // Количество заявок по статусам
      LIST: "v3/supply-order/list", // Список заявок на поставку на склад Ozon
      INFO: "v3/supply-order/get", // Информация о заявке на поставку
      BUNDLE: "v1/supply-order/bundle", // Состав поставки или заявки на поставку

      TIMESLOT_UPDATE: "v1/supply-order/timeslot/update", // Обновить интервал поставки
      TIMESLOT_STATUS: "v1/supply-order/timeslot/status", // Статус интервала поставки
      PASS_CREATE: "v1/supply-order/pass/create", // Указать данные о водителе и автомобиле
      PASS_STATUS: "v1/supply-order/pass/status", // Статус ввода данных о водителе и автомобиле

      DRAFT_CREATE: "v1/draft/create", // Создать черновик заявки на поставку
      DRAFT_CREATE_INFO: "v1/draft/create/info", // Информация о черновике заявки на поставку
      DRAFT_TIMESLOT_INFO: "v1/draft/timeslot/info", // Доступные таймслоты
      DRAFT_SUPPLY_CREATE: "v1/draft/supply/create", // Создать заявку на поставку по черновику
      SUPPLY_CREATE_STATUS: "v1/supply/create/status", // Информация о создании заявки на поставку
    },

    CLUSTER_MACRO_LIST: "/v2/cluster/list", // Получить информацию о макролокальных кластерах
    CLUSTER_LIST: "v1/cluster/list", // Информация о кластерах и их складах
    WAREHOUSES_LIST: "v1/warehouse/fbo/list", // Информация о складах для отгрузки

    SUPPLIER_AVAILABLE_WAREHOUSES: "v1/supplier/available_warehouses", // Загруженность складов Ozon GET
  },

  /**
   * Схемы FBS и rFBS
   * @see https://docs.ozon.ru/api/seller/#tag/FBS
   */
  FBS: {
    POSTING: {
      UNFULFILLED_LIST: "v4/posting/fbs/unfulfilled/list", // Список необработанных отправлений (версия 4)
      LIST: "v4/posting/fbs/list", // Список отправлений (версия 4)
      GET_BY_POSTING_NUMBER: "v3/posting/fbs/get", // Получить информацию об отправлении по идентификатору
      GET_BY_BARCODE: "v2/posting/fbs/get-by-barcode", // Получить информацию об отправлении по штрихкоду

      CANCEL_REASON: "v1/posting/fbs/cancel-reason", // Причины отмены отправления
      CANCEL_REASON_LIST: "v2/posting/fbs/cancel-reason/list", // Причины отмены отправлений

      POSTING_SPLIT: "v1/posting/fbs/split", // Разделить заказ на отправления без сборки

      PRODUCT_COUNTRY_LIST: "v2/posting/fbs/product/country/list", // Список доступных стран-изготовителей
      PRODUCT_COUNTRY_SET: "v2/posting/fbs/product/country/set", // Добавить информацию о стране-изготовителе товара
      MULTIBOXQTY_SET: "v1/posting/multiboxqty/set", // Указать количество коробок для многокоробочных отправлений
      RESTRICTIONS: "v1/posting/fbs/restrictions", // Получить ограничения пункта приёма
      CARRIAGE_DELYVERY_LIST: "v2/carriage/delivery/list", // Список методов доставки и отгрузок

      PACKAGE_LABEL: {
        GET: "v2/posting/fbs/package-label", // Напечатать этикетку
        TASK_LOAD_CREATE: "v1/posting/fbs/package-label/create", // Создать задание на выгрузку этикеток
        GET_FILE: "v1/posting/fbs/package-label/get", // Получить файл с этикетками
        CREATE: "v2/posting/fbs/package-label/create", // Создать задание на формирование этикеток
      },

      CONTAINER_LABELS_GET: "v2/posting/fbs/act/get-container-labels", // Этикетки для грузового места
      ARBITRATION: "v2/posting/fbs/arbitration", // Открыть спор по отправлению
      AWAITING_DELIVERY: "v2/posting/fbs/awaiting-delivery", // Передать отправление к отгрузке
      CANCEL_REASON: "v2/posting/fbs/cancel-reason/list", // Причины отмены отправлений
      CANCEL_CHANGE: "v2/posting/fbs/product/change", // Добавить вес для весовых товаров в отправлении
      CANCEL: "v2/posting/fbs/cancel", // Отменить отправление
      PRODUCT_CANCEL: "v2/posting/fbs/product/cancel", // Отменить отправку некоторых товаров в отправлении

      ACT: {
        GET_BARCODE: "v2/posting/fbs/act/get-barcode", // Штрихкод для отгрузки отправления
        GET_BARCODE_TEXT: "v2/posting/fbs/act/get-barcode/text", // Значение штрихкода для отгрузки отправления
        CREATE: "v2/posting/fbs/act/create", // Подтвердить отгрузку и создать документы
        CHECK_STATUS: "v2/posting/fbs/act/check-status", // Статус отгрузки и документов
        GET_PDF: "v2/posting/fbs/act/get-pdf", // Получить акт и накладную
        DIGITAL_CHECK_STATUS: "v2/posting/fbs/digital/act/check-status", // Статус формирования накладной
        DIGITAL_GET_PDF: "v2/posting/fbs/digital/act/get-pdf", // Получить лист отгрузки по перевозке
        LIST: "v2/posting/fbs/act/list", // Список актов по отгрузкам
        SING: "v2/posting/fbs/digital/act/document-sign", // Подписать документы по отгрузке
        GET_POSTINGS: "v2/posting/fbs/act/get-postings", // Список отправлений в акте
      },
    },

    QUANTS: {
      PRODUCT_LIST: "v1/product/quant/list", // Список эконом-товаров
      PRODUCT_INFO: "v1/product/quant/info", // Информация об эконом-товаре
      LIST: "v1/quant/list", // Список квантов
      INFO: "v1/quant/get", // Информация о кванте и его отправлениях
      SHIP: "v1/quant/ship", // Собрать отправления кванта
      STATUS: "v1/quant/status", // Статус отправлений кванта
    },
  },

  /**
   * Управление кодами маркировки для FBS/rFBS
   * @see https://docs.ozon.ru/api/seller/#tag/FBSandrFBSMarks
   */
  DIGITAL_CODES: {
    PRODUCT_EXEMPLAR_VALIDATE: "v4/fbs/posting/product/exemplar/validate", // Валидация кодов маркировки
    PRODUCT_EXEMPLAR_SET_V4: "v4/fbs/posting/product/exemplar/set", // Проверить и сохранить данные экземпляров
    PRODUCT_EXEMPLAR_STATUS: "v4/fbs/posting/product/exemplar/status", // Получить статус проверки экземпляров
    PRODUCT_EXEMPLAR_SET_V5: "v5/fbs/posting/product/exemplar/set", // Проверить и сохранить данные экземпляров
    PRODUCT_EXEMPLAR_CREATE_OR_GET:
      "v5/fbs/posting/product/exemplar/create-or-get", // Получение данных о созданных экземплярах
    SHIP: "v4/posting/fbs/ship", // Собрать заказ (версия 4)
    SHIP_PACKEGE: "v4/posting/fbs/ship/package", // Частичная сборка отправления
  },

  /**
   * Возвраты товаров
   * @see https://docs.ozon.ru/api/seller/#tag/ReturnsAPI
   */
  RETURNS: {
    LIST: "v1/returns/list", // Информация о возвратах FBO и FBS
    FBO: "v3/returns/company/fbo", // Получить информацию о возвратах FBO
    FBS: "v3/returns/company/fbs", // Получить информацию о возвратах FBS
    RFBS: "v2/returns/rfbs/list", // Список заявок на возврат
  },

  /**
   * Отмены заказов
   * @see https://docs.ozon.ru/api/seller/#tag/CancellationAPI
   */

  /**
   * Чаты с покупателями
   * @see https://docs.ozon.ru/api/seller/#tag/ChatAPI
   */
  CHATS: {
    LIST: "v2/chat/list", // Список чатов
    START: "v1/chat/start", // Создать новый чат
    SEND_MESSAGE: "v1/chat/send/message", // Отправить сообщение в чат
    SEND_FILE: "v1/chat/send/file", // Отправить файл в чат
    HISTORY: "v3/chat/history", // История сообщений в чате
    READ: "v2/chat/read", // Отметить сообщения как прочитанные
  },

  /**
   * Работа с отзывами
   * @see ...
   */
  REWIEWS: {
    COMMENT_CREATE: "v1/review/comment/create", // Оставить комментарий на отзыв
    COMMENT_DELETE: "v1/review/comment/delete", // Удалить комментарий на отзыв
    COMMENT_LIST: "v1/review/comment/list", // Список комментариев на отзыв
    CHANGE_STATUS: "v1/review/change-status", // Изменить статус отзывов
    COUNT: "v1/review/count", // Количество отзывов по статусам
    INFO: "v1/review/info", // Получить информацию об отзыве
    LIST: "v1/review/list", // Получить список отзывов
  },

  /**
   * Накладные
   * @see https://docs.ozon.ru/api/seller/#tag/SupplierAPI
   */
  SUPPLIER_INVOICE: {
    CREATE_OR_UPDATE: "v2/invoice/create-or-update", // Создать или изменить счёт-фактуру
    GET: "v2/invoice/get", // Получить информацию о счёте-фактуре
    FILE_UPLOAD: "v1/invoice/file/upload", // Загрузка счёта-фактуры
    DELETE: "v1/invoice/delete", // Удалить ссылку на счёт-фактуру
  },

  /**
   * Отчёты
   * @see https://docs.ozon.ru/api/seller/#tag/ReportAPI
   */
  REPORTS: {
    INFO: "v1/report/info", // Информация об отчёте
    LIST: "v1/report/list", // Список отчётов
    PRODUCTS: "v1/report/products/create", // Отчёт по товарам
    RETURNS: "v2/report/returns/create", // Отчёт о возвратах (версия 2)
    POSTINGS: "v1/report/postings/create", // Отчёт об отправлениях
    FINANCE_CF: "v1/finance/cash-flow-statement/list", // Финансовый отчёт
    DISCOUNTED: "v1/report/discounted/create", // Выпуск отчёта об уценённых товарах
    WHAREHOUSE_STOCK: "v1/report/warehouse/stock", // Отчёт об остатках на FBS-складе
    PLACEMENT_BY_PRODUCTS: "v1/report/placement/by-products/create", // Получить отчёт о стоимости размещения по товарам
    PLACEMENT_BY_SUPPLIES: "v1/report/placement/by-supplies/create", // Получить отчёт о стоимости размещения по поставкам
  },

  /**
   * Аналитические отчёты
   * @see https://docs.ozon.ru/api/seller/#tag/AnalyticsAPI
   */
  ANALYTICS: {
    STOCK_ON_WAREHOUSES: "v2/analytics/stock_on_warehouses", // Отчёт по остаткам и товарам (версия 2)
    STOCKS: "v1/analytics/stocks", // Получить аналитику по остаткам
    TURNOVER_STOCKS: "v1/analytics/turnover/stocks", // Оборачиваемость товара
    MANAGE_STOCKS: "v1/analytics/manage/stocks", // Управление остатками
  },

  /**
   * Финансовые отчёты
   * @see https://docs.ozon.ru/api/seller/#tag/FinanceAPI
   */
  FINANCE: {
    // Реализации
    REALIZATIONS: "v2/finance/realization", // Отчёт о реализации товаров
    REALIZATIONS_POSTINGS: "v1/finance/realization/posting", // Позаказный отчёт о реализации товаров (с 23.09.23)
    // Транзакции
    TRANSACTIONS_LIST: "v3/finance/transaction/list", // Список транзакций (версия 3)
    TRANSACTIONS_TOTALS: "v3/finance/transaction/totals", // Суммы транзакций
    // Прочее
    DOCUMENT_B2B_SALES: "v1/finance/document-b2b-sales", // Реестр продаж юридическим лицам
    MUTUAL_SETTLEMENT: "v1/finance/mutual-settlement", // Отчёт о взаиморасчётах
    BUYOUT: "v1/finance/products/buyout", // Отчёт о взаиморасчётах

    COMPENSATION: "v1/finance/compensation", // Отчёт о компенсациях
    DECOMPENSATION: "v1/finance/decompensation", // Отчёт о декомпенсациях

    // Начисления
    ACCRUAL_TYPES: "v1/finance/accrual/types", // Получить справочник начислений
    ACCRUAL_POSTINGS: "v1/finance/accrual/postings", // Получить начисления по отправлениям
    ACCRUAL_BY_DAY: "v1/finance/accrual/by-day", // Получить начисления за день
  },

  /**
   * Рейтинг продавца
   * @see https://docs.ozon.ru/api/seller/#tag/SellerRating
   */
  RATINGS: {
    SUMMARY: "v1/rating/summary", // Получить информацию о текущих рейтингах продавца
    HISTORY: "v1/rating/history", // Получить информацию о рейтингах продавца за период
  },

  PREMIUM: {
    REALIZATIONS_BY_DAY: "v1/finance/realization/by-day", // Отчёт о реализации товаров за день (Premium)
    DATA: "v1/analytics/data", // Данные аналитики
    PRICES: "v1/product/prices/details", // Получить подробную информацию о ценах товаров

    QUERIES_PRODUCT: "v1/analytics/product-queries", // Получить информацию о запросах моих товаров
    QUERIES_PRODUCT_DETAIL: "v1/analytics/product-queries/detail", // Получить детализацию запросов по товару
    QUERIES_SEARCH_TEXT: "v1/search-queries/text", // Получить список поисковых запросов по тексту
    QUERIES_SEARCH_TOP: "v1/search-queries/top", // Получить список популярных поисковых запросов
  },
});
