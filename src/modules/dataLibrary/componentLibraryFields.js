// 信息库显式字段定义；类型来自模型，归属不可编辑，枚举统一用整数编码。
export default {
  "valve": {
    "title": "阀门信息库",
    "label": "阀门",
    "base": "/data-valve-infos",
    "searchPlaceholder": "阀门模型编号 / 阀门编码 / 类型 / 声源名称",
    "importKeyLabel": "阀门编号",
    "editableProps": [
      "valveType",
      "fastValveRiskLevel",
      "valveDownstreamOfPump",
      "pipeRatedPressurePa",
      "noiseReductionValve",
      "downstreamPressurePa",
      "valveClosingTimeS",
      "soundSpeed",
      "isChokedFlow",
      "zeroFlowPumpHeadPa",
      "staticPressureDropPa",
      "soundSilencerDb"
    ],
    "fields": [
      {
        "prop": "valveCode",
        "label": "编码",
        "maxLength": 128,
        "maxBytes": 128
      },
      {
        "prop": "componentType",
        "label": "模型元件类型",
        "readonly": true,
        "options": [
          {
            "value": 5,
            "label": "阀门（通用）"
          },
          {
            "value": 6,
            "label": "安全阀"
          },
          {
            "value": 7,
            "label": "ESD阀"
          },
          {
            "value": 8,
            "label": "止回阀"
          },
          {
            "value": 9,
            "label": "三通阀"
          },
          {
            "value": 10,
            "label": "闸阀"
          },
          {
            "value": 24,
            "label": "电动闸阀"
          }
        ]
      },
      {
        "prop": "valveType",
        "label": "阀门类型",
        "options": [
          { "value": 0, "label": "球阀" },
          { "value": 1, "label": "全通径钢球阀" },
          { "value": 2, "label": "缩径钢球阀" },
          { "value": 3, "label": "截止阀" },
          { "value": 4, "label": "蝶阀" },
          { "value": 5, "label": "闸阀" }
        ]
      },
      {
        "prop": "valveTypeName",
        "label": "阀门类型原文",
        "readonly": true,
        "maxLength": 255,
        "maxBytes": 255
      },
      {
        "prop": "pipeSegmentNo",
        "label": "管段编号",
        "readonly": true,
        "maxLength": 500,
        "maxBytes": 500
      },
      {
        "prop": "nominalDiameter",
        "label": "公称通径(mm)",
        "numeric": true,
        "integerDigits": 12,
        "fractionDigits": 6,
        "positive": true
      },
      {
        "prop": "valveLengthMm",
        "label": "阀门长度(mm)",
        "readonly": true,
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8
      },
      {
        "prop": "valveMassKg",
        "label": "阀门质量(kg)",
        "readonly": true,
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8
      },
      {
        "prop": "operationMode",
        "label": "操作方式",
        "options": [
          {
            "value": 0,
            "label": "手动"
          },
          {
            "value": 1,
            "label": "电动"
          },
          {
            "value": 2,
            "label": "气动"
          },
          {
            "value": 3,
            "label": "液动"
          },
          {
            "value": 4,
            "label": "其他"
          }
        ]
      },
      {
        "prop": "fastAction",
        "label": "快动",
        "options": [
          {
            "value": 0,
            "label": "否"
          },
          {
            "value": 1,
            "label": "是"
          }
        ]
      },
      {
        "prop": "fastValveRiskLevel",
        "label": "有快速启闭阀（P6）",
        "options": [
          { "value": 0, "label": "低：否" },
          { "value": 2, "label": "高：是" }
        ]
      },
      {
        "prop": "valveDownstreamOfPump",
        "label": "阀门是否处于泵下游",
        "options": [ { "value": 0, "label": "否" }, { "value": 1, "label": "是" } ]
      },
      {
        "prop": "pipeRatedPressurePa",
        "label": "管道额定压力(Pa)",
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8
      },
      {
        "prop": "noiseReductionValve",
        "label": "是否为安装降噪构件的阀门",
        "options": [ { "value": 0, "label": "否" }, { "value": 1, "label": "是" } ]
      },
      {
        "prop": "downstreamPressurePa",
        "label": "下游压力(Pa.a)",
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8
      },
      {
        "prop": "valveClosingTimeS",
        "label": "阀门关闭时间(s)",
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8
      },
      {
        "prop": "soundSpeed",
        "label": "流体中的声速(m/s)",
        "readonly": true,
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8
      },
      {
        "prop": "isChokedFlow",
        "label": "是否存在音速流动条件",
        "readonly": true,
        "options": [ { "value": 0, "label": "否" }, { "value": 1, "label": "是" } ]
      },
      {
        "prop": "upstreamPipeLengthM",
        "label": "上游管道长度(m)",
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8
      },
      {
        "prop": "zeroFlowPumpHeadPa",
        "label": "零流量泵压头(Pa)",
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8
      },
      {
        "prop": "staticPressureDropPa",
        "label": "静压压降(Pa)",
        "readonly": true,
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8
      },
      {
        "prop": "upstreamConnection",
        "label": "上游连接",
        "maxLength": 500,
        "maxBytes": 500
      },
      {
        "prop": "downstreamConnection",
        "label": "下游连接",
        "maxLength": 500,
        "maxBytes": 500
      },
      {
        "prop": "annualActions",
        "label": "年动作次数",
        "numeric": true,
        "integer": true,
        "integerDigits": 10,
        "fractionDigits": 0
      },
      {
        "prop": "downstreamPressure",
        "label": "下游压力(MPa)",
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8,
        "positive": false
      },
      {
        "prop": "workingMedium",
        "label": "介质",
        "maxLength": 128,
        "maxBytes": 128
      },
      {
        "prop": "soundName",
        "label": "声源名称",
        "maxLength": 255,
        "maxBytes": 255
      },
      {
        "prop": "soundSilencer",
        "label": "是否降噪",
        "options": [
          {
            "value": 0,
            "label": "否"
          },
          {
            "value": 1,
            "label": "是"
          }
        ]
      },
      {
        "prop": "soundSilencerDb",
        "label": "阀门声功率级降低量级(dB)",
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8,
        "positive": false
      }
    ]
  },
  "orifice": {
    "title": "孔板信息库",
    "label": "孔板",
    "base": "/data-orifice-infos",
    "searchPlaceholder": "孔板模型编号 / 孔板名称 / 编码 / 声源名称",
    "fields": [
      {
        "prop": "pipeSegmentNo",
        "label": "管段编号",
        "readonly": true,
        "maxLength": 500,
        "maxBytes": 500
      },
      {
        "prop": "orificeCode",
        "label": "孔板编码",
        "maxLength": 128,
        "maxBytes": 128
      },
      {
        "prop": "orificeName",
        "label": "孔板名称",
        "maxLength": 255,
        "maxBytes": 255
      },
      {
        "prop": "soundName",
        "label": "声源名称",
        "maxLength": 255,
        "maxBytes": 255
      },
      {
        "prop": "soundP1",
        "label": "上游压力P1(Pa)",
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8,
        "positive": false
      },
      {
        "prop": "soundP2",
        "label": "下游压力P2(Pa)",
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8,
        "positive": false
      },
      {
        "prop": "soundTe",
        "label": "上游温度Te(K)",
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8,
        "positive": true
      },
      {
        "prop": "soundSilencer",
        "label": "是否降噪",
        "options": [
          {
            "value": 0,
            "label": "否"
          },
          {
            "value": 1,
            "label": "是"
          }
        ]
      },
      {
        "prop": "soundSource",
        "label": "是否作为声源",
        "readonly": true,
        "options": [
          { "value": 0, "label": "否" },
          { "value": 1, "label": "是" }
        ]
      },
      {
        "prop": "soundSpeed",
        "label": "流体中的声速(m/s)",
        "readonly": true,
        "numeric": true,
        "integerDigits": 16,
        "fractionDigits": 8
      },
      {
        "prop": "isChokedFlow",
        "label": "是否存在音速流动条件",
        "readonly": true,
        "options": [
          { "value": 0, "label": "否" },
          { "value": 1, "label": "是" }
        ]
      }
    ]
  },
  "equipment": {
    "title": "设备信息库",
    "label": "设备",
    "base": "/data-equipment-infos",
    "searchPlaceholder": "设备编号 / 设备类型 / 报告编号",
    "importKeyLabel": "设备编号",
    "editableProps": [
      "deviceType",
      "compressorSurgeLevel",
      "surgeStallInfo",
      "lowFlowOperation",
      "positiveDisplacementPowerKw",
      "positiveDisplacementDischargePressureBar",
      "hasPulsationAnalysisReport",
      "thermowellMaterialType"
    ],
    "importHelp": "模板按通用设备、离心压缩机、容积式设备和热电偶套管分为4个Sheet。设备编号用于匹配当前启用模型；同一设备可分别出现在不同Sheet，每个Sheet只维护本类字段。未列在某个Sheet的字段保持原值，该Sheet内留空的维护字段会清空对应值。",
    "fields": [
      { "prop": "deviceType", "label": "设备类型", "maxLength": 128, "maxBytes": 128 },
      { "prop": "compressorSurgeLevel", "label": "离心压缩机旋转失速风险", "options": [
        { "value": 0, "label": "低：无失速特性" },
        { "value": 1, "label": "中：有失速特性，运行限制到位" },
        { "value": 2, "label": "高：失速条件未知" }
      ] },
      { "prop": "surgeStallInfo", "label": "喘振/失速信息", "maxLength": 2000, "maxBytes": 2000, "wide": true },
      { "prop": "lowFlowOperation", "label": "是否在低流量（失速）条件运行", "options": [
        { "value": 0, "label": "否" }, { "value": 1, "label": "是" }
      ] },
      { "prop": "positiveDisplacementPowerKw", "label": "容积式机器功率(kW)", "numeric": true, "integerDigits": 16, "fractionDigits": 8 },
      { "prop": "positiveDisplacementDischargePressureBar", "label": "容积式机器排放压力(bar)", "numeric": true, "integerDigits": 16, "fractionDigits": 8 },
      { "prop": "hasPulsationAnalysisReport", "label": "是否有详细脉动分析报告", "options": [
        { "value": 0, "label": "否" }, { "value": 1, "label": "是" }
      ] },
      { "prop": "pulsationReportNo", "label": "脉动分析报告编号", "maxLength": 255, "maxBytes": 255 },
      { "prop": "api618674Compliant", "label": "是否满足API 618/674要求", "options": [
        { "value": 0, "label": "否" }, { "value": 1, "label": "是" }
      ] },
      { "prop": "dynamicViscosity", "label": "动力粘度系数(Pa·s)", "readonly": true, "numeric": true, "integerDigits": 16, "fractionDigits": 8 },
      { "prop": "thermowellType", "label": "热套管类型", "readonly": true, "options": [
        { "value": 0, "label": "直型" }, { "value": 1, "label": "锥型" }, { "value": 2, "label": "台阶型" }
      ] },
      { "prop": "thermowellSchedule", "label": "热套管母管Sch", "readonly": true, "numeric": true, "integerDigits": 16, "fractionDigits": 8 },
      { "prop": "thermowellFluidViscosity", "label": "热套管流体粘度(cP)", "readonly": true, "numeric": true, "integerDigits": 16, "fractionDigits": 9 },
      { "prop": "thermowellReinforcement", "label": "开孔补强情况", "readonly": true, "options": [
        { "value": 0, "label": "否" }, { "value": 1, "label": "是" }
      ] },
      { "prop": "thermowellWallFactorFm", "label": "母管壁厚修正系数FM", "readonly": true, "numeric": true, "integerDigits": 16, "fractionDigits": 8 },
      { "prop": "thermowellMaterialType", "label": "套管材料类型", "maxLength": 128, "maxBytes": 128 },
      { "prop": "thermowellElasticModulusEtw", "label": "套管弹性模量Etw(Pa)", "readonly": true, "numeric": true, "integerDigits": 24, "fractionDigits": 8 },
      { "prop": "thermowellDensityRhoTw", "label": "套管材料密度ρtw(kg/m³)", "readonly": true, "numeric": true, "integerDigits": 16, "fractionDigits": 8 },
      { "prop": "thermowellSupportToTipLength", "label": "支撑点到套管尖端长度(m)", "readonly": true, "numeric": true, "integerDigits": 16, "fractionDigits": 8 },
      { "prop": "thermowellStraightOuterDiameter", "label": "直型外径(mm)", "readonly": true, "numeric": true, "integerDigits": 16, "fractionDigits": 8 },
      { "prop": "thermowellInnerDiameter", "label": "内孔直径(mm)", "readonly": true, "numeric": true, "integerDigits": 16, "fractionDigits": 8 },
      { "prop": "thermowellConeBaseDiameter", "label": "锥形底座外径(mm)", "readonly": true, "numeric": true, "integerDigits": 16, "fractionDigits": 8 },
      { "prop": "thermowellConeTipDiameter", "label": "锥形尖端外径(mm)", "readonly": true, "numeric": true, "integerDigits": 16, "fractionDigits": 8 },
      { "prop": "thermowellStepLargeSectionLength", "label": "台阶型最大直径段长(m)", "readonly": true, "numeric": true, "integerDigits": 16, "fractionDigits": 8 },
      { "prop": "thermowellStepSmallSectionLength", "label": "台阶型较小直径段长(m)", "readonly": true, "numeric": true, "integerDigits": 16, "fractionDigits": 8 }
    ]
  },
  "smallBranch": {
    "title": "小支管信息库",
    "label": "小支管",
    "base": "/data-small-branch-infos",
    "searchPlaceholder": "主管段 / 小支管名称 / 支管编号 / 所属管段",
    "editableProps": ["operatingPressure", "sbcWallThickness", "sbcOuterDiameter", "operatingTemperature", "sbcMassFlow", "fluidDensity", "sbcClosed"],
    "importHelp": "请使用本页模板。维护字段留空会清空该项；支管内径和接头连接类型由支管参数自动计算，导入时不覆盖这些派生值。管道材料及双相钢标记在管道数据中维护。关联主管段仅用于核对。",
    "fields": [
      { "prop": "sbcCode", "label": "支管编号", "maxLength": 255, "maxBytes": 255 },
      { "prop": "sbcParentSegment", "label": "所属管段", "maxLength": 255, "maxBytes": 255 },
      { "prop": "operatingPressure", "label": "运行压力P(MPa.g)", "numeric": true, "integerDigits": 24, "fractionDigits": 8 },
      { "prop": "sbcWallThickness", "label": "支管壁厚TP(mm)", "numeric": true, "integerDigits": 24, "fractionDigits": 8 },
      { "prop": "sbcOuterDiameter", "label": "支管外径Dext(mm)", "numeric": true, "integerDigits": 24, "fractionDigits": 8 },
      { "prop": "operatingTemperature", "label": "运行温度T(°C)", "numeric": true, "integerDigits": 24, "fractionDigits": 8 },
      { "prop": "sbcMassFlow", "label": "母管质量流量Q(kg/h)", "numeric": true, "integerDigits": 24, "fractionDigits": 8 },
      { "prop": "fluidDensity", "label": "介质密度ρ(kg/m³)", "numeric": true, "integerDigits": 24, "fractionDigits": 8 },
      { "prop": "soundSpeed", "label": "声速(m/s)", "numeric": true, "integerDigits": 24, "fractionDigits": 8 },
      { "prop": "dynamicViscosity", "label": "动力粘度系数(Pa·s)", "numeric": true, "integerDigits": 24, "fractionDigits": 8 },
      { "prop": "branchInnerDiameter", "label": "支管内径(mm，自动计算并存储)", "numeric": true, "integerDigits": 24, "fractionDigits": 8, "readonly": true },
      { "prop": "sbcLength", "label": "支管长度(m)", "numeric": true, "integerDigits": 24, "fractionDigits": 8 },
      { "prop": "isButtWeldBranchSeat", "label": "连接是否为对焊管座", "readonly": true, "options": [ { "value": 0, "label": "否" }, { "value": 1, "label": "是" } ] },
      { "prop": "sbcType", "label": "SBC类型", "options": [
        { "value": 0, "label": "Type 1 悬臂支管" }, { "value": 1, "label": "Type 2 同主管连续支管" },
        { "value": 2, "label": "Type 3 带中间支撑连续支管" }, { "value": 3, "label": "Type 4 跨不同主管连续支管" }
      ] },
      { "prop": "sbcFitting", "label": "接头型式", "options": [
        { "value": 0, "label": "短轮廓体三通" }, { "value": 1, "label": "标准轮廓体三通" }, { "value": 2, "label": "锻制异径三通" },
        { "value": 3, "label": "对焊三通" }, { "value": 4, "label": "对焊支管台" }, { "value": 5, "label": "螺纹支管台（全背焊）" },
        { "value": 6, "label": "螺纹接头（全背焊）" }, { "value": 7, "label": "螺纹支管台" }, { "value": 8, "label": "螺纹接头" },
        { "value": 9, "label": "承插支管台" }, { "value": 10, "label": "螺纹支管台（部分背焊）" }, { "value": 11, "label": "螺纹接头（部分背焊）" },
        { "value": 12, "label": "安置式支管台" }, { "value": 13, "label": "嵌入式支管台" }, { "value": 14, "label": "贯穿式支管台" }
      ] },
      { "prop": "sbcSupportSpan", "label": "支撑跨距S(m)", "numeric": true, "integerDigits": 24, "fractionDigits": 8 },
      { "prop": "sbcFirstSpanLength", "label": "第一跨长度(m)", "numeric": true, "integerDigits": 24, "fractionDigits": 8 },
      { "prop": "sbcSubSpanLength", "label": "后续跨长度(m)", "numeric": true, "integerDigits": 24, "fractionDigits": 8 },
      { "prop": "sbcSpanCount", "label": "跨数", "maxLength": 50, "maxBytes": 50 },
      { "prop": "sbcMainSchedule", "label": "主管Sch", "options": [
        { "value": 0, "label": "10S" }, { "value": 1, "label": "20" }, { "value": 2, "label": "30" }, { "value": 3, "label": "40" },
        { "value": 4, "label": "60" }, { "value": 5, "label": "80" }, { "value": 6, "label": "120" }, { "value": 7, "label": "160" },
        { "value": 8, "label": ">160" }, { "value": 9, "label": "STD" }, { "value": 10, "label": "XS" }, { "value": 11, "label": "XXS" }
      ] },
      { "prop": "sbcSchedule", "label": "支管Sch", "options": [
        { "value": 0, "label": "10S" }, { "value": 1, "label": "20" }, { "value": 2, "label": "30" }, { "value": 3, "label": "40" },
        { "value": 4, "label": "60" }, { "value": 5, "label": "80" }, { "value": 6, "label": "120" }, { "value": 7, "label": "160" },
        { "value": 8, "label": ">160" }, { "value": 9, "label": "STD" }, { "value": 10, "label": "XS" }, { "value": 11, "label": "XXS" }
      ] },
      { "prop": "sbcValveType", "label": "阀门类型", "options": [
        { "value": 0, "label": "无" }, { "value": 1, "label": "闸阀" }, { "value": 2, "label": "截止阀" },
        { "value": 3, "label": "蝶阀" }, { "value": 4, "label": "球阀" }, { "value": 5, "label": "止回阀" }
      ] },
      { "prop": "sbcValvePosition", "label": "阀门位置", "maxLength": 255, "maxBytes": 255 },
      { "prop": "sbcMainLof", "label": "主管LOF(0-1)", "numeric": true, "integerDigits": 1, "fractionDigits": 8 },
      { "prop": "sbcClosed", "label": "是否封闭支管", "options": [ { "value": 0, "label": "否" }, { "value": 1, "label": "是" } ] }
    ]
  }
};
