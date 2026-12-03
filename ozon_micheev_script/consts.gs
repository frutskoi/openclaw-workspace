const SS = SpreadsheetApp.getActiveSpreadsheet();
const SS_ID = SS.getId();

const config = {
  skus: {
    sheetName: "SKUs",
    range: "A2:A"
  },

  ozonPlusSheet: {
    sheetName: "Ozon+",
    step: 9,
  }
}