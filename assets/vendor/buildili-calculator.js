(function (factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory;
  } else {
    var calculator = factory(window.BuildiliCalculatorConfig || {});
    window.BuildiliCalculator = calculator;
    document.addEventListener("DOMContentLoaded", function () {
      document.querySelectorAll("[data-buildili-calculator]").forEach(calculator.init);
    });
  }
})(function (config) {
  "use strict";

  var services = config.services || {};
  var BALCONY_DEPTH = 1.2;
  var reinforcementRegions = {
    north: { key: "north", label: "الشمال", barCount: 8, rebarDiameter: 14, platformAdjustment: 0.10 },
    middle: { key: "middle", label: "الوسط", barCount: 8, rebarDiameter: 12, platformAdjustment: 0.08 },
    south: { key: "south", label: "الجنوب", barCount: 6, rebarDiameter: 12, platformAdjustment: 0.06 }
  };
  var wilayaRegions = {
    "01": "south",
    "02": "north",
    "03": "middle",
    "04": "middle",
    "05": "middle",
    "06": "north",
    "07": "middle",
    "08": "south",
    "09": "north",
    "10": "north",
    "11": "south",
    "12": "middle",
    "13": "north",
    "14": "middle",
    "15": "north",
    "16": "north",
    "17": "middle",
    "18": "north",
    "19": "north",
    "20": "middle",
    "21": "north",
    "22": "north",
    "23": "north",
    "24": "north",
    "25": "north",
    "26": "north",
    "27": "north",
    "28": "middle",
    "29": "middle",
    "30": "south",
    "31": "north",
    "32": "middle",
    "33": "south",
    "34": "north",
    "35": "north",
    "36": "north",
    "37": "south",
    "38": "middle",
    "39": "south",
    "40": "middle",
    "41": "north",
    "42": "north",
    "43": "north",
    "44": "north",
    "45": "middle",
    "46": "north",
    "47": "south",
    "48": "north",
    "49": "south",
    "50": "south",
    "51": "middle",
    "52": "south",
    "53": "south",
    "54": "south",
    "55": "south",
    "56": "south",
    "57": "middle",
    "58": "south"
  };

  function formatDzd(value) {
    var rounded = Math.max(0, Math.round(Number(value) || 0));
    var locale = config.locale || "fr-DZ";
    var currency = config.currency || "دج";
    return "\u200e" + new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(rounded).replace(/\u202f/g, " ") + " " + currency;
  }

  function formatQuantity(value) {
    var rounded = Math.round((Number(value) || 0) * 100) / 100;
    var locale = config.locale || "fr-DZ";
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(rounded).replace(/\u202f/g, " ");
  }

  function number(form, name) {
    var field = form.elements[name];
    return field ? Math.max(0, parseFloat(field.value) || 0) : 0;
  }

  function value(form, name) {
    var field = form.elements[name];
    return field ? field.value : "";
  }

  function checked(form, name) {
    var field = form.elements[name];
    return !!(field && field.checked);
  }

  function wholeNumber(form, name, fallback) {
    var parsed = Math.round(number(form, name));
    return parsed > 0 ? parsed : fallback;
  }

  function wholeNumberZero(form, name, fallback) {
    var field = form.elements[name];
    if (!field || field.value === "") return fallback;
    return Math.max(0, Math.round(parseFloat(field.value) || 0));
  }

  function selectedLabel(form, name) {
    var field = form.elements[name];
    if (!field || !field.options || field.selectedIndex < 0) return "";
    return field.options[field.selectedIndex].textContent || field.value;
  }

  function wilayaCode(value) {
    var match = String(value || "").match(/\d{1,2}/);
    return match ? ("0" + match[0]).slice(-2) : "";
  }

  function reinforcementStandard(wilaya) {
    var regionKey = wilayaRegions[wilayaCode(wilaya)] || "middle";
    return reinforcementRegions[regionKey] || reinforcementRegions.middle;
  }

  function reinforcementText(standard, bars, diameter) {
    var effectiveBars = bars || standard.barCount;
    var effectiveDiameter = diameter || standard.rebarDiameter;
    return standard.label + " - " + effectiveBars + " بار / " + effectiveDiameter + " مم فما فوق";
  }

  function reinforcementTooltipText(standard) {
    return "معيار التسليح: " + reinforcementText(standard);
  }

  function enforceReinforcement(rawBars, rawDiameter, standard) {
    return {
      barCount: Math.max(standard.barCount, Number(rawBars) || standard.barCount),
      rebarDiameter: Math.max(standard.rebarDiameter, Number(rawDiameter) || standard.rebarDiameter)
    };
  }

  function setSelectMinimum(field, minimum) {
    if (!field || !field.options) return;
    Array.prototype.slice.call(field.options).forEach(function (option) {
      var optionValue = Number(option.value) || 0;
      option.disabled = optionValue > 0 && optionValue < minimum;
    });
    if ((Number(field.value) || 0) < minimum) {
      field.value = String(minimum);
    }
  }

  function updateReinforcementUi(root) {
    root.querySelectorAll(".buildili-calculator-form").forEach(function (form) {
      var mode = form.getAttribute("data-buildili-mode-panel") || "advanced";
      var prefix = mode === "simple" ? "simple" : "project";
      var wilayaField = form.elements[prefix + "_wilaya"];
      var standard = reinforcementStandard(wilayaField ? wilayaField.value : "16");

      form.querySelectorAll("[data-buildili-wilaya-standard]").forEach(function (tooltip) {
        var text = reinforcementTooltipText(standard);
        var info = tooltip.closest(".buildili-calc-info");
        tooltip.textContent = text;
        if (info) info.setAttribute("aria-label", text);
      });

      if (mode !== "advanced") return;

      setSelectMinimum(form.elements.project_bar_count, standard.barCount);
      setSelectMinimum(form.elements.project_rebar_diameter, standard.rebarDiameter);
    });
  }

  function projectContext(form, mode) {
    var prefix = mode === "simple" ? "simple" : "project";
    var floorsAbove = wholeNumberZero(form, prefix + "_floors", 0);
    var facade = mode === "simple" ? 0 : number(form, "project_facade");
    var wilaya = value(form, prefix + "_wilaya") || "16";
    var standard = reinforcementStandard(wilaya);
    var selectedBarCount = mode === "simple" ? standard.barCount : (value(form, "project_bar_count") || standard.barCount);
    var selectedRebarDiameter = mode === "simple" ? standard.rebarDiameter : (value(form, "project_rebar_diameter") || standard.rebarDiameter);
    var reinforcement = enforceReinforcement(selectedBarCount, selectedRebarDiameter, standard);
    return {
      mode: mode,
      wilaya: wilayaCode(wilaya) || "16",
      wilayaLabel: selectedLabel(form, prefix + "_wilaya"),
      floorsAbove: floorsAbove,
      floors: floorsAbove + 1,
      area: mode === "simple" ? number(form, "simple_area") : number(form, "project_area"),
      selectedBarCount: Number(selectedBarCount) || standard.barCount,
      selectedRebarDiameter: Number(selectedRebarDiameter) || standard.rebarDiameter,
      barCount: String(reinforcement.barCount),
      rebarDiameter: String(reinforcement.rebarDiameter),
      reinforcementStandard: standard,
      reinforcementRaised: reinforcement.barCount > (Number(selectedBarCount) || 0) || reinforcement.rebarDiameter > (Number(selectedRebarDiameter) || 0),
      finish: mode === "simple" ? "medium" : "",
      exactLocation: mode === "simple" ? "" : value(form, "project_location"),
      facade: facade,
      balconyDepth: BALCONY_DEPTH,
      balconyArea: mode === "simple" ? 0 : facade * BALCONY_DEPTH,
      setback: mode === "simple" ? 0 : number(form, "project_setback")
    };
  }

  function platformAdjustment(context) {
    var standard = context && context.reinforcementStandard ? context.reinforcementStandard : reinforcementStandard(context && context.wilaya);
    var adjustment = standard.platformAdjustment !== undefined ? Number(standard.platformAdjustment) || 0 : 0.10;
    var floorLoad = Math.max(0, context.floorsAbove || 0) * 0.01;

    if (String(context.barCount) === "12") {
      adjustment += 0.02;
    }

    return adjustment + floorLoad;
  }

  function adjustedRate(rate, adjustment) {
    return Number(rate || 0) * (1 + Math.max(0, adjustment || 0));
  }

  function contextNote(context) {
    var parts = [];
    if (context.wilayaLabel) parts.push(context.wilayaLabel);
    parts.push(context.floorsAbove > 0 ? "R+" + context.floorsAbove : "R");
    if (context.mode === "advanced" && context.facade) parts.push("واجهة " + formatQuantity(context.facade) + " م");
    if (context.reinforcementStandard) parts.push(reinforcementText(context.reinforcementStandard, context.barCount, context.rebarDiameter));
    if (context.reinforcementRaised) parts.push("تم تطبيق الحد الأدنى حسب الولاية");
    return parts.length ? "حسب " + parts.join("، ") : "حسب معطيات المشروع";
  }

  function balconyStripArea(context) {
    if (!context || context.mode !== "advanced" || !context.facade) return 0;
    return Number(context.facade || 0) * BALCONY_DEPTH;
  }

  function dalaSurface(form, key, context) {
    var explicitArea = number(form, key + "_area");
    var baseArea = explicitArea || Number(context.area || 0);
    var balconyArea = explicitArea ? 0 : balconyStripArea(context);
    return {
      baseArea: baseArea,
      balconyArea: balconyArea,
      upperArea: baseArea + balconyArea
    };
  }

  function dalaAreaText(surface, includeBalcony) {
    if (includeBalcony && surface.balconyArea) {
      return formatQuantity(surface.baseArea) + " م² + " + formatQuantity(surface.balconyArea) + " م² شرفة";
    }
    return formatQuantity(surface.baseArea) + " م²";
  }

  function updateAutoHints(root) {
    var form = root.querySelector('[data-buildili-mode-panel="advanced"]');
    if (!form) return;

    var context = projectContext(form, "advanced");
    var area = Number(context.area || 0);
    var floors = Math.max(1, context.floors || 1);
    var builtBox = services.built_box || {};
    var wallFactor = builtBoxPricing(builtBox, "wallFactor", 2) || 2;
    var wallArea = area * floors * wallFactor;
    var columnCount = estimatedColumnCount(area, services.built_columns || {});
    var balconyArea = balconyStripArea(context);
    var dalaHint = area ? "تلقائيا: " + formatQuantity(area) + " م²" : "تلقائيا من مساحة المشروع.";
    if (area && balconyArea) {
      dalaHint = "تلقائيا: " + formatQuantity(area) + " م² + " + formatQuantity(balconyArea) + " م² شرفة";
    }
    var hints = {
      "platform:area": area ? "تلقائيا: " + formatQuantity(area) + " م²" : "تلقائيا من مساحة المشروع.",
      "dala:area": dalaHint,
      "built_columns:count": area ? "تلقائيا: " + formatQuantity(columnCount) + " بوطو" : "تلقائيا من المساحة.",
      "built_masonry:area": area ? "تلقائيا: " + formatQuantity(wallArea) + " م²" : "تلقائيا من المساحة والطوابق.",
      "built_plaster:area": area ? "تلقائيا: " + formatQuantity(wallArea) + " م²" : "تلقائيا من المساحة والطوابق."
    };
    var units = {
      "platform:area": " م²",
      "dala:area": " م²",
      "built_columns:count": " بوطو",
      "built_masonry:area": " م²",
      "built_plaster:area": " م²"
    };

    root.querySelectorAll("[data-buildili-auto-value]").forEach(function (hint) {
      var key = hint.getAttribute("data-buildili-auto-value") || "";
      var parts = key.split(":");
      var input = parts.length === 2 ? form.elements[parts[0] + "_" + parts[1]] : null;

      if (input && input.value !== "") {
        hint.textContent = "قيمة يدوية: " + formatQuantity(input.value) + (units[key] || "");
        return;
      }

      hint.textContent = hints[key] || hint.getAttribute("data-buildili-auto-fallback") || "";
    });
  }

  function finishLabel(finish) {
    return finish === "high" ? "تشطيب عالي" : "تشطيب متوسط";
  }

  function price(service, key, fallback) {
    return service && service.pricing && service.pricing[key] !== undefined ? service.pricing[key] : fallback;
  }

  function nestedPrice(service, group, key, fallback) {
    return service && service.pricing && service.pricing[group] && service.pricing[group][key] !== undefined ? service.pricing[group][key] : fallback;
  }

  function fieldOptionLabel(service, fieldName, optionValue) {
    var fields = service.fields || [];
    for (var i = 0; i < fields.length; i += 1) {
      if (fields[i].name === fieldName && fields[i].options && fields[i].options[optionValue]) {
        return fields[i].options[optionValue];
      }
    }
    return optionValue;
  }

  function serviceFieldValue(form, key, fieldName, fallback) {
    var field = form.elements[key + "_" + fieldName];
    return field && field.value !== "" ? field.value : fallback;
  }

  function serviceArea(form, key, context) {
    return number(form, key + "_area") || Number(context.area || 0);
  }

  function pushLine(lines, label, amount, note) {
    if (amount > 0) {
      lines.push({ label: label, amount: amount, note: note || "" });
    }
  }

  function calculateStructure(lines, form, key, service, context) {
    var area = serviceArea(form, key, context);
    var structureType = value(form, key + "_type") || "dala";
    var structureMode = value(form, key + "_mode") || "full";
    var smallLimit = price(service, "smallLimit", 120);
    var isLarge = area >= smallLimit;
    var adjustment = structureType === "platform" ? platformAdjustment(context) : 0;
    var rate;
    var extra = 0;
    var label = fieldOptionLabel(service, "type", structureType);
    var note;

    if (!isLarge) {
      rate = nestedPrice(service, "small", structureType, 0);
      rate = adjustedRate(rate, adjustment);
      note = area + " م² × " + formatDzd(rate) + " للمتر، لأن المساحة أقل من " + smallLimit + " م²";
      if (structureMode === "labor") {
        note += "، وسعر يد عاملة فقط غير محدد لهذه الفئة";
      }
    } else if (structureMode === "labor") {
      rate = nestedPrice(service, "labor", structureType, 0);
      extra = structureType === "platform" ? price(service, "platformExtra", 0) : 0;
      rate = adjustedRate(rate, adjustment);
      extra = adjustedRate(extra, adjustment);
      note = area + " م² × " + formatDzd(rate) + " يد عاملة";
    } else {
      rate = nestedPrice(service, "large", structureType, 0);
      extra = structureType === "platform" ? price(service, "platformExtra", 0) : 0;
      rate = adjustedRate(rate, adjustment);
      extra = adjustedRate(extra, adjustment);
      note = area + " م² × " + formatDzd(rate) + " للمتر، لأن المساحة " + smallLimit + " م² أو أكثر";
    }

    if (adjustment) {
      note += "، " + contextNote(context);
    }
    if (extra) {
      note += " + " + formatDzd(extra) + " تاع السيني سمو";
    }
    pushLine(lines, label || service.label, area * rate + extra, note);
  }

  function columnRate(service, context, fallbackColumnKey) {
    var bars = Math.max(4, Number(context && context.barCount ? context.barCount : 0) || (fallbackColumnKey === "col8" ? 8 : 6));
    var diameter = Math.max(12, Number(context && context.rebarDiameter ? context.rebarDiameter : 12) || 12);
    var baseKey = bars <= 6 ? "col6" : "col8";
    var baseBars = bars <= 6 ? 6 : 8;
    var baseColumn = price(service, baseKey, {}) || {};
    var sixBarColumn = price(service, "col6", {}) || {};
    var baseRate = Number(baseColumn.fullPer3m || 0) / 3;
    var sixBarRate = (Number(sixBarColumn.fullPer3m || 0) / 3) || baseRate;
    var configuredRate = baseRate * (bars / baseBars) * (diameter / 12);
    var standardRate = sixBarRate * (bars / 6) * (diameter / 12);
    var rate = Math.max(configuredRate, standardRate);
    return adjustedRate(rate, context ? platformAdjustment(context) : 0);
  }

  function estimatedColumnCount(area, service) {
    var builtBox = services.built_box || {};
    var divisor = builtBoxPricing(service, "columnAreaDivisor", 0) || builtBoxPricing(builtBox, "columnAreaDivisor", 5) || 5;
    return Math.max(4, Math.ceil((Number(area) || 0) / divisor));
  }

  function calculateColumns(lines, form, key, service, context) {
    var count = number(form, key + "_count") || estimatedColumnCount(context.area, service);
    var height = number(form, key + "_height") || builtBoxPricing(services.built_box || {}, "columnHeight", 3) || 3;
    var columnKey = value(form, key + "_type") || "col6";
    var column = price(service, columnKey, {}) || {};
    var laborOnly = value(form, key + "_mode") === "labor";
    var rate = laborOnly ? Number(column.laborPerMeter || 0) : columnRate(service, context, columnKey);
    var label = (service.label || "البوطوات") + " - " + (column.label || fieldOptionLabel(service, "type", columnKey));
    var levels = Math.max(1, context.floors || 1);
    var note = count + " × " + height + " م × " + levels + " مستوى × " + formatDzd(rate) + (laborOnly ? " يد عاملة للمتر" : " للمتر");
    if (!laborOnly && context) {
      note += "، " + contextNote(context);
    }
    pushLine(lines, label, count * height * levels * rate, note);
  }

  function calculateRoof(lines, form, key, service) {
    var area = number(form, key + "_area");
    var extraFloors = number(form, key + "_extra_floors");
    var rate = price(service, "rate", 0);
    var extraRate = price(service, "extraFloor", 0);
    var cost = area * rate + extraFloors * extraRate;
    var note = area + " م² × " + formatDzd(rate);
    if (extraFloors) {
      note += " + " + extraFloors + " طابق فوق R+2 × " + formatDzd(extraRate);
    }
    pushLine(lines, service.label, cost, note);
  }

  function calculateFooting(lines, form, key, service) {
    var count = number(form, key + "_count");
    var rate = price(service, "rate", 0);
    pushLine(lines, service.label, count * rate, count + " × " + formatDzd(rate));
  }

  function calculateMasonry(lines, form, key, service) {
    var area = number(form, key + "_area");
    var thickness = value(form, key + "_thickness") || "15";
    var rate = price(service, thickness, 0);
    pushLine(lines, service.label + " " + fieldOptionLabel(service, "thickness", thickness), area * rate, area + " م² × " + formatDzd(rate));
  }

  function calculatePlaster(lines, form, key, service) {
    var area = number(form, key + "_area");
    var sides = number(form, key + "_sides") || 1;
    var rate = price(service, "rate", 0);
    pushLine(lines, service.label, area * sides * rate, area + " م² × " + sides + " وجه × " + formatDzd(rate));
  }

  function calculatePaint(lines, form, key, service) {
    var area = number(form, key + "_area");
    var paintType = value(form, key + "_type") || "satini";
    var rate = paintType === "custom" ? number(form, key + "_custom_price") : price(service, paintType, 0);
    pushLine(lines, service.label, area * rate, area + " م² × " + formatDzd(rate));
  }

  function calculateTiles(lines, form, key, service) {
    var area = number(form, key + "_area");
    var tilesType = value(form, key + "_type") || "install";
    var customPrice = number(form, key + "_price");
    var rate = price(service, "install", 0);
    var label = service.label || "الفايونس / دال دوصول";

    if (tilesType === "local") {
      rate = price(service, "localInstall", 0) + (customPrice || price(service, "localDefault", 750));
    } else if (tilesType === "premium") {
      rate = price(service, "premiumInstall", 0) + (customPrice || price(service, "premiumDefault", 1250));
    } else if (tilesType === "imported") {
      rate = price(service, "imported", 0);
    } else if (tilesType === "custom") {
      rate = customPrice;
    }

    label += " - " + fieldOptionLabel(service, "type", tilesType);
    pushLine(lines, label, area * rate, area + " م² × " + formatDzd(rate));
  }

  function calculateRateByType(lines, form, key, service) {
    var area = number(form, key + "_area");
    var type = value(form, key + "_type");
    var rate = price(service, type, 0);
    var label = type ? fieldOptionLabel(service, "type", type) : service.label;
    pushLine(lines, label || service.label, area * rate, area + " م² × " + formatDzd(rate));
  }

  function flattenPrices(pricing, prefix, output) {
    Object.keys(pricing || {}).forEach(function (priceKey) {
      var value = pricing[priceKey];
      var path = prefix ? prefix + "_" + priceKey : priceKey;
      if (value && typeof value === "object") {
        flattenPrices(value, path, output);
      } else {
        output["price_" + path] = Number(value) || 0;
      }
    });
    return output;
  }

  function serviceVariables(form, key, service) {
    var vars = flattenPrices(service.pricing || {}, "", {});
    (service.fields || []).forEach(function (field) {
      var fieldName = key + "_" + field.name;
      vars[field.name] = field.type === "select" ? value(form, fieldName) : number(form, fieldName);
    });
    return vars;
  }

  function safeEvaluate(expression, vars) {
    var tokens = String(expression || "").match(/[A-Za-z_][A-Za-z0-9_]*|\d+(?:\.\d+)?|[-()+*/]/g) || [];
    var index = 0;

    function parseExpression() {
      var result = parseTerm();
      while (tokens[index] === "+" || tokens[index] === "-") {
        var op = tokens[index++];
        var right = parseTerm();
        result = op === "+" ? result + right : result - right;
      }
      return result;
    }

    function parseTerm() {
      var result = parseFactor();
      while (tokens[index] === "*" || tokens[index] === "/") {
        var op = tokens[index++];
        var right = parseFactor();
        result = op === "*" ? result * right : result / (right || 1);
      }
      return result;
    }

    function parseFactor() {
      var token = tokens[index++];
      if (token === "(") {
        var inner = parseExpression();
        if (tokens[index] === ")") index += 1;
        return inner;
      }
      if (token === "-") return -parseFactor();
      if (/^\d/.test(token)) return Number(token) || 0;
      return Number(vars[token]) || 0;
    }

    return parseExpression();
  }

  function renderTemplate(template, vars, service, total) {
    return String(template || "{service}").replace(/\\{([^}]+)\\}/g, function (_, key) {
      if (key === "service") return service.label || "";
      if (key === "total") return formatDzd(total);
      if (vars[key] !== undefined) return vars[key];
      return "";
    });
  }

  function calculateCustomExpression(lines, form, key, service) {
    var vars = serviceVariables(form, key, service);
    var amount = safeEvaluate(service.expression, vars);
    var label = renderTemplate(service.line_label || "{service}", vars, service, amount);
    var note = renderTemplate(service.note || "", vars, service, amount);
    pushLine(lines, label, amount, note);
  }

  function activeMode(root) {
    return root.getAttribute("data-buildili-active-mode") || "simple";
  }

  function activeForm(root) {
    return root.querySelector('[data-buildili-mode-panel="' + activeMode(root) + '"]');
  }

  function structureRateGroup(service, area) {
    return area >= price(service, "smallLimit", 120) ? "large" : "small";
  }

  function builtBoxPricing(service, key, fallback) {
    return service && service.pricing && service.pricing[key] !== undefined ? Number(service.pricing[key]) || 0 : fallback;
  }

  function builtBoxFinishRate(service, finish) {
    return service && service.pricing && service.pricing.finish && service.pricing.finish[finish] !== undefined
      ? Number(service.pricing.finish[finish]) || 0
      : 0;
  }

  function calculatePlatform(lines, form, key, service, context) {
    var structure = services.structure || {};
    var area = serviceArea(form, key, context);
    var rateGroup = structureRateGroup(structure, area);
    var adjustment = platformAdjustment(context);
    var rate = adjustedRate(nestedPrice(structure, rateGroup, "platform", 0), adjustment);
    var extra = adjustedRate(price(structure, "platformExtra", 0), adjustment);

    if (!area) return;
    pushLine(
      lines,
      service.label || "البلاتفورم",
      area * rate + extra,
      area + " م² × " + formatDzd(rate) + " للمتر، " + contextNote(context) + (extra ? " + " + formatDzd(extra) + " تاع السيني سمو" : "")
    );
  }

  function calculateDala(lines, form, key, service, context) {
    var structure = services.structure || {};
    var surface = dalaSurface(form, key, context);
    var area = surface.baseArea;
    var upperArea = surface.upperArea;
    var rateGroup = structureRateGroup(structure, Math.max(area, upperArea));
    var adjustment = platformAdjustment(context);
    var rate = nestedPrice(structure, rateGroup, "dala", 0);
    var regularSlabs = Math.max(0, (context.floors || 1) - 1);
    var lastFloorRate = adjustedRate(rate, Math.max(0, adjustment - 0.08));

    if (!area) return;
    if (regularSlabs) {
      pushLine(
        lines,
        (service.label || "الدالة") + " - الأدوار المتوسطة",
        regularSlabs * upperArea * rate,
        regularSlabs + " × " + dalaAreaText(surface, true) + " × " + formatDzd(rate) + " للمتر، " + contextNote(context)
      );
    }

    pushLine(
      lines,
      (service.label || "الدالة") + " - الطابق الأخير",
      upperArea * lastFloorRate,
      dalaAreaText(surface, true) + " × " + formatDzd(lastFloorRate) + " للمتر، " + contextNote(context)
    );
  }

  function calculateAutoColumns(lines, form, key, service, context) {
    var columns = services.columns || {};
    var area = serviceArea(form, key, context);
    var count = number(form, key + "_count") || estimatedColumnCount(area, service);
    var height = number(form, key + "_height") || builtBoxPricing(services.built_box || {}, "columnHeight", 3) || 3;
    var rate = columnRate(columns, context, context.barCount && Number(context.barCount) > 6 ? "col8" : "col6");
    var levels = Math.max(1, context.floors || 1);

    if (!area) return;
    pushLine(
      lines,
      service.label || "البوطوات",
      count * height * levels * rate,
      count + " بوطو تقديريا × " + height + " م × " + levels + " مستوى × " + formatDzd(rate) + "، " + contextNote(context)
    );
  }

  function autoWallArea(form, key, context, service) {
    var explicitArea = number(form, key + "_area");
    var builtBox = services.built_box || {};
    var wallFactor = builtBoxPricing(service, "wallFactor", 0) || builtBoxPricing(builtBox, "wallFactor", 2) || 2;
    return explicitArea || (Number(context.area || 0) * Math.max(1, context.floors || 1) * wallFactor);
  }

  function calculateAutoMasonry(lines, form, key, service, context) {
    var builtBox = services.built_box || {};
    var area = autoWallArea(form, key, context, service);
    var rate = builtBoxPricing(service, "masonryRate", 0) || builtBoxPricing(builtBox, "masonryRate", 1100);

    pushLine(lines, service.label || "الجدران", area * rate, area + " م² تقديريا × " + formatDzd(rate) + " للمتر");
  }

  function calculateAutoPlaster(lines, form, key, service, context) {
    var builtBox = services.built_box || {};
    var area = autoWallArea(form, key, context, service);
    var faces = builtBoxPricing(service, "plasterFaces", 0) || builtBoxPricing(builtBox, "plasterFaces", 2) || 2;
    var rate = builtBoxPricing(service, "plasterRate", 0) || builtBoxPricing(builtBox, "plasterRate", 750);

    pushLine(lines, service.label || "تلبيس الجدران", area * faces * rate, area + " م² × " + faces + " وجه × " + formatDzd(rate));
  }

  function calculateAutoFinish(lines, form, key, service, context) {
    var builtBox = services.built_box || {};
    var finish = serviceFieldValue(form, key, "finish", "medium");
    var rate = builtBoxFinishRate(service, finish) || builtBoxFinishRate(builtBox, finish) || builtBoxFinishRate(builtBox, "medium");
    var area = Number(context.area || 0) * Math.max(1, context.floors || 1);

    pushLine(lines, finishLabel(finish), area * rate, area + " م² × " + formatDzd(rate) + " للمتر");
  }

  function calculateBuiltBoxLines(lines, area, finish, context, service, options) {
    var structure = services.structure || {};
    var columns = services.columns || {};
    var floors = Math.max(1, context.floors || 1);
    var adjustment = platformAdjustment(context);
    var balconyArea = balconyStripArea(context);
    var upperSlabArea = area + balconyArea;
    var slabSurface = { baseArea: area, balconyArea: balconyArea, upperArea: upperSlabArea };
    var platformRateGroup = structureRateGroup(structure, area);
    var dalaRateGroup = structureRateGroup(structure, Math.max(area, upperSlabArea));
    var platformRate = adjustedRate(nestedPrice(structure, platformRateGroup, "platform", 0), adjustment);
    var platformExtra = adjustedRate(price(structure, "platformExtra", 0), adjustment);
    var dalaRate = nestedPrice(structure, dalaRateGroup, "dala", 0);
    var regularSlabs = Math.max(0, floors - 1);
    var lastFloorRate = adjustedRate(dalaRate, Math.max(0, adjustment - 0.08));
    var columnDivisor = builtBoxPricing(service, "columnAreaDivisor", 5) || 5;
    var columnHeight = builtBoxPricing(service, "columnHeight", 3) || 3;
    var columnCount = Math.max(4, Math.ceil(area / columnDivisor));
    var columnUnitRate = columnRate(columns, context, context.barCount && Number(context.barCount) > 6 ? "col8" : "col6");
    var wallFactor = builtBoxPricing(service, "wallFactor", 2) || 2;
    var plasterFaces = builtBoxPricing(service, "plasterFaces", 2) || 2;
    var wallArea = area * floors * wallFactor;
    var masonryRate = builtBoxPricing(service, "masonryRate", 1100);
    var plasterRate = builtBoxPricing(service, "plasterRate", 750);
    var finishRate = builtBoxFinishRate(service, finish) || builtBoxFinishRate(service, "medium");
    var includeWallFinishLines = !options || options.includeWallFinishLines !== false;

    if (!area) return;

    pushLine(
      lines,
      "البلاتفورم",
      area * platformRate + platformExtra,
      area + " م² × " + formatDzd(platformRate) + " للمتر، " + contextNote(context) + (platformExtra ? " + " + formatDzd(platformExtra) + " تاع السيني سمو" : "")
    );

    pushLine(
      lines,
      "البوطوات",
      columnCount * columnHeight * floors * columnUnitRate,
      columnCount + " بوطو تقديريا × " + columnHeight + " م × " + floors + " مستوى × " + formatDzd(columnUnitRate) + "، " + contextNote(context)
    );

    if (regularSlabs) {
      pushLine(
        lines,
        "الدالة - الأدوار المتوسطة",
        regularSlabs * upperSlabArea * dalaRate,
        regularSlabs + " × " + dalaAreaText(slabSurface, true) + " × " + formatDzd(dalaRate) + " للمتر، " + contextNote(context)
      );
    }

    pushLine(
      lines,
      "الدالة - الطابق الأخير",
      upperSlabArea * lastFloorRate,
      dalaAreaText(slabSurface, true) + " × " + formatDzd(lastFloorRate) + " للمتر، " + contextNote(context)
    );

    if (includeWallFinishLines) {
      pushLine(
        lines,
        "الجدران",
        wallArea * masonryRate,
        wallArea + " م² تقديريا × " + formatDzd(masonryRate) + " للمتر"
      );

      pushLine(
        lines,
        "تلبيس الجدران",
        wallArea * plasterFaces * plasterRate,
        wallArea + " م² × " + plasterFaces + " وجه × " + formatDzd(plasterRate)
      );

      pushLine(
        lines,
        finishLabel(finish),
        area * floors * finishRate,
        area * floors + " م² × " + formatDzd(finishRate) + " للمتر"
      );
    }
  }

  function calculateBuiltBox(lines, form, key, service, context) {
    var area = number(form, key + "_area");
    var finish = serviceFieldValue(form, key, "finish", "medium");
    calculateBuiltBoxLines(lines, area, finish, context, service);
  }

  function calculateSimple(root) {
    var form = root.querySelector('[data-buildili-mode-panel="simple"]');
    var context = projectContext(form, "simple");
    var builtBox = services.built_box || {};
    var lines = [];
    var area = number(form, "simple_area");

    calculateBuiltBoxLines(lines, area, "medium", context, builtBox, { includeWallFinishLines: false });

    return lines;
  }

  function calculateAdvanced(root) {
    var form = root.querySelector('[data-buildili-mode-panel="advanced"]');
    var context = projectContext(form, "advanced");
    var lines = [];

    Object.keys(services).forEach(function (key) {
      var service = services[key] || {};
      if (!checked(form, key + "_enabled")) return;

      if (service.formula === "built_box") {
        calculateBuiltBox(lines, form, key, service, context);
      } else if (service.formula === "platform") {
        calculatePlatform(lines, form, key, service, context);
      } else if (service.formula === "dala") {
        calculateDala(lines, form, key, service, context);
      } else if (service.formula === "columns_auto") {
        calculateAutoColumns(lines, form, key, service, context);
      } else if (service.formula === "masonry_auto") {
        calculateAutoMasonry(lines, form, key, service, context);
      } else if (service.formula === "plaster_auto") {
        calculateAutoPlaster(lines, form, key, service, context);
      } else if (service.formula === "finish_auto") {
        calculateAutoFinish(lines, form, key, service, context);
      } else if (service.formula === "structure") {
        calculateStructure(lines, form, key, service, context);
      } else if (service.formula === "columns") {
        calculateColumns(lines, form, key, service, context);
      } else if (service.formula === "roof") {
        calculateRoof(lines, form, key, service);
      } else if (service.formula === "footing") {
        calculateFooting(lines, form, key, service);
      } else if (service.formula === "masonry") {
        calculateMasonry(lines, form, key, service);
      } else if (service.formula === "plaster") {
        calculatePlaster(lines, form, key, service);
      } else if (service.formula === "paint") {
        calculatePaint(lines, form, key, service);
      } else if (service.formula === "tiles") {
        calculateTiles(lines, form, key, service);
      } else if (service.formula === "ba13" || service.formula === "coating") {
        calculateRateByType(lines, form, key, service);
      } else if (service.formula === "custom_expression") {
        calculateCustomExpression(lines, form, key, service);
      }
    });

    return lines;
  }

  function calculate(root) {
    return activeMode(root) === "advanced" ? calculateAdvanced(root) : calculateSimple(root);
  }

  function render(root) {
    updateReinforcementUi(root);
    updateAutoHints(root);

    var lines = calculate(root);
    var total = lines.reduce(function (sum, line) { return sum + line.amount; }, 0);
    var totalEl = root.querySelector("[data-buildili-total]");
    var empty = root.querySelector("[data-buildili-empty]");
    var copyButton = root.querySelector("[data-buildili-copy]");
    var list = root.querySelector("[data-buildili-lines]");

    totalEl.textContent = formatDzd(total);
    empty.hidden = lines.length > 0;
    copyButton.disabled = lines.length === 0;
    list.innerHTML = "";

    lines.forEach(function (line) {
      var item = document.createElement("li");
      var text = document.createElement("span");
      var label = document.createElement("strong");
      var amount = document.createElement("b");

      label.textContent = line.label;
      amount.textContent = formatDzd(line.amount);
      text.appendChild(label);
      if (line.note) {
        var note = document.createElement("small");
        note.textContent = line.note;
        text.appendChild(note);
      }
      item.appendChild(text);
      item.appendChild(amount);
      list.appendChild(item);
    });
  }

  function copySummary(root) {
    var lines = calculate(root);
    if (!lines.length) return;

    var total = lines.reduce(function (sum, line) { return sum + line.amount; }, 0);
    var text = ["تقدير حاسبة Buildili", "", (config.summary_label || "المجموع التقديري") + ": " + formatDzd(total), ""];

    lines.forEach(function (line) {
      text.push("- " + line.label + ": " + formatDzd(line.amount));
      if (line.note) text.push("  " + line.note);
    });

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text.join("\n"));
    }
  }

  function init(root) {
    var forms = Array.prototype.slice.call(root.querySelectorAll(".buildili-calculator-form"));
    if (!forms.length) return;

    function setMode(mode) {
      root.setAttribute("data-buildili-active-mode", mode);
      root.querySelectorAll("[data-buildili-mode-button]").forEach(function (button) {
        var active = button.getAttribute("data-buildili-mode-button") === mode;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
      root.querySelectorAll("[data-buildili-mode-panel]").forEach(function (panel) {
        panel.hidden = panel.getAttribute("data-buildili-mode-panel") !== mode;
      });
      try {
        window.localStorage.setItem("buildiliCalculatorMode", mode);
      } catch (e) {}
      render(root);
    }

    forms.forEach(function (form) {
      form.addEventListener("submit", function (event) { event.preventDefault(); });
      form.addEventListener("input", function () { render(root); });
      form.addEventListener("change", function (event) {
        var card = event.target.closest("[data-calc-card]");
        if (event.target.name === "project_wilaya") {
          var standard = reinforcementStandard(event.target.value);
          if (form.elements.project_bar_count) form.elements.project_bar_count.value = String(standard.barCount);
          if (form.elements.project_rebar_diameter) form.elements.project_rebar_diameter.value = String(standard.rebarDiameter);
        }
        if (card && event.target.type === "checkbox") {
          card.classList.toggle("is-enabled", event.target.checked);
        }
        render(root);
      });
    });

    root.querySelectorAll("[data-buildili-mode-button]").forEach(function (button) {
      button.addEventListener("click", function () {
        setMode(button.getAttribute("data-buildili-mode-button") || "simple");
      });
    });

    root.querySelector("[data-buildili-copy]").addEventListener("click", function () {
      copySummary(root);
      this.textContent = config.copy_success || "تم نسخ التقدير";
      var button = this;
      window.setTimeout(function () { button.textContent = config.copy_label || "نسخ التقدير"; }, 1400);
    });

    root.querySelector("[data-buildili-reset]").addEventListener("click", function () {
      var form = activeForm(root);
      if (!form) return;
      form.reset();
      form.querySelectorAll("[data-calc-card]").forEach(function (card) {
        var input = card.querySelector(".buildili-calc-toggle input");
        card.classList.toggle("is-enabled", !!(input && input.checked));
      });
      render(root);
    });

    var savedMode = "simple";
    try {
      savedMode = window.localStorage.getItem("buildiliCalculatorMode") || "simple";
    } catch (e) {}
    setMode(savedMode === "advanced" ? "advanced" : "simple");
  }

  return {
    init: init,
    calculateForm: function (form, mode) {
      var root = { querySelector: function () { return form; } };
      return mode === "advanced" ? calculateAdvanced(root) : calculateSimple(root);
    }
  };
});
