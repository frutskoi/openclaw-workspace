// ###########################################################################################################
// HTTP RESPONSE CODES
// ###########################################################################################################

// /**
//  * {@link https://developer.mozilla.org/ru/docs/Web/HTTP/Status Расшифровка кодов ответа (состояния) HTTP}
//  */
// const HTTPResponseStatusCodes = (function () {
//   // Определяем базовые статусы
//   const STATUS = Object.freeze({
//     OK_200: 200,
//     CREATED_201: 201,
//     NO_CONTENT_204: 204,
//     ALREADY_REPORTED_208: 208,
//     MOVED_PERMANENTLY_301: 301,
//     MOVED_TEMPORARILY_302: 302,
//     SEE_OTHER_303: 303,
//     TEMPORARY_REDIRECT_307: 307,
//     PERMANENT_REDIRECT_308: 308,
//     NOT_MODIFIED_304: 304,
//     BAD_REQUEST_400: 400,
//     UNAUTHORIZED_401: 401,
//     FORBIDDEN_403: 403,
//     NOT_FOUND_404: 404,
//     METHOD_NOT_ALLOWED_405: 405,
//     CONFLICT_409: 409,
//     TOO_MANY_REQUESTS_429: 429,
//     UNPROCESSABLE_ENTITY_422: 422,
//     INTERNAL_SERVER_ERROR_500: 500,
//     BAD_GATEWAY_502: 502,
//     SERVICE_UNAVAILABLE_503: 503,
//   });

//   // Создаем карту всех кодов состояния
//   const STATUS_CODES = Object.freeze({
//     // Информационные ответы (100-199)
//     100: "100 Continue («продолжай»)",
//     101: "101 Switching Protocols («переключение протоколов»)",
//     102: "102 Processing («идёт обработка»);",
//     103: "103 Early Hints («ранняя метаинформация»)",
//     // Успешные ответы (200-299)
//     200: "200 OK («хорошо»)",
//     201: "201 Created («создано»)",
//     202: "202 Accepted («принято»)",
//     203: "203 Non-Authoritative Information («информация не авторитетна»)",
//     204: "204 No Content («нет содержимого»)",
//     205: "205 Reset Content («сбросить содержимое»)",
//     206: "206 Partial Content («частичное содержимое»)",
//     207: "207 Multi-Status («многостатусный»)",
//     208: "208 Already Reported («уже сообщалось»)",
//     226: "226 IM Used («использовано IM»)",
//     // Перенаправления (300-399)
//     300: "300 Multiple Choices («множество выборов»)",
//     301: "301 Moved Permanently («перемещено навсегда»)",
//     302: "302 Moved Temporarily («перемещено временно»)",
//     303: "303 See Other («смотреть другое»)",
//     304: "304 Not Modified («не изменялось»)",
//     305: "305 Use Proxy («использовать прокси»)",
//     306: "306 - зарезервировано (код использовался только в ранних спецификациях)",
//     307: "307 Temporary Redirect («временное перенаправление»)",
//     308: "308 Permanent Redirect («постоянное перенаправление»)",
//     // Клиентские ошибки (400-499)
//     400: "400 Bad Request («неправильный, некорректный запрос»)",
//     401: "401 Unauthorized («не авторизован (не представился)»)",
//     402: "402 Payment Required («необходима оплата»)",
//     403: "403 Forbidden («запрещено (не уполномочен)»)",
//     404: "404 Not Found («не найдено»)",
//     405: "405 Method Not Allowed («метод не поддерживается»)",
//     406: "406 Not Acceptable («неприемлемо»)",
//     407: "407 Proxy Authentication Required («необходима аутентификация прокси»)",
//     408: "408 Request Timeout («истекло время ожидания»)",
//     409: "409 Conflict («конфликт»)",
//     410: "410 Gone («удалён»)",
//     411: "411 Length Required («необходима длина»)",
//     412: "412 Precondition Failed («условие ложно»)",
//     413: "413 Payload Too Large («полезная нагрузка слишком велика»)",
//     414: "414 URI Too Long («URI слишком длинный»)",
//     415: "415 Unsupported Media Type («неподдерживаемый тип данных»)",
//     416: "416 Range Not Satisfiable («диапазон не достижим»)",
//     417: "417 Expectation Failed («ожидание не удалось»)",
//     418: "418 I'm a teapot («я — чайник»)",
//     419: "419 Authentication Timeout (not in RFC 2616) («обычно ошибка проверки CSRF»)",
//     420: "420 Method Failure or Enhance your calm (Метод «Отказ» или «Укрепите свое спокойствиея»)",
//     421: "421 Misdirected Request",
//     422: "422 Unprocessable Entity («необрабатываемый экземпляр»)",
//     423: "423 Locked («заблокировано»);",
//     424: "424 Failed Dependency («невыполненная зависимость»)",
//     425: "425 Too Early («слишком рано»);",
//     426: "426 Upgrade Required («необходимо обновление»)",
//     428: "428 Precondition Required («необходимо предусловие»)",
//     429: "429 Too Many Requests («слишком много запросов»)",
//     431: "431 Request Header Fields Too Large («поля заголовка запроса слишком большие»)",
//     449: "449 Retry With («повторить с»)",
//     451: "451 Unavailable For Legal Reasons («недоступно по юридическим причинам»)",
//     499: "499 Client Closed Request (клиент закрыл соединение)",
//     // Серверные ошибки (500-599)
//     500: "500 Internal Server Error («внутренняя ошибка сервера»)",
//     501: "501 Not Implemented («не реализовано»)",
//     502: "502 Bad Gateway («плохой, ошибочный шлюз»)",
//     503: "503 Service Unavailable («сервис недоступен»)",
//     504: "504 Gateway Timeout («шлюз не отвечает»)",
//     505: "505 HTTP Version Not Supported («версия HTTP не поддерживается»)",
//     506: "506 Variant Also Negotiates («вариант тоже проводит согласование»)",
//     507: "507 Insufficient Storage («переполнение хранилища»);",
//     508: "508 Loop Detected («обнаружено бесконечное перенаправление»)",
//     509: "509 Bandwidth Limit Exceeded («исчерпана пропускная ширина канала»)",
//     510: "510 Not Extended («не расширено»)",
//     511: "511 Network Authentication Required («требуется сетевая аутентификация»)",
//     520: "520 Unknown Error («неизвестная ошибка»)",
//     521: "521 Web Server Is Down («веб-сервер не работает»)",
//     522: "522 Connection Timed Out («соединение не отвечает»)",
//     523: "523 Origin Is Unreachable («источник недоступен»)",
//     524: "524 A Timeout Occurred («время ожидания истекло»)",
//     525: "525 SSL Handshake Failed («квитирование SSL не удалось»)",
//     526: "526 Invalid SSL Certificate («недействительный сертификат SSL»)",
//   });

//   /**
//    * Фильтрует коды по диапазону
//    * @private
//    * @param {number} start - Начальный код
//    * @param {number} [end] - Конечный код (не включительно)
//    * @return {Object} Отфильтрованные коды
//    */
//   function filterCodes(start, end) {
//     var result = {};
//     for (var code in STATUS_CODES) {
//       var numCode = parseInt(code, 10);
//       if (end ? numCode >= start && numCode < end : numCode >= start) {
//         result[code] = STATUS_CODES[code];
//       }
//     }
//     return Object.freeze(result);
//   }

//   // Создаем категории кодов один раз при инициализации (оптимизация производительности)
//   const SUCCESS = filterCodes(200, 300);
//   const INFORMATIONAL = filterCodes(100, 200);
//   const REDIRECTION = filterCodes(300, 400);
//   const CLIENT_ERROR = filterCodes(400, 500);
//   const SERVER_ERROR = filterCodes(500);

//   // OTHER - все коды кроме успешных (200-299), создаем из уже существующих категорий
//   const OTHER = Object.freeze(
//     Object.assign({}, INFORMATIONAL, REDIRECTION, CLIENT_ERROR, SERVER_ERROR)
//   );

//   return {
//     /** @type {Object<number, string>} Успешные ответы (200-299) */
//     SUCCESS: SUCCESS,
//     /** @type {Object<number, string>} Информационные ответы (100-199) */
//     INFORMATIONAL: INFORMATIONAL,
//     /** @type {Object<number, string>} Перенаправления (300-399) */
//     REDIRECTION: REDIRECTION,
//     /** @type {Object<number, string>} Клиентские ошибки (400-499) */
//     CLIENT_ERROR: CLIENT_ERROR,
//     /** @type {Object<number, string>} Серверные ошибки (500-599) */
//     SERVER_ERROR: SERVER_ERROR,
//     /** @type {Object<number, string>} Все коды кроме успешных (200-299) */
//     OTHER: OTHER,
//     /** @type {Object<string, number>} Константы для часто используемых кодов */
//     STATUS: STATUS,
//     /** @type {Object<number, string>} Полная карта всех кодов состояния */
//     STATUS_CODES: STATUS_CODES,

//     /**
//      * Получить описание HTTP статус кода
//      * @param {number} code - HTTP статус код
//      * @returns {string} Описание кода или "Unknown code {code}"
//      * @example
//      * HTTPResponseStatusCodes.message(200); // "200 OK («хорошо»)"
//      * HTTPResponseStatusCodes.message(404); // "404 Not Found («не найдено»)"
//      */
//     message: function (code) {
//       return STATUS_CODES[code] || `Unknown code ${code}`;
//     },

//     /**
//      * Проверить, является ли код успешным (200-299)
//      * @param {number} code - HTTP статус код
//      * @returns {boolean} true если код успешный
//      * @example
//      * HTTPResponseStatusCodes.isSuccess(200); // true
//      * HTTPResponseStatusCodes.isSuccess(404); // false
//      */
//     isSuccess: function (code) {
//       return !!SUCCESS[code];
//     },

//     /**
//      * Проверить, является ли код ошибкой (400-599)
//      * @param {number} code - HTTP статус код
//      * @returns {boolean} true если код ошибки
//      * @example
//      * HTTPResponseStatusCodes.isError(404); // true
//      * HTTPResponseStatusCodes.isError(200); // false
//      */
//     isError: function (code) {
//       return !!(CLIENT_ERROR[code] || SERVER_ERROR[code]);
//     },

//     /**
//      * Проверить, можно ли повторить запрос при данном коде
//      * @param {number} code - HTTP статус код
//      * @returns {boolean} true если запрос можно повторить
//      * @description Retryable коды: 408, 429, 500, 502, 503, 504
//      * @example
//      * HTTPResponseStatusCodes.isRetryable(429); // true
//      * HTTPResponseStatusCodes.isRetryable(404); // false
//      */
//     isRetryable: function (code) {
//       return [408, 429, 500, 502, 503, 504].includes(code);
//     },

//     /**
//      * Получить категорию кода
//      * @param {number} code - HTTP статус код
//      * @returns {string|null} Название категории или null если код неизвестен
//      * @example
//      * HTTPResponseStatusCodes.getCategory(200); // "SUCCESS"
//      * HTTPResponseStatusCodes.getCategory(404); // "CLIENT_ERROR"
//      * HTTPResponseStatusCodes.getCategory(500); // "SERVER_ERROR"
//      */
//     getCategory: function (code) {
//       if (SUCCESS[code]) return "SUCCESS";
//       if (INFORMATIONAL[code]) return "INFORMATIONAL";
//       if (REDIRECTION[code]) return "REDIRECTION";
//       if (CLIENT_ERROR[code]) return "CLIENT_ERROR";
//       if (SERVER_ERROR[code]) return "SERVER_ERROR";
//       return null;
//     },

//     /**
//      * Проверить, является ли код клиентской ошибкой (400-499)
//      * @param {number} code - HTTP статус код
//      * @returns {boolean} true если клиентская ошибка
//      */
//     isClientError: function (code) {
//       return !!CLIENT_ERROR[code];
//     },

//     /**
//      * Проверить, является ли код серверной ошибкой (500-599)
//      * @param {number} code - HTTP статус код
//      * @returns {boolean} true если серверная ошибка
//      */
//     isServerError: function (code) {
//       return !!SERVER_ERROR[code];
//     },
//   };
// })();


/**
 * Расшифровка кодов ответа (состояния) HTTP
 * @see https://developer.mozilla.org/ru/docs/Web/HTTP/Status
 */
const HTTPResponseStatusCodes = (function () {
  // Определяем базовые статусы
  const STATUS = Object.freeze({
    OK_200: 200,
    CREATED_201: 201,
    NO_CONTENT_204: 204,
    MOVED_PERMANENTLY_301: 301,
    MOVED_TEMPORARILY_302: 302,
    SEE_OTHER_303: 303,
    TEMPORARY_REDIRECT_307: 307,
    PERMANENT_REDIRECT_308: 308,
    NOT_MODIFIED_304: 304,
    BAD_REQUEST_400: 400,
    UNAUTHORIZED_401: 401,
    FORBIDDEN_403: 403,
    NOT_FOUND_404: 404,
    METHOD_NOT_ALLOWED_405: 405,
    CONFLICT_409: 409,
    GONE_410: 410,
    TOO_MANY_REQUESTS_429: 429,
    INTERNAL_SERVER_ERROR_500: 500,
    BAD_GATEWAY_502: 502,
    SERVICE_UNAVAILABLE_503: 503,
  });

  // Создаем карту всех кодов состояния
  const STATUS_CODES = Object.freeze({
    // Информационные ответы (100-199)
    100: "100 Continue («продолжай»)",
    101: "101 Switching Protocols («переключение протоколов»)",
    102: "102 Processing («идёт обработка»);",
    103: "103 Early Hints («ранняя метаинформация»)",
    // Успешные ответы (200-299)
    200: "200 OK («хорошо»)",
    201: "201 Created («создано»)",
    202: "202 Accepted («принято»)",
    203: "203 Non-Authoritative Information («информация не авторитетна»)",
    204: "204 No Content («нет содержимого»)",
    205: "205 Reset Content («сбросить содержимое»)",
    206: "206 Partial Content («частичное содержимое»)",
    207: "207 Multi-Status («многостатусный»)",
    208: "208 Already Reported («уже сообщалось»)",
    226: "226 IM Used («использовано IM»)",
    // Перенаправления (300-399)
    300: "300 Multiple Choices («множество выборов»)",
    301: "301 Moved Permanently («перемещено навсегда»)",
    302: "302 Moved Temporarily («перемещено временно»)",
    303: "303 See Other («смотреть другое»)",
    304: "304 Not Modified («не изменялось»)",
    305: "305 Use Proxy («использовать прокси»)",
    306: "306 - зарезервировано (код использовался только в ранних спецификациях)",
    307: "307 Temporary Redirect («временное перенаправление»)",
    308: "308 Permanent Redirect («постоянное перенаправление»)",
    // Клиентские ошибки (400-499)
    400: "400 Bad Request («неправильный, некорректный запрос»)",
    401: "401 Unauthorized («не авторизован (не представился)»)",
    402: "402 Payment Required («необходима оплата»)",
    403: "403 Forbidden («запрещено (не уполномочен)»)",
    404: "404 Not Found («не найдено»)",
    405: "405 Method Not Allowed («метод не поддерживается»)",
    406: "406 Not Acceptable («неприемлемо»)",
    407: "407 Proxy Authentication Required («необходима аутентификация прокси»)",
    408: "408 Request Timeout («истекло время ожидания»)",
    409: "409 Conflict («конфликт»)",
    410: "410 Gone («удалён»)",
    411: "411 Length Required («необходима длина»)",
    412: "412 Precondition Failed («условие ложно»)",
    413: "413 Payload Too Large («полезная нагрузка слишком велика»)",
    414: "414 URI Too Long («URI слишком длинный»)",
    415: "415 Unsupported Media Type («неподдерживаемый тип данных»)",
    416: "416 Range Not Satisfiable («диапазон не достижим»)",
    417: "417 Expectation Failed («ожидание не удалось»)",
    418: "418 I’m a teapot («я — чайник»)",
    419: "419 Authentication Timeout (not in RFC 2616) («обычно ошибка проверки CSRF»)",
    421: "421 Misdirected Request",
    422: "422 Unprocessable Entity («необрабатываемый экземпляр»)",
    423: "423 Locked («заблокировано»);",
    424: "424 Failed Dependency («невыполненная зависимость»)",
    425: "425 Too Early («слишком рано»);",
    426: "426 Upgrade Required («необходимо обновление»)",
    428: "428 Precondition Required («необходимо предусловие»)",
    429: "429 Too Many Requests («слишком много запросов»)",
    431: "431 Request Header Fields Too Large («поля заголовка запроса слишком большие»)",
    449: "449 Retry With («повторить с»)",
    451: "451 Unavailable For Legal Reasons («недоступно по юридическим причинам»)",
    499: "499 Client Closed Request (клиент закрыл соединение)",
    // Серверные ошибки (500-599)
    500: "500 Internal Server Error («внутренняя ошибка сервера»)",
    501: "501 Not Implemented («не реализовано»)",
    502: "502 Bad Gateway («плохой, ошибочный шлюз»)",
    503: "503 Service Unavailable («сервис недоступен»)",
    504: "504 Gateway Timeout («шлюз не отвечает»)",
    505: "505 HTTP Version Not Supported («версия HTTP не поддерживается»)",
    506: "506 Variant Also Negotiates («вариант тоже проводит согласование»)",
    507: "507 Insufficient Storage («переполнение хранилища»);",
    508: "508 Loop Detected («обнаружено бесконечное перенаправление»)",
    509: "509 Bandwidth Limit Exceeded («исчерпана пропускная ширина канала»)",
    510: "510 Not Extended («не расширено»)",
    511: "511 Network Authentication Required («требуется сетевая аутентификация»)",
    520: "520 Unknown Error («неизвестная ошибка»)",
    521: "521 Web Server Is Down («веб-сервер не работает»)",
    522: "522 Connection Timed Out («соединение не отвечает»)",
    523: "523 Origin Is Unreachable («источник недоступен»)",
    524: "524 A Timeout Occurred («время ожидания истекло»)",
    525: "525 SSL Handshake Failed («квитирование SSL не удалось»)",
    526: "526 Invalid SSL Certificate («недействительный сертификат SSL»)",
  });

  // Создаем объект с методами
  /**
   * Фильтрует коды по диапазону
   * @param {number} start - Начальный код
   * @param {number} end - Конечный код (не включительно)
   * @return {Object} Отфильтрованные коды
   */
  function filterCodes(start, end) {
    var result = {};
    for (var code in STATUS_CODES) {
      var numCode = parseInt(code, 10);
      if (end ? numCode >= start && numCode < end : numCode >= start) {
        result[code] = STATUS_CODES[code];
      }
    }
    return result;
  }

  return {
    SUCCESS: filterCodes(200, 300),
    INFORMATIONAL: filterCodes(100, 200),
    REDIRECTION: filterCodes(300, 400),
    CLIENT_ERROR: filterCodes(400, 500),
    SERVER_ERROR: filterCodes(500),
    OTHER: (function () {
      var result = {};
      for (var code in STATUS_CODES) {
        var numCode = parseInt(code, 10);
        if (numCode < 200 || numCode >= 300) {
          result[code] = STATUS_CODES[code];
        }
      }
      return result;
    })(),
    STATUS: STATUS,
    STATUS_CODES: STATUS_CODES,
    message: function (code) {
      return STATUS_CODES[code] || "Unknown code: " + code;
    },
  };
})();
