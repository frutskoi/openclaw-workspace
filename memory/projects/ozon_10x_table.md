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

## Блокеры / что дальше
- ⛔ Ключ Client-Id 959359 деактивирован Ozon («Api-key is deactivated») — нужен новый (или ключ кабинета Мичеева, если это другой магазин)
- Без живого ключа не проверить: метрики analytics для checklist_cross,stocks для ШДВ, finreport
- PRINDEX — заглушка (identity): уточнить по исходному коду
- Исходный bound-скрипт (ph3dnru) не читается из frutskoi — запросил у Фёдора код или OAuth второго аккаунта
- РНП % выполнения: формулы уже считают сам; наша задача — кормить checklist_cross/opi факт-данными
