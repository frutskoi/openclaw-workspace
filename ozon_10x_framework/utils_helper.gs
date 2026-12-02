class Helper {
  constructor() {}

  getMethodsOfClass(classObj) {
    // список методов класса
    return Object.getOwnPropertyNames(classObj.prototype).filter(
      (property) => typeof classObj.prototype[property] === "function"
    );
  }

  /**
   * Проверка наличия обязательных параметров для отправки запроса
   * @param {string} param пропущенный параметр
   * @return {Error} возвращает Error(`Пропущен ${param}`) в случае пропуска
   */
  miss_parameter(param) {
    throw new Error(`Пропущен ${param}`);
  }

  UTCDateStrParser(UTCDateStr) {
    let date = new Date(UTCDateStr);
    return {
      date: date.toLocaleString("ru", {
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        seconds: "numeric",
        timeZone: "UTC",
      }),
      time: date.toLocaleString("ru", {
        hour: "numeric",
        minute: "numeric",
        seconds: "numeric",
        timeZone: "UTC",
      }),
    };
  }

  dateFormat(key, value, format) {
    if (value === "0001-01-01T00:00:00") return "";
    if (format === 0) return new Date(value);
    if (format === 1) return value?.replace(/[TZ]/gi, " ").trim().split(".")[0];
    if (format === 2) {
      key === "lastChangeDate"
        ? (value = value?.toString().replace(/:\S*/, ":00:00"))
        : (value = value?.replace(/[TZ]/gi, " ").trim().split(".")[0]);
      return value;
    }
    if (format === 3) return value?.replace(/T/gi, " ").split(" ")[0];
    if (format === 4)
      return Utilities.formatDate(new Date(value), "GMT+03:00", "dd.MM.yyyy");
    if (format === 5)
      return Utilities.formatDate(
        new Date(value),
        "GMT+03:00",
        "dd.MM.yyyy hh:mm:ss"
      );
    if (format === 6)
      Utilities.formatDate(
        new Date(value),
        "GMT+03:00",
        "yyyy-MM-dd'T'HH:mm:ss"
      );
    if (format === 7) return new Date(value).toISOString();
  }

  toUpperCaseSnakeCase(str) {
    return /(?=[A-ZА-ЯЁ])/g
      [Symbol.split](str)
      .join(" ")
      .toUpperCase()
      .replace(/\s+/g, "_");
  }

  /**
   * @method removeEmpty
   * @description Удаляет пустые параметры body
   * @param {object} возвращает body без null и undefined
   */
  removeEmpty(obj) {
    Object.keys(obj).forEach(
      (key) =>
        (obj[key] &&
          typeof obj[key] === "object" &&
          this.removeEmpty(obj[key])) ||
        ((obj[key] == null || obj[key] === undefined) && delete obj[key])
    );
    return obj;
  }

  /**
   * build query из array
   */
  buildQuery(array) {
    var query = {};
    if (array) {
      for (var index in array) {
        if (array[index]) {
          var value = array[index];
          if (index == "extras") {
            for (var ix in value) {
              if (value[ix]) {
                query[ix] = value[ix];
              }
            }
          } else {
            query[index] = value;
          }
        }
      }
    }
    return query;
  }

  /**
   * ssignObject
   */
  assignObject(a, b = {}) {
    // { ...a, ...b };
    return Object.assign(a, b);
  }

  /**
   * Метод, кодирующий компонент универсального идентификатора ресурса (URI)
   * @param {string} str строка для кодировки
   * @return {string} закодированная строка
   */
  fixedEncodeURIComponent(str) {
    return encodeURIComponent(str).replace(/[!'()*]/g, function (c) {
      return "%" + c.charCodeAt(0).toString(16);
    });
  }

  /**
   * Печть сообщения
   * @param {string} message
   */
  log(message) {
    return (
      "string" == typeof message
        ? console.log(message)
        : console.log(JSON.stringify(message, null, 5)),
      !1
    );
  }

  forEach(obj, fn) {
    // Don't bother if no value provided
    if (obj === null || typeof obj === "undefined") {
      return;
    }

    // Force an array if not already something iterable
    if (this.typeCheck(obj) !== "object") {
      /*eslint no-param-reassign:0*/
      obj = [obj];
    }

    if (this.typeCheck(obj) == "array") {
      // Iterate over array values
      for (var i = 0, l = obj.length; i < l; i++) {
        fn.call(null, obj[i], i, obj);
      }
    } else {
      // Iterate over object keys
      for (var key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
          fn.call(null, obj[key], key, obj);
        }
      }
    }
  }

  getType(obj) {
    return Object.prototype.toString.call(obj).split(" ")[1].replace("]", "");
  }

  isInArray(array, index) {
    return array.indexOf(index) > -1;
  }

  isArray(obj) {
    return toString.call(obj) === "[object Array]";
  }

  isString(val) {
    return typeof val === "string";
  }

  isNumber(val) {
    return typeof val === "number";
  }

  isObject(val) {
    return val !== null && typeof val === "object";
  }

  isDate(val) {
    return toString.call(val) === "[object Date]";
  }

  isFunction(val) {
    return toString.call(val) === "[object Function]";
  }

  isBlob(val) {
    return toString.call(val) === "[object Blob]";
  }

  outputText(text) {
    return ContentService.createTextOutput(text);
  }

  outputJSON(data) {
    return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
      ContentService.MimeType.JSON
    );
  }

  outputHTML(text) {
    return HtmlService.createHtmlOutput(text);
  }
}

var helper = new Helper();
