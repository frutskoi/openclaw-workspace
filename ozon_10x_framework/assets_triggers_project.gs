// ####################################################################################################################################
// OZON TRIGGERS
// ####################################################################################################################################

function triggersArtur() {
  // установка триггеров

  trigger2(); // fboPostingList
  trigger3(); // fbsPostingList

  trigger8(); // reportProducts
  trigger9(); // analyticsStockOnWarehousesReport
  trigger13(); // prices
  trigger14(); // reportPostingsFbo
  trigger15(); // reportPostingsFbs

  trigger17(); // financeTransactionListLoadGrupped

  // trigger6(); // reportCashFlowStatement
  // trigger11(); // reportCashFlowStatementWithDetails

  trigger7(); // financeRealizations
  trigger5(); // analyticsDataReport

  triggerPerformance4(); // pfStatSku
  triggerPerformance5(); // pfSearchPromoProductsDaily
  triggerPerformance6(); // pfStatBrendSelf
}

function triggersKarandaev() {
  // установка триггеров
  trigger2(); // fboPostingList (раз в час.)
  trigger3(); // fbsPostingList (раз в час.)
  trigger8(); // reportProducts (ежедневно с 8-9 часов)
  trigger9(); // analyticsStockOnWarehousesReport (раз в час.)
  trigger17(); // financeTransactionListLoadGrupped (раз в 12 час.)
  trigger5(); // analyticsDataReport (ежедневно с 10-11 часов)
  trigger1(); // stocksAll (раз в 30 мин.)
  trigger20(); // analyticsStocks (раз в час.)
  trigger10(); // reportWarehouseStock (раз в 30 мин.)
  trigger26(); // stocksByWarehouseFbs (раз в час.)

  triggerPerformance1(); // pfCampaigns
  triggerPerformance2(); // pfExpense
  triggerPerformance3(); // pfDaily
  triggerPerformance4(); // pfStatSku
  triggerPerformance5(); // pfSearchPromoProductsDaily
  // triggerPerformance6(); // pfStatBrendSelf
}

function triggers() {
  // установка триггеров
  trigger1();
  trigger2();
  trigger3();
  trigger4();
  trigger5();
  trigger6();
  trigger7();
  trigger8();
  trigger9();
  trigger10();
  trigger16();
}

function trigger1() {
  setTriggerBy({ hours: 1, name: "stocksAll" });
}

function trigger2() {
  setTriggerBy({ hours: 1, name: "fboPostingList" });
}

function trigger3() {
  setTriggerBy({ hours: 1, name: "fbsPostingList" });
}

function trigger4() {
  setTriggerBy({ hours: 12, name: "financeTransactionList" });
}

function trigger5() {
  setTriggerBy({ days: 1, hour: 10, name: "analyticsDataReport" });
}

function trigger6() {
  setTriggerBy({
    weekDay: ScriptApp.WeekDay.MONDAY,
    hour: 12,
    name: "reportCashFlowStatement",
  });
}

function trigger7() {
  setTriggerBy({ monthDay: 5, hour: 13, name: "financeRealizations" });
}

function trigger8() {
  setTriggerBy({ days: 1, hour: 8, name: "reportProducts" });
}

function trigger9() {
  setTriggerBy({ minutes: 30, name: "analyticsStockOnWarehousesReport" });
}

function trigger10() {
  setTriggerBy({ minutes: 30, name: "reportWarehouseStock" });
}

function trigger11() {
  setTriggerBy({
    weekDay: ScriptApp.WeekDay.MONDAY,
    hour: 12,
    name: "reportCashFlowStatementWithDetails",
  });
}

function trigger12() {
  setTriggerBy({ days: 1, hour: 9, name: "productsPhoto" });
}

function trigger13() {
  setTriggerBy({ hours: 2, name: "prices" });
}

function trigger14() {
  setTriggerBy({ days: 1, hour: 8, name: "reportPostingsFbo" });
}

function trigger15() {
  setTriggerBy({ days: 1, hour: 8, name: "reportPostingsFbs" });
}

function trigger16() {
  setTriggerBy({ hours: 2, name: "pricesFull" });
}

function trigger17() {
  setTriggerBy({ days: 1, hour: 7, name: "financeAccrualByDay" });
}

function trigger18() {
  setTriggerBy({ hours: 1, name: "stocksFbo" });
}

function trigger19() {
  setTriggerBy({ days: 1, hour: 10, name: "fboFbsReturnsList" });
}

function trigger20() {
  setTriggerBy({ hours: 1, name: "analyticsStocks" });
}

function trigger21() {
  setTriggerBy({ days: 1, hour: 10, name: "rfbsReturnsList" });
}

function trigger22() {
  setTriggerBy({ days: 1, hour: 23, name: "stocksAll" });
}

function trigger23() {
  setTriggerBy({ days: 1, hour: 23, name: "analyticsStockOnWarehousesReport" });
}

function trigger24() {
  setTriggerBy({ days: 1, hour: 23, name: "prices" });
}

function trigger25() {
  setTriggerBy({ monthDay: 5, hour: 13, name: "financeRealizationsPostings" });
}

function trigger26() {
  setTriggerBy({ hours: 1, name: "stocksByWarehouseFbs" });
}

// ####################################################################################################################################
// PERFORMANCE TRIGGERS
// ####################################################################################################################################

function triggerPerformanceAll() {
  triggerPerformance1();
  triggerPerformance2();
  triggerPerformance3();
}

function triggerPerformance() {
  setTriggerBy({ days: 1, hour: 9, name: "pfCampaigns" });
  setTriggerBy({ days: 1, hour: 9, name: "pfExpense" });
  setTriggerBy({ days: 1, hour: 9, name: "pfDaily" });
}

function triggerPerformance1() {
  setTriggerBy({ days: 1, hour: 9, name: "pfCampaigns" });
}

function triggerPerformance2() {
  setTriggerBy({ days: 1, hour: 9, name: "pfExpense" });
}

function triggerPerformance3() {
  setTriggerBy({ days: 1, hour: 9, name: "pfDaily" });
}

function triggerPerformance4() {
  setTriggerBy({ days: 1, hour: 3, name: "pfStat" });
}

function triggerPerformance5() {
  setTriggerBy({ days: 1, hour: 1, name: "pfSearchPromoProductsDaily" });
}
function triggerPerformance6() {
  setTriggerBy({ days: 1, hour: 7, name: "pfPromoOrdersAll" });
}

// ####################################################################################################################################
// МОЙ СКЛАД TRIGGERS
// ####################################################################################################################################

function triggerMoysklad1() {
  setTriggerBy({
    hours: 1,
    name: "moyskladAssortment",
  });
}

function triggerMoysklad2() {
  setTriggerBy({
    hours: 1,
    name: "moyskladStocks",
  });
}

function triggerMoysklad3() {
  setTriggerBy({
    hours: 1,
    name: "moyskladStocksByStores",
  });
}
