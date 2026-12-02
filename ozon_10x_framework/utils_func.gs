// Подборка скриптов для Google Таблиц.

/**
 * Получить ключ по значению
 * @param {JSON} object объект
 * @param {string} serch значение по которому ищем ключ
 * @return {string} значение
 */
function getKeyByValue(object, serch) {
  if (serch in object) {
    let value = object[serch] + 1;
    return Object.keys(object).find((key) => object[key] === value);
  }
}

/**
 * Finds the key in the given object that corresponds to the specified value.
 *
 * @param {Object} obj - The object in which to search for the key.
 * @param {*} value - The value to search for in the object.
 * @return {string|undefined} - The key that corresponds to the value, if found; otherwise, undefined.
 */
function findKeyByValue2(obj, value) {
  return Object.keys(obj).find((key) => obj[key] === value);
}

/**
 * Check if the object is not empty.
 *
 * @param {Object} obj - the object to check
 * @return {boolean} true if the object is not empty, false otherwise
 */
const isNotEmpty = (obj) => {
  return Object.values(obj).length > 0;
};

/**
 * Checks if an array contains nested arrays.
 *
 * @param {Array} arr - The array to check.
 * @return {boolean} Returns true if the array contains nested arrays, false otherwise.
 */
function hasNestedArrays(arr) {
  return arr.some((e) => Array.isArray(e));
}

/**
 * Filters an object based on a given condition.
 *
 * @param {Object} obj - The object to be filtered.
 * @param {number} condition - The condition to filter the object.
 * @return {Object} - The filtered object.
 */
function filterObject(obj, condition) {
  return Object.entries(obj).reduce(
    (acc, [k, v]) => (v >= condition ? { ...acc, [k]: v } : acc),
    {},
  );
}

/**
 * Возвращает ключ по значению
 * @param {object} obj объект
 * @param {string} serchValue объект
 * @return {string|null} значение или null
 */
function findKey(obj, serchValue) {
  for (let key in obj) {
    if (obj[key].includes(serchValue)) return key;
  }
  return null;
}

/**
 * Склонение
 * @param {number} number цифра
 * @param {string} one
 * @param {string} two
 * @param {string} five
 * @return {string} название цифры
 */
function getNoun(number, one, two, five) {
  let n = Math.abs(number);
  n %= 100;
  if (n >= 5 && n <= 20) {
    return five;
  }
  n %= 10;
  if (n === 1) {
    return one;
  }
  if (n >= 2 && n <= 4) {
    return two;
  }
  return five;
}

/**
 * Упаковать в zip архив
 * @param {Blob} blobs файлы для упаковки
 * @param {string} filename название архива
 * @return {Blob} zip архив
 */
function zipBlob(blobs, filename) {
  return Utilities.zip(blobs, `${filename}.zip`);
}

/**
 * Получить номер текущей недели ISO 8601
 * @return {number} номер текущей недели
 */
function getCurrWeekNumber() {
  Date.prototype.getWeek = function () {
    // Create a copy of this date object.
    let target = new Date(this.valueOf());

    // ISO week date weeks start on monday, so correct the day number.
    let dayNr = (this.getDay() + 6) % 7;

    // ISO 8601 states that week 1 is the week with the first thursday of that year.
    // Set the target date to the thursday in the target week.
    target.setDate(target.getDate() - dayNr + 3);

    // Store the millisecond value of the target date.
    let firstThursday = target.valueOf();

    // Set the target to the first thursday of the year.
    // First set the target to january first.
    target.setMonth(0, 1);
    // Not a thursday? Correct the date to the next thursday.
    if (target.getDay() != 4)
      target.setMonth(0, 1 + ((4 - target.getDay() + 7) % 7));

    // The weeknumber is the number of weeks between the first thursday of the year and the thursday in the target week.
    return 1 + Math.ceil((firstThursday - target) / 604800000);
  };

  return new Date().getWeek();
}

/**
 * Текущая неделя
 * @return {string} диапазон с - по
 */
function week(today) {
  const options = {
    year: "2-digit",
    month: "numeric",
    day: "numeric",
  };
  const mondayOfWeek = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - today.getDay() + 1,
  );
  const sundayOfWeek = new Date(
    mondayOfWeek.getFullYear(),
    mondayOfWeek.getMonth(),
    mondayOfWeek.getDate() + mondayOfWeek.getDay() + 5,
  );
  return `${mondayOfWeek.toLocaleString(
    "ru-RU",
    options,
  )}-${sundayOfWeek.toLocaleString("ru-RU", options)}`;
}

/**
 * Получить понедельники
 * @param {Date} d дата
 * @param {boolean} time время unix
 * @return {[]} массив дат с понедельниками, по умолчению текущего месяца
 */
function getMondays(d = new Date(), time = false) {
  let month = d.getMonth(),
    mondays = [];

  d.setDate(1);

  // Get the first Monday in the month
  while (d.getDay() !== 1) {
    d.setDate(d.getDate() + 1);
  }

  // Get all the other Mondays in the month
  while (d.getMonth() === month) {
    time ? mondays.push(d.getTime()) : mondays.push(new Date(d.getTime()));
    d.setDate(d.getDate() + 7);
  }

  return mondays;
}

/**
 * Hеделя по текущий день
 * @return {string} диапазон с - по
 */
function weekByToday(today) {
  const options = {
    year: "2-digit",
    month: "numeric",
    day: "numeric",
  };
  const mondayOfWeek = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - today.getDay() + 1,
  );
  return `${mondayOfWeek.toLocaleString(
    "ru-RU",
    options,
  )}-${today.toLocaleString("ru-RU", options)}`;
}

/**
 * Логирование времени начала и окончания скрипта
 */
const timeLog = {
  start: () => {
    return new Date().getTime();
  },

  endInMilliseconds: (start, log = true) => {
    const time = new Date().getTime() - start;
    if (log) console.log(`SecondWay: ${time}ms`);
    return time;
  },

  endInMinutes: (milliseconds) => {
    let minutes = 1000 * Math.round(milliseconds / 1000); // округление до ближайшей секунды
    const d = new Date(milliseconds);
    minutes = `${d.getUTCMinutes()}:${d.getUTCSeconds()}`;
    console.log(`MinutesWay: ${minutes}m`);
  },
};

/**
 * Executes a function after a specified delay.
 *
 * @param {function} func - The function to be executed
 * @param {number} seconds - The delay in seconds (default is 1)
 * @return {any} The return value of the executed function
 */
function setTimeout(func, seconds = 1) {
  Utilities.sleep(seconds * 1000);
  return func();
}

/**
 * Splits the given date range into smaller chunks and returns an array of date ranges.
 *
 * @param {Date} startDate - the start date of the date range
 * @param {Date} endDate - the end date of the date range
 * @param {boolean} msk - whether to adjust the end date for Moscow timezone
 * @param {number} chunk - the number of days in each chunk (default is 20)
 * @return {Array} an array of date range pairs
 */
function splitDateRange_(startDate, endDate, chunk = 20, msk) {
  // с 2023-10-08T21:00:00.000Z по 2023-10-09T20:59:59.999Z данные за день

  const dateArray = [];
  let currentDate = new Date(startDate);
  const stopDate = new Date(endDate);
  while (currentDate <= stopDate) {
    const periodStart = new Date(currentDate);
    let periodEnd = new Date(currentDate);
    periodEnd.setDate(periodEnd.getDate() + chunk); // Add 14 days to get the end of the 15-day period
    if (periodEnd > stopDate) {
      periodEnd = new Date(stopDate); // Adjust the end date to the stop date if it exceeds it
    }
    const formattedStartDate = periodStart.toISOString();
    const formattedEndDate = new Date(
      periodEnd.getTime() + 86399999, // + (msk ? new Date().getTimezoneOffset() * 60000 : 0)
    ).toISOString(); // Adjust for end of day
    dateArray.push([formattedStartDate, formattedEndDate]);
    currentDate.setDate(currentDate.getDate() + chunk + 1); // Move to the next 15-day period
  }
  return dateArray;
}

function splitDateRange(startDate, endDate, chunk = 20) {
  const dateArray = [];
  const msPerDay = 24 * 60 * 60 * 1000; // 1 день в миллисекундах

  let currentStart = new Date(startDate).getTime();
  const stopTime = new Date(endDate).getTime();

  while (currentStart < stopTime) {
    const periodStart = new Date(currentStart);

    // Прибавляем ровно chunk дней
    let periodEnd = currentStart + chunk * msPerDay;
    if (periodEnd > stopTime) {
      periodEnd = stopTime;
    }

    // Конец периода: минус 1 миллисекунда до начала следующего
    const endInstant = new Date(periodEnd - 1); // чтобы было 20:59:59.999

    dateArray.push([periodStart.toISOString(), endInstant.toISOString()]);

    // Следующий период начинается ровно тогда, когда заканчивается текущий (в UTC)
    currentStart = periodEnd; // продолжаем с момента окончания
  }

  return dateArray;
}

/**
 * Converts a given date to a Google Sheets date number.
 *
 * @param {Date} date - The date to be converted.
 * @param {number} timezoneOffset - The timezone offset in minutes. If not provided, the offset will be calculated based on the date.
 * @return {number} The Google Sheets date number.
 */
function toGoogleSheetsDateNumber(date, timezoneOffset) {
  const _date = new Date(date);
  timezoneOffset = timezoneOffset || _date.getTimezoneOffset();
  const _start = new Date(Date.UTC(1899, 11, 30, 0, 0, 0, 0));
  return ((_date.getTime() - _start.getTime()) / 60000 - timezoneOffset) / 1440;
}

/**
 * Converts a Google Sheets date number to a JavaScript Date object.
 *
 * @param {number} number - The Google Sheets date number to convert.
 * @param {number} [timezoneOffset] - The timezone offset in minutes. Defaults to the current timezone offset.
 * @return {Date} The JavaScript Date object representing the converted date.
 */
function fromGoogleSheetsDateNumber(number, timezoneOffset) {
  const intPart = Math.floor(number);
  const fracPart = number - intPart;
  timezoneOffset = timezoneOffset || new Date().getTimezoneOffset();
  const time =
    Math.round(fracPart * 24 * 60 * 60 * 1000) + timezoneOffset * 60000;
  const date = new Date(Date.UTC(1899, 11, 30 + intPart) + time);
  return date;
}

/**
 * Проверка квот MailApp
 */
function checkEmailQuotaRemaining() {
  const emailQuotaRemaining = MailApp.getRemainingDailyQuota();
  console.log(`Оставшаяся квота электронной почты: ${emailQuotaRemaining}`);
}

/**
 * Переводит сообщение с языка оригинала на выбранный язык
 * @param {Object} options JSON
 * @param {string} options.message сообщение, которое необходимо перевести
 * @param {string} options.transferLanguage язык сообщния, по умолчанию "ru"
 * @param {string} options.sourceLanguage язык на который нужно превести сообщние, по умолчанию "en"
 * @return {string} переведенное сообщение
 */
function translateMessage({
  message,
  transferLanguage = "ru",
  sourceLanguage = "en",
}) {
  return LanguageApp.translate(
    LanguageApp.translate(message, sourceLanguage, transferLanguage),
    transferLanguage,
    sourceLanguage,
  );
}

/**
 * Конвертирует xlsx в формат Google Spreadsheet и сохраняет его на Google Диск
 * @param {Blob} f blob
 * @return {string} newfileId
 */
function convertXlsxToSpreadsheet(f) {
  const fileBlob = f.getBlob().setContentType(MimeType.MICROSOFT_EXCEL);
  const resource = {
    title: `Tmp ${
      fileBlob.getName().split(".")[0]
    } ${new Date().toDateString()}`,
    mimeType: MimeType.GOOGLE_SHEETS,
  };

  const newfileId = Drive.Files.insert(resource, fileBlob, {
    convert: "true",
  }).getId();
  console.log(newfileId);
  // Drive.Files.remove(newfileId);
  return newfileId;
}

/**
 * Конвертирует csv в формат Google Spreadsheet и сохраняет его на Google Диск
 * @param {Blob} f blob
 * @return {Blob} blob
 */
function convertCsvToSpreadsheet(f, delemiter = ";") {
  const fileBlob = Utilities.parseCsv(
    f.getBlob().setContentType(MimeType.CSV).getDataAsString(),
    delemiter,
  );
  // const resource = {
  //   title: fileBlob.getName().split(".")[0],
  //   mimeType: MimeType.GOOGLE_SHEETS
  // };

  // const newfileId = Drive.Files.insert(resource, fileBlob, { "convert": "true" }).getId();
  // console.log(newfileId);
  // Drive.Files.remove(newfileId);

  return fileBlob;
}

/**
 * Проверяет явлеяется переданное значение числом
 * @param {(string|number)} n проверяемое значение
 * @return {boolean} true или false
 */
function isNumeric(n) {
  return !isNaN(parseFloat(n)) && isFinite(n);
}

/**
 * Возвращает сглаженный объект
 * @see https://gist.github.com/penguinboy/762197#gistcomment-3448642
 * @param {object} object объект
 * @return {object}
 */
function flatten(object, path = null, separator = ".") {
  return Object.keys(object).reduce((acc, key) => {
    const value = object[key];
    const newPath = Array.isArray(object)
      ? `${path ? path : ""}[${key}]`
      : [path, key].filter(Boolean).join(separator);
    const isObject = [
      typeof value === "object",
      value !== null,
      !(value instanceof Date),
      !(value instanceof RegExp),
      !(Array.isArray(value) && value.length === 0),
    ].every(Boolean);

    return isObject
      ? {
          ...acc,
          ...flatten(value, newPath, separator),
        }
      : {
          ...acc,
          [newPath]: value,
        };
  }, {});
}

/**
 * Преобразует многомерный массив в одномерный
 * @param {*[][]} arrayOfArrays многомерный массив данных
 * @return {array} одноменрынй массив
 */
function flattenArrayOfArrays(arrayOfArrays) {
  return [].concat.apply([], arrayOfArrays);
}

/**
 * Парсит csv
 * @param {string} csvString csv в строковом формате
 * @param {string} delimiter разделитель
 * @return {Array.<string,number>} массив данных
 */
function parseCsv(csvString, delimiter) {
  let sanitizedString = csvString.replace(
    /(["'])(?:(?=(\\?))\2[\s\S])*?\1/g,
    function (e) {
      return e.replace(/\r?\n|\r/g, " ");
    },
  );
  return Utilities.parseCsv(sanitizedString, delimiter);
}

/**
 * Возвращает уникальные значения из одномерного массива
 * @param {array} arr массив
 * @return {array} массив уникальных значений
 */
function uniqueFromArrayUseSet(arr) {
  return Array.from(new Set(arr));
}

/**
 * Возвращает уникальные значения из одномерного массива
 * @param {array} arr массив
 * @return {array} массив уникальных значений
 */
function uniqueFromArrayUsePush(arr) {
  let result = [];
  for (let str of arr[0]) {
    if (!result.includes(str[1])) {
      result.push(str);
    }
  }
  return result;
}

/**
 * Возвращает уникальные значения из любого массива
 * @param {array} arr массив
 * @param {object} key ключ, по умолчанию JSON.stringify (для многомерного массива)
 * @return {array} массив уникальных значений
 */
function uniqueByKeyFromAnyArray(arr, key = JSON.stringify) {
  const seen = {};
  return arr.filter(function (item) {
    let k = key(item);
    return seen.hasOwnProperty(k) ? false : (seen[k] = true);
  });
}

/**
 * Получить название текущего месяца прописью
 * @return {string} возвращает навзание текущего месяца прописью: Январь
 */
function textCurrentMonth() {
  let month = new Date().toLocaleString("RU", {
    month: "long",
  });
  return month[0].toUpperCase() + month.slice(1);
}

/**
 * Получить название прошедшего месяца прописью
 * @return {string} возвращает навзание прошедшего месяца прописью: Январь
 */
function textLastMonth() {
  let date = new Date();
  date = new Date(date.getFullYear(), date.getMonth() - 1, 1);
  let month = date.toLocaleString("ru", {
    month: "long",
  });
  return month[0].toUpperCase() + month.slice(1);
}

/**
 * Renames files based on a table in a Google Sheet.
 *
 * @param {string} sheetName - The name of the sheet containing the table.
 * @param {number} colFileId - The column index of the file ID in the table.
 * @param {number} colFileName - The column index of the file name in the table.
 */
function renameFilesBasedOnTable(sheetName, colFileId, colFileName) {
  // Получить данные из таблицы Google
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  const data = sheet.getDataRange().getValues().slice(1);

  // Найти соответствующую запись в таблице Google
  data.forEach((row) => {
    const fileId = getIdFromUrl(row[colFileId]);
    const newFileName = `${row[colFileName]}.png`;
    if (!fileId || !newFileName) {
      return;
    }
    // Переименовать файл
    DriveApp.getFileById(fileId).setName(newFileName);
    console.log(`Файл ${fileId} переименован на ${newFileName}`);
  });
}

/**
 * Получает ID книги SpreadsheetApp по URL
 * @param {string} url ссылка на книгу
 * @return {(string|null)} id книги или ничего
 */
function getIdFromUrl(url) {
  if (!url) return "";
  return url.match(/[-\w]{25,}/)[0] || url.match(/[\w-]{14,}/)[0];
}

/**
 * Divides an array into smaller arrays of a specified size.
 * @param {Array} arr - The array to be divided.
 * @param {number} size - The size of each smaller array.
 * @return {Array[]} An array containing smaller arrays of the specified size.
 */
function chunkArray(arr, size) {
  if (!Array.isArray(arr) || size <= 0) return [];
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/**
 * Логирование ошибок в консоле при выполнении скрипта
 * @param {Error} err ошибка
 */
function logerError(err) {
  console.log(err.stack);
  ss.toast(err.stack, "⚠️ОШИБКА", 10);
}

/**
 * Переворот массива (столбец в строку переворот)
 * @param {*[][]} arr массив данных
 * @return перевернутый массив
 */
function transposeArray(arr) {
  return Object.keys(arr[0]).map((c) => arr.map((r) => r[c]));
}

/**
 * Ищет строку по значению
 * @param {*[][]} arr массив данных
 * @param {number} col столбец для поиска, пример: 5
 * @param {string} serch значение для поиска
 * @return {number} номер строки для первого найденного значения
 */
function serchRow(arr, column, serch) {
  let row;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i][column] === serch) {
      row = i + 1;
      break;
    }
  }
  return row;
}

/**
 * Формирует RichText ссылку на лист
 * @param {SpreadsheetApp.Sheet} sh ссылка на лист
 * @param {string} name навзание
 * @param {string} id номер листа
 * @param {number} row строка для вставки
 * @param {number} col столбец для вставки
 */
function setRichText(sh, name, id, row, col) {
  const link = SpreadsheetApp.newRichTextValue()
    .setText(name)
    .setLinkUrl(`#gid=${id}`)
    .build();

  sh.getRange(row, col).setRichTextValue(link);
}

/**
 * Преобразует таблицу в PDF по заданному диапазону
 * @param {SpreadsheetApp} spreadsheet книга
 * @param {SpreadsheetApp.Sheet} sheet лист книги
 * @param {string} filename название файла
 * @param {string} range диапазон, например "A1:C10"
 * @param {number} scale масштаб: Обычный 100% - 1,Выровнять по ширине - 2, Выровнять по высоте - 3, По размеру страницы - 4
 */
function toPdfRange(ss, sh, range, filename, scale) {
  let rangeLink;
  if (range) {
    range = range.split(":");
    const [r1, c1] = cellA1ToIndex(range[0]);
    const [r2, c2] = cellA1ToIndex(range[1]);
    rangeLink = `&r1=${r1}&c1=${c1}&r2=${r2}&c2=${c2 + 1}`;
  }

  const url =
    "https://docs.google.com/spreadsheets/export?id=" +
    ss.getId() +
    "&gid=" +
    sh.getSheetId() +
    "&exportFormat=pdf" +
    (scale ? `&scale=${scale}` : "&scale=4") + // 1= Normal 100% / 2= Fit to width / 3= Fit to height / 4= Fit to Page
    (range ? rangeLink : "") +
    "&fitw=true" +
    "&size=A4" + //A3/A4/A5/B4/B5/letter/tabloid/legal/statement/executive/folio
    "&portrait=true" + //true=Potrait / false=Landscape
    "&gridlines=false" +
    "&vertical_alignment=TOP";

  // другие параметры превращение в PDF смотрите здесь: https://stackoverflow.com/questions/46088042/margins-parameters-for-spreadsheet-export/46312255#46312255

  return UrlFetchApp.fetch(url, {
    method: "POST",
    muteHttpExceptions: true,
    headers: {
      Authorization: `Bearer ${ScriptApp.getOAuthToken()}`,
    },
  })
    .getBlob()
    .setName(filename + ".pdf"); //.getAs(MimeType.PDF)
}

/**
 * Преобразует диапазон в таблицу в PNG
 * @param {SpreadsheetApp.Sheet} sheet лист книги
 * @param {string} filename название файла
 * @param {string} range диапазон, например "A1:C10"
 */
function toPhotoRange(sh, range, filename, type = "png") {
  const [header, ...values] = sh.getRange(range).getDisplayValues();
  const table = Charts.newDataTable();
  header.forEach((e) => table.addColumn(Charts.ColumnType.STRING, e));
  values.forEach((e) => table.addRow(e));
  return Charts.newTableChart()
    .setDataTable(table.build())
    .setDimensions(500, 500)
    .setOption("alternatingRowStyle", false)
    .build()
    .getBlob()
    .setName(`${filename}.${type}`);
}

/**
 * Преобразует таблицу в PDF
 * @param {SpreadsheetApp} spreadsheet книга
 * @param {SpreadsheetApp.Sheet} sheet лист книги
 * @param {string} filename название файла
 * @param {string} size размер бумаги: A3/A4/A5/B4/B5/letter/tabloid/legal/statement/executive/folio
 * @param {boolean} portrait ориентация страницы: горизонтальная true, вртикальная - false
 * @param {number} scale масштаб: Обычный 100% - 1,Выровнять по ширине - 2, Выровнять по высоте - 3, По размеру страницы - 4
 * @param {boolean} margin отступы по краям
 */
function toPdfOptions({
  spreadsheet,
  sheet,
  filename,
  scale,
  margin = false,
  size,
  portrait,
}) {
  const url =
    "https://docs.google.com/spreadsheets/export?id=" +
    spreadsheet.getId() +
    "&gid=" +
    sheet.getSheetId() +
    "&exportFormat=pdf" + // export format
    "&fitw=true" +
    (size ? `&size=${size}` : "&size=A4") + // A3/A4/A5/B4/B5/letter/tabloid/legal/statement/executive/folio
    (portrait ? `&portrait=${portrait}` : "&portrait=true") + // true=Potrait / false=Landscape
    (scale ? `&scale=${scale}` : "") + // 1= Normal 100% / 2= Fit to width / 3= Fit to height / 4= Fit to Page
    (margin
      ? "&top_margin=0.1&left_margin=0.1&right_margin=0.1&bottom_margin=0.1"
      : "") + // All four margins must be set!
    // + "&vertical_alignment=TOP" // TOP/MIDDLE/BOTTOM
    "&horizontal_alignment=CENTER" + // LEFT/CENTER/RIGHT
    "&gridlines=false" + // true/false
    "&printnotes=false"; // true/false
  // + "&pageorder=2" // 1= Down, then over / 2= Over, then down
  // + "&printtitle=false" // true/false
  // + "&sheetnames=false" // true/false c
  // + "&fzr=false" // true/false
  // + "&fzc=false" // true/false
  // + "&attachment=false" // true/false

  return UrlFetchApp.fetch(url, {
    method: "POST",
    muteHttpExceptions: true,
    headers: {
      Authorization: `Bearer ${ScriptApp.getOAuthToken()}`,
    },
  })
    .getBlob()
    .setName(filename + ".pdf"); //.getAs(MimeType.PDF)
}

/**
 * Конвертирует в изображение PNG, JPG или документ PDF
 * @param {string} img_url ссылка на файл
 * @param {string} filename название файла
 * @param {string} type расширение файла
 * @return {Blob} blob
 */
function convertPhotoTo(img_url, filename, type = "png") {
  return UrlFetchApp.fetch(img_url)
    .getBlob()
    .getAs(`MimeType.${type.toLocaleUpperCase()}`)
    .setName(`${filename}.${type}`);
}

/**
 * Выполняет транслитерацию переданного текста
 * @param {string} word текст для транслитерации
 * @return {string} новый текст
 */
function translit(word) {
  let answer = "";
  const converter = {
    а: "a",
    б: "b",
    в: "v",
    г: "g",
    д: "d",
    е: "e",
    ё: "e",
    ж: "zh",
    з: "z",
    и: "i",
    й: "y",
    к: "k",
    л: "l",
    м: "m",
    н: "n",
    о: "o",
    п: "p",
    р: "r",
    с: "s",
    т: "t",
    у: "u",
    ф: "f",
    х: "h",
    ц: "c",
    ч: "ch",
    ш: "sh",
    щ: "sch",
    ь: "",
    ы: "y",
    ъ: "",
    э: "e",
    ю: "yu",
    я: "ya",
    А: "A",
    Б: "B",
    В: "V",
    Г: "G",
    Д: "D",
    Е: "E",
    Ё: "E",
    Ж: "Zh",
    З: "Z",
    И: "I",
    Й: "Y",
    К: "K",
    Л: "L",
    М: "M",
    Н: "N",
    О: "O",
    П: "P",
    Р: "R",
    С: "S",
    Т: "T",
    У: "U",
    Ф: "F",
    Х: "H",
    Ц: "C",
    Ч: "Ch",
    Ш: "Sh",
    Щ: "Sch",
    Ь: "",
    Ы: "Y",
    Ъ: "",
    Э: "E",
    Ю: "Yu",
    Я: "Ya",
  };

  for (let i = 0; i < word.length; ++i) {
    if (converter[word[i]] == undefined) answer += word[i];
    else answer += converter[word[i]];
  }

  return answer;
}

/**
 * Делает первый символ заглавным
 * @param {string} str строка
 * @return {string} первая буква каждого слова заглавная
 */
function capitalize(str) {
  return str.replace(/(^|\s)\S/g, function (a) {
    return a.toUpperCase();
  });
}

/**
 * Делает первый символ заглавным остальные маленькими
 * @param {string} str строка
 * @return {string} первая буква каждого слова заглавная
 */
function capitalizeFirstLetter(string) {
  return string.charAt(0).toUpperCase() + string.slice(1).toLowerCase();
}

/**
 * Делает первую букву каждого слова заглавной, остальные строчными
 * @param {string} str Строка
 * @return {string} Строка с заглавной буквой у каждого слова
 */
function toCameleCase(str) {
  return str
    .split(str.includes("_") ? "_" : " ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join("");
}

/**
 * Рандомизатор с проверкой
 * @param {[*]} arr одномерный массив данных
 * @param {number} n количество элементов на выходе
 * @return {[*]} n рандомных элементов из массива
 */
function getRandom(arr, n) {
  const result = new Array(n);
  let len = arr.length;
  const taken = new Array(len);
  if (n > len)
    throw new RangeError("getRandom: взято больше элементов, чем доступно");
  while (n--) {
    let x = Math.floor(Math.random() * len);
    result[n] = arr[x in taken ? taken[x] : x];
    taken[x] = --len in taken ? taken[len] : len;
  }
  return result.sort(() => 0.5 - Math.random());
}

/**
 * Рандомизатор без проверки
 * @param {[*]} arr одномерный массив данных
 * @param {number} n количество элементов на выходе
 * @return {[*]} n рандомных элементов из массива
 */
function getRandomLite(array, n) {
  return array.sort(() => 0.5 - Math.random()).slice(0, n);
}

/**
 * Рандомизатор без проверки
 * @param {[*]} arr одномерный массив данных
 * @return {string} рандомный элемент из массива
 */
function getRandomArrayElement(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Парсинг объекта по типу
 * @param {object} data объект
 * @return {object|JSON} data
 */
function parseDataByType(data) {
  if (!data) return {};
  if (typeof data === "object") {
    console.log("object");
    return data;
  }

  if (typeof data === "string") {
    console.log("string");
    return JSON.parse(data);
  }
  return {};
}

/**
 * Получить содержимое файла JSON сохраненного на oogle Диске
 * @param {string} fileId id файла на Google Диске
 * @return {JSON} объект JSON
 */
function getFileJsonContentById(fileId) {
  return JSON.parse(DriveApp.getFileById(fileId).getBlob().getDataAsString());
}

/**
 * Получить содержимое файла JSON сохраненного на oogle Диске
 * @param {string} fileName название файла на Google Диске
 * @return {JSON} объект JSON
 */
function getFileJsonContentByFileName(fileName) {
  const files = DriveApp.getFilesByName(fileName);
  if (files.hasNext()) {
    let file = files.next();
    return JSON.parse(file.getBlob().getDataAsString());
  }
}

/**
 * Преобразует формат даты в переданном массиве
 * @param {*[][]} arr массив данных
 * @param {string} timeZone пример "GMT+03:00"
 * @param {string} format пример "dd.MM.yy"
 * @return {*[][]} массив с преобразованными датами
 */
function dateFormat(arr, timeZone, format = "dd.MM.yy") {
  return arr.map((r) =>
    r.map((c) =>
      c && c.getTime
        ? Utilities.formatDate(
            c,
            timeZone | Session.getScriptTimeZone(),
            format,
          )
        : c,
    ),
  );
}

// Changes XML to JSON
// Original code: https://davidwalsh.name/convert-xml-json
function xmlToJson(xml) {
  // Create the return object
  let obj = {};

  // get type
  let type = "";
  try {
    type = xml.getType();
  } catch (e) {}

  if (type == "ELEMENT") {
    // do attributes
    const attributes = xml.getAttributes();
    if (attributes.length > 0) {
      obj["@attributes"] = {};
      for (let j = 0; j < attributes.length; j++) {
        const attribute = attributes[j];
        obj["@attributes"][attribute.getName()] = attribute.getValue();
      }
    }
  } else if (type == "TEXT") {
    obj = xml.getValue();
  }

  // get children
  let elements = [];
  try {
    elements = xml.getAllContent();
  } catch (e) {}

  // do children
  if (elements.length > 0) {
    for (let i = 0; i < elements.length; i++) {
      let item = elements[i];

      let nodeName = false;
      try {
        nodeName = item.getName();
      } catch (e) {}

      if (nodeName) {
        if (typeof obj[nodeName] == "undefined") {
          obj[nodeName] = xmlToJson(item);
        } else {
          if (typeof obj[nodeName].push == "undefined") {
            let old = obj[nodeName];
            obj[nodeName] = [];
            obj[nodeName].push(old);
          }
          obj[nodeName].push(xmlToJson(item));
        }
      }
    }
  }
  return obj;
}

/**
 * Converts a time in milliseconds to a string in the format "HH:MM:SS".
 * @param {number} milliseconds - The time in milliseconds to be converted.
 * @return {string} The converted time as a string.
 */
function millisecondsToHHMMSS(milliseconds) {
  var seconds = Math.floor(milliseconds / 1000);
  var hours = Math.floor(seconds / 3600);
  seconds -= hours * 3600;
  var minutes = Math.floor(seconds / 60);
  seconds -= minutes * 60;

  if (hours < 10) hours = "0" + hours;
  if (minutes < 10) minutes = "0" + minutes;
  if (seconds < 10) seconds = "0" + seconds;

  return hours + ":" + minutes + ":" + seconds;
}

function replaceLetters(str, lettersDict, type = "enToRu") {
  const letters = {
    enToRu: {
      A: "А",
      B: "В",
      C: "С",
      E: "Е",
      H: "Н",
      K: "К",
      M: "М",
      O: "О",
      P: "Р",
      T: "Т",
      X: "Х",
      Y: "У",
    },

    ruToEn: {
      А: "A",
      В: "B",
      С: "C",
      Е: "E",
      Н: "H",
      К: "K",
      М: "M",
      О: "O",
      Р: "P",
      Т: "T",
      Х: "X",
      У: "Y",
    },
  };

  const { enToRu, ruToEn } = letters;
  const dict = lettersDict || (type === "enToRu" ? enToRu : ruToEn);

  const regex = new RegExp(Object.keys(dict).join("|"), "gi");
  return str.replace(regex, (match) => dict[match.toUpperCase()] || match);
}

/**
 * Extracts the contents of a zip file.
 *
 * @param {Blob} zipBlob - The zip file blob to extract.
 * @return {Array<{name: string, content: string}>} An array of objects representing the name and content of each file in the zip.
 */
function getZipFileContents(zipBlob) {
  return Utilities.unzip(zipBlob).map((file) => ({
    name: file.getName(),
    content: file.getDataAsString(),
  }));
}

/**
 * Calculate delay based on requests per second, requests per minute, and request in seconds.
 *
 * @param {Object} param - Destructured object with optional parameters:
 * @param {number} [param.requestsPerSecond] - The number of requests per second (default is 1)
 * @param {number} [param.requestsPerMinute] - The number of requests per minute (default is 1)
 * @param {number} [param.requestInSeconds] - The request in seconds (default is 1)
 * @return {Object} Object containing calculated delay values: inSeconds, perSecond, perMinutes
 */
function calculateDelay({
  requestsPerSecond = 1,
  requestsPerMinute = 1,
  requestInSeconds = 1,
  requestOnceEveryXminutes = 1,
} = {}) {
  const delaInXSeconds = 1000 * Number(requestInSeconds);
  const delayPerSecond = 1000 / Number(requestsPerSecond); // * 1000;
  const delayPerMinutes = (60 * 1000) / Number(requestsPerMinute); // * 60 * 1000;
  const delayOnceEveryXminutes = 60 * 1000 * Number(requestOnceEveryXminutes);
  return {
    delaInXSeconds,
    delayPerSecond,
    delayPerMinutes,
    delayOnceEveryXminutes,
  };
}

/**
 * Создает текстовый файл в Google Drive пользователя
 * @param {string} name - Имя файла (без расширения)
 * @param {string} data - Данные для сохранения
 * @param {string} folderId - ID папки (опционально, по умолчанию корневая папка)
 * @returns {Object} Информация о созданном файле
 */
function saveAsTxt(name, data, folderId) {
  try {
    const fileSets = {
      title: `${name}.txt`,
      mimeType: "text/plain",
      parents: [{ id: folderId || DriveApp.getRootFolder().getId() }],
    };

    const blob = Utilities.newBlob(data, "text/plain");
    const file = Drive.Files.insert(fileSets, blob);

    console.log(
      "ID: %s, File size (bytes): %s, title: %s",
      file.id,
      file.fileSize,
      file.title,
    );

    return file;
  } catch (error) {
    console.error("Ошибка создания текстового файла:", error);
    throw new Error(`Не удалось создать файл ${name}.txt: ${error.message}`);
  }
}

/**
 * Создает JSON файл в Google Drive v2 пользователя
 * @param {string} name - Имя файла (без расширения)
 * @param {*} data - Данные для сохранения
 * @param {string} folderId - ID папки (опционально, по умолчанию корневая папка)
 * @param {boolean} [raw=true] - без отступов (компактный JSON); false — с отступами
 * @returns {Object} Информация о созданном файле
 */
function saveAsJSON(name, data, folderId, raw = true) {
  try {
    const fileSets = {
      title: `${name}.json`,
      mimeType: "application/json",
      parents: [{ id: folderId || DriveApp.getRootFolder().getId() }],
    };

    const MAX_RECORDS = 3000;
    const payload = Array.isArray(data) && data.length > MAX_RECORDS
      ? { __truncated: true, total: data.length, sample: data.slice(0, MAX_RECORDS) }
      : data;
    const blob = Utilities.newBlob(
      raw ? JSON.stringify(payload) : JSON.stringify(payload, null, 2),
      "application/json",
    );
    const file = Drive.Files.insert(fileSets, blob);

    console.log(
      "ID: %s, File size (bytes): %s, title: %s",
      file.id,
      file.fileSize,
      file.title,
    );

    return file;
  } catch (error) {
    console.error("Ошибка создания JSON файла:", error);
    throw new Error(`Не удалось создать файл ${name}.json: ${error.message}`);
  }
}

/**
 * Truncates a string to a specified maximum number of characters.
 *
 * @param {string} str - The input string to be truncated
 * @param {number} maxChars - The maximum number of characters allowed
 * @return {string} The truncated string
 */
function truncateString(str, maxChars) {
  return str.length > maxChars ? str.slice(0, maxChars) : str;
}
