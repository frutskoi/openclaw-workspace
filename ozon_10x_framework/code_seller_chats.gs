// ####################################################################################################################################
// ЧАТЫ
// ####################################################################################################################################

function chatList(debug = context.debug) {
  // Список чатов

  const aut = ozonAutInfo();
  const results = [];

  for (const [store, { clientId, apiKey }] of Object.entries(aut)) {
    console.log(store);
    const Seller = sellerApi({
      clientId,
      apiKey,
      requestLog: debug ?? context?.requestLog,
    });

    const chats = Seller.chatList({});

    debugLog("Ответ:", chats, 1);
    debugSaveFileToDrive(script, response);

    chats.map((e, index) => {
      if (e) {
        e["client_id"] = clientId;
        e["store"] = store;
        e["created_at"] = dateStrToFormatDate(
          e.created_at,
          "dd.MM.yyyy HH:mm:ss",
        );

        e["chat_type"] = ChatType[e.chat_type] || e.chat_type;
        e["chat_status"] = ChatStatusResult[e.chat_status] || e.chat_status;

        if (index === 0) results.push(Object.keys(e));
        results.push(Object.values(e));
      }
    });
  }

  debugLog("Обработанный:", results, 2);

  const sheet = setSheet("Список чатов");
  sheet.clearContents();
  sheet.getRange(1, 1, results.length, results[0].length).setValues(results);
}

function chatHistory(debug = context.debug) {
  // История чата

  const timeZone = CONFIG.settings.time.timeZone;
  const aut = ozonAutInfo();
  const results = [];

  for (const [store, { clientId, apiKey }] of Object.entries(aut)) {
    console.log(store);
    const Seller = sellerApi({
      clientId,
      apiKey,
      requestLog: debug ?? context?.requestLog,
    });

    const chats = Seller.chatList({ chat_status: "Opened" }).map(
      ({ chat_id }) => {
        return chat_id;
      },
    );

    chats.forEach((chat_id) => {
      const messages = Seller.chatHistory({ chat_id });

      debugLog("Ответ:", messages, 1);
      debugSaveFileToDrive(script, response);

      messages.map(
        ({
          message_id,
          user,
          created_at,
          is_read,
          is_image,
          moderate_image_status,
          data,
          context,
        }) => {
          results.push([
            dateStrToFormatDate(created_at, "dd.MM.yyyy HH:mm:ss"),
            message_id,
            user.id,
            ChatUserType[user.type] || user.type,
            is_read,
            context.sku,
            context.order_number,
            data.join("\n"),
            clientId,
            store,
            is_image,
            ChatModerateImageStatus[moderate_image_status] ||
              moderate_image_status,
          ]);
        },
      );
    });
  }

  results.unshift([
    "created_at",
    "message_id",
    "user_id",
    "user_type",
    "is_read",
    "context_sku",
    "context_order_number",
    "message",
    "client_id",
    "store",
    "is_image",
    "moderate_image_status",
  ]);

  debugLog("Обработанный:", results, 2);

  const sheet = setSheet("История чата");
  sheet.clearContents();
  sheet.getRange(1, 1, results.length, results[0].length).setValues(results);
}

function chatSendMessages(debug = context.debug) {
  // Отправить сообщения в чат

  const text = getMessageText();
  const uniquePostingNumbers = getUniquePostingNumbers();
  const aut = ozonAutInfo();
  const results = [];

  const updated_at = dateStrToFormatDate(new Date(), "dd.MM.yyyy HH:mm:ss");

  for (const [store, { clientId, apiKey }] of Object.entries(aut)) {
    console.log(store);
    const Seller = sellerApi({
      clientId,
      apiKey,
      requestLog: debug ?? context?.requestLog,
    });

    for (const [order_number, { posting_number, article }] of Object.entries(
      uniquePostingNumbers[clientId],
    )) {
      if (debug) console.log({ clientId, posting_number, article, text });

      const chat_id = Seller.chatCreate(posting_number);
      const message_result = Seller.chatSendMessage({ chat_id, text });

      results.push([
        updated_at,
        chat_id,
        message_result,
        order_number,
        posting_number,
        article,
        text,
        clientId,
        store,
      ]);
    }
  }

  debugLog("Обработанный:", results, 2);

  const sheet = setSheet("Отправленные сообщения");

  if (sheet.getLastRow() === 0)
    results.unshift([
      "created_at",
      "chat_id",
      "message_result",
      "order_number",
      "posting_number",
      "article",
      "message",
      "client_id",
      "store",
    ]);

  sheet
    .getRange(sheet.getLastRow() + 1, 1, results.length, results[0].length)
    .setValues(results);
}

/**
 * Словарь config для авторизации
 */
function ozonAutInfo() {
  const sheet = setSheet("Ключи");
  const rangeValues = sheet
    .getRange("A1:C" + lastRow(sheet, "A"))
    .getValues()
    .slice(1)
    .filter((row) => row[0] && row[1] && row[2]);

  return rangeValues.reduce((acc, [clientId, apiKey, store]) => {
    acc[store] = { clientId: clientId, apiKey: apiKey };
    return acc;
  }, {});
}

function getUniquePostingNumbers() {
  const sheet = setSheet("Posting Numbers");
  const data = sheet.getDataRange().getValues();

  return data.reduce((acc, [store, key, posting_number, article]) => {
    if (!acc[store]) {
      acc[store] = {};
    }

    acc[store][key] = { posting_number, article };
    return acc;
  }, {});
}

function getMessageText() {
  const sheet = setSheet("Форма");
  return sheet.getRange("B10").getValue();
}

function getDatesPeriod() {
  const sheet = setSheet("Форма");
  const [[dateFrom, dateTo]] = sheet.getRange("C2:D2").getValues();
  return { dateFrom, dateTo };
}
