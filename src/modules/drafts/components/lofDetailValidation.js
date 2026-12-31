// 与后端详情业务校验保持一致：只检查填写值，空值可分步保存；不执行LOF计算。
export function lofDetailValidationErrors(form) {
  const d = form || {};
  const errors = {};
  const present = key => d[key] != null && d[key] !== "";
  const value = key => Number(d[key]);
  const error = (key, message) => { if (!errors[key]) errors[key] = message; };
  const check = (key, label, positive) => {
    if (!present(key)) return;
    if (!Number.isFinite(value(key))) error(key, label + "请输入有效数字");
    else if (positive ? value(key) <= 0 : value(key) < 0) error(key, label + (positive ? "必须大于0" : "不能为负数"));
  };
  const geometry = (diameter, thickness, diameterLabel, thicknessLabel) => {
    check(diameter, diameterLabel, true);
    check(thickness, thicknessLabel, false);
    if (present(diameter) && present(thickness) && value(thickness) * 2 >= value(diameter)) {
      error(thickness, thicknessLabel + "必须大于等于0且小于外径一半");
      error(diameter, diameterLabel + "必须大于壁厚的两倍");
    }
  };
  const bore = (key, label) => {
    check(key, label, true);
    if (present(key) && present("dtw") && value("dtw") >= value(key)) {
      error("dtw", "套管内孔直径必须小于" + label);
      error(key, label + "必须大于套管内孔直径");
    }
  };
  if (d.componentType == null || d.componentType === "") return errors;
  const type = Number(d.componentType);
  if ([-2, 0, 1, 2, 3].indexOf(type) >= 0) {
    [1, 2, 3].forEach(i => {
      const prefix = "管段" + i;
      geometry("tm05Do" + i, "tm05Tp" + i, prefix + "外径 Do", prefix + "壁厚 tp");
      check("tm05Lp" + i, prefix + "长度 Lp", false);
      check("tm05Mv" + i, prefix + "阀门集中质量 mv", false);
      check("tm05MaterialDensity" + i, prefix + "管材密度", true);
      check("tm05FluidDensity" + i, prefix + "介质密度", false);
      check("tm05InsulationDensity" + i, prefix + "保温层密度", false);
      check("tm05InsulationThickness" + i, prefix + "保温层厚度", false);
    });
    check("tm05PeakVelocity", "实测峰值振动速度", false);
    check("tm05RmsVelocity", "实测RMS振动速度", false);
    check("tm05Frequency", "实测振动主频", false);
    check("tm05DynamicStress", "实测动应力", false);
    check("fatigueLimit", "材料常温疲劳极限", true);
  } else if (type === 22 || type === 23) {
    geometry("sbcOuterDiameter", "sbcWallThickness", "支管外径", "支管壁厚");
    geometry("parentOuterDiameter", "parentWallThickness", "母管外径", "母管壁厚");
    geometry("sbcDiscontinuityDiameter", "sbcDiscontinuityThickness", "不连续点1支管外径", "不连续点1支管壁厚");
    check("sbcLength", "支管长度", true);
    check("sbcSupportSpan", "支撑跨距", false);
    check("sbcFirstSpanLength", "第一侧/第一跨长度", false);
    check("sbcSubSpanLength", "第二侧/后续跨长度", false);
    check("sbcEndALength", "端部A长度", false);
    check("sbcEndBLength", "端部B长度", false);
    check("sbcMassFlow", "母管质量流量", false);
    check("fluidDensity", "介质密度", false);
    check("sbcValveCount", "阀门数量", false);
    check("sbcSideBValveCount", "第二侧阀门数量", false);
    if (present("sbcMainLof") && (!Number.isFinite(value("sbcMainLof")) || value("sbcMainLof") < 0 || value("sbcMainLof") > 1)) {
      error("sbcMainLof", "主管LOF必须在0～1之间");
    }
    const sbcType = present("sbcType") ? value("sbcType") : null;
    if ((sbcType === 2 || sbcType === 3) && present("sbcOuterDiameter") && (value("sbcOuterDiameter") < 6.35 || value("sbcOuterDiameter") > 50.8)) {
      error("sbcOuterDiameter", "SBC结构Type3/4的支管外径必须在6.35～50.8mm之间");
    }
    if (sbcType === 1 || sbcType === 2) {
      check("sbcFirstSpanLength", "第一侧/第一跨长度", true);
      check("sbcSubSpanLength", "第二侧/后续跨长度", true);
    }
    if (sbcType === 3) {
      check("sbcEndALength", "端部A长度", true);
      check("sbcEndBLength", "端部B长度", true);
    }
  } else if (type === 13) {
    geometry("parentOuterDiameter", "parentWallThickness", "母管外径", "母管壁厚");
    check(d.Ltw == null ? "ltw" : "Ltw", "支撑点到套管尖端长度", true);
    check("dtw", "套管内孔直径", false);
    check("elasticModulus", "弹性模量", true);
    check("materialDensity", "管材密度", true);
    check("fluidDensity", "介质密度", true);
    check("fluidViscosity", "动力粘度系数", true);
    check("maxVelocity", "运行流速", true);
    const twType = ({"直型": 0, "锥型": 1, "台阶型": 2})[d.twType];
    const tw = twType == null ? (present("twType") ? value("twType") : null) : twType;
    if (tw === 0) bore("outerDiameter", "直型套管外径");
    else if (tw === 1 || tw === 2) {
      bore("twBaseDiameter", "锥形底座外径D1");
      bore("twTipDiameter", "锥形尖端外径D2");
      if (tw === 2) {
        check("twLargeSectionLength", "台阶型最大直径段长度L1", true);
        check("twSmallSectionLength", "台阶型较小直径段长度L2", true);
      }
    }
  }
  return errors;
}

// 保存前统一拦截，输入时仍保留用户原值供纠正，不自动截断或钳位。
export function validateLofDetailParameters(form) {
  const errors = lofDetailValidationErrors(form);
  const keys = Object.keys(errors);
  if (keys.length) throw new Error(errors[keys[0]]);
}
