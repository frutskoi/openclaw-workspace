# Черновики ответов на отзывы — ИП Приходкина (2026-12-09)

## Статус
- **Ozon:** сбор не удался. `/v1/review/list`, `/v2/review/list`, `/v1/question/list` → HTTP 403 «not available with existing subscription»: отзывы/вопросы через Seller API доступны только с подпиской Premium/Premium Plus. Ключ проходит аутентификацию.
- **WB:** сбор не удался. `feedback-api.wildberries.ru` → HTTP 404 на всех проверенных путях (`/api/v1/feedbacks`±immdbuf, supplier-id v1/v2); supplier ID через statistics-api получить не удалось (endpoint 404).

## Доп. проверка WB (2026-12-09)
- sellers-api.wildberries.ru — хост не существует (DNS fail).
- supplierId не получен: все известные endpoints 404 (statistics/marketplace/common API); content-api отвечает 200, но карточек 0.
- feedback-api.wildberries.ru — 404 на ~12 проверенных вариантах путей и параметров (±immdbuf, dateFrom сек/мс, take 100–1000, /supplier, /supplier-id, v2, counters, даже корень) → сервис недоступен с нашего IP, вероятно гео-блок (IP не РФ).
- Документация WB (dev.wildberries.ru, sellers.wildberries.ru) с сервера не открывается (anti-bot 498) — «точный работающий путь» подтвердить нечем.
- Черновики: 0 (данных нет). Ozon — без изменений, Premium-вопрос за Боссом.

## Черновики
Пусто — неотвеченные не получены ни с Ozon, ни с WB.
