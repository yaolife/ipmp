export const INCENTIVES = [
  { id: 's1', name: 'P1 工艺流体最大动能' },
  { id: 's2', name: 'P2 有旋转或往复设备？' },
  { id: 's3', name: 'P3 有容积式泵或压缩机？' },
  { id: 's4', name: 'P4 离心压缩机可能旋转失速？' },
  { id: 's5', name: 'P5 可能阻塞流/音速流？' },
  { id: 's6', name: 'P6 有快速启闭阀？' },
  { id: 's7', name: 'P7 可能闪蒸/汽蚀？' },
  { id: 's8', name: 'P8 相态突变冲击可能（段塞流）？' },
  { id: 's9', name: 'P9 存在侵入式热套管？' },
  { id: 's10', name: 'P10 类似管道振动经验反馈' }
];
export const CONDITIONS = [
  { id: 'c1', name: '施工质量', source: '管道台账' },
  { id: 'c2', name: '电厂维护计划（含腐蚀管理）有效性', source: '腐蚀管理台账' },
  { id: 'c3', name: '是否有周期性操作', source: '运行工况库' },
  { id: 'c4', name: '年均非计划停运次数', source: '年度运行记录' }
];

export const SCORE_OPTIONS = [
  { value: 1, label: '1 - 低' },
  { value: 2, label: '2 - 中' },
  { value: 3, label: '3 - 高' }
];

export const RISK_MAP = {
  0: { text: 'Low', cls: 'badge-low' },
  1: { text: 'Medium', cls: 'badge-medium' },
  2: { text: 'High', cls: 'badge-high' }
};

export function scoreClass(score) {
  if (Number(score) === 1) return 'badge-low';
  if (Number(score) === 2) return 'badge-medium';
  if (Number(score) === 3) return 'badge-high';
  return 'badge-na';
}

export function riskMeta(level) {
  if (level === 0 || level === '0') return RISK_MAP[0];
  if (level === 1 || level === '1') return RISK_MAP[1];
  if (level === 2 || level === '2') return RISK_MAP[2];
  return { text: '-', cls: 'badge-na' };
}

