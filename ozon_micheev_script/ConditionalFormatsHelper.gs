
/**
 * @typedef { Object } conditionalFormatRuleConfig
 * @property { SpreadsheetApp.Range[] } ranges 
 * @property { Object } [gradientCondition]
 * @property { { type?: string, color: string, value: string } } [gradientCondition.min]
 * @property { { type?: string, color: string, value: string } } [gradientCondition.mid]
 * @property { { type?: string, color: string, value: string } } [gradientCondition.max]
 * @property { Object } [booleanCondition]
 * @property { { type: string, values: any[] } } booleanCondition.criteria
 * @property { { color: string } } [booleanCondition.background]
 * @property { { color: string } } [booleanCondition.font]
 */
class ConditionalFormatsHelper {

  static getFormatRulesConfigs({ rangePattern, sheetName, ss = SpreadsheetApp.getActiveSpreadsheet() }) {
    const sheet = ss.getSheetByName(sheetName);
    let conditionalFormatRules = sheet.getConditionalFormatRules(); conditionalFormatRules = conditionalFormatRules.filter(rule => {
      const ranges = rule.getRanges().map(range => range.getA1Notation())
      for (const range of ranges) {
        if (range.match(rangePattern)) return true
      }
      return false;
    })

    const rules = []
    for (const rule of conditionalFormatRules) {
      const temp = {}
      temp.ranges = rule.getRanges();
      temp.ranges = temp.ranges.map(range => range.getA1Notation())
      const booleanCondition = rule.getBooleanCondition()

      if (!booleanCondition) {
        temp.booleanCondition = null
      } else {
        temp.booleanCondition = {};
        temp.booleanCondition.criteria = {}
        temp.booleanCondition.criteria.type = booleanCondition.getCriteriaType().toJSON();
        temp.booleanCondition.criteria.values = booleanCondition.getCriteriaValues();

        const backgroundObject = booleanCondition.getBackgroundObject();
        if (backgroundObject) {
          temp.booleanCondition.background = {}
          temp.booleanCondition.background.color = backgroundObject.asRgbColor().asHexString();
        }

        const fontColorObject = booleanCondition.getFontColorObject();
        if (fontColorObject) {
          temp.booleanCondition.font = {};
          temp.booleanCondition.font.color = booleanCondition.getFontColorObject().asRgbColor().asHexString();
        }

      }

      const gradientCondition = rule.getGradientCondition();
      if (!gradientCondition) {
        temp.gradientCondition = null
      } else {
        temp.gradientCondition = {};
        const condition = temp.gradientCondition
        condition.obj = gradientCondition;
        condition.string = gradientCondition.toString();
        const minType = gradientCondition.getMinType()

        if (minType) {
          condition.min = {}
          condition.min.type = gradientCondition.getMinType()
          condition.min.color = gradientCondition.getMinColorObject().asRgbColor().asHexString()
          const value = gradientCondition.getMinValue();
          if (value && value !== "") condition.min.value = value;
        }

        const midType = gradientCondition.getMidType()
        if (midType) {
          condition.mid = {}
          condition.mid.type = gradientCondition.getMidType()
          condition.mid.color = gradientCondition.getMidColorObject().asRgbColor().asHexString()
          const value = gradientCondition.getMidValue()
          if (value && value !== "") condition.mid.value = value;
        }

        const maxType = gradientCondition.getMaxType()
        if (maxType) {
          condition.max = {}
          condition.max.type = gradientCondition.getMaxType()
          condition.max.color = gradientCondition.getMaxColorObject().asRgbColor().asHexString()
          const value = gradientCondition.getMaxValue();
          if (value && value !== "") condition.max.value = value;
        }

      }
      rules.push(temp);
    }
    return rules
  }
  static get booleanConditionHandlers() {
    return {
      "NUMBER_LESS_THAN": (rule, values) => rule.whenNumberLessThan(values[0]),
      "NUMBER_LESS_THAN_OR_EQUAL_TO": (rule, values) => rule.whenNumberLessThanOrEqualTo(values[0]),
      "NUMBER_EQUAL_TO": (rule, values) => rule.whenNumberEqualTo(values[0]),
      "NUMBER_GREATER_THAN_OR_EQUAL_TO": (rule, values) => rule.whenNumberGreaterThanOrEqualTo(values[0]),
      "NUMBER_GREATER_THAN": (rule, values) => rule.whenNumberGreaterThan(values[0]),
      "NUMBER_BETWEEN": (rule, values) => rule.whenNumberBetween(values[0], values[1]),
    }
  }
  /**
   * @param { conditionalFormatRuleConfig } config 
   * @returns { [SpreadsheetApp.ConditionalFormatRule] }
   */
  static prepareConditionalFormatRule({ ranges, gradientCondition, booleanCondition }) {

    let rule = SpreadsheetApp.newConditionalFormatRule();

    if (!ranges) throw new Error("ranges is undefined");
    if (!gradientCondition && !booleanCondition) throw new Error("conditions are undefined");

    rule = rule.setRanges(ranges);

    if (booleanCondition) {
      const criteria = booleanCondition.criteria
      if (!(criteria.type in this.booleanConditionHandlers)) throw new Error(`boolean condition handler for "${criteria.type}" is not defined`)

      rule = this.booleanConditionHandlers[criteria.type](rule, criteria.values)

      if (booleanCondition.background) {
        rule = rule.setBackground(booleanCondition.background.color)
      }
      if (booleanCondition.font) {
        rule = rule.setFontColor(booleanCondition.font.color)
      }

    }

    if (gradientCondition) {
      if (gradientCondition.min) {
        const params = gradientCondition.min
        if (params.color && !params.value) {
          rule = rule.setGradientMinpoint(params.color);
        }
        if (params.color && params.type && params.value) {
          rule = rule.setGradientMinpointWithValue(params.color, SpreadsheetApp.InterpolationType[params.type], params.value);
        }
      }
      if (gradientCondition.mid) {
        const params = gradientCondition.mid
        if (params.color && params.type && params.value) {
          rule = rule.setGradientMidpointWithValue(params.color, SpreadsheetApp.InterpolationType[params.type], params.value);
        }
      }
      if (gradientCondition.max) {
        const params = gradientCondition.max
        if (params.color && !params.value) {
          rule = rule.setGradientMaxpoint(params.color);
        }
        if (params.color && params.type && params.value) {
          rule = rule.setGradientMaxpointWithValue(params.color, SpreadsheetApp.InterpolationType[params.type], params.value);
        }
      }
    }
    rule = rule.build()
    return rule
  };
}