/**
 * Установить триггер с частой запуска
 * @see https://developers.google.com/apps-script/reference/script/clock-trigger-builder
 * @param {name} название триггера
 * @param {number} minutes время в минутах (1, 5, 10, 15, 30)
 * @param {number} hours каждый n час (1, 2, 4, 6, 8, 12)
 * @param {number} hour в n час (совместно с days и monthDay)
 * @param {number} days каждый n день (1-7, совместно с hour)
 * @param {number} monthDay каждый день месяца (1-31, совместно с hour)
 * @param {enum} weekDay в день недели (ScriptApp.WeekDay.MONDAY):
 * - SUNDAY - Воскресенье;
 * - MONDAY - Понедельник;
 * - TUESDAY - Вторник;
 * - WEDNESDAY - Среда;
 * - THURSDAY - Четверг;
 * - FRIDAY - Пятница;
 * - SATURDAY - Суббота.
 * @return {boolean} true или false
 */
function setTriggerBy(options) {
  const {
    minutes,
    hour,
    hours,
    days,
    weeks,
    weekDay,
    monthDay,
    name,
    exclude,
  } = options;

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const owner = context?.owner || ss.getOwner()?.getEmail();
  const user = Session.getActiveUser().getEmail();

  if (![owner, CONFIG.settings.mail].includes(user)) {
    ss.toast(
      "Только владелец таблицы может установить триггер",
      "⛔️ ATTENTION",
      5
    );
    return;
  }

  const triggers = ScriptApp.getProjectTriggers();
  if (triggers.length === 20) {
    ss.toast(
      "В этом файле слишком много триггеров. Чтобы добавить новые, сначала удалите существующие",
      "⛔️ ATTENTION",
      15
    );
    return;
  }

  for (var i in triggers) {
    const trigger = triggers[i].getHandlerFunction();
    if (!exclude && trigger === name) {
      ss.toast(`Триггер ${name} установлен`, "⚠️ ATTENTION", 5);
      return false;
    }
  }

  const triggerBuilder = ScriptApp.newTrigger(name).timeBased();

  if (minutes) {
    // Set the trigger to run every n minutes, must be 1, 5, 10, 15, or 30.
    triggerBuilder.everyMinutes(minutes);
  }

  if (hours) {
    // Set the trigger to run every n hours.
    triggerBuilder.everyHours(hours);
  }

  if (days && hour) {
    if (hour === 0) {
      // Set the trigger to run every n days at n hour.
      triggerBuilder.everyDays(days);
    } else {
      triggerBuilder.everyDays(days).atHour(hour);
    }
  }

  if (weeks) {
    // Set the trigger to run every n weeks.
    triggerBuilder.everyWeeks(weeks);
  }

  if (weekDay && hour) {
    if (hour === 0) {
      // Set the trigger to run on the specified day of the week.
      triggerBuilder.onWeekDay(weekDay);
    } else {
      triggerBuilder.onWeekDay(weekDay).atHour(hour);
    }
  }

  if (monthDay && hour) {
    // Set the trigger to run on the specified date of the month at n hour.
    triggerBuilder.onMonthDay(monthDay).atHour(hour);
  }

  triggerBuilder.create();

  console.log(`Триггер ${name} установлен`);
  ss.toast(`Триггер ${name} установлен`, "✅ SUCCESS", 5);
}

/**
 * Удалить триггер по имени
 * @param {name} название триггера
 * @return {boolean} true или false
 */
function deleteTrigger(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const triggers = ScriptApp.getUserTriggers(ss);

  const triggerToDelete = triggers.find(
    (trigger) => trigger.getHandlerFunction() === name
  );

  if (triggerToDelete) {
    ScriptApp.deleteTrigger(triggerToDelete);
    ss.toast("Триггер удалён", "✅ SUCCESS", 5);
    return true;
  }

  ss.toast("Триггера для удаления не найдено", "⚠️ ATTENTION", 5);
  return false;
}

/**
 * Удалить все триггеры
 * @return {boolean} true или false
 */
function deleteTriggers() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const owner = context?.owner || ss.getOwner()?.getEmail();
  const user = Session.getActiveUser().getEmail();

  if (![owner, CONFIG.settings.mail].includes(user)) {
    ss.toast(
      "Только владелец таблицы может удалить триггеры",
      "⛔️ ATTENTION",
      5
    );
    return false;
  }

  ScriptApp.getProjectTriggers().forEach((trigger) =>
    ScriptApp.deleteTrigger(trigger)
  );

  ss.toast("Триггеры удалёны", "✅ SUCCESS", 5);
  return true;
}

function createTriggerRun(name, seconds = 1) {
  ScriptApp.newTrigger(name)
    .timeBased()
    // .after(seconds * 1000) // 2 seconds
    .everyMinutes(seconds)
    .create();
}

function deleteTriggersWithName(triggerName) {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === triggerName) {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
}

/**
 * Установка триггера на точное время
 * @return {boolean} true или false
 * @example exactTrigger( "func", 5, 21 ) // - выполнит функцию func в 5:21
 */
function exactTrigger(name, hour, minutes) {
  // убиваем если такой уже есть
  let triggers = ScriptApp.getProjectTriggers();
  triggers.forEach((trigger) => {
    if (trigger.getHandlerFunction() == name) ScriptApp.deleteTrigger(trigger);
  });

  // вычисляем время желаемого срабатывания
  let now = new Date();
  let remain =
    new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minutes) -
    now;

  // если время из "прошлого", прибавляем сутки
  if (remain < 0) remain += 24 * 60 * 60 * 1000;

  ScriptApp.newTrigger(name).timeBased().after(remain).create();
}

// ТРИГГЕРЫ
// const triggersArr = ["sendEmail"];

function setTriggersExactTime(hour = 0, minutes = 0) {
  const now = new Date();
  // вычисляем время желаемого срабатывания
  const desiredTime = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hour,
    minutes
  );

  const timeDifference = desiredTime - now;
  const remain =
    timeDifference < 0 ? timeDifference + 24 * 60 * 60 * 1000 : timeDifference;

  // если время из "прошлого", прибавляем сутки
  const resetTime = new Date(desiredTime.getTime() + 60 * 1000);
  // const resetTime = new Date(
  //   now.getFullYear(),
  //   now.getMonth(),
  //   now.getDate(),
  //   hour,
  //   minutes + 1
  // );

  const resetDifference = resetTime - now;
  const reset =
    resetDifference < 0
      ? resetDifference + 24 * 60 * 60 * 1000
      : resetDifference;

  triggersArr.forEach((trigger) => {
    // Support.getRange(`F${info[trigger]}`).setValue("✅");
    ScriptApp.newTrigger(trigger).timeBased().after(remain).create();
  });

  ScriptApp.newTrigger("resetTrigger").timeBased().after(reset).create();
}

/**
 * Resets the triggers for the script and sets new triggers.
 */
function resetTrigger() {
  const triggers = ScriptApp.getProjectTriggers();

  triggers
    .filter((trigger) =>
      [...triggersArr, "resetTrigger"].includes(trigger.getHandlerFunction())
    )
    .forEach((trigger) => {
      ScriptApp.deleteTrigger(trigger);

      // const name = trigger.getHandlerFunction();
      // if (name in info) {
      //     const range = `F${info[name]}`;
      //     if (range) {
      //         Support.getRange(range).setValue("❌");
      //     }
      // }
    });

  setTriggersExactTime();
}
