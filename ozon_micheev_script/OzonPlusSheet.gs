class OzonPlusSheet {
  constructor({ spreadsheet, sheetName, step = 12 }) {
    this.spreadsheet = spreadsheet;
    this.sheet = spreadsheet.getSheetByName(sheetName);
    this.maxRow = this.sheet.getMaxRows();
    this.step = step;

    const days = (row) => `M${row}:AQ${row}`;

    this.formats = {
      "currencyRanges": {
        "factMonth": {
          "ranges": ["G3", "G5", "G7", "G9"],
          "format": "#,##0",
        },
        "other": {
          "ranges": ["D3", "D4", "D6"],
          "format": "#,##0",
        },
        "weeks": {
          "ranges": ["I3:K3", "I5:K5", "I7:K7", "I9:K9"],
          "fromat": "#,##0",
        },
        "dynamics": {
          "ranges": ["L3", "L5", "L7", "L9"],
          "fromat": "+#,##0;-#,##0",
        },
        "byDays": {
          "ranges": [days(3), days(5), days(7), days(9)],
          "format": "#,##0",
        },
      },

      countRanges: {
        "factMonth": {
          "ranges": ["G4", "G6"],
          "format": "0",
        },
        "other": {
          "ranges": ["D8"],
          "format": "0",
        },
        "weeks": {
          "ranges": ["I4:K4", "I6:K6"],
          "fromat": "0",
        },
        "dynamics": {
          "ranges": ["L4", "L6"],
          "fromat": "+#,##0;-#,##0",
        },
        "byDays": {
          "ranges": [ days(4), days(6)],
          "format": "0",
        },
      },

      percentRanges: {
        "factMonth": {
          "ranges": ["G8"],
          "format": "0.00%",
        },
        "other": {
          "ranges": ["D5", "D7", "D9"],
          "format": "0.00%",
        },
        "weeks": {
          "ranges": ["I8:K8"],
          "fromat": "0.00%",
        },
        "dynamics": {
          "ranges": ["L8"],
          "fromat": "+#,##0.00%;-#,##0.00%",
        },
        "byDays": {
          "ranges": [days(8)],
          "format": "0.00%",
        },
      },
    };

    this.rules = {
      stocksCells: {
        ranges: { range: `D8`, step: step },
        configs: [
          {
            "booleanCondition": {
              "background": { "color": "#cc0000", },
              "font": { "color": "#ffffff", },
              "criteria": { "type": "NUMBER_LESS_THAN_OR_EQUAL_TO", "values": [10] }
            },
          },
          {
            "booleanCondition": {
              "background": { "color": "#fce5cd", },
              "font": { "color": "#000000", },
              "criteria": { "type": "NUMBER_BETWEEN", "values": [11, 20] }
            },
          },
          {
            "booleanCondition": {
              "background": { "color": "#d9ead3", },
              "font": { "color": "#000000", },
              "criteria": { "type": "NUMBER_GREATER_THAN", "values": [21] }
            },
          }
        ],
      },
      dynamicsColumn: {
        ranges: { range: `L3:L` },
        configs: [
          {
            "booleanCondition": {
              "criteria": { "type": "NUMBER_GREATER_THAN", "values": [0] },
              "background": { "color": "#ffffff" },
              "font": { "color": "#2ea66b" }
            },
            "gradientCondition": null
          },
          {
            "booleanCondition": {
              "criteria": { "type": "NUMBER_LESS_THAN", "values": [0] },
              "background": { "color": "#ffffff" },
              "font": { "color": "#e06666" }
            },
            "gradientCondition": null
          }
        ],
      },
      advDynamicsCells: {
        ranges: { range: `L7:L8`, step },
        configs: [
          {
            "booleanCondition": {
              "criteria": { "type": "NUMBER_LESS_THAN", "values": [0] },
              "background": { "color": "#ffffff" },
              "font": { "color": "#2ea66b" }
            },
            "gradientCondition": null
          },
          {
            "booleanCondition": {
              "criteria": { "type": "NUMBER_GREATER_THAN", "values": [0] },
              "background": { "color": "#ffffff" },
              "font": { "color": "#e06666" }
            },
            "gradientCondition": null
          }
        ],
      },
      // localizationCell: {
      //   ranges: { range: "D7", step },
      //   configs: [
      //     {
      //       "gradientCondition": {
      //         "min": { "type": "NUMBER", "color": "#e67c73", "value": "50%" },
      //         "mid": { "type": "NUMBER", "color": "#ffd666", "value": "70%" },
      //         "max": { "type": "NUMBER", "color": "#57bb8a", "value": "85%" }
      //       }
      //     }
      //   ]
      // },
      sheetBackground: {
        ranges: { range: "A:AQ" },
        configs: [
          { "booleanCondition": { "background": { "color": "#ffffff", "colorType": "RGB" }, "criteria": { "type": "NUMBER_EQUAL_TO", "values": [0] } } }
        ]
      },
      ordersCountRows: {
        ranges: { range: days(4), step, merge: false },
        configs: [
          { "gradientCondition": { "min": { "type": "MIN", "color": "#ffffff", }, "max": { "type": "MAX", "color": "#57bb8a", } } }
        ],
      },
      buyoutsCountRows: {
        ranges: { range: days(6), step, merge: false },
        configs: [
          {
            "gradientCondition": { "min": { "type": "MIN", "color": "#ffffff", }, "max": { "type": "MAX", "color": "#57bb8a", } }
          }
        ],
      },
      drrPercentRows: {
        ranges: { range: days(8), step, merge: false },
        configs: [
          { "gradientCondition": { "min": { "type": "MIN", "color": "#57bb8a" }, "max": { "type": "MAX", "color": "#ffffff" } } }
        ],
      }
    }
  }




  setNumberFormats() {
    const formats = this.formats
    for (const type in formats) {
      for (const subType in formats[type]) {
        for (const rangeA1 of formats[type][subType].ranges) {
          if ("format" in formats[type][subType]) {
            const ranges = this.getRanges({ range: rangeA1, step: this.step })
            const format = formats[type][subType].format
            console.log(`set format "${format}" to [${type}][${subType}][${rangeA1}]`)
            for (const range of ranges) {
              range.setNumberFormat(formats[type][subType].format)
            }
          }
        }
      }
    }
  }

  _getNumberFormats() {
    const ranges = this.formats.percentRanges;
    for (const type in ranges) {
      for (const rangeA1 of ranges[type].ranges) {
        ranges[type].formats = this.sheet.getRange(rangeA1).getNumberFormats()
      }
    }
    return ranges
  }

  resetConditionalFormatRules() {
    const rules = []
    for (const name in this.rules) {
      console.log(`prepare "Ozon+" "${name}" rules`)
      rules.push(...this.prepareRules(this.rules[name]))
    }

    this.sheet.setConditionalFormatRules(rules);
  }

  dropConditionalFormatRules() {

    const rules = [];

    this.sheet.setConditionalFormatRules(rules);
  }

  /**
   * @param { Object } params 
   * @param { SpreadsheetApp.Sheet } params.sheet - лист для которого будут формироваться диапазоны
   * @param { string } params.range - диаппазон в A1 нотации
   * @param { number } [params.step] - горизонтальный шаг
   * @returns { SpreadsheetApp.Range[] }
   */
  getRanges({ range, step }) {
    const baseRange = this.sheet.getRange(range);
    if (step) {
      const ranges = []
      const baseRow = baseRange.getRowIndex();
      const maxRow = this.maxRow;
      for (let offset = 0; baseRow + offset < maxRow; offset += step) {
        ranges.push(baseRange.offset(offset, 0));
      }
      return ranges
    } else {
      return [baseRange]
    }
  }
  /**
   * @param { Object } params 
   * @param { { range: string, step: number, merge: boolean} } params.ranges 
   * @param { Object[] } params.configs 
   * @returns { SpreadsheetApp.ConditionalFormatRule[] }
   */
  prepareRules({ ranges: rangesConfigs, configs }) {
    const ranges = this.getRanges(rangesConfigs);
    if (rangesConfigs.merge) {
      return configs.map(config => ConditionalFormatsHelper.prepareConditionalFormatRule({ "ranges": ranges, ...config }))
    } else {
      return ranges.reduce((result, range) => {
        result.push(
          ...configs.map(config => ConditionalFormatsHelper.prepareConditionalFormatRule({ "ranges": [range], ...config }))
        )
        return result;
      }, [])
    }
  }


  static resetFormats({ ssId, sheetName }) {
    const ozonPlusSheet = new OzonPlusSheet({ spreadsheet: SpreadsheetApp.openById(ssId), sheetName, step: config.ozonPlusSheet.step })
    ozonPlusSheet.resetConditionalFormatRules();
    ozonPlusSheet.setNumberFormats();
  }
}




function ozonPlusSheet_getConditionalFormatRules() {
  const pattern = /.*/;
  const rules = ConditionalFormatsHelper.getFormatRulesConfigs({ rangePattern: pattern, sheetName: "Ozon+", ss: SS })
  console.log(JSON.stringify(rules, null, 2))
  debugger
}
function ozonPlusSheet_getNumberFormats() {
  const formats = new OzonPlusSheet({ spreadsheet: SS, sheetName: config.ozonPlusSheet.sheetName, step: config.ozonPlusSheet.step })._getNumberFormats();
  console.log(JSON.stringify(formats))
}
function ozonPlusSheet_setNumberFormats() {
  const formats = new OzonPlusSheet({ spreadsheet: SS, sheetName: config.ozonPlusSheet.sheetName, step: config.ozonPlusSheet.step }).setNumberFormats();
  console.log(JSON.stringify(formats))
}
function ozonPlusSheet_resetFormats() {
  const ozonPlusSheet = new OzonPlusSheet({ spreadsheet: SS, sheetName: config.ozonPlusSheet.sheetName, step: config.ozonPlusSheet.step })
  ozonPlusSheet.resetConditionalFormatRules();
}
function ozonPlusSheet_dropFormats() {
  const ozonPlusSheet = new OzonPlusSheet({ spreadsheet: SS, sheetName: config.ozonPlusSheet.sheetName, step: config.ozonPlusSheet.step })
  ozonPlusSheet.dropConditionalFormatRules();
}
