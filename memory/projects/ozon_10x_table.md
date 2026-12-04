# Таблица 10X-OZON (ИП Мичеев) — копия + автоматизация

**Обновлено:** 2026-12-01
**Статус:** 🟡 в работе (нужен API-ключ Ozon + желательно код исходного bound-скрипта)

## Идентификаторы
- Исходник: 1XgTR5cN1fOLkrF7qiCuRYkcKVy4IbUJxNoznRdUZqGk (владелец ph3dnru@gmail.com)
- Копия: 1HjBkMxeOtpt_g4dWbpyMEUJybFVgfY4cTph6ErXasdU (frutskoi@gmail.com)
- Шаблон с нуля: 1O7ye6FG5HdHJjY9EAWpk6JJaacCJT-G8uA76KRLMiso
- Bound-скрипт копии: 1_LHWdTPq8P7Huh24Eu2lgEivqnADfg5SiRtGeZ9AEzzdkJtlkoVZK7zd (Code = загрузчик + Compat)
- Bound-скрипт шаблона: 1_LgwoNsZRLpJ2aIwsyAGo0Tm1UGTaBoabmMqOK2kq_pa8FgLNcKNTW2o

## Архитектура исходной таблицы (восстановлено по формулам)
- Логика в формулах LET/XLOOKUP (скопировались) + кастомные функции bound-скрипта (НЕ скопировались):
  KEYSQUERY (мини-SQL над матрицей), BY_SKUS, SQL_DATE, CL_QUERY (query по листу checklist), PRINDEX (семантика неизвестна — заглушка identity)
- Tech-листы-кэши, которые кормил исходный скрипт: opi (товары/продажи wide), checklist (long: id/sku/date/metrics), checklist_cross (cube sku×metric×даты, шапка = даты yyyy-mm-dd, колонка key = метрика), ШДВ (цены/остатки), ozon_finreport (дневной финотчет per sku), plan_actual (месячный факт per sku), sids (кабинет→seller_client_id)
- Логика планов: ПЛАН <месяц> (по SKU: база от прошлых 30 дней checklist_orders_sum + стратегия) → РНП (План День/План/Прогноз vs Факт, факт-грид R1:AV1 по дням из checklist_cross) → % выполнения
- Метрики чек-листов: open_card_count, open_card_dynamic, organic_percent, price_index, views_search, clicks_search, ctr_search, cpc_search, cpm_search, orders_sum_search, adv_sum_search (Ozon seller analytics — точные API-ключи метрик проверить при живом ключе)

## Что сделано
- Копия и шаблон созданы через Drive API (SDK; plain urllib давал 404)
- Загрузчик Ozon Seller API (меню 🟣 Ozon API): товары/цены-остатки/FBO-заказы 30д/начисления by-day 30д (группы как в ОПиУ)/акции + автозапуск триггером каждые N дней (по умолч. 60)
- Compat-слой KEYSQUERY/BY_SKUS/SQL_DATE/CL_QUERY/PRINDEX — юнит-тесты по 10 реальным паттернам формул — ALL PASS (файлы: ozon_loader_Code.gs, ozon_compat.gs, тест /tmp/ozon_compat_test.js)
- Фреймворк шаблона сохранён: ozon_10x_framework/ (Ozon v331 03.08.2026, 40 файлов, ~1.2МБ: Seller+Performance API клиенты) — scriptId 1EOimgOqgww1AJo5eaUfNHBr1OELxBZJvzhiogywtA4SapqSMsbqWrH7F (m.nosaev@gmail.com)

## Полная архитектура (раскрыта 2026-12-02, код от Фёдора)
- Bound-скрипт исходника: **ozon10xScripts** (scriptId 1FMydkaPTm_eK16Vgeb2wp9H5s-fx_v8Dwa7QAyvNQz5HuudMKW4nKzPT, 6 файлов, ~20КБ) — меню «📚 MENU», форматирование Ozon+, условные форматы. Сохранён: ozon_micheev_script/
- Библиотеки: MenuParser (меню), **ozon10xMain** v4 (plan.gs: датасет ozon10xMain_planMonth_v1, common, menu), **btlzApi** v3 — клиент **https://mp.btlz-api.ru/api**
- **ДАННЫЕ ИСХОДНИКА = ВНЕШНИЙ СЕРВИС btlz (подписка)**: меню «🔄 Запросить обновление данных» → POST /ss/datasets/update {ssId} → бэкенд сам тянет Ozon (ключи на его стороне) и пишет tech-листы. Копия таблицы НЕ получит данные без регистрации ssId в btlz.
- KEYSQUERY/BY_SKUS/SQL_DATE/CL_QUERY/PRINDEX — во ВТОРОМ bound-проекте исходника (не доступен, ни в одной библиотеке). Мой Compat.gs — замена (10/10 тестов на реальных формулах). PRINDEX — заглушка.
- Метрики checklist (views_search и т.д.) — собирает btlz (в фреймворке m.nosaev их нет, там только stock-reports) → точный источник прояснится при живом ключе (Seller analytics / Performance).
- Фреймворк m.nosaev: analytics = только стоковые отчёты; actions = v1/actions+candidates; finreport = realization report.

## Блокеры / что дальше
- ⛔ Ключ Client-Id 959359 деактивирован Ozon («Api-key is deactivated») — нужен новый (или ключ кабинета Мичеева, если это другой магазин)
- Без живого ключа не проверить: метрики analytics для checklist_cross,stocks для ШДВ, finreport
- PRINDEX — заглушка (identity): уточнить по исходному коду
- Исходный bound-скрипт (ph3dnru) не читается из frutskoi — запросил у Фёдора код или OAuth второго аккаунта
- РНП % выполнения: формулы уже считают сам; наша задача — кормить checklist_cross/opi факт-данными

## Масштабирование / смена кабинета (2026-12-02)
- В оба bound Apps Script проекта залит сценарий `♻️ Пересобрать под новый кабинет`.
- После `🔑 Задать ключи` таблица валидирует Seller API ключ, затем автоматически заменяет SKU-справочник, UNIT/ШДВ и перезаливает API/tech-листы. При ошибочном ключе SKU-справочник и UNIT не очищаются.
- UNIT rebuild: 149 SKU; Ozon-поля (цена, комиссия FBO, эквайринг, расчётная логистика) из Seller API; себестоимость сохраняется только для совпадающих SKU. Для нового кабинета закупка/маркировка остаются ручным вводом, так как Seller API их не отдаёт.
- Деплой подтверждён чтением Apps Script API в копии и шаблоне: `rebuildForCurrentCabinet_`, `apiRebuildCurrentCabinet`, `feedUnitFromApi_`, `replaceReferenceSheetFromApi_` присутствуют.

## База oz_base (2026-12-03)
- Внедрён слой данных: скрытый лист `oz_base` (sku|date|metric|value), один писатель (серверный sync), дедуп по ключу.
- `ozon_base_build.py`: upsert_recent (обновляет окно свежих дат, хранит историю) + build_views (checklist_cross/rnp_tech/ПЛАН Декабрь) + контроль-блок F1:G4 на oz_base. Контракт: SKU числа, даты текст ISO, блоки метрик выровнены.
- Миграция: 1270 строк из checklist (серийные даты нормализованы). РНП сетка дней заполняется, ошибок формул 0.
-Apps Script фидер buildChecklistCross отключён (alert), чтобы не ломать формат.
