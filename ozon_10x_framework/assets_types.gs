/**
 * @typedef {Object} FboPostingv2
 * @property {number} order_id
 * @property {string} order_number
 * @property {string} posting_number
 * @property {string} status
 * @property {number} cancel_reason_id
 * @property {string} created_at
 * @property {string} in_process_at
 * @property {FboPostingv2Product[]} products
 * @property {FboPostingv2AnalyticsData} analytics_data
 * @property {FboPostingv2FinancialData} financial_data
 * @property {any[]} additional_data
 */

/**
 * @typedef {Object} FboPostingv2Product
 * @property {number} sku
 * @property {string} name
 * @property {number} quantity
 * @property {string} offer_id
 * @property {string} price
 * @property {any[]} digital_codes
 * @property {string} currency_code
 */

/**
 * @typedef {Object} FboPostingv2AnalyticsData
 * @property {string} region
 * @property {string} city
 * @property {string} delivery_type
 * @property {boolean} is_premium
 * @property {string} payment_type_group_name
 * @property {number} warehouse_id
 * @property {string} warehouse_name
 * @property {boolean} is_legal
 */

/**
 * @typedef {Object} FboPostingv2FinancialData
 * @property {FboPostingv2FinancialDataProduct[]} products
 * @property {FboPostingv2FinancialDataPostingServices} posting_services
 * @property {string} cluster_from
 * @property {string} cluster_to
 */

/**
 * @typedef {Object} FboPostingv2FinancialDataProduct
 * @property {number} commission_amount - Commission amount
 * @property {number} commission_percent - Commission percent
 * @property {number} payout - Payout
 * @property {number} product_id - Product ID
 * @property {number} old_price - Old price
 * @property {number} price - Price
 * @property {number} total_discount_value - Total discount value
 * @property {number} total_discount_percent - Total discount percent
 * @property {Array<string>} actions - Array of actions
 * @property {null} picking - Picking
 * @property {number} quantity - Quantity
 * @property {string} client_price - Client price
 * @property {FboPostingv2FinancialDataItemServices} item_services - Item services
 * @property {string} currency_code - Currency code
 */

/**
 * @typedef {Object} FboPostingv2FinancialDataItemServices
 * @property {number} marketplace_service_item_fulfillment - Marketplace service item fulfillment
 * @property {number} marketplace_service_item_pickup - Marketplace service item pickup
 * @property {number} marketplace_service_item_dropoff_pvz - Marketplace service item dropoff pvz
 * @property {number} marketplace_service_item_dropoff_sc - Marketplace service item dropoff sc
 * @property {number} marketplace_service_item_dropoff_ff - Marketplace service item dropoff ff
 * @property {number} marketplace_service_item_direct_flow_trans - Marketplace service item direct flow trans
 * @property {number} marketplace_service_item_return_flow_trans - Marketplace service item return flow trans
 * @property {number} marketplace_service_item_deliv_to_customer - Marketplace service item deliver to customer
 * @property {number} marketplace_service_item_return_not_deliv_to_customer - Marketplace service item return not deliver to customer
 * @property {number} marketplace_service_item_return_part_goods_customer - Marketplace service item return part goods customer
 * @property {number} marketplace_service_item_return_after_deliv_to_customer - Marketplace service item return after deliver to customer
 */

/**
 * @typedef {Object} FboPostingv2FinancialDataPostingServices
 * @property {number} marketplace_service_item_fulfillment
 * @property {number} marketplace_service_item_pickup
 * @property {number} marketplace_service_item_dropoff_pvz
 * @property {number} marketplace_service_item_dropoff_sc
 * @property {number} marketplace_service_item_dropoff_ff
 * @property {number} marketplace_service_item_direct_flow_trans
 * @property {number} marketplace_service_item_return_flow_trans
 * @property {number} marketplace_service_item_deliv_to_customer
 * @property {number} marketplace_service_item_return_not_deliv_to_customer
 * @property {number} marketplace_service_item_return_part_goods_customer
 * @property {number} marketplace_service_item_return_after_deliv_to_customer
 */

/**
 * @typedef {Object} FbsPostingv2
 * @property {string} status - Статус
 * @property {string} substatus - Подстатус
 * @property {FbsPostingv2DeliveryMethod} delivery_method - Объект с информацией о способе доставки
 * @property {string} tracking_number - Номер отслеживания
 * @property {string} tpl_integration_type - Тип интеграции
 * @property {string} in_process_at - Дата начала обработки
 * @property {string} shipment_date - Дата отправки
 * @property {string|null} delivering_date - Дата доставки (или null, если еще не доставлено)
 * @property {boolean} is_express - Если использовалась быстрая доставка Ozon Express
 * @property {boolean} is_multibox - Признак, что в отправлении есть многокоробочный товар
 * @property {number} multi_box_qty - Количество коробок, в которые упакован товар
 * @property {number} order_id - Идентификатор заказа, к которому относится отправление
 * @property {string} order_number - Номер заказа, к которому относится отправление
 * @property {string} parent_posting_number - Номер родительского отправления
 * @property {string} posting_number - Номер отправления
 * @property {string} prr_option - Код услуги погрузочно-разгрузочных работ
 *    - lift: подъём на лифте
 *    - stairs: подъём по лестнице
 *    - none: покупатель отказался от услуги, поднимать товары не нужно
 *    - delivery_default: доставка включена в стоимость, по условиям оферты нужно доставить товар на этаж
 * @property {FbsPostingv2Cancellation} cancellation - Информация об отмене
 * @property {FbsPostingv2Requirements} requirements - Cписок продуктов, для которых нужно передать страну-изготовителя, номер грузовой таможенной декларации (ГТД), регистрационный номер партии товара (РНПТ) или маркировку «Честный ЗНАК»
 * @property {FbsPostingv2AnalyticsData|null} analytics_data - Данные аналитики (или null, если нет информации)
 * @property {FbsPostingv2FinancialData|null} financial_data - Данные о стоимости товара, размере скидки, выплате и комиссии
 * @property {FbsPostingv2Customer|null} customer - Информация о клиенте (или null, если нет информации)
 * @property {FboPostingv2Addressee|null} addressee - Информация о получателе (или null, если нет информации)
 * @property {FbsPostingv2Barcodes|null} barcodes - Информация о штрих-кодах (или null, если нет информации)
 * @property {FbsPostingv2Products[]} products - Список товаров в отправлении
 */

/**
 * @typedef {Object} FbsPostingv2Requirements
 * @property {string[]} products_requiring_gtd
 * @property {string[]} products_requiring_country
 * @property {string[]} products_requiring_mandatory_mark
 * @property {string[]} products_requiring_jw_uin
 * @property {string[]} products_requiring_rnptn
 */

/**
 * @typedef {Object} FbsPostingv2Barcodes
 * @property {string} lower_barcode - Нижний штрихкод на маркировке отправления
 * @property {string} upper_barcode - Верхний штрихкод на маркировке отправления
 */

/**
 * @typedef {Object} FboPostingv2Addressee
 * @property {string} name - Имя покупателя
 * @property {string} phone - Контактный телефон
 */

/**
 * @typedef {Object} FbsPostingv2DeliveryMethod
 * @property {number} id - ID способа доставки
 * @property {string} name - Название способа доставки
 * @property {number} warehouse_id - ID склада
 * @property {string} warehouse - Название склада
 * @property {number} tpl_provider_id - ID поставщика
 * @property {string} tpl_provider - Название поставщика
 */

/**
 * @typedef {Object} FbsPostingv2Cancellation
 * @property {number} cancel_reason_id - ID причины отмены
 * @property {string} cancel_reason - Причина отмены
 * @property {string} cancellation_type - Тип отмены
 * @property {boolean} cancelled_after_ship - Было ли отменено после отправки
 * @property {boolean} affect_cancellation_rating - Влияет ли отмена на рейтинг отмен
 * @property {string} cancellation_initiator - Инициатор отмены
 */

/**
 * @typedef {Object} FbsPostingv2AnalyticsData
 * @property {string} city - Город доставки
 * @property {string} delivery_date_begin - Дата и время начала доставки
 * @property {string} delivery_date_end - Дата и время конца доставки
 * @property {string} delivery_type - Способ доставки
 * @property {boolean} is_legal - Признак, что получатель юридическое лицо
 * @property {boolean} is_premium - Наличие подписки Premium
 * @property {string} payment_type_group_name - Способ оплаты
 * @property {string} region - Регион доставки
 * @property {string} tpl_provider - Служба доставки
 * @property {number} tpl_provider_id - Идентификатор службы доставки
 * @property {string} warehouse - Название склада отправки заказа
 * @property {number} warehouse_id - Идентификатор склада
 */

/**
 * @typedef {Object} FbsPostingv2Products - Массив с объектами Список товаров в отправлении
 * @property {number} price - Цена продукта
 * @property {string} currency_code - Код валюты
 * @property {string} offer_id - ID предложения
 * @property {string} name - Название продукта
 * @property {number} sku - SKU
 * @property {number} quantity - Количество
 * @property {string[]} mandatory_mark - Обязательная маркировка
 */

/**
 * @typedef {Object} FbsPostingv2Customer
 * @property {FboPostingv2Address} address - Информация об адресе доставки
 * @property {string} customer_email - Email покупателя
 * @property {number} customer_id - Идентификатор покупателя
 * @property {string} name - Имя покупателя
 * @property {string} phone - Контактный телефон (всегда возвращает пустую строку "")
 */

/**
 * @typedef {Object} FbsPostingv2Address
 * @property {string} address_tail - Адрес в текстовом формате
 * @property {string} city - Город доставки
 * @property {string} comment - Комментарий к заказу
 * @property {string} country - Страна доставки
 * @property {string} district - Район доставки
 * @property {number} latitude - Широта
 * @property {number} longitude - Долгота
 * @property {string} provider_pvz_code - Код пункта выдачи заказов 3PL провайдера
 * @property {number} pvz_code - Код пункта выдачи заказов
 * @property {string} region - Регион доставки
 * @property {string} zip_code - Почтовый индекс получателя
 */

/**
 * @typedef {Object} FbsPostingv2FinancialData
 * @property {string} cluster_from - Код региона, откуда отправляется заказ
 * @property {string} cluster_to - Код региона, куда доставляется заказ
 * @property {FbsPostingv2PostingServices} posting_services - Услуги
 * @property {FboPostingv2Product[]} products - Список товаров в заказе
 */

/**
 * @typedef {Object} FbsPostingv2PostingServices
 * @property {number} marketplace_service_item_deliv_to_customer - Последняя миля
 * @property {number} marketplace_service_item_direct_flow_trans - Магистраль
 * @property {number} marketplace_service_item_dropoff_ff - Обработка отправления на фулфилмент складе (ФФ)
 * @property {number} marketplace_service_item_dropoff_pvz - Обработка отправления в ПВЗ
 * @property {number} marketplace_service_item_dropoff_sc - Обработка отправления в сортировочном центре
 * @property {number} marketplace_service_item_fulfillment - Сборка заказа
 * @property {number} marketplace_service_item_pickup - Выезд транспортного средства по адресу продавца для забора отправлений (Pick-up)
 * @property {number} marketplace_service_item_return_after_deliv_to_customer - Обработка возврата
 * @property {number} marketplace_service_item_return_flow_trans - Обратная магистраль
 * @property {number} marketplace_service_item_return_not_deliv_to_customer - Обработка отмен
 * @property {number} marketplace_service_item_return_part_goods_customer - Обработка невыкупа
 */

/**
 * @typedef {Object} FboPostingv2Product
 * @property {string[]} actions - Действия
 * @property {string} currency_code - Валюта ваших цен
 * @property {string} client_price - Цена для клиента
 * @property {number} commission_amount - Размер комиссии за товар
 * @property {number} commission_percent - Процент комиссии
 * @property {string} commissions_currency_code - Код валюты, в которой рассчитывались комиссии
 * @property {FbsPostingv2ItemServices} item_services - Услуги
 * @property {number} old_price - Цена до учёта скидок
 * @property {number} payout - Выплата продавцу
 * @property {FbsPostingv2Picking} picking - Информация о доставке
 * @property {number} price - Цена товара с учётом скидок
 * @property {number} product_id - Идентификатор товара
 * @property {number} quantity - Количество товара в отправлении
 * @property {number} total_discount_percent - Процент скидки
 * @property {number} total_discount_value - Сумма скидки
 */

/**
 * @typedef {Object} FbsPostingv2ItemServices
 * @property {number} marketplace_service_item_deliv_to_customer - Последняя миля
 * @property {number} marketplace_service_item_direct_flow_trans - Магистраль
 * @property {number} marketplace_service_item_dropoff_ff - Обработка отправления на фулфилмент складе (ФФ)
 * @property {number} marketplace_service_item_dropoff_pvz - Обработка отправления в ПВЗ
 * @property {number} marketplace_service_item_dropoff_sc - Обработка отправления в сортировочном центре
 * @property {number} marketplace_service_item_fulfillment - Сборка заказа
 * @property {number} marketplace_service_item_pickup - Выезд транспортного средства по адресу продавца для забора отправлений (Pick-up)
 * @property {number} marketplace_service_item_return_after_deliv_to_customer - Обработка возврата
 * @property {number} marketplace_service_item_return_flow_trans - Обратная магистраль
 * @property {number} marketplace_service_item_return_not_deliv_to_customer - Обработка отмен
 * @property {number} marketplace_service_item_return_part_goods_customer - Обработка невыкупа
 */

/**
 * @typedef {Object} FbsPostingv2Picking
 * @property {number} amount - Стоимость доставки
 * @property {string} moment - Дата и время доставки
 * @property {string} tag - Крупногабаритный товар или нет
 */
