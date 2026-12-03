const fittings = ["short_contoured_body", "contoured_body", "forged_reducing_tee", "welded_tee", "weldolet", "threadolet_fbw", "screwed_fbw", "threadolet", "screwed", "sockolet", "threadolet_pbw", "screwed_pbw", "set_on", "set_in", "set_thru"];
const schedules = ["10S", "20", "30", "40", "60", "80", "120", "160", ">160", "STD", "XS", "XXS"];
const locations = ["valve", "mid_span", "partial_support", "fixed_support"];
const types = ["straight", "tapered", "stepped"];
const number = value => value == null || value === "" || !Number.isFinite(Number(value)) ? null : Number(value);
const mm = value => number(value) == null ? null : number(value) * 1000;
const code = (value, values) => number(value) == null ? null : values[Number(value)] || null;
const flag = value => number(value) == null ? null : Number(value) === 1;
export function detailSbc(d) {
  return {
    type: number(d.sbcType) == null ? null : Number(d.sbcType) + 1,
    outerDiameter: number(d.sbcOuterDiameter), thickness: number(d.sbcWallThickness),
    cantileverLength: mm(d.sbcLength), supportSpacing: mm(d.sbcSupportSpan),
    fitting: code(d.sbcFitting, fittings), sbcSchedule: code(d.sbcSchedule, schedules),
    mainSchedule: code(d.sbcMainSchedule, schedules), valveCount: number(d.sbcValveCount),
    mainOuterDiameter: number(d.parentOuterDiameter), mainLof: number(d.sbcMainLof),
    location: code(d.sbcLocation, locations), ansi900plus: flag(d.sbcAnsi900),
    firstSpanLength: mm(d.sbcFirstSpanLength), subSpanLength: mm(d.sbcSubSpanLength),
    sideBValveCount: number(d.sbcSideBValveCount), hasMass: flag(d.sbcHasMass), hasMassSub: flag(d.sbcHasMassSub),
    endALength: mm(d.sbcEndALength), endBLength: mm(d.sbcEndBLength)
  };
}
export function detailThermowell(d) {
  return {
    pressure: number(d.operatingPressure), temperature: number(d.operatingTemperature),
    outerDiameter: number(d.parentOuterDiameter), thickness: number(d.parentWallThickness),
    schedule: number(d.schedule), reinforcement: d.has90Reinforcement == null ? null : Number(d.has90Reinforcement) === 1 ? "带90°间隔补强" : "不带补强",
    fluidDensity: number(d.fluidDensity), velocity: number(d.maxVelocity),
    viscosity: number(d.fluidViscosity) == null ? null : number(d.fluidViscosity) / 1000,
    type: typeof d.twType === "number" ? code(d.twType, types) : ({"直型":"straight", "锥型":"tapered", "台阶型":"stepped"}[d.twType] || null),
    length: number(d.Ltw == null ? d.ltw : d.Ltw), boreDiameter: number(d.dtw),
    youngModulus: number(d.elasticModulus), materialDensity: number(d.materialDensity),
    outerDiameterStraight: number(d.outerDiameter), baseDiameter: number(d.twBaseDiameter), tipDiameter: number(d.twTipDiameter),
    largeSectionLength: number(d.twLargeSectionLength), smallSectionLength: number(d.twSmallSectionLength)
  };
}
export function detailVibration(d) {
  const p = {operatingTemperature: number(d.operatingTemperature), fatigueLimit: number(d.fatigueLimit),
    materialDensity: null, fluidDensity: null, insulationDensity: null, insulationThickness: null};
  [1, 2, 3].forEach(i => {
    ["Do", "Tp", "Lp", "Mv", "MaterialDensity", "FluidDensity", "InsulationDensity", "InsulationThickness"].forEach(key => {
      p[key.charAt(0).toLowerCase() + key.slice(1) + i] = number(d["tm05" + key + i]);
    });
  });
  return { parameters: p,
    measuredVibration: {position: d.tm05Position || "", peakVelocity: number(d.tm05PeakVelocity), rmsVelocity: number(d.tm05RmsVelocity), measuredFrequency: number(d.tm05Frequency)},
    dynamicStress: {actualStress: number(d.tm05DynamicStress), stressLimit: number(d.fatigueLimit)} };
}
export function isPipeDetail(d) {
  return d && d.componentType != null && [-2, 0, 1, 2, 3].indexOf(Number(d.componentType)) >= 0;
}
