const PerformanceMethods = Object.freeze({
  GET_TOKEN: "https://api-performance.ozon.ru/api/client/token",

  TOKEN: "/api/client/token", // https://docs.ozon.ru/api/performance/#tag/Intro

  // Список кампаний
  CAMPAIGN: "/api/client/campaign", // https://docs.ozon.ru/api/performance/#tag/Sampaign

  // Список продвигаемых объектов в кампании https://docs.ozon.ru/api/performance/#operation/ListCampaignObjects
  OBJECTS: "/api/client/campaign/%CAMPAIGNID%/objects",

  // Лимиты ставок для инструментов продвижения https://docs.ozon.ru/api/performance/#operation/GetLimitsList
  LIMITS_LIST: "/api/client/limits/list",

  // Статистика по кампаниим https://docs.ozon.ru/api/performance/#operation/SubmitRequest
  STATISTICS: "/api/client/statistics",
  STATISTICS_JSON: "/api/client/statistics/json",

  // Статистика по показам видеобаннера https://docs.ozon.ru/api/performance/#operation/VideoCampaignsSubmitRequest
  VIDEO: "/api/client/statistics/video",
  VIDEO_JSON: "/api/client/statistics/video/json",

  // Отчёт по заказам https://docs.ozon.ru/api/performance/#operation/AttributionSubmitRequest
  SKU_ATTRIBUTION: "/api/client/statistics/attribution",
  SKU_ATTRIBUTION_JSON: "/api/client/statistics/attribution/json",

  // Статистика по кампаниям Оплата за клик и Спецразмещение https://docs.ozon.ru/api/performance/#operation/ProductCampaignList
  SKU_PRODUCT: "/api/client/statistics/campaign/product",
  SKU_PRODUCT_JSON: "/api/client/statistics/campaign/product/json",

  // Статистика по расходу кампаний https://docs.ozon.ru/api/performance/#operation/GetCampaignExpense
  EXPENSE: "/api/client/statistics/expense",
  EXPENSE_JSON: "/api/client/statistics/expense/json",

  // Дневная статистика по кампаниям https://docs.ozon.ru/api/performance/#operation/GetCampaignDailyStats
  DAYLY: "/api/client/statistics/daily",
  DAYLY_JSON: "/api/client/statistics/daily/json",

  // Статистика по медийным кампаниям https://docs.ozon.ru/api/performance/#operation/MediaCampaignList
  MEDIA: "/api/client/statistics/campaign/media",
  MEDIA_JSON: "/api/client/statistics/campaign/media/json",

  // Отчёт по заказам в оплате за заказ https://docs.ozon.ru/api/performance/#operation/SearchPromoOrdersReportSubmitRequest
  SEARCH_PROMO_ORDERS: "/api/client/statistics/orders/generate",
  SEARCH_PROMO_ORDERS_JSON: "/api/client/statistics/orders/generate/json",

  // Отчёт по товарам в оплате за заказ https://docs.ozon.ru/api/performance/#operation/SearchPromoProductsReportSubmitRequest
  SEARCH_PROMO_PRODUCTS: "/api/client/statistics/products/generate",
  SEARCH_PROMO_PRODUCTS_JSON: "/api/client/statistics/products/generate/json",

  // Отчёт по поисковым запросам https://docs.ozon.ru/api/performance/#operation/ExternalStatistics_StatisticsPhrasesSubmitRequest2
  SEARCH_PHRASES: "/api/client/statistics/phrases",
  SEARCH_PHRASES_JSON: "/api/client/statistics/phrases/json",

  // Получить отчёт по заказам в оплате за заказ — все товары https://docs.ozon.ru/api/performance/#operation/GenerateAllSkuPromoOrdersReport
  PROMO_ORDERS_ALL: "/api/client/statistics/all_sku_promo/orders/generate",
  PROMO_ORDERS_ALL_JSON:
    "/api/client/statistics/all_sku_promo/orders/generate/json",

  // Получить отчёт по товарам в оплате за заказ — все товары https://docs.ozon.ru/api/performance/#operation/GenerateAllSkuPromoOrdersReport
  PROMO_PRODUCTS_ALL: "/api/client/statistics/all_sku_promo/products/generate",
  PROMO_PRODUCTS_ALL_JSON:
    "/api/client/statistics/all_sku_promo/products/generate/json",

  // Информация по отчетам
  REPORTS_INTERFACE_LIST: "/api/client/statistics/list", // Список отчётов, сгенерированных через интерфейс https://docs.ozon.ru/api/performance/#operation/ListReports
  REPORTS_API_LIST: "/api/client/statistics/externallist", // Список отчётов, сгенерированных через API // https://docs.ozon.ru/api/performance/#operation/ListReportsExternal
  REPORT_STATUS: "/api/client/statistics/%UUID%", // Список отчётов https://docs.ozon.ru/api/performance/#operation/AttributionSubmitRequest
  REPORT_DOWNLOAD: "/api/client/statistics/report", // Получить отчёты https://docs.ozon.ru/api/performance/#operation/DownloadStatistics

  // Отчёт с аналитикой внешнего трафика
  VENDORS: "/api/client/vendors/statistics", // https://docs.ozon.ru/api/performance/#operation/VendorStatisticsSubmitRequest
  VENDORS_STATUS: "/api/client/vendors/statistics/%UUID%", // Информация об отчёте по UUID
});
