// 信息库显式字段定义；类型来自模型，归属不可编辑，枚举统一用整数编码。
export default {
  "valve": {
    "title": "阀门信息库",
    "label": "阀门",
    "base": "/data-valve-infos",
    "fields": [
      {
        "prop": "valveCode",
        "label": "编码",
        "maxLength": 128,
        "maxBytes": 128
      },
      {
        "prop": "componentType",
        "label": "阀门类型",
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
        "prop": "nominalDiameter",
        "label": "公称通径(mm)",
        "numeric": true,
        "integerDigits": 12,
        "fractionDigits": 6,
        "positive": true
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
        "label": "降噪量(dB)",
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
    "fields": [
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
      }
    ]
  }
};
