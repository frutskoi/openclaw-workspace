// ###########################################################################################################
// ФИЛЬТРЫ ЗАПРОСОВ
// ###########################################################################################################
const Dir = Object.freeze({
  UNSPECIFIED: "UNSPECIFIED",
  ASC: "ASC",
  DESC: "DESC",
});

const Language = Object.freeze({
  DEFAULT: "DEFAULT",
  RU: "RU",
  EN: "EN",
});

const CurrencyCodes = Object.freeze({
  RUB: "Российский рубль",
  BYN: "Белорусский рубль",
  KZT: "Тенге",
  EUR: "Евро",
  USD: "Доллар США",
  CNY: "Юань",
});

const CurrencyCode = Object.freeze({
  RUB: "RUB",
  BYN: "BYN",
  KZT: "KZT",
  EUR: "EUR",
  USD: "USD",
  CNY: "CNY",
});

const WorkingDays = Object.freeze({
  // Рабочие дни склада:

  UNSPECIFIED: "Не определено",
  MONDAY: "Пн",
  TUESDAY: "Вт",
  WEDNESDAY: "Ср",
  THURSDAY: "Чт",
  FRIDAY: "Пт",
  SATURDAY: "Сб",
  SUNDAY: "Вс",
});

const CarriageLabelType = Object.freeze({
  // Тип этикетки:

  UNSPECIFIED: "Не определено",
  BIG: "Большая",
  SMALL: "Маленькая",
});

// https://docs.ozon.ru/api/seller/#operation/ProductAPI_GetProductInfoPricesV4
const ProductFilterVisibility = Object.freeze({
  ALL: "ALL", // все товары, кроме архивных
  VISIBLE: "VISIBLE", // товары, которые видны покупателям
  INVISIBLE: "INVISIBLE", // овары, которые не видны покупателям
  EMPTY_STOCK: "EMPTY_STOCK", // товары, у которых не указано наличие
  NOT_MODERATED: "NOT_MODERATED", // товары, которые не прошли модерацию
  MODERATED: "MODERATED", // товары, которые прошли модерацию
  DISABLED: "DISABLED", // товары, которые видны покупателям, но недоступны к покупке
  STATE_FAILED: "STATE_FAILED", // товары, создание которых завершилось ошибкой
  READY_TO_SUPPLY: "READY_TO_SUPPLY", // товары, готовые к поставке
  VALIDATION_STATE_PENDING: "VALIDATION_STATE_PENDING", // товары, которые проходят проверку валидатором на премодерации
  VALIDATION_STATE_FAIL: "VALIDATION_STATE_FAIL", // товары, которые не прошли проверку валидатором на премодерации
  VALIDATION_STATE_SUCCESS: "VALIDATION_STATE_SUCCESS", // товары, которые прошли проверку валидатором на премодерации
  TO_SUPPLY: "TO_SUPPLY", // товары, готовые к продаже
  IN_SALE: "IN_SALE", // товары в продаже
  REMOVED_FROM_SALE: "REMOVED_FROM_SALE", // товары, скрытые от покупателей
  // BANNED: "BANNED", // заблокированные товары
  OVERPRICED: " OVERPRICED", // товары с завышенной ценой
  CRITICALLY_OVERPRICED: "CRITICALLY_OVERPRICED", // товары со слишком завышенной ценой
  EMPTY_BARCODE: "EMPTY_BARCODE", // товары без штрихкода
  BARCODE_EXISTS: "BARCODE_EXISTS", // товары со штрихкодом
  QUARANTINE: "QUARANTINE", // товары на карантине после изменения цены более чем на 50%
  ARCHIVED: "ARCHIVED", // товары в архиве
  OVERPRICED_WITH_STOCK: "OVERPRICED_WITH_STOCK", // товары в продаже со стоимостью выше, чем у конкурентов
  PARTIAL_APPROVED: "PARTIAL_APPROVED", // товары в продаже с пустым или неполным описанием
  // IMAGE_ABSENT: "IMAGE_ABSENT", // товары без изображений
  // MODERATION_BLOCK: "MODERATION_BLOCK", // товары, для которых заблокирована модерация
});

// FBO

const FboPostingStatus = Object.freeze({
  AWAITING_PACKAGING: "awaiting_packaging", // ожидает упаковки
  AWAITING_DELIVER: "awaiting_deliver", // ожидает отгрузки
  DELIVERING: "delivering", // доставляется
  DELIVERED: "delivered", // доставлено
  CANCELLED: "cancelled", // отменено
});

// FBS

const FbsPostingStatus = Object.freeze({
  AWAITING_REGISTRATION: "awaiting_registration",
  ACCEPTANCE_IN_PROGRESS: "acceptance_in_progress",
  AWAITING_APPROVE: "awaiting_approve",
  AWAITING_PACKAGING: "awaiting_packaging",
  AWAITING_DELIVER: "awaiting_deliver",
  ARBITRATION: "arbitration",
  CLIENT_ARBITRATION: "client_arbitration",
  DELIVERING: "delivering",
  DRIVER_PICKUP: "driver_pickup",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
  NOT_ACCEPTED: "not_accepted",
  SENT_BY_SELLER: "sent_by_seller",
});

const FbsUnfulfilledStatus = Object.freeze({
  ACCEPTANCE_IN_PROGRESS: "acceptance_in_progress",
  AWAITING_APPROVE: "awaiting_approve",
  AWAITING_PACKAGING: "awaiting_packaging",
  AWAITING_REGISTRATION: "awaiting_registration",
  AWAITING_DELIVER: "awaiting_deliver",
  ARBITRATION: "arbitration",
  CLIENT_ARBITRATION: "client_arbitration",
  DELIVERING: "delivering",
  DRIVER_PICKUP: "driver_pickup",
  NOT_ACCEPTED: "not_accepted",
});

const FbsProductExemplarStatuses = Object.freeze({
  ship_available: "Сборка доступна",
  ship_not_available: "Сборка недоступна",
  validation_in_process: "Экземпляры на проверке",
});

// Возвраты
const ReturnsVisualStatus = Object.freeze({
  DisputeOpened: "Открыт спор с покупателем",
  OnSellerApproval: "На согласовании у продавца",
  ArrivedAtReturnPlace: "В пункте выдачи",
  OnSellerClarification: "На уточнении у продавца",
  OnSellerClarificationAfterPartialCompensation:
    "На уточнении у продавца после частичной компенсации",
  OfferedPartialCompensation: "Предложена частичная компенсация",
  ReturnMoneyApproved: "Одобрен возврат денег",
  PartialCompensationReturned: "Вернули часть денег",
  CancelledDisputeNotOpen: "Возврат отклонён, спор не открыт",
  Rejected: "Заявка отклонена",
  CrmRejected: "Заявка отклонена Ozon",
  Cancelled: "Заявка отменена",
  Approved: "заявка одобрена продавцом",
  ApprovedByOzon: "Заявка одобрена Ozon",
  ReceivedBySeller: "Продавец получил возврат",
  MovingToSeller: "Возврат на пути к продавцу",
  ReturnCompensated: "продавец получил компенсацию",
  ReturningToSellerByCourier: "Курьер везёт возврат продавцу",
  Utilizing: "На утилизации",
  Utilized: "Утилизирован",
  MoneyReturned: "Покупателю вернули всю сумму",
  PartialCompensationInProcess: "Одобрен частичный возврат денег",
  DisputeYouOpened: "Продавец открыл спор",
  CompensationRejected: "Отказано в компенсации",
  DisputeOpening: "Обращение в поддержку отправлено",
  CompensationOffered: "Ожидает вашего решения по компенсации",
  WaitingCompensation: "Ожидает компенсации",
  SendingError: "Ошибка при отправке обращения в поддержку",
  CompensationRejectedBySla: "Истёк срок решения",
  CompensationRejectedBySeller: "Продавец отказался от компенсации",
  MovingToOzon: "Едет на склад Ozon",
  ReturnedToOzon: "На складе Ozon",
  MoneyReturnedBySystem: "Быстрый возврат",
  WaitingShipment: "Ожидает отправки",
});

const ReturnsType = Object.freeze({
  Cancellation: "Полный отказ до вручения",
  ClientReturn: "Клиентский возврат",
  FullReturn: "Полный отказ при вручении",
  PartialReturn: "Частичный отказ при вручении",
  Unknown: "Отмена",
});

const RfbsGroupState = Object.freeze({
  ALL: "All", // все заявки
  NEW: "New", // новые
  DELIVERING: "Delivering", // в пути
  CHECKOUT: "Checkout", // на проверке
  ATRIBUTION: "Arbitration", // спорные
  APPROVED: "Approved", // согласованные
  REJECTED: "Rejected", // отклонённые
});

const WarehouseDeliveryStatuses = Object.freeze({
  NEW: "NEW",
  EDITED: "EDITED",
  ACTIVE: "ACTIVE",
  DISABLED: "DISABLED",
});

const WarehouseType = Object.freeze({
  EXPRESS_DARK_STORE: "EXPRESS_DARK_STORE",
  NOT_EXPRESS_DARK_STORE: "NOT_EXPRESS_DARK_STORE",
  ALL: "ALL",
});

const PricesColorIndex = Object.freeze({
  WITHOUT_INDEX: "Нет индекса",
  SUPER: "Супервыгодный",
  GREEN: "Выгодный",
  YELLOW: "Умеренный",
  RED: "Невыгодный",
});

const PriceIndex = Object.freeze({
  WITHOUT_INDEX: "Нет индекса",
  PROFIT: "Выгодный",
  AVG_PROFIT: "Умеренный",
  NON_PROFIT: "Невыгодный",
});

// Отчеты

const ReportTypes = Object.freeze({
  // Тип отчёта:
  ALL: "ALL", // все отчёты
  SELLER_PRODUCTS: "SELLER_PRODUCTS", // отчёт по товарам
  SELLER_TRANSACTIONS: "SELLER_TRANSACTIONS", // отчёт по транзакциям
  SELLER_PRODUCT_PRICES: "SELLER_PRODUCT_PRICES", // отчёт по ценам товаров
  SELLER_STOCK: "SELLER_STOCK", // отчёт об остатках товаров
  SELLER_RETURNS: "SELLER_RETURNS", // отчёт о возвратах
  SELLER_POSTINGS: "SELLER_POSTINGS", // отчёт об отправлениях
  SELLER_FINANCE: "SELLER_FINANCE", // отчёт о финансах
  SELLER_PRODUCT_DISCOUNTED: "SELLER_PRODUCT_DISCOUNTED", // отчёт об уценённых товарах
  SELLER_PLACEMENT_BY_PRODUCTS: "SELLER_PLACEMENT_BY_PRODUCTS", // отчёт о стоимости размещения по товарам
  SELLER_PLACEMENT_BY_SUPPLIES: "SELLER_PLACEMENT_BY_SUPPLIES", // отчёт о стоимости размещения по поставкам
  DOCUMENT_B2B_SALES: "DOCUMENT_B2B_SALES", // отчёт о продажах юридическим лицам
  MUTUAL_SETTLEMENT: "MUTUAL_SETTLEMENT", // отчёт о взаиморасчётах
  SELLER_RETURNS_V2: "SELLER_RETURNS_V2", // отчёт о возвратах FBO и FBS
  COMPENSATION: "OMPENSATION", // отчёт о компенсациях
  DECOMPENSATION: "DECOMPENSATION", // отчёт о декомпенсациях
});

const ReportStates = Object.freeze({
  // Статус генерации отчёта:
  WAITING: "waiting", // в очереди на обработку,
  PROCESSING: "processing", // обрабатывается,
  SUCCESS: "success", // отчёт успешно создан,
  FAILED: "failed", // ошибка при создании отчёта.
});

const ReportCreateVisibility = Object.freeze({
  ALL: "ALL",
  VISIBLE: "VISIBLE",
  INVISIBLE: "INVISIBLE",
  EMPTY_STOCK: "EMPTY_STOCK",
  NOT_MODERATED: "NOT_MODERATED",
  MODERATED: "MODERATED",
  DISABLED: "DISABLED",
  STATE_FAILED: "STATE_FAILED",
  READY_TO_SUPPLY: "READY_TO_SUPPLY",
  VALIDATION_STATE_PENDING: "VALIDATION_STATE_PENDING",
  VALIDATION_STATE_FAIL: "VALIDATION_STATE_FAIL",
  VALIDATION_STATE_SUCCESS: "VALIDATION_STATE_SUCCESS",
  TO_SUPPLY: "TO_SUPPLY",
  IN_SALE: "IN_SALE",
  REMOVED_FROM_SALE: "REMOVED_FROM_SALE",
  BANNED: "BANNED",
  OVERPRICED: "OVERPRICED",
  CRITICALLY_OVERPRICED: "CRITICALLY_OVERPRICED",
  EMPTY_BARCODE: "EMPTY_BARCODE",
  BARCODE_EXISTS: "BARCODE_EXISTS",
  QUARANTINE: "QUARANTINE",
});

const FinanceTransactionType = Object.freeze({
  ALL: "all",
  ORDERS: "orders",
  RETURNS: "returns",
  SERVICES: "services",
  COMPENSATION: "compensation",
  TRANSFER_DELIVERY: "transferDelivery",
  OTHER: "other",
});

const FinanceTransactionOperationType = Object.freeze({
  CLIENT_RETURN_AGENT_OPERATION: "ClientReturnAgentOperation",
  MARKETPLACE_MARKETING_ACTION_COST_OPERATION:
    "MarketplaceMarketingActionCostOperation",
  MARKETPLACE_SALE_REVIEWS_OPERATION: "MarketplaceSaleReviewsOperation",
  MARKETPLACE_SELLER_COMPENSATION_OPERATION:
    "MarketplaceSellerCompensationOperation",
  OPERATION_AGENT_DELIVERED_TO_CUSTOMER: "OperationAgentDeliveredToCustomer",
  OPERATION_AGENT_DELIVERED_TO_CUSTOMER_CANCELED:
    "OperationAgentDeliveredToCustomerCanceled",
  OPERATION_AGENT_STORNO_DELIVERED_TO_CUSTOMER:
    "OperationAgentStornoDeliveredToCustomer",
  OPERATION_CLAIM: "OperationClaim",
  OPERATION_CORRECTION_SELLER: "OperationCorrectionSeller",
  OPERATION_DEFECTIVEWRITEOFF: "OperationDefectiveWriteOff",
  OPERATION_ITEM_RETURN: "OperationItemReturn",
  OPERATION_LACK_WRITE_OFF: "OperationLackWriteOff",
  OPERATION_MARKETPLACE_CROSSDOCK_SERVICE_WRITE_OFF:
    "OperationMarketplaceCrossDockServiceWriteOff",
  OPERATION_MARKETPLACE_SERVICE_STORAGE: "OperationMarketplaceServiceStorage",
  OPERATION_SET_OFF: "OperationSetOff",
  MARKETPLACE_SELLE_REEXPOSURE_DELIVERY_RETURN_OPERATION:
    "MarketplaceSellerReexposureDeliveryReturnOperation",
  OPERATION_RETURN_GOODS_FBS_OF_RMS: "OperationReturnGoodsFBSofRMS",
  RETURN_AGENT_OPERATION_RFBS: "ReturnAgentOperationRFBS",
  MARKETPLACE_SELLER_SHIPPING_COMPENSATION_RETURN_OPERATION:
    "MarketplaceSellerShippingCompensationReturnOperation",
  OPERATION_MARKETPLACE_SERVICE_PREMIUM_CASHBACK:
    "OperationMarketplaceServicePremiumCashback",
  MARKETPLACE_SERVICE_PREMIUM_PROMOTION: "MarketplaceServicePremiumPromotion",
  MARKETPLACE_REDISTRI_BUTION_OF_ACQUIRING_OPERATION:
    "MarketplaceRedistributionOfAcquiringOperation",
  MARKETPLACE_RETURN_STORAGE_SERVICE_AT_THE_PICKUP_POINT_FBS_ITEM:
    "MarketplaceReturnStorageServiceAtThePickupPointFbsItem",
  MARKETPLACE_RETURN_STORAGE_SERVICE_IN_THE_WAREHOUSE_FBS_ITEM:
    "MarketplaceReturnStorageServiceInTheWarehouseFbsItem",
  MARKETPLACE_SERVICE_ITEM_DELIVERY_KGT: "MarketplaceServiceItemDeliveryKGT",
  MARKETPLACE_SERVICE_ITEM_DIRECT_FLOW_LOGISTIC:
    "MarketplaceServiceItemDirectFlowLogistic",
  MARKETPLACE_SERVICE_ITEM_RETURN_FLOW_LOGISTIC:
    "MarketplaceServiceItemReturnFlowLogistic",
  MARKETPLACE_SERVICE_PREMIUM_CASHBACK_INDIVIDUAL_POINTS:
    "MarketplaceServicePremiumCashbackIndividualPoints",
  OPERATION_MARKETPLACE_WITH_HOLDING_FOR_UNDELIVERABLE_GOODS:
    "OperationMarketplaceWithHoldingForUndeliverableGoods",
});

const ReportListRequestReportType = Object.freeze({
  ALL: "ALL", // все отчёты
  SELLER_PRODUCTS: "SELLER_PRODUCTS", // отчёт по товарам
  SELLER_TRANSACTIONS: "SELLER_TRANSACTIONS", // отчёт по транзакциям
  SELLER_PRODUCT_PRICES: "SELLER_PRODUCT_PRICES", // отчёт по ценам товаров
  SELLER_STOCK: "SELLER_STOCK", // отчёт об остатках товаров
  SELLER_RETURNS: "SELLER_RETURNS", // отчёт о возвратах
  SELLER_POSTINGS: "SELLER_POSTINGS", // отчёт об отправлениях
  SELLER_FINANCE: "SELLER_FINANCE", // отчёт о финансах
  SELLER_PRODUCT_DISCOUNTED: "SELLER_PRODUCT_DISCOUNTED", // отчёт об уценённых товарах
  SELLER_PLACEMENT_BY_PRODUCTS: "SELLER_PLACEMENT_BY_PRODUCTS", // отчёт о стоимости размещения по товарам
  SELLER_PLACEMENT_BY_SUPPLIES: "SELLER_PLACEMENT_BY_SUPPLIES", // отчёт о стоимости размещения по поставкам
  DOCUMENT_B2B_SALES: "DOCUMENT_B2B_SALES", // отчёт о продажах юридическим лицам
  MUTUAL_SETTLEMENT: "MUTUAL_SETTLEMENT", // отчёт о взаиморасчётах
  SELLER_RETURNS_V2: "SELLER_RETURNS_V2", // отчёт о возвратах FBO и FBS
  COMPENSATION: "OMPENSATION", // отчёт о компенсациях
  DECOMPENSATION: "DECOMPENSATION", // отчёт о декомпенсациях
});

const FinanceAccrualCategory = Object.freeze({
  POSTING: "По отправлению",
  ITEM: "По товару",
  NON_ITEM: "Без привязки к товару",
  UNSPECIFIED: "Не определено",
});

// Чаты

const ChatStatus = Object.freeze({
  ALL: "All", // все чаты.
  OPENED: "Opened", // открытые чаты.
  CLOSED: "Closed", // закрытые чаты.
});

const ChatStatusResult = Object.freeze({
  All: "Все чаты",
  Opened: "Открытый",
  Closed: "Закрытый",
});

const ChatType = Object.freeze({
  Seller_Support: "С поддержкой",
  Buyer_Seller: "С покупателем",
});

const ChatHistoryDirection = Object.freeze({
  // Направление сортировки сообщений

  FORWARD: "Forward", // от старых к новым.
  BACKWARD: "Backward", //от новых к старым.
});

const ChatUserType = Object.freeze({
  customer: "Покупатель",
  seller: "Продавец",
  crm: "Системные сообщения",
  courier: "Курьер",
  support: "Поддержка",
});

const ChatModerateImageStatus = Object.freeze({
  // Статус модерации изображения
  SUCCESS: "Прошло модерацию",
  MODERATION: "На модерации",
  FAILED: "Не прошло модерацию",
});

// Акции

const ActionsDiscountsStatusResult = Object.freeze({
  // Статус заявки на скидку
  NEW: "Новая",
  SEEN: "Просмотренная",
  APPROVED: "Одобренная",
  PARTLY_APPROVED: "Одобренная частично",
  DECLINED: "Отклонённая",
  AUTO_DECLINED: "Отклонена автоматически",
  DECLINED_BY_USER: "Отклонена покупателем",
  COUPON: "Скидка по купону",
  PURCHASED: "Купленная",
});

const ActionsDiscountsStatus = Object.freeze({
  // Статус заявки на скидку
  NEW: "NEW",
  SEEN: "SEEN",
  APPROVED: "APPROVED",
  PARTLY_APPROVED: "PARTLY_APPROVED",
  DECLINED: "DECLINED",
  AUTO_DECLINED: "AUTO_DECLINED",
  DECLINED_BY_USER: "DECLINED_BY_USER",
  COUPON: "COUPON",
  PURCHASED: "PURCHASED",
});

const TurnoverStocksGrade = Object.freeze({
  GRADES_NONE: "Ожидаются поставки",
  GRADES_NOSALES: "Нет продаж",
  GRADES_GREEN: "Зелёный, «хороший»",
  GRADES_YELLOW: "Жёлтый, «средний»",
  GRADES_RED: "Красный, «плохой»",
  GRADES_CRITICAL: "Критический",
});

const AnalyticsStocksTurnoverGrade = Object.freeze({
  // Статус ликвидности товара
  UNSPECIFIED: "Значение не определено",
  TURNOVER_GRADE_NONE: "Нет статуса",
  DEFICIT: "Дефицитный (до 28 дн.)",
  POPULAR: "Очень популярный (на 28–56 дн.)",
  ACTUAL: "Популярный (на 56–120 дн.)",
  SURPLUS: "Избыточный (более чем на 120 дн.)",
  NO_SALES: "Без продаж (28 дн.)",
  WAS_NO_SALES: "Без продаж и сотатков (28 дн.)",
  RESTRICTED_NO_SALES:
    "Без продаж, ограничен (120 дн., нельзя добавить вопставку)",
  COLLECTING_DATA: "Сбор данных (60 дн. после поставки)",
  WAITING_FOR_SUPPLY: "Ожидаем поставки",
  WAS_DEFICIT: "Был дефицитным (остаток 0, был дефицитным  56 дн.)",
  WAS_POPULAR: "Был очень популярным (остаток 0, был очень популярным 56 дн.)",
  WAS_ACTUAL: "Был популярным (остаток 0, был популярным 56 дн.)",
  WAS_SURPLUS: "Был избыточным (остаток 0, был избыточным 56 дн.)",
});

const AnalyticsStocksTurnoverGrades = Object.freeze({
  // Статус ликвидности товара
  TURNOVER_GRADE_NONE: "TURNOVER_GRADE_NONE",
  DEFICIT: "DEFICIT",
  POPULAR: "POPULAR",
  ACTUAL: "ACTUAL",
  SURPLUS: "SURPLUS",
  NO_SALES: "NO_SALES",
  WAS_NO_SALES: "WAS_NO_SALES",
  RESTRICTED_NO_SALES: "RESTRICTED_NO_SALES",
  COLLECTING_DATA: "COLLECTING_DATA",
  WAITING_FOR_SUPPLY: "WAITING_FOR_SUPPLY",
  WAS_DEFICIT: " WAS_DEFICIT",
  WAS_POPULAR: "WAS_POPULAR",
  WAS_ACTUAL: "WAS_ACTUAL",
  WAS_SURPLUS: "WAS_SURPLUS",
});

const AnalyticsStocksTag = Object.freeze({
  // Теги товара
  ITEM_ATTRIBUTE_NONE: "Без тега",
  ECONOM: "Эконом-товар",
  NOVEL: "Новинка",
  DISCOUNT: "Уценённый товар",
  FBS_RETURN: "Товар из возврата FBS",
  SUPER: "Super-товар",
});

const AnalyticsStocksTags = Object.freeze({
  // Теги товара
  ITEM_ATTRIBUTE_NONE: "ITEM_ATTRIBUTE_NONE",
  ECONOM: "ECONOM",
  NOVEL: "NOVEL",
  DISCOUNT: "DISCOUNT",
  FBS_RETURN: "FBS_RETURN",
  SUPER: "SUPER",
});

// Кластеры

const ClusterType = Object.freeze({
  CLUSTER_TYPE_UNKNOWN: "CLUSTER_TYPE_UNKNOWN", // неизвестен
  CLUSTER_TYPE_OZON: "CLUSTER_TYPE_OZON", // кластер в России
  CLUSTER_TYPE_CIS: "CLUSTER_TYPE_CIS", // кластер в СНГ
});

const ClusterHumanType = Object.freeze({
  // Тип кластера:
  UNKNOWN: "Неизвестен", // неизвестен
  OZON: "Россия", // кластер в России
  CIS: "СНГ", // кластер в СНГ
});

const ClusterWerehouseType = Object.freeze({
  //  Тип склада:
  FULL_FILLMENT: "Фулфилмент",
  EXPRESS_DARK_STORE: "Даркстор",
  SORTING_CENTER: "Сортировочный центр",
  ORDERS_RECEIVING_POINT: "Пункт приёма заказов",
  CROSS_DOCK: "Кросс-докинг",
  DISTRIBUTION_CENTER: "Распределительный центр",
});

const StocksShipmentTypes = {
  SHIPMENT_TYPE_GENERAL: "Обычный товар",
  SHIPMENT_TYPE_BOX: "Коробка",
  SHIPMENT_TYPE_PALLET: "Палета",
};

// Работа с отзывами

const ReviewsStatuses = Object.freeze({
  ALL: "ALL", // все
  UNPROCESSED: "UNPROCESSED", // необработанные
  PROCESSED: "PROCESSED", // обработанные
});

const ReviewsStatus = Object.freeze({
  UNPROCESSED: "Необработанный",
  PROCESSED: "Обработанный",
});

const ReviewsOrdersStatuses = Object.freeze({
  DELIVERED: "Доставлен",
  CANCELLED: "Отменён",
});

// Работа с поставками

const SupplyStates = Object.freeze({
  UNSPECIFIED: "Не определён",
  DATA_FILLING: "Заполнение данных",
  READY_TO_SUPPLY: "Готова к отгрузке",
  ACCEPTED_AT_SUPPLY_WAREHOUSE: "Принята на точке отгрузки",
  IN_TRANSIT: "В пути",
  ACCEPTANCE_AT_STORAGE_WAREHOUSE: "Приёмка на складе",
  REPORTS_CONFIRMATION_AWAITING: "Согласование актов",
  REPORT_REJECTED: "Спор",
  COMPLETED: "Завершена",
  REJECTED_AT_SUPPLY_WAREHOUSE: "Отказано в приёмке",
  CANCELLED: "Отменена",
  OVERDUE: "Просрочена",
});

const SupplyTimeslotFilterType = Object.freeze({
  UNSPECIFIED: "UNSPECIFIED", // "Не определён"
  BY_LOCAL_TIME: "BY_LOCAL_TIME", // "По локальному времени пункта отгрузки"
  BY_UTC_TIME: "BY_UTC_TIME", // "по времени в UTC"
});

const SupplySortBy = Object.freeze({
  UNSPECIFIED: "UNSPECIFIED", // не определён
  ORDER_CREATION: "ORDER_CREATION", // по дате создания заявки
  ORDER_STATE_UPDATED_AT: "ORDER_STATE_UPDATED_AT", // по обновлению статуса заявки
  TIMESLOT_FROM_UTC: "TIMESLOT_FROM_UTC", // по таймслоту в UTC
  TIMESLOT_FROM_LOCAL: "TIMESLOT_FROM_LOCAL", // по таймслоту в локальном времени
});

const SupplyBundleSortField = Object.freeze({
  SKU: "SKU", // SKU;
  NAME: "NAME", //  названию товара;
  QUANTITY: "QUANTITY", //  количеству;
  TOTAL_VOLUME_IN_LITRES: "TOTAL_VOLUME_IN_LITRES", //  объёму в литрах.
});

const SupplyBundleSuperAttribute = Object.freeze({
  // Метка Super-товара
  ITEM_SFBO_ATTRIBUTE_NONE: "Без метки",
  ITEM_SFBO_ATTRIBUTE_SUPER_FBO: "Super-товар",
  ITEM_SFBO_ATTRIBUTE_ANTI_FBO: "Неходовой товар",
});

const SupplyBundleShipmentType = Object.freeze({
  // Тип упаковки
  BUNDLE_ITEM_SHIPMENT_TYPE_GENERAL: "Обычный товар",
  BUNDLE_ITEM_SHIPMENT_TYPE_BOX: "Коробка",
  BUNDLE_ITEM_SHIPMENT_TYPE_PALLET: "Палета",
});

const SupplyBundleTags = Object.freeze({
  EVSD_REQUIRED: "С сертификацией «Меркурий»",
  MARKING_REQUIRED: "С обязательной маркировкой «Честный ЗНАК»",
  MARKING_POSSIBLE: "С возможной маркировкой «Честный ЗНАК»",
  JEWELRY: "С признаком ювелирного изделия",
  TRACEABLE: "С признаком прослеживаемости",
  ETTN_REQUIRED:
    "С признаком прослеживаемости, для которого необходима электронная ТТН",
  UNDEFINED: "Неизвестный тег",
});

const SupplyBundlePlacementZone = Object.freeze({
  UNSPECIFIED: "Не указана",
  CLOSED_ZONE: "зЗакрытая зона",
  DANGEROUS_GOODS: "Товар 2–4 класса опасности",
  PRODUCTS: "Продукты",
  SORT: "Сортируемый товар",
  NON_SORT: "Несортируемый товар",
  OVERSIZE: "Крупногабаритный товар",
  JEWELRY: "Ювелирные изделия",
  UNRESOLVED: "Неизвестная зона",
});

const ActionsAddMode = Object.freeze({
  NOT_SET: "Не установлено",
  MANUAL: "Вручную",
  AUTO: "Автоматически",
});

const PremiumSubscriptionTypeHuman = Object.freeze({
  // Тип подписки:
  UNKNOWN: "неизвестный",
  UNSPECIFIED: "нет подписки",
  PREMIUM: "Premium",
  PREMIUM_LITE: "Premium Lite",
  PREMIUM_PLUS: "Premium Plus",
  PREMIUM_PRO: "Premium Pro",
});

const PremiumSubscriptionType = Object.freeze({
  // Тип подписки:
  UNKNOWN: "UNKNOWN",
  UNSPECIFIED: "UNSPECIFIED",
  PREMIUM: "PREMIUM",
  PREMIUM_LITE: "PREMIUM_LITE",
  PREMIUM_PLUS: "PREMIUM_PLUS",
  PREMIUM_PRO: "PREMIUM_PRO",
});

/**
 * Проверяет наличие указанного типа подписки у продавца
 * @param {PremiumSubscriptionType} subscriptionType - Тип подписки из PremiumSubscriptionType
 * @returns {boolean} true если подписка указанного типа активна, иначе false
 */
function hasSubscription(Seller, subscriptionType) {
  const premium = Seller.infoSeller()?.subscription;

  if (context.requestLog) console.log(JSON.stringify(premium, null, 2));

  if (!premium?.is_premium) {
    return false;
  }

  return premium?.type === subscriptionType;
}

var utilsSeller = (function () {
  return {
    // Общие
    PremiumSubscriptionType: PremiumSubscriptionType,
    hasSubscription: hasSubscription,
    Dir: Dir,
    Language: Language,
    CurrencyCodes: CurrencyCodes,
    CurrencyCode: CurrencyCode,
    ProductFilterVisibility: ProductFilterVisibility,
    // FBO
    FboPostingStatus: FboPostingStatus,
    // FBS
    FbsPostingStatus: FbsPostingStatus,
    FbsProductExemplarStatuses: FbsProductExemplarStatuses,
    RfbsGroupState: RfbsGroupState,
    // ???
    PricesColorIndex: PricesColorIndex,
    PriceIndex: PriceIndex,
    WarehouseType: WarehouseType,
    WarehouseDeliveryStatuses: WarehouseDeliveryStatuses,
    // Отчёты
    ReportTypes: ReportTypes,
    ReportStates: ReportStates,
    ReportCreateVisibility: ReportCreateVisibility,
    FinanceTransactionType: FinanceTransactionType,
    FinanceTransactionOperationType: FinanceTransactionOperationType,
    ReportListRequestReportType: ReportListRequestReportType,
    // Поставки
    SupplyStates: SupplyStates,
    SupplyBundleSortField: SupplyBundleSortField,
    SupplyBundleSuperAttribute: SupplyBundleSuperAttribute,
    SupplyBundleShipmentType: SupplyBundleShipmentType,
    SupplyBundleTags: SupplyBundleTags,
    SupplyBundlePlacementZone: SupplyBundlePlacementZone,
    // Акции
    ActionsDiscountsStatusResult: ActionsDiscountsStatusResult,
    ActionsDiscountsStatus: ActionsDiscountsStatus,
    // Остатки
    TurnoverStocksGrade: TurnoverStocksGrade,
    AnalyticsStocksTurnoverGrade: AnalyticsStocksTurnoverGrade,
    AnalyticsStocksTurnoverGrades: AnalyticsStocksTurnoverGrades,
    AnalyticsStocksTag: AnalyticsStocksTag,
    AnalyticsStocksTags: AnalyticsStocksTags,
    StocksShipmentTypes: StocksShipmentTypes,
    // Кластеры
    ClusterType: ClusterType,
    ClusterHumanType: ClusterHumanType,
    ClusterWerehouseType: ClusterWerehouseType,
    // Работа с отзывами
    ReviewsStatuses: ReviewsStatuses,
    ReviewsStatus: ReviewsStatus,
    ReviewsOrdersStatuses: ReviewsOrdersStatuses,
    // Работа с вопросами и ответами
    ChatStatus: ChatStatus,
    ChatStatusResult: ChatStatusResult,
    ChatType: ChatType,
    ChatHistoryDirection: ChatHistoryDirection,
    ChatUserType: ChatUserType,
  };
})();
