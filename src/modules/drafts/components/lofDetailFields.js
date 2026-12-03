import { validateInputText } from "@/utils/inputValidation";
// 专项详情字段与数据库显式列对应；不在这里执行全局输入校验。
export const lofDetailFields = [
  {"key": "twBaseDiameter", "label": "套管底座外径D1（mm）", "typ": "BigDecimal", "options": null},
  {"key": "twTipDiameter", "label": "套管尖端外径D2（mm）", "typ": "BigDecimal", "options": null},
  {"key": "twLargeSectionLength", "label": "套管大直径段长度L1（m）", "typ": "BigDecimal", "options": null},
  {"key": "twSmallSectionLength", "label": "套管小直径段长度L2（m）", "typ": "BigDecimal", "options": null},
  {"key": "parentOuterDiameter", "label": "母管外径（mm）", "typ": "BigDecimal", "options": null},
  {"key": "parentWallThickness", "label": "母管壁厚（mm）", "typ": "BigDecimal", "options": null},
  {"key": "sbcCode", "label": "支管编号", "typ": "String", "options": null},
  {"key": "sbcParentSegment", "label": "所属管段/流段", "typ": "String", "options": null},
  {"key": "sbcDiagramCode", "label": "流程图号（19位编码）", "typ": "String", "options": null},
  {"key": "sbcDescription", "label": "支管补充说明", "typ": "String", "options": null},
  {"key": "sbcClosed", "label": "是否封闭支管", "typ": "Integer", "options": ["否", "是"]},
  {"key": "sbcType", "label": "SBC结构类型", "typ": "Integer", "options": ["Type 1 悬臂支管", "Type 2 同主管连续支管", "Type 3 带中间支撑连续支管", "Type 4 跨不同主管连续支管"]},
  {"key": "sbcFitting", "label": "接头型式", "typ": "Integer", "options": ["短轮廓体三通", "标准轮廓体三通", "锻制异径三通", "对焊三通", "对焊支管台", "螺纹支管台（全背焊）", "螺纹接头（全背焊）", "螺纹支管台", "螺纹接头", "承插支管台", "螺纹支管台（部分背焊）", "螺纹接头（部分背焊）", "安置式支管台", "嵌入式支管台", "贯穿式支管台"]},
  {"key": "sbcValveType", "label": "阀门类型", "typ": "Integer", "options": ["无", "闸阀", "截止阀", "蝶阀", "球阀", "止回阀"]},
  {"key": "sbcValvePosition", "label": "阀门位置", "typ": "String", "options": null},
  {"key": "sbcLength", "label": "支管总长度L（m）", "typ": "BigDecimal", "options": null},
  {"key": "sbcOuterDiameter", "label": "支管外径dext（mm）", "typ": "BigDecimal", "options": null},
  {"key": "sbcWallThickness", "label": "支管壁厚t（mm）", "typ": "BigDecimal", "options": null},
  {"key": "sbcMainSchedule", "label": "主管壁厚等级Sch", "typ": "Integer", "options": ["10S", "20", "30", "40", "60", "80", "120", "160", ">160", "STD", "XS", "XXS"]},
  {"key": "sbcSchedule", "label": "支管壁厚等级Sch", "typ": "Integer", "options": ["10S", "20", "30", "40", "60", "80", "120", "160", ">160", "STD", "XS", "XXS"]},
  {"key": "sbcSupportSpan", "label": "支撑跨距s（m）", "typ": "BigDecimal", "options": null},
  {"key": "sbcSpanCount", "label": "跨数", "typ": "String", "options": null},
  {"key": "sbcMassFlow", "label": "母管质量流量Q（kg/h）", "typ": "BigDecimal", "options": null},
  {"key": "sbcDiscontinuityDiameter", "label": "不连续点1支管外径（mm）", "typ": "BigDecimal", "options": null},
  {"key": "sbcDiscontinuityThickness", "label": "不连续点1支管壁厚（mm）", "typ": "BigDecimal", "options": null},
  {"key": "sbcValveCount", "label": "阀门数量", "typ": "Integer", "options": null},
  {"key": "sbcMainLof", "label": "主管LOF（0～1）", "typ": "BigDecimal", "options": null},
  {"key": "sbcLocation", "label": "支管在主管上的位置", "typ": "Integer", "options": ["阀门/变径/弯头/三通附近±10D", "跨中", "部分限位支撑±2D", "固定支撑±2D"]},
  {"key": "sbcAnsi900", "label": "ANSI 900及以上阀门", "typ": "Integer", "options": ["否", "是"]},
  {"key": "sbcFirstSpanLength", "label": "第一侧/第一跨长度（m）", "typ": "BigDecimal", "options": null},
  {"key": "sbcSubSpanLength", "label": "第二侧/后续跨长度（m）", "typ": "BigDecimal", "options": null},
  {"key": "sbcEndALength", "label": "端部A长度（m）", "typ": "BigDecimal", "options": null},
  {"key": "sbcEndBLength", "label": "端部B长度（m）", "typ": "BigDecimal", "options": null},
  {"key": "sbcSideBValveCount", "label": "第二侧阀门数量", "typ": "Integer", "options": null},
  {"key": "sbcHasMass", "label": "第一跨有未支撑质量", "typ": "Integer", "options": ["否", "是"]},
  {"key": "sbcHasMassSub", "label": "后续跨有未支撑质量", "typ": "Integer", "options": ["否", "是"]},
  {"key": "tm05Position", "label": "测点位置", "typ": "String", "options": null},
  {"key": "tm05PeakVelocity", "label": "实测峰值速度（mm/s）", "typ": "BigDecimal", "options": null},
  {"key": "tm05RmsVelocity", "label": "实测RMS速度（mm/s）", "typ": "BigDecimal", "options": null},
  {"key": "tm05Frequency", "label": "实测振动主频（Hz）", "typ": "BigDecimal", "options": null},
  {"key": "tm05DynamicStress", "label": "实测动应力Salt（MPa）", "typ": "BigDecimal", "options": null},
  {"key": "tm05Do1", "label": "管段1外径Do（mm）", "typ": "BigDecimal", "options": null},
  {"key": "tm05Tp1", "label": "管段1壁厚tp（mm）", "typ": "BigDecimal", "options": null},
  {"key": "tm05Lp1", "label": "管段1长度Lp（mm）", "typ": "BigDecimal", "options": null},
  {"key": "tm05Mv1", "label": "管段1阀门集中质量mv（kg）", "typ": "BigDecimal", "options": null},
  {"key": "tm05MaterialDensity1", "label": "管段1管材密度（kg/m³）", "typ": "BigDecimal", "options": null},
  {"key": "tm05FluidDensity1", "label": "管段1流体密度（kg/m³）", "typ": "BigDecimal", "options": null},
  {"key": "tm05InsulationDensity1", "label": "管段1保温层密度（kg/m³）", "typ": "BigDecimal", "options": null},
  {"key": "tm05InsulationThickness1", "label": "管段1保温层厚度（mm）", "typ": "BigDecimal", "options": null},
  {"key": "tm05Do2", "label": "管段2外径Do（mm）", "typ": "BigDecimal", "options": null},
  {"key": "tm05Tp2", "label": "管段2壁厚tp（mm）", "typ": "BigDecimal", "options": null},
  {"key": "tm05Lp2", "label": "管段2长度Lp（mm）", "typ": "BigDecimal", "options": null},
  {"key": "tm05Mv2", "label": "管段2阀门集中质量mv（kg）", "typ": "BigDecimal", "options": null},
  {"key": "tm05MaterialDensity2", "label": "管段2管材密度（kg/m³）", "typ": "BigDecimal", "options": null},
  {"key": "tm05FluidDensity2", "label": "管段2流体密度（kg/m³）", "typ": "BigDecimal", "options": null},
  {"key": "tm05InsulationDensity2", "label": "管段2保温层密度（kg/m³）", "typ": "BigDecimal", "options": null},
  {"key": "tm05InsulationThickness2", "label": "管段2保温层厚度（mm）", "typ": "BigDecimal", "options": null},
  {"key": "tm05Do3", "label": "管段3外径Do（mm）", "typ": "BigDecimal", "options": null},
  {"key": "tm05Tp3", "label": "管段3壁厚tp（mm）", "typ": "BigDecimal", "options": null},
  {"key": "tm05Lp3", "label": "管段3长度Lp（mm）", "typ": "BigDecimal", "options": null},
  {"key": "tm05Mv3", "label": "管段3阀门集中质量mv（kg）", "typ": "BigDecimal", "options": null},
  {"key": "tm05MaterialDensity3", "label": "管段3管材密度（kg/m³）", "typ": "BigDecimal", "options": null},
  {"key": "tm05FluidDensity3", "label": "管段3流体密度（kg/m³）", "typ": "BigDecimal", "options": null},
  {"key": "tm05InsulationDensity3", "label": "管段3保温层密度（kg/m³）", "typ": "BigDecimal", "options": null},
  {"key": "tm05InsulationThickness3", "label": "管段3保温层厚度（mm）", "typ": "BigDecimal", "options": null}
];
export function emptyLofDetailFields() {
  return lofDetailFields.reduce((form, field) => {
    form[field.key] = "";
    return form;
  }, {});
}
function fieldItem(field) {
  return {
    key: field.key, label: field.label,
    type: field.options ? "select" : field.typ === "String" ? "text" : "number",
    maxLength: field.key === "sbcDiagramCode" ? 19 : field.typ === "String" ? 255 : 32,
    maxBytes: field.typ === "String" ? 255 : undefined,
    options: field.options ? field.options.map((label, value) => ({ label, value })) : undefined
  };
}
export function componentLofSections(type) {
  if (type == null || type === "") return [];
  const code = Number(type);
  let groups = [];
  if ([0, 1, 2, 3, -2].indexOf(code) >= 0) {
    groups = [{ title: "TM05 振动分级校核", fields: lofDetailFields.filter(f => f.key.indexOf("tm05") === 0 && !/\d$/.test(f.key)).map(fieldItem).concat([
      {key: "operatingTemperature", label: "运行温度（℃）", type: "number", maxLength: 32},
      {key: "fatigueLimit", label: "运行温度下疲劳极限（MPa）", type: "number", maxLength: 32}
    ]) }];
    for (let i = 1; i <= 3; i++) {
      groups.push({title: "振动校核管段" + i + (i > 1 ? "（选填，长度为空或0时不参与）" : ""),
        fields: lofDetailFields.filter(f => f.key.indexOf("tm05") === 0 && f.key.endsWith(String(i))).map(fieldItem)});
    }
  } else if (code === 22 || code === 23) {
    groups = [{title: "小支管基础参数（支管库维护）", fields: lofDetailFields.filter(f => f.key.indexOf("sbc") === 0).map(fieldItem)},
      {title: "母管运行工况", fields: lofDetailFields.filter(f => f.key.indexOf("parent") === 0).map(fieldItem).concat([
        {key: "operatingPressure", label: "运行压力（MPa）", type: "number", maxLength: 32},
        {key: "operatingTemperature", label: "运行温度（℃）", type: "number", maxLength: 32},
        {key: "fluidDensity", label: "流体密度（kg/m³）", type: "number", maxLength: 32}
      ])}];
  } else if (code === 13) {
    groups = [{title: "套管几何补充参数", fields: lofDetailFields.filter(f => f.key.indexOf("tw") === 0).map(fieldItem)},
      {title: "套管所在母管参数", fields: lofDetailFields.filter(f => f.key.indexOf("parent") === 0).map(fieldItem).concat([
        {key: "operatingPressure", label: "母管运行压力（MPa）", type: "number", maxLength: 32},
        {key: "operatingTemperature", label: "运行温度（℃）", type: "number", maxLength: 32}
      ])}];
  }
  return groups.map(group => Object.assign({}, group, {titleKey: group.title}));
}
export function lofDetailPayload(form) {
  const result = {};
  lofDetailFields.forEach(field => {
    const value = form[field.key];
    if (field.typ === "String") {
      validateInputText(value == null ? "" : String(value), {
        maxLength: field.key === "sbcDiagramCode" ? 19 : 255, maxBytes: 255
      }, field.label);
    } else if (value !== "" && value != null) {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) throw new Error(field.label + "请输入有效数字");
      if (field.typ === "Integer" && (!Number.isInteger(numeric) || numeric < 0 || numeric > 2147483647)) {
        throw new Error(field.label + "请输入有效的非负整数");
      }
      if (field.options && numeric >= field.options.length) throw new Error(field.label + "请选择有效选项");
    }
    result[field.key] = value === "" || value == null ? null : field.typ === "String" ? String(value) : Number(value);
  });
  return result;
}
