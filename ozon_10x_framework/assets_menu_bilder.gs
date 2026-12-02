// ####################################################################################################################################
// МЕНЮ БИЛДЕР
// ####################################################################################################################################

/**
 * Объектная структура меню Ozon.
 */
const MENU_STRUCTURE = {
  karandaev: {
    title: "🔽 Ozon",
    items: {
      fboPostingList: {
        label: "1️⃣ Список отправлений FBO (заказы)",
        func: "fboPostingList",
      },
      fbsPostingList: {
        label: "2️⃣ Список отправлений FBS (заказы)",
        func: "fbsPostingList",
      },
      separator1: { separator: true },
      goodsStocksReturns: {
        label: "Товары, остатки, возвраты",
        submenu: {
          reportProducts: {
            label: "Отчёт по товарам",
            func: "reportProducts",
          },
          productsPhoto: { label: "Фото товаров", func: "productsPhoto" },
          separator1: { separator: true },
          stocksAll: { label: "Остатки FBO/FBS", func: "stocksAll" },
          separator2: { separator: true },
          stocksFboSub: {
            label: "Остатки FBO",
            submenu: {
              analyticsStockOnWarehousesReport: {
                label:
                  "Отчёт по остаткам и товарам FBO (будет отключён, используйте Аналитика по остаткам FBO)",
                func: "analyticsStockOnWarehousesReport",
              },
              separator1: { separator: true },
              analyticsStocks: {
                label: "Аналитика по остаткам FBO",
                func: "analyticsStocks",
              },
              fboClusterList: {
                label: "Кластеры FBO",
                func: "fboClusterList",
              },
            },
          },
          separator3: { separator: true },
          stocksFbsSub: {
            label: "Остатки FBS",
            submenu: {
              stocksByWarehouseFbs: {
                label: "Остатки FBS и rFBS",
                func: "stocksByWarehouseFbs",
              },
              reportWarehouseStock: {
                label: "Отчёт об остатках FBS",
                func: "reportWarehouseStock",
              },
            },
          },
        },
      },
      separator2: { separator: true },
      reports: {
        label: "Отчёты",
        submenu: {
          financeAccrualByDay: {
            label: "Список начислений",
            func: "financeAccrualByDay",
          },
          separator1: { separator: true },
          analyticsDataReport: {
            label: "Данные аналитики",
            func: "analyticsDataReport",
          },
        },
      },
      separator3: { separator: true },
      advertising: {
        label: "Реклама",
        submenu: {
          pfCampaigns: { label: "РК Список", func: "pfCampaigns" },
          pfExpense: { label: "РК По расходу", func: "pfExpense" },
          pfDaily: { label: "РК Дневная статистика", func: "pfDaily" },
          separator1: { separator: true },
          pfStatSku: {
            label: "РК Статистика (Оплата за клик)",
            func: "pfStatSku",
          },
          pfPromoOrdersAll: {
            label: "РК По заказам все (Оплата за заказ)",
            func: "pfPromoOrdersAll",
          },
          pfSearchPromoProductsDaily: {
            label: "РК По товарам выбранные (Оплата за заказ) по дням",
            func: "pfSearchPromoProductsDaily",
          },
          pfStatBanners: {
            label: "РК Статистика (Баннерная)",
            func: "pfStatBanners",
          },
          separator2: { separator: true },
          pfStorageClear: {
            label: "❌ Очистить упавшие задачи",
            func: "Ozon.pfStorageClear",
          },
        },
      },
      separator4: { separator: true },
      settings: {
        label: "⚙️ Настройки",
        submenu: {
          access: {
            label: "Доступ",
            submenu: {
              sellerAccess: {
                label: "🔑 Seller API",
                func: "ozonSetSellerAccess",
              },
              separator1: { separator: true },
              performanceAccess: {
                label: "🔑 Performance API",
                func: "ozonSetPerformanceAccess",
              },
            },
          },
          separator1: { separator: true },
          autoUpdate: {
            label: "⏳ Автообновление",
            submenu: {
              sellerApi: {
                label: "Seller API",
                submenu: {
                  trigger2: {
                    label: "Список отправлений FBO",
                    func: "Ozon.trigger2",
                  },
                  trigger3: {
                    label: "Список отправлений FBS",
                    func: "Ozon.trigger3",
                  },
                  separator1: { separator: true },
                  stocksGoods: {
                    label: "Остатки, товары",
                    submenu: {
                      trigger8: {
                        label: "Отчёт по товарам",
                        func: "Ozon.trigger8",
                      },
                      separator1: { separator: true },
                      trigger1: {
                        label: "Остатки FBO/FBS (раз в 30 мин.)",
                        func: "Ozon.trigger1",
                      },
                      separator2: { separator: true },
                      trigger9: {
                        label: "Отчёт по остаткам и товарам FBO (раз в час.)",
                        func: "Ozon.trigger9",
                      },
                      separator3: { separator: true },
                      trigger20: {
                        label: "Аналитика по остаткам FBO (раз в час.)",
                        func: "Ozon.trigger20",
                      },
                      separator4: { separator: true },
                      trigger10: {
                        label: "Отчёт об остатках FBS",
                        func: "Ozon.trigger10",
                      },
                      trigger26: {
                        label: "Остатки FBS и rFBS (раз в час.)",
                        func: "Ozon.trigger26",
                      },
                    },
                  },
                  separator2: { separator: true },
                  reportsAuto: {
                    label: "Отчёты",
                    submenu: {
                      trigger17: {
                        label: "Список начислений",
                        func: "Ozon.trigger17",
                      },
                      separator1: { separator: true },
                      trigger5: {
                        label: "Данные аналитики",
                        func: "Ozon.trigger5",
                      },
                    },
                  },
                },
              },
              separator1: { separator: true },
              performanceApi: {
                label: "Performance API",
                submenu: {
                  triggerPerformance: {
                    label: "✅ Подключить (блок ниже)",
                    func: "Ozon.triggerPerformance",
                  },
                  separator1: { separator: true },
                  triggerPerformance1: {
                    label: "РК Список",
                    func: "Ozon.triggerPerformance1",
                  },
                  triggerPerformance2: {
                    label: "РК По расходу",
                    func: "Ozon.triggerPerformance2",
                  },
                  triggerPerformance3: {
                    label: "РК Дневная статистика",
                    func: "Ozon.triggerPerformance3",
                  },
                  separator2: { separator: true },
                  triggerPerformance4: {
                    label: "РК Статистика (Оплата за клик)",
                    func: "Ozon.triggerPerformance4",
                  },
                  triggerPerformance7: {
                    label: "РК По заказам все (Оплата за заказ)",
                    func: "Ozon.triggerPerformance6",
                  },
                  triggerPerformance5: {
                    label: "РК По товарам выбранные (Оплата за заказ) по дням",
                    func: "Ozon.triggerPerformance5",
                  },
                },
              },
              separator2: { separator: true },
              triggersKarandaev: {
                label: "✅ Установить (все)",
                func: "Ozon.triggersKarandaev",
              },
              separator3: { separator: true },
              deleteTriggers: {
                label: "❌ Удалить все",
                func: "Ozon.deleteTriggers",
              },
            },
          },
          separator2: { separator: true },
          version: {
            label: "🅰️ Текущая версия",
            func: "Ozon.ozonLibraryVersion",
          },
          separator3: { separator: true },
          sheets: {
            label: "📄 Листы",
            submenu: {
              list: { label: "Список", func: "Ozon.getSheetsInBook" },
              sort: { label: "Сортировать", func: "Ozon.sortSheetsInBook" },
              show: { label: "Показать", func: "Ozon.showSheetsInBook" },
              hide: { label: "Скрыть", func: "Ozon.hideSheetsInBook" },
              delete: {
                label: "❗️Удалить",
                func: "Ozon.deleteSheetsInBook",
              },
              separator1: { separator: true },
              clearReportSheets: {
                label: "Очистка перед выгрузкой",
                func: "Ozon.clearReportSheets",
              },
              clear: { label: "Очистить активный", func: "Ozon.clear" },
              separator2: { separator: true },
              copy: {
                label: "Копировать активный",
                func: "Ozon.copyActiveSheet",
              },
            },
          },
        },
      },
    },
  },

  full: {
    title: "🔽 Ozon",
    items: {
      fboPostingList: {
        label: "1️⃣ Список отправлений FBO (заказы)",
        func: "fboPostingList",
      },
      fbsPostingList: {
        label: "2️⃣ Список отправлений FBS (заказы)",
        func: "fbsPostingList",
      },
      separator1: { separator: true },
      goodsStocksReturns: {
        label: "Товары, остатки, возвраты",
        submenu: {
          reportProducts: {
            label: "Отчёт по товарам",
            func: "reportProducts",
          },
          productsPhoto: { label: "Фото товаров", func: "productsPhoto" },
          reportDiscounted: {
            label: "Отчёт об уценённых товарах",
            func: "reportDiscounted",
          },
          separator1: { separator: true },
          stocksAll: { label: "Остатки FBO/FBS", func: "stocksAll" },
          separator2: { separator: true },
          stocksFboSub: {
            label: "Остатки FBO",
            submenu: {
              analyticsStockOnWarehousesReport: {
                label:
                  "Отчёт по остаткам и товарам FBO (будет отключён, используйте Аналитика по остаткам FBO)",
                func: "analyticsStockOnWarehousesReport",
              },
              separator1: { separator: true },
              analyticsStocks: {
                label: "Аналитика по остаткам FBO",
                func: "analyticsStocks",
              },
              analyticsTurnoverStocksReport: {
                label: "Оборачиваемость товара FBO",
                func: "analyticsTurnoverStocksReport",
              },
              separator2: { separator: true },
              warehousesAvailable: {
                label: "Загруженность складов FBO",
                func: "warehousesAvailable",
              },
              separator3: { separator: true },
              fboClusterList: {
                label: "Кластеры FBO",
                func: "fboClusterList",
              },
              separator4: { separator: true },
              fboClusterMacroList: {
                label: "Кластеры FBO (макро)",
                func: "fboClusterMacroList",
              },
            },
          },
          separator3: { separator: true },
          stocksFbsSub: {
            label: "Остатки FBS",
            submenu: {
              stocksByWarehouseFbs: {
                label: "Остатки FBS и rFBS",
                func: "stocksByWarehouseFbs",
              },
              reportWarehouseStock: {
                label: "Отчёт об остатках FBS",
                func: "reportWarehouseStock",
              },
              separator1: { separator: true },
              wherehouses: {
                label: "Cписок складов FBS",
                func: "wherehouses",
              },
            },
          },
          separator4: { separator: true },
          returns: {
            label: "Возвраты",
            submenu: {
              fboFbsReturnsList: {
                label: "Возвраты FBO и FBS",
                func: "fboFbsReturnsList",
              },
              rfbsReturns: {
                label: "Возвраты rFBS",
                func: "rfbsReturns",
              },
              separator1: { separator: true },
              reportReturns: {
                label: "Отчёт о возвратах FBO и FBS",
                func: "reportReturns",
              },
            },
          },
        },
      },
      separator2: { separator: true },
      pricesSub: {
        label: "Цены",
        submenu: {
          prices: { label: "Цены", func: "prices" },
          pricesFull: { label: "Цены (всё)", func: "pricesFull" },
        },
      },
      separator3: { separator: true },
      reports: {
        label: "Отчёты",
        submenu: {
          reportPostingsFbo: {
            label: "1️⃣ Отчёт об отправлениях FBO",
            func: "reportPostingsFbo",
          },
          reportPostingsFbs: {
            label: "2️⃣ Отчёт об отправлениях FBS",
            func: "reportPostingsFbs",
          },
          separator1: { separator: true },
          reportCashFlowStatement: {
            label: "Финансовый отчёт",
            func: "reportCashFlowStatement",
          },
          reportCashFlowStatementWithDetails: {
            label: "Финансовый отчёт (расшифровка)",
            func: "reportCashFlowStatementWithDetails",
          },
          separator2: { separator: true },
          financeAccrualByDay: {
            label: "Список начислений",
            func: "financeAccrualByDay",
          },
          financeRealizations: {
            label: "Отчёт о реализации",
            func: "financeRealizations",
          },
          financeRealizationsPostings: {
            label: "Позаказный отчёт о реализации товаров",
            func: "financeRealizationsPostings",
          },
        },
      },
      separator4: { separator: true },
      premium: {
        label: "Premium-методы",
        submenu: {
          plusPro: {
            label: "Plus и Pro",
            submenu: {
              analyticsDataReport: {
                label: "Данные аналитики",
                func: "analyticsDataReport",
              },
            },
          },
          separator1: { separator: true },
          pro: {
            label: "Pro",
            submenu: {
              prices: {
                label: "Цены (pro информация)",
                func: "premiumPrices",
              },
            },
          },
        },
      },
      separator5: { separator: true },
      actions: {
        label: "Акции",
        submenu: {
          actionsList: { label: "1️⃣ Список акций", func: "actionsList" },
          actionsCandidates: {
            label: "2️⃣ Список доступных для акции товаров",
            func: "actionsCandidates",
          },
          actionsProducts: {
            label: "3️⃣ Список товаров в акциях",
            func: "actionsProducts",
          },
          separator1: { separator: true },
          actionsActivate: {
            label: "✅ Добавить в акции",
            func: "actionsActivate",
          },
          actionsDeactivate: {
            label: "❌ Удалить из акций",
            func: "actionsDeactivate",
          },
        },
      },
      separator6: { separator: true },
      advertising: {
        label: "Реклама",
        submenu: {
          pfCampaigns: { label: "РК Список", func: "pfCampaigns" },
          pfLimitsList: { label: "РК Лимиты ставок", func: "pfLimitsList" },
          pfExpense: { label: "РК По расходу", func: "pfExpense" },
          pfDaily: { label: "РК Дневная статистика", func: "pfDaily" },
          pfSkuProduct: {
            label: "РК Оплата за клик и Спецразмещение",
            func: "pfSkuProduct",
          },
          separator1: { separator: true },
          pfSearchPromoOrders: {
            label: "РК По заказам выбранные (Оплата за заказ)",
            func: "pfSearchPromoOrders",
          },
          pfSearchPromoProducts: {
            label: "РК По товарам выбранные (Оплата за заказ)",
            func: "pfSearchPromoProducts",
          },
          pfPromoOrdersAll: {
            label: "РК По заказам все (Оплата за заказ)",
            func: "pfPromoOrdersAll",
          },
          pfPromoProductsAll: {
            label: "РК По товарам все (Оплата за заказ)",
            func: "pfPromoProductsAll",
          },
          separator2: { separator: true },
          pfStatSku: {
            label: "РК Статистика (Оплата за клик)",
            func: "pfStatSku",
          },
          pfSearchPromoProductsDaily: {
            label: "РК По товарам выбранные (Оплата за заказ) по дням",
            func: "pfSearchPromoProductsDaily",
          },
          separator3: { separator: true },
          pfStatBanners: {
            label: "РК Статистика (Баннерная)",
            func: "pfStatBanners",
          },
          separator4: { separator: true },
          pfStorageClear: {
            label: "❌ Очистить упавшие задачи",
            func: "Ozon.pfStorageClear",
          },
        },
      },
      separator7: { separator: true },
      settings: {
        label: "⚙️ Настройки",
        submenu: {
          access: {
            label: "Доступ",
            submenu: {
              sellerAccess: {
                label: "🔑 Seller API",
                func: "ozonSetSellerAccess",
              },
              separator1: { separator: true },
              performanceAccess: {
                label: "🔑 Performance API",
                func: "ozonSetPerformanceAccess",
              },
            },
          },
          separator1: { separator: true },
          autoUpdate: {
            label: "⏳ Автообновление",
            submenu: {
              sellerApi: {
                label: "Seller API",
                submenu: {
                  trigger2: {
                    label: "Список отправлений FBO (раз в час.)",
                    func: "Ozon.trigger2",
                  },
                  trigger3: {
                    label: "Список отправлений FBS (раз в час.)",
                    func: "Ozon.trigger3",
                  },
                  separator1: { separator: true },
                  stocksGoods: {
                    label: "Остатки, товары",
                    submenu: {
                      trigger8: {
                        label: "Отчёт по товарам",
                        func: "Ozon.trigger8",
                      },
                      separator1: { separator: true },
                      trigger1: {
                        label: "Остатки FBO/FBS (раз в 30 мин.)",
                        func: "Ozon.trigger1",
                      },
                      trigger22: {
                        label: "Остатки FBO/FBS (23-00)",
                        func: "Ozon.trigger22",
                      },
                      separator2: { separator: true },
                      trigger9: {
                        label: "Отчёт по остаткам и товарам FBO (раз в час.)",
                        func: "Ozon.trigger9",
                      },
                      trigger23: {
                        label: "Отчёт по остаткам и товарам FBO (23-00)",
                        func: "Ozon.trigger23",
                      },
                      separator3: { separator: true },
                      trigger20: {
                        label: "Аналитика по остаткам FBO (раз в час.)",
                        func: "Ozon.trigger20",
                      },
                      separator4: { separator: true },
                      trigger10: {
                        label: "Отчёт об остатках FBS",
                        func: "Ozon.trigger10",
                      },
                      trigger26: {
                        label: "Остатки FBS и rFBS (раз в час.)",
                        func: "Ozon.trigger26",
                      },
                      separator5: { separator: true },
                      trigger19: {
                        label: "Возвраты FBO и FBS",
                        func: "Ozon.trigger19",
                      },
                      trigger21: {
                        label: "Возвраты rFBS",
                        func: "Ozon.trigger21",
                      },
                    },
                  },
                  separator2: { separator: true },
                  pricesAuto: {
                    label: "Цены",
                    submenu: {
                      trigger13: {
                        label: "Цены (раз в 2 часа)",
                        func: "Ozon.trigger13",
                      },
                      trigger24: {
                        label: "Цены (23-00)",
                        func: "Ozon.trigger24",
                      },
                      trigger16: {
                        label: "Цены (всё)",
                        func: "Ozon.trigger16",
                      },
                    },
                  },
                  separator3: { separator: true },
                  reportsAuto: {
                    label: "Отчёты",
                    submenu: {
                      trigger14: {
                        label: "Отчёт об отправлениях FBO",
                        func: "Ozon.trigger14",
                      },
                      trigger15: {
                        label: "Отчёт об отправлениях FBS",
                        func: "Ozon.trigger15",
                      },
                      separator1: { separator: true },
                      trigger17: {
                        label: "Список начислений",
                        func: "Ozon.trigger17",
                      },
                      separator2: { separator: true },
                      trigger6: {
                        label: "Финансовый отчёт",
                        func: "Ozon.trigger6",
                      },
                      trigger11: {
                        label: "Финансовый отчёт (расшифровка)",
                        func: "Ozon.trigger11",
                      },
                      separator3: { separator: true },
                      trigger7: {
                        label: "Отчёт о реализации",
                        func: "Ozon.trigger7",
                      },
                      trigger25: {
                        label: "Позаказный отчёт о реализации товаров",
                        func: "Ozon.trigger25",
                      },
                      trigger5: {
                        label: "Данные аналитики",
                        func: "Ozon.trigger5",
                      },
                    },
                  },
                },
              },
              separator1: { separator: true },
              performanceApi: {
                label: "Performance API",
                submenu: {
                  triggerPerformance: {
                    label: "✅ Подключить (блок ниже)",
                    func: "Ozon.triggerPerformance",
                  },
                  separator1: { separator: true },
                  triggerPerformance1: {
                    label: "РК Список",
                    func: "Ozon.triggerPerformance1",
                  },
                  triggerPerformance2: {
                    label: "РК По расходу",
                    func: "Ozon.triggerPerformance2",
                  },
                  triggerPerformance3: {
                    label: "РК Дневная статистика",
                    func: "Ozon.triggerPerformance3",
                  },
                  separator2: { separator: true },
                  triggerPerformance4: {
                    label: "РК Статистика (Оплата за клик)",
                    func: "Ozon.triggerPerformance4",
                  },
                  triggerPerformance7: {
                    label: "РК По заказам все (Оплата за заказ)",
                    func: "Ozon.triggerPerformance6",
                  },
                  triggerPerformance5: {
                    label: "РК По товарам выбранные (Оплата за заказ) по дням",
                    func: "Ozon.triggerPerformance5",
                  },
                },
              },
              separator2: { separator: true },
              deleteTriggers: {
                label: "❌ Удалить все",
                func: "Ozon.deleteTriggers",
              },
            },
          },
          separator2: { separator: true },
          version: {
            label: "🅰️ Текущая версия",
            func: "Ozon.ozonLibraryVersion",
          },
          separator3: { separator: true },
          sheets: {
            label: "📄 Листы",
            submenu: {
              list: { label: "Список", func: "Ozon.getSheetsInBook" },
              sort: { label: "Сортировать", func: "Ozon.sortSheetsInBook" },
              show: { label: "Показать", func: "Ozon.showSheetsInBook" },
              hide: { label: "Скрыть", func: "Ozon.hideSheetsInBook" },
              delete: {
                label: "❗️Удалить",
                func: "Ozon.deleteSheetsInBook",
              },
              separator1: { separator: true },
              clearReportSheets: {
                label: "Очистка перед выгрузкой",
                func: "Ozon.clearReportSheets",
              },
              clear: { label: "Очистить активный", func: "Ozon.clear" },
              separator2: { separator: true },
              copy: {
                label: "Копировать активный",
                func: "Ozon.copyActiveSheet",
              },
            },
          },
        },
      },
    },
  },

  fbo: {
    title: "🔽 Ozon",
    items: {
      fboPostingList: {
        label: "Список отправлений FBO (заказы)",
        func: "fboPostingList",
      },
      separator1: { separator: true },
      fboFbsReturnsList: {
        label: "Возвраты FBO и FBS",
        func: "fboFbsReturnsList",
      },
      separator2: { separator: true },
      stocksPrices: {
        label: "Остатки, цены",
        submenu: {
          reportProducts: {
            label: "Отчёт по товарам",
            func: "reportProducts",
          },
          separator1: { separator: true },
          stocksAll: { label: "Остатки FBO/FBS", func: "stocksAll" },
          separator2: { separator: true },
          stocksFbo: { label: "Остатки по FBO", func: "stocksFbo" },
          analyticsStockOnWarehousesReport: {
            label:
              "Отчёт по остаткам и товарам FBO (будет отключён, используйте Аналитика по остаткам FBO)",
            func: "analyticsStockOnWarehousesReport",
          },
          analyticsStocks: {
            label: "Аналитика по остаткам FBO",
            func: "analyticsStocks",
          },
          analyticsTurnoverStocksReport: {
            label: "Оборачиваемость товара FBO",
            func: "analyticsTurnoverStocksReport",
          },
          fboClusterList: { label: "Кластеры FBO", func: "fboClusterList" },
          separator3: { separator: true },
          warehousesAvailable: {
            label: "Загруженность складов FBO",
            func: "warehousesAvailable",
          },
          separator4: { separator: true },
          prices: { label: "Цены", func: "prices" },
          pricesFull: { label: "Цены (всё)", func: "pricesFull" },
        },
      },
      separator3: { separator: true },
      reports: {
        label: "Отчёты",
        submenu: {
          reportPostingsFbo: {
            label: "Отчёт об отправлениях FBO",
            func: "reportPostingsFbo",
          },
          separator1: { separator: true },
          reportCashFlowStatement: {
            label: "Финансовый отчёт",
            func: "reportCashFlowStatement",
          },
          reportCashFlowStatementWithDetails: {
            label: "Финансовый отчёт (расшифровка)",
            func: "reportCashFlowStatementWithDetails",
          },
          separator2: { separator: true },
          financeAccrualByDay: {
            label: "Список начислений",
            func: "financeAccrualByDay",
          },
          financeRealizations: {
            label: "Отчёт о реализации",
            func: "financeRealizations",
          },
          separator3: { separator: true },
          analyticsDataReport: {
            label: "Данные аналитики",
            func: "analyticsDataReport",
          },
        },
      },
      separator4: { separator: true },
      advertising: {
        label: "Реклама",
        submenu: {
          pfCampaigns: { label: "РК Список", func: "pfCampaigns" },
          pfLimitsList: {
            label: "РК Лимиты ставок",
            func: "pfLimitsList",
          },
          pfExpense: { label: "РК По расходу", func: "pfExpense" },
          pfDaily: {
            label: "РК Дневная статистика",
            func: "pfDaily",
          },
          separator1: { separator: true },
          pfSkuProduct: {
            label: "РК Оплата за клик и Спецразмещение",
            func: "pfSkuProduct",
          },
          pfSearchPromoOrders: {
            label: "РК По заказам выбранные (Оплата за заказ)",
            func: "pfSearchPromoOrders",
          },
          pfSearchPromoProducts: {
            label: "РК По товарам выбранные (Оплата за заказ)",
            func: "pfSearchPromoProducts",
          },
          pfPromoOrdersAll: {
            label: "РК По заказам все (Оплата за заказ)",
            func: "pfPromoOrdersAll",
          },
          pfPromoProductsAll: {
            label: "РК По товарам все (Оплата за заказ)",
            func: "pfPromoProductsAll",
          },
          separator2: { separator: true },
          pfStatSku: {
            label: "РК Статистика (Оплата за клик)",
            func: "pfStatSku",
          },
          pfSearchPromoProductsDaily: {
            label: "РК По товарам выбранные (Оплата за заказ) по дням",
            func: "pfSearchPromoProductsDaily",
          },
          separator3: { separator: true },
          pfStatBanners: {
            label: "РК Статистика (Баннерная)",
            func: "pfStatBanners",
          },
          separator4: { separator: true },
          pfStorageClear: {
            label: "❌ Очистить упавшие задачи",
            func: "Ozon.pfStorageClear",
          },
        },
      },
    },
    separator5: { separator: true },
    settings: {
      label: "⚙️ Настройки",
      submenu: {
        access: {
          label: "Доступ",
          submenu: {
            sellerAccess: {
              label: "🔑 Seller API",
              func: "ozonSetSellerAccess",
            },
            separator1: { separator: true },
            performanceAccess: {
              label: "🔑 Performance API",
              func: "ozonSetPerformanceAccess",
            },
          },
        },
        separator1: { separator: true },
        autoUpdate: {
          label: "⏳ Автообновление",
          submenu: {
            sellerApi: {
              label: "Seller API",
              submenu: {
                trigger2: {
                  label: "Список отправлений FBO",
                  func: "Ozon.trigger2",
                },
                separator1: { separator: true },
                trigger14: {
                  label: "Отчёт об отправлениях FBO",
                  func: "Ozon.trigger14",
                },
                separator2: { separator: true },
                trigger19: {
                  label: "Возвраты FBO и FBS",
                  func: "Ozon.trigger19",
                },
                separator3: { separator: true },
                trigger17: {
                  label: "Список начислений",
                  func: "Ozon.trigger17",
                },
                separator4: { separator: true },
                trigger6: {
                  label: "Финансовый отчёт",
                  func: "Ozon.trigger6",
                },
                trigger11: {
                  label: "Финансовый отчёт (расшифровка)",
                  func: "Ozon.trigger11",
                },
                separator5: { separator: true },
                trigger7: {
                  label: "Отчёт о реализации",
                  func: "Ozon.trigger7",
                },
                trigger5: {
                  label: "Данные аналитики",
                  func: "Ozon.trigger5",
                },
                separator6: { separator: true },
                trigger8: {
                  label: "Отчёт по товарам",
                  func: "Ozon.trigger8",
                },
                trigger1: {
                  label: "Остатки FBO/FBS",
                  func: "Ozon.trigger1",
                },
                trigger18: {
                  label: "Остатки FBO",
                  func: "Ozon.trigger18",
                },
                trigger9: {
                  label: "Отчёт по остаткам и товарам FBO",
                  func: "Ozon.trigger9",
                },
                separator7: { separator: true },
                trigger13: { label: "Цены", func: "Ozon.trigger13" },
                trigger16: {
                  label: "Цены (всё)",
                  func: "Ozon.trigger16",
                },
              },
            },
            separator1: { separator: true },
            performanceApi: {
              label: "Performance API",
              submenu: {
                triggerPerformance: {
                  label: "✅ Подключить (блок ниже)",
                  func: "Ozon.triggerPerformance",
                },
                separator1: { separator: true },
                triggerPerformance1: {
                  label: "РК Список",
                  func: "Ozon.triggerPerformance1",
                },
                triggerPerformance2: {
                  label: "РК По расходу",
                  func: "Ozon.triggerPerformance2",
                },
                triggerPerformance3: {
                  label: "РК Дневная статистика",
                  func: "Ozon.triggerPerformance3",
                },
                separator2: { separator: true },
                triggerPerformance4: {
                  label: "РК Статистика (Оплата за клик)",
                  func: "Ozon.triggerPerformance4",
                },
                triggerPerformance7: {
                  label: "РК По заказам все (Оплата за заказ)",
                  func: "Ozon.triggerPerformance6",
                },
                triggerPerformance5: {
                  label: "РК По товарам (Оплата за заказ) по дням",
                  func: "Ozon.triggerPerformance5",
                },
              },
              separator2: { separator: true },
              deleteTriggers: {
                label: "❌ Удалить все",
                func: "Ozon.deleteTriggers",
              },
            },
          },
          separator2: { separator: true },
          version: {
            label: "🅰️ Текущая версия",
            func: "Ozon.ozonLibraryVersion",
          },
          separator3: { separator: true },
          clearReportSheets: {
            label: "📄 Очистка перед выгрузкой",
            func: "Ozon.clearReportSheets",
          },
          clear: {
            label: "📄 Очистить активный лист",
            func: "Ozon.clear",
          },
          separator4: { separator: true },
          copyActiveSheet: {
            label: "📑 Копировать активный лист в...",
            func: "Ozon.copyActiveSheet",
          },
        },
      },
    },
  },

  prices: {
    title: "🔽 Ozon",
    items: {
      pricesUpdateInfo: {
        label: "⬇️ Цены для обновления",
        func: "pricesUpdateInfo",
      },
      pricesUpdate: { label: "🔄 Обновить цены", func: "pricesUpdate" },
      separator1: { separator: true },
      setAutoActionListOzonEnabled: {
        label: "✅ Автодобавление в акции Ozon",
        func: "setAutoActionListOzonEnabled",
      },
      setAutoActionListOzonDisabled: {
        label: "❌ Автодобавление в акции Ozon",
        func: "setAutoActionListOzonDisabled",
      },
      separator2: { separator: true },
      setPriceStrategyEnabled: {
        label: "✅ Автоприменение стратегий цены",
        func: "setPriceStrategyEnabled",
      },
      setPriceStrategyDisabled: {
        label: "❌ Автоприменение стратегий цены",
        func: "setPriceStrategyDisabled",
      },
      separator3: { separator: true },
      prices: { label: "Цены", func: "prices" },
      pricesFull: { label: "Цены (всё)", func: "pricesFull" },
      separator5: { separator: true },
      reportProducts: { label: "Отчёт по товарам", func: "reportProducts" },
      productsPhoto: { label: "Фото товаров", func: "productsPhoto" },
      separator6: { separator: true },
      settings: {
        label: "⚙️ Настройки",
        submenu: {
          sellerAccess: {
            label: "🔑 Seller API",
            func: "ozonSetSellerAccess",
          },
          separator1: { separator: true },
          version: {
            label: "🅰️ Текущая версия",
            func: "Ozon.ozonLibraryVersion",
          },
        },
      },
    },
  },

  stocksPrices: {
    title: "🔽 Ozon",
    items: {
      stocksFbs: {
        label: "Остатки (FBS и rFBS)",
        submenu: {
          stocksByWarehouseFbs: {
            label: "⬇️ Остатки для обновления",
            func: "stocksByWarehouseFbs",
          },
          separator1: { separator: true },
          stocksUpdateByWarehousesFbs: {
            label: "🔄 Обновить остатки (по складам)",
            func: "stocksUpdateByWarehousesFbs",
          },
          separator2: { separator: true },
          wherehouses: {
            label: "📝 Cписок складов FBS",
            func: "wherehouses",
          },
        },
      },
      separator1: { separator: true },
      prices: {
        label: "Цены",
        submenu: {
          pricesUpdateInfo: {
            label: "⬇️ Цены для обновления",
            func: "pricesUpdateInfo",
          },
          separator1: { separator: true },
          pricesUpdate: { label: "🔄 Обновить цены", func: "pricesUpdate" },
          separator2: { separator: true },
          setAutoActionListOzonEnabled: {
            label: "✅ Автодобавление в акции Ozon",
            func: "setAutoActionListOzonEnabled",
          },
          setAutoActionListOzonDisabled: {
            label: "❌ Автодобавление в акции Ozon",
            func: "setAutoActionListOzonDisabled",
          },
          separator3: { separator: true },
          setPriceStrategyEnabled: {
            label: "✅ Автоприменение стратегий цены",
            func: "setPriceStrategyEnabled",
          },
          setPriceStrategyDisabled: {
            label: "❌ Автоприменение стратегий цены",
            func: "setPriceStrategyDisabled",
          },
          separator4: { separator: true },
          pricesItem: { label: "Цены", func: "prices" },
          pricesFull: { label: "Цены (всё)", func: "pricesFull" },
        },
      },
      separator2: { separator: true },
      reportProducts: { label: "Отчёт по товарам", func: "reportProducts" },
      productsPhoto: { label: "Фото товаров", func: "productsPhoto" },
      separator3: { separator: true },
      settings: {
        label: "⚙️ Настройки",
        submenu: {
          sellerAccess: {
            label: "🔑 Seller API",
            func: "ozonSetSellerAccess",
          },
          separator1: { separator: true },
          version: {
            label: "🅰️ Текущая версия",
            func: "Ozon.ozonLibraryVersion",
          },
        },
      },
    },
  },

  supply: {
    title: "🔽 Ozon",
    items: {
      emtyMenuStatuses: {
        label: "⚙️ Поставки FBO выбрать статусы...",
        func: "Ozon.emtyMenu",
      },
      fboSupplyOrderList: {
        label: "1️⃣ Информация о заявке на поставку",
        func: "fboSupplyOrderList",
      },
      emtyMenuOrders: {
        label: "⚙️ Поставки FBO выбрать заявки...",
        func: "Ozon.emtyMenu",
      },
      fboSupplyOrderBundle: {
        label: "2️⃣ Состав поставки или заявки на поставку",
        func: "fboSupplyOrderBundle",
      },
      separator1: { separator: true },
      fboSupplyOrderCount: {
        label: "Количество заявок по статусам",
        func: "fboSupplyOrderCount",
      },
      separator2: { separator: true },
      warehousesAvailable: {
        label: "Загруженность складов FBO",
        func: "warehousesAvailable",
      },
      separator3: { separator: true },
      fboClusterList: { label: "Кластеры FBO", func: "fboClusterList" },
      separator4: { separator: true },
      stocksGoods: {
        label: "Остатки, товары",
        submenu: {
          reportProducts: {
            label: "📘 Отчёт по товарам",
            func: "reportProducts",
          },
          productsPhoto: {
            label: "📷 Фото товаров",
            func: "productsPhoto",
          },
          separator1: { separator: true },
          stocksFbo: { label: "Остатки по FBO", func: "stocksFbo" },
          analyticsStockOnWarehousesReport: {
            label:
              "Отчёт по остаткам и товарам FBO (будет отключён, используйте Аналитика по остаткам FBO)",
            func: "analyticsStockOnWarehousesReport",
          },
          analyticsStocks: {
            label: "Аналитика по остаткам FBO",
            func: "analyticsStocks",
          },
        },
      },
      separator5: { separator: true },
      settings: {
        label: "⚙️ Настройки",
        submenu: {
          sellerAccess: {
            label: "🔑 Seller API",
            func: "ozonSetSellerAccess",
          },
        },
      },
    },
  },

  actions: {
    title: "🔽 Ozon",
    items: {
      actions: {
        label: "Акции",
        submenu: {
          actionsList: {
            label: "1️⃣ Список акций",
            func: "actionsList",
          },
          actionsCandidates: {
            label: "2️⃣ Список доступных для акции товаров",
            func: "actionsCandidates",
          },
          actionsProducts: {
            label: "3️⃣ Список товаров в акциях",
            func: "actionsProducts",
          },
          separator1: { separator: true },
          actionsActivate: {
            label: "✅ Добавить в акции",
            func: "actionsActivate",
          },
          actionsDeactivate: {
            label: "❌ Удалить из акций",
            func: "actionsDeactivate",
          },
        },
      },
      separator1: { separator: true },
      discounts: {
        label: "Заявки на скидку",
        submenu: {
          actionDiscountsTaskListNew: {
            label: "Список заявок на скидку (новые)",
            func: "actionDiscountsTaskListNew",
          },
          actionDiscountsTaskListSeen: {
            label: "Список заявок на скидку (просмотренные)",
            func: "actionDiscountsTaskListSeen",
          },
          // actionDiscountsTaskList: {
          //   label: "Список заявок на скидку (все)",
          //   func: "actionDiscountsTaskList",
          // },
          separator1: { separator: true },
          actionDiscountsTaskApprove: {
            label: "✅ Согласовать",
            func: "actionDiscountsTaskApprove",
          },
          actionDiscountsTaskDecline: {
            label: "❌ Отклонить",
            func: "actionDiscountsTaskDecline",
          },
        },
      },
      separator2: { separator: true },
      reportProducts: {
        label: "📘 Отчёт по товарам",
        func: "reportProducts",
      },
      productsPhoto: { label: "📷 Фото товаров", func: "productsPhoto" },
      pricesFull: { label: "💵 Цены (всё)", func: "pricesFull" },
      separator3: { separator: true },
      settings: {
        label: "⚙️ Настройки",
        submenu: {
          sellerAccess: {
            label: "🔑 Seller API",
            func: "ozonSetSellerAccess",
          },
        },
      },
    },
  },

  chat: {
    title: "🔽 Ozon",
    items: {
      chatList: { label: "Список чатов", func: "chatList" },
      chatHistory: { label: "История чата", func: "chatHistory" },
      chatSendMessage: {
        label: "Отправить сообщение в чат",
        func: "chatSendMessage",
      },
      settings: {
        label: "⚙️ Настройки",
        submenu: {
          sellerAccess: {
            label: "🔑 Seller API",
            func: "ozonSetSellerAccess",
          },
          separator1: { separator: true },
          version: {
            label: "🅰️ Текущая версия",
            func: "Ozon.ozonLibraryVersion",
          },
        },
      },
    },
  },

  reviews: {
    title: "🔽 Ozon",
    items: {
      rewiewsCount: {
        label: "Отзывов по статусам",
        func: "rewiewsCount",
      },
      rewiewsList: { label: "Список отзывов", func: "rewiewsList" },
      chatSendMessage: {
        label: "Отправить сообщение в чат",
        func: "chatSendMessage",
      },
      settings: {
        label: "⚙️ Настройки",
        submenu: {
          sellerAccess: {
            label: "🔑 Seller API",
            func: "ozonSetSellerAccess",
          },
          separator1: { separator: true },
          version: {
            label: "🅰️ Текущая версия",
            func: "Ozon.ozonLibraryVersion",
          },
        },
      },
    },
  },

  sheets: {
    titleFull: "📄 Листы",
    titleAdd: "▶️ Листы",
    items: {
      sheets: {
        label: "📄 Листы",
        submenu: {
          list: { label: "Список", func: "Ozon.getSheetsInBook" },
          sort: { label: "Сортировать", func: "Ozon.sortSheetsInBook" },
          show: { label: "Показать", func: "Ozon.showSheetsInBook" },
          hide: { label: "Скрыть", func: "Ozon.hideSheetsInBook" },
          delete: {
            label: "❗️Удалить",
            func: "Wildberries.deleteSheetsInBook",
          },
          separator1: { separator: true },
          clear: {
            label: "Очистка перед выгрузкой",
            func: "Ozon.clearReportSheets",
          },
          separator2: { separator: true },
          clearActive: {
            label: "Очистить активный",
            func: "Ozon.clear",
          },
          copyActive: {
            label: "Копировать активный",
            func: "Ozon.copyActiveSheet",
          },
        },
      },
    },
  },

  moysklad: {
    titleFull: "🔽 МойСклад",
    titleAdd: "▶️ МойСклад",
    items: {
      assortment: {
        label: "Ассортимнет",
        func: "moyskladAssortment",
      },
      stocks: { label: "Остатки", func: "moyskladStocks" },
      stocksByStores: {
        label: "Остатки по складам",
        func: "moyskladStocksByStores",
      },
      stores: { label: "Склады", func: "moyskladStores" },
      separator1: { separator: true },
      settings: {
        label: "⚙️ Настройки",
        submenu: {
          setToken: { label: "🔑 Токен", func: "moyskladSetToken" },
        },
      },
      separator2: { separator: true },
      autoUpdate: {
        label: "⏳ Автообновление",
        submenu: {
          triggerAssortment: {
            label: "Ассортимнет",
            func: "Ozon.triggerMoysklad1",
          },
          triggerStocks: {
            label: "Остатки",
            func: "Ozon.triggerMoysklad2",
          },
          triggerStocksByStores: {
            label: "Остатки по складам",
            func: "Ozon.triggerMoysklad3",
          },
        },
      },
    },
  },
};

/**
 * Класс для построения меню в Google Apps Script
 */
class MenuBuilder {
  /**
   * @param {GoogleAppsScript.Base.Ui} ui - UI объект Google Apps Script
   * @param {string} title - Заголовок меню
   */
  constructor(ui, title) {
    this.ui = ui;
    this.title = title;
  }

  /**
   * Создает меню из предопределенной структуры CONFIG
   * @param {string} menuType - Тип меню ('karandaev' или 'artur')
   * @param {Object} options - Дополнительные опции
   * @returns {GoogleAppsScript.Base.Menu} Объект меню
   */
  createMenuFromConfig(menuType, options = {}) {
    try {
      const menuConfig = MENU_STRUCTURE[menuType];
      if (!menuConfig) {
        throw new Error(`Тип меню '${menuType}' не найден в MENU_STRUCTURE`);
      }

      this.title = menuConfig.title;
      let menu = this.ui.createMenu(this.title);
      this.buildMenuItems(menu, menuConfig.items);

      // Добавляем дополнительные элементы если нужно
      if (options?.moysklad) {
        menu = this.addCustomSubMenu(menu, MENU_STRUCTURE["moysklad"]);
      }

      return menu;
    } catch (error) {
      throw new Error(`Не удалось создать меню из CONFIG: ${error.message}`);
    }
  }

  /**
   * Добавляет меню МойСклад
   * @param {GoogleAppsScript.Base.Menu} menu - Существующее меню
   * @returns {GoogleAppsScript.Base.Menu} Обновленное меню
   */
  addCustomSubMenu(menu, menuConfig) {
    menu.addSeparator();
    const submenu = this.ui.createMenu(menuConfig.titleAdd);
    this.buildMenuItems(submenu, menuConfig.items);
    menu.addSubMenu(submenu);
    return menu;
  }

  /**
   * Создает меню из объектной структуры
   * @param {Object} menuStructure - Структура меню
   * @returns {GoogleAppsScript.Base.Menu} Объект меню
   */
  createMenu(menuStructure) {
    try {
      const menu = this.ui.createMenu(this.title);
      this.buildMenuItems(menu, menuStructure);
      return menu;
    } catch (error) {
      throw new Error(`Не удалось создать меню: ${error.message}`);
    }
  }

  /**
   * Рекурсивно строит пункты меню
   * @param {GoogleAppsScript.Base.Menu} menu - Объект меню
   * @param {Object} items - Пункты меню
   */
  buildMenuItems(menu, items) {
    if (!items || typeof items !== "object") {
      console.warn("Передана некорректная структура меню");
      return;
    }

    Object.entries(items).forEach(([key, value]) => {
      try {
        // Обработка разделителя
        if (key === "separator" || value.separator) {
          menu.addSeparator();
          return;
        }

        // Проверка обязательных полей
        if (!value.label) {
          console.warn(`Пропущен label для пункта меню: ${key}`);
          return;
        }

        // Создание подменю
        if (value.submenu) {
          const submenu = this.ui.createMenu(value.label);
          this.buildMenuItems(submenu, value.submenu);
          menu.addSubMenu(submenu);
          return;
        }

        // Создание пункта меню
        if (value.func) {
          menu.addItem(value.label, value.func);
          return;
        }

        console.warn(`Некорректная структура пункта меню: ${key}`);
      } catch (error) {
        console.warn(`Ошибка добавления пункта меню ${key}:`, error.message);
      }
    });
  }

  /**
   * Добавляет дополнительные пункты меню
   * @param {GoogleAppsScript.Base.Menu} menu - Существующее меню
   * @param {Object} items - Дополнительные пункты
   * @returns {GoogleAppsScript.Base.Menu} Обновленное меню
   */
  addItems(menu, items) {
    try {
      this.buildMenuItems(menu, items);
      return menu;
    } catch (error) {
      console.error("Ошибка добавления пунктов меню:", error.stack);
      return menu;
    }
  }

  /**
   * Генерирует строковое представление готового меню для печати
   * @param {string} menuType - Тип меню ('karandaev', 'artur', 'full', etc.)
   * @param {Object} options - Дополнительные опции
   * @returns {string} Строковое представление кода для создания меню
   */
  generateMenuCode(options) {
    const { menuType = "full", moysklad = false } = options;

    try {
      const menuConfig = MENU_STRUCTURE[menuType];
      if (!menuConfig) {
        throw new Error(`Тип меню '${menuType}' не найден в MENU_STRUCTURE`);
      }

      let code = `var ui = SpreadsheetApp.getUi();\n`;
      code += `var menu = ui\n`;
      code += `  .createMenu("${menuConfig.title}")\n`;

      // Генерируем код для пунктов меню
      const menuItemsCode = this.generateMenuItemsCode(menuConfig.items, 2);
      code += menuItemsCode;

      // Добавляем МойСклад если нужно
      if (moysklad) {
        const moyskladConfig = MENU_STRUCTURE["moysklad"];
        if (moyskladConfig) {
          code += `  .addSeparator()\n`;
          code += `  .addSubMenu(\n`;
          code += `    ui\n`;
          code += `      .createMenu("${moyskladConfig.titleAdd}")\n`;
          const moyskladItemsCode = this.generateMenuItemsCode(
            moyskladConfig.items,
            6,
          );
          code += moyskladItemsCode;
          code += `  )\n`;
        }
      }

      return code + `.addToUi();`;
    } catch (error) {
      throw new Error(`Не удалось сгенерировать код меню: ${error.message}`);
    }
  }

  /**
   * Рекурсивно генерирует код для пунктов меню
   * @param {Object} items - Пункты меню
   * @param {number} indentLevel - Уровень отступа
   * @returns {string} Строковое представление кода пунктов меню
   */
  generateMenuItemsCode(items, indentLevel = 0) {
    if (!items || typeof items !== "object") {
      return "";
    }

    const indent = "  ".repeat(indentLevel);
    let code = "";

    Object.entries(items).forEach(([key, value]) => {
      try {
        // Обработка разделителя
        if (key === "separator" || value.separator) {
          code += `${indent}.addSeparator()\n`;
          return;
        }

        // Проверка обязательных полей
        if (!value.label) {
          console.warn(`Пропущен label для пункта меню: ${key}`);
          return;
        }

        // Создание подменю
        if (value.submenu) {
          code += `${indent}.addSubMenu(\n`;
          code += `${indent}  ui\n`;
          code += `${indent}    .createMenu("${value.label}")\n`;
          const submenuCode = this.generateMenuItemsCode(
            value.submenu,
            indentLevel + 4,
          );
          code += submenuCode;
          code += `${indent})\n`;
          return;
        }

        // Создание пункта меню
        if (value.func) {
          code += `${indent}.addItem("${value.label}", "${value.func}")\n`;
          return;
        }

        console.warn(`Некорректная структура пункта меню: ${key}`);
      } catch (error) {
        console.error(
          `Ошибка генерации кода для пункта меню ${key}:`,
          error.message,
        );
      }
    });

    return code;
  }

  /**
   * Статический метод для создания меню из CONFIG (совместимость)
   * @param {string} menuType - Тип меню
   * @param {Object} options - Опции для создания меню
   * @returns {GoogleAppsScript.Base.Menu} Объект меню
   */
  static createMenuFromConfig(menuType, options = {}) {
    const ui = SpreadsheetApp.getUi();
    const builder = new MenuBuilder(ui);
    return builder.createMenuFromConfig(menuType, options);
  }

  static createKarandaevMenu(options = {}) {
    const ui = SpreadsheetApp.getUi();
    const builder = new MenuBuilder(ui);
    return builder.createMenuFromConfig("karandaev", options);
  }

  static createFullMenu(options = {}) {
    const ui = SpreadsheetApp.getUi();
    const builder = new MenuBuilder(ui);
    return builder.createMenuFromConfig("full", options);
  }

  static createFboMenu(options = {}) {
    const ui = SpreadsheetApp.getUi();
    const builder = new MenuBuilder(ui);
    return builder.createMenuFromConfig("fbo", options);
  }

  static createSupplyMenu(options = {}) {
    const ui = SpreadsheetApp.getUi();
    const builder = new MenuBuilder(ui);
    return builder.createMenuFromConfig("supply", options);
  }

  static createPricesMenu(options = {}) {
    const ui = SpreadsheetApp.getUi();
    const builder = new MenuBuilder(ui);
    return builder.createMenuFromConfig("prices", options);
  }

  static createStocksPricesMenu(options = {}) {
    const ui = SpreadsheetApp.getUi();
    const builder = new MenuBuilder(ui);
    return builder.createMenuFromConfig("stocksPrices", options);
  }

  static createActionsMenu(options = {}) {
    const ui = SpreadsheetApp.getUi();
    const builder = new MenuBuilder(ui);
    return builder.createMenuFromConfig("actions", options);
  }

  static createChatMenu(options = {}) {
    const ui = SpreadsheetApp.getUi();
    const builder = new MenuBuilder(ui);
    return builder.createMenuFromConfig("chat", options);
  }

  static createReviewsMenu(options = {}) {
    const ui = SpreadsheetApp.getUi();
    const builder = new MenuBuilder(ui);
    return builder.createMenuFromConfig("reviews", options);
  }

  /**
   * Статический метод для генерации кода меню
   * @param {Object} options - Опции для создания меню
   * @returns {string} Строковое представление кода для создания меню
   */
  static menuCode(options = {}) {
    const builder = new MenuBuilder(null, "MenuBuilder");
    return builder.generateMenuCode(options);
  }
}

function menuBuilder(ui = SpreadsheetApp.getUi(), title = "Мое меню") {
  return new MenuBuilder(ui, title);
}

/**
 * Функция для тестирования генерации кода меню
 * @param {string} menuType - Тип меню для генерации
 * @param {Object} options - Опции
 * @returns {string} Сгенерированный код меню
 */
function getMenuCode(options) {
  const { menuType = "full", saveTxt = false } = options;

  try {
    const code = MenuBuilder.menuCode(options);

    if (saveTxt) {
      return saveAsTxt(`Menu ${menuType}`, code);
    }

    console.log("Сгенерированный код меню:");
    console.log(code);

    return code;
  } catch (error) {
    console.error("Ошибка генерации кода меню:", error.stack);
  }
}

/**
 * Функция для создания меню
 * @param {Object} options - Опции для создания меню
 * @returns {GoogleAppsScript.Base.Menu} Объект меню
 */
function menu(options = {}) {
  const { menuType = "full" } = options;
  return MenuBuilder.createMenuFromConfig(menuType, options).addToUi();
}
