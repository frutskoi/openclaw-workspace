const CampaignPaymentType = Object.freeze({
  CPC: "За клики",
  CPM: "За показы",
  CPO: "За заказы",
});

const CampaignState = Object.freeze({
  CAMPAIGN_STATE_RUNNING: "Активная",
  CAMPAIGN_STATE_PLANNED: "Сроки проведения не наступили",
  CAMPAIGN_STATE_STOPPED: "Приостановленна из-за нехватки бюджета",
  CAMPAIGN_STATE_INACTIVE: "Остановлена владельцем",
  CAMPAIGN_STATE_ARCHIVED: "Архивная",
  CAMPAIGN_STATE_MODERATION_DRAFT: "Отредактирована до отправки на модерацию",
  CAMPAIGN_STATE_MODERATION_IN_PROGRESS: "На модерации",
  CAMPAIGN_STATE_MODERATION_FAILED: "Непрошла модерацию",
  CAMPAIGN_STATE_FINISHED: "Завершена",
});

// advObjectType
const CampaignObjectType = Object.freeze({
  SKU: "Оплата за клик",
  SEARCH_PROMO: "Оплата за заказ",
  BANNER: "Баннерная",
  // старые
  VIDEO_BANNER: "Видеобаннеры",
  BRAND_SHELF: "Брендовая полка",
  BOOSTING_SKU: "Продвижение в поиске",
  ACTION_CAS: "РК для акции",
  PROMO_PACKAGE_SERVICE: "Amplify.ru",
});

const CampaignObjectTypeReverse = Object.freeze({
  "Оплата за клик": "SKU",
  Баннерная: "BANNER",
  // старые
  Видеобаннеры: "VIDEO_BANNER",
  "Брендовая полка": "BRAND_SHELF",
  "Продвижение в поиске": "BOOSTING_SKU",
  "РК для акции": "ACTION_CAS",
  "Amplify.ru": "PROMO_PACKAGE_SERVICE",
  "Оплата за заказ": "SEARCH_PROMO",
});

const CampaignPlacement = Object.freeze({
  PLACEMENT_INVALID: "Не определено",
  PLACEMENT_PDP: "Карточка товара (РК с ручным правлением)",
  PLACEMENT_SEARCH_AND_CATEGORY: "Поиск и рекомендации",
  PLACEMENT_TOP_PROMOTION: "Поиск",
  PLACEMENT_OVERTOP: "Поиск и главная (Спецразмещение)",
  PLACEMENT_TAKEOVER: "Превые 4 плитки", // одновременный показ товаров на первых 4 плитках
});

const CampaignsPlacement = Object.freeze({
  invalid: "Не определено",
  pdp: "Карточка товара (РК с ручным правлением)",
  "search-and-category": "Поиск и рекомендации",
  "top-promotion": "Поиск",
  takeover: "Превые 4 плитки", // одновременный показ товаров на первых 4 плитках
  overtop: "Поиск и главная (Спецразмещение)",
});

const CampaignProductAutopilotStrategy = Object.freeze({
  MAX_VIEWS: "Max кол-во показов",
  MAX_CLICKS: "Max кол-во кликов (Поиск и рекомендации)",
  TOP_MAX_CLICKS: "Max кол-во кликов (Поиск)",
  TAKEOVER: "Спецразмещение (Поиск)",
  NO_AUTO_STRATEGY: "Не используется",
  TARGET_BIDS: "Ср. стоимость клика (Поиск и рекомендации)",
  TOP_PROMOTION: "Вывод в топ",
});

const CampaignProductCampaignMode = Object.freeze({
  PRODUCT_CAMPAIGN_MODE_AUTO: "Вручную",
  PRODUCT_CAMPAIGN_MODE_MANUAL: "Автоматически",
});

const CampaignSkuAddMode = Object.freeze({
  PRODUCT_CAMPAIGN_SKU_ADD_MODE_UNKNOWN: "Не установлена",
  PRODUCT_CAMPAIGN_SKU_ADD_MODE_MANUAL: "Только вручную",
  PRODUCT_CAMPAIGN_SKU_ADD_MODE_AUTO: "Автоматически",
});

const CampaignBudgetType = Object.freeze({
  PRODUCT_CAMPAIGN_BUDGET_TYPE_WEEKLY: "По неделям",
  PRODUCT_CAMPAIGN_BUDGET_TYPE_DAILY: "По дням",
  PRODUCT_CAMPAIGN_BUDGET_TYPE_UNSPECIFIED: "Не указано",
});

const CampaignExpenseStrategy = Object.freeze({
  ASAP: "Как можно скорее",
  DAILY_BUDGET: "Дневной бюджет",
});

const WeekDays = Object.freeze({
  MONDAY: "Понедельник",
  TUESDAY: "Вторник",
  WEDNESDAY: "Среда",
  THURSDAY: "Четверг",
  FRIDAY: "Пятница",
  SATURDAY: "Суббота",
  SUNDAY: "Воскресенье",
  DAY_OF_WEEK_UNSPECIFIED: "Не указано",
});

const ProductState = Object.freeze({
  archived: "Архив",
  inactive: "Остановлена",
  stopped: "Приостановленна из-за нехватки бюджета",
  finished: "Завершена",
  running: "Активная",
});

const ProductPriority = Object.freeze({
  auction: "Аукцион",
});

const StatGroupBy = Object.freeze({
  DATE: "DATE", // группировка по дате (по дням)
  START_OF_WEEK: "START_OF_WEEK", // группировка по неделям
  START_OF_MONTH: "START_OF_MONTH", // группировка по месяцам
});

const VendorType = Object.freeze({
  TRAFFIC_SOURCES: "По источникам трафика",
  ORDERS: "По заказам",
});

const VendorTypes = Object.freeze({
  TRAFFIC_SOURCES: "TRAFFIC_SOURCES",
  ORDERS: "ORDERS",
});

const PfReportStates = Object.freeze({
  NOT_STARTED: "NOT_STARTED", // — запрос ожидает выполнения;
  IN_PROGRESS: "IN_PROGRESS", // — запрос выполняется в данный момент;
  ERROR: "ERROR", // — выполнение запроса завершилось ошибкой;
  OK: "OK", // — запрос успешно выполнен.
});

const Kind = Object.freeze({
  STATS: "STATS", // — отчёт по кампании;
  SEARCH_PHRASES: "SEARCH_PHRASES", // — отчёт по поисковым фразам и по категории товаров;
  ATTRIBUTION: "ATTRIBUTION", // — отчёт по заказам для продвижения в поиске;
  VIDEO: "VIDEO", // — отчёт по показам видеобаннера.
});

const LimitsPlacement = Object.freeze({
  CAMPAIGN_PLACEMENT_SEARCH_AND_CATEGORY: "Поиск и рекомендации",
  CAMPAIGN_PLACEMENT_TOP_PROMOTION: "Поиск",
  CAMPAIGN_PLACEMENT_OVERTOP: "Спецразмещение",
  CAMPAIGN_PLACEMENT_TAKEOVER: "Превые 4 плитки",
});

const LimitsObjectType = Object.freeze({
  SKU: "Оплата за клик",
  SEARCH_PROMO: "Оплата за заказ",
});

const LimitsPaymentMethod = Object.freeze({
  CPC: "За клик",
  CPM: "За 1000 показов",
  CPO: "За заказ",
});

const ProductAdvPlacements = Object.freeze({
  // Тип спецразмещения:
  PRODUCT_PLACEMENT_TYPE_MAIN: "Спецразмещение на главной",
  PRODUCT_PLACEMENT_TYPE_SEARCH: "Спецразмещение в поиске",
  PRODUCT_PLACEMENT_TYPE_MAIN: "Спецразмещение в поиске и на главной",
});

var utilsPerformance = (function () {
  return {
    CampaignObjectType: CampaignObjectType,
    CampaignObjectTypeReverse: CampaignObjectTypeReverse,
    CampaignState: CampaignState,
    CampaignPaymentType: CampaignPaymentType,
    CampaignPlacement: CampaignPlacement,
    CampaignProductAutopilotStrategy: CampaignProductAutopilotStrategy,
    CampaignProductCampaignMode: CampaignProductCampaignMode,
    CampaignSkuAddMode: CampaignSkuAddMode,
    ProductState: ProductState,
    ProductPriority: ProductPriority,
    StatGroupBy: StatGroupBy,
    VendorTypes: VendorTypes,
    VendorType: VendorType,
    PfReportStates: PfReportStates,
    Kind: Kind,
    LimitsPlacement: LimitsPlacement,
    LimitsObjectType: LimitsObjectType,
    LimitsPaymentMethod: LimitsPaymentMethod,
  };
})();
