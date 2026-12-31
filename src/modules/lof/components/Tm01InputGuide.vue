<template>
  <div class="tm01-guide">
    <div v-if="message" class="tm01-guide__message" role="alert">{{ message }}</div>
    <template v-if="groups.length">
      <div v-if="dialog" class="tm01-guide__summary">
        <strong>{{ segmentNo }}</strong>
        <span>{{ conditionNames }}</span>
        <span>共 {{ total }} 项待处理</span>
      </div>
      <button v-else type="button" class="tm01-guide__toggle" :aria-expanded="String(expanded)" @click="expanded = !expanded">
        <i class="el-icon-warning-outline"></i>
        <strong>评估前检查 · {{ total }} 项待处理</strong>
        <span>{{ titles }}</span>
        <b>{{ expanded ? '收起' : '查看明细' }} <i :class="expanded ? 'el-icon-arrow-up' : 'el-icon-arrow-down'"></i></b>
      </button>
      <div v-if="dialog || expanded" class="tm01-guide__list">
        <section v-for="group in groups" :key="group.key" class="tm01-guide__section">
          <div class="tm01-guide__heading">
            <strong>{{ group.title }}</strong>
            <span v-if="group.node">{{ group.node }}</span>
            <span v-if="group.condition">{{ group.condition }}</span>
          </div>
          <div v-for="row in group.rows" :key="row.label" class="tm01-guide__row">
            <span v-if="row.label" class="tm01-guide__origin">{{ row.label }}</span>
            <div class="tm01-guide__fields">
              <div v-for="field in row.fields" :key="field.name" class="tm01-guide__field">
                <span>{{ field.name }}</span>
                <template v-for="score in field.scores">
                  <span v-if="dialog" :key="score" class="tm01-guide__score">{{ scoreLabel(score) }}</span>
                  <button v-else :key="score" type="button" class="tm01-guide__score"
                    :title="'定位到 ' + scoreLabel(score) + ' 评分'" @click="$emit('locate', score)">{{ scoreLabel(score) }}</button>
                </template>
              </div>
            </div>
          </div>
          <p v-for="detail in group.details" :key="detail" class="tm01-guide__problem">{{ detail }}</p>
          <p class="tm01-guide__path">{{ group.path }}</p>
          <p v-if="group.help" class="tm01-guide__help">{{ group.help }}</p>
        </section>
        <p class="tm01-guide__tip" v-if="!dialog">点击编号可定位到对应评分。补充资料后，点击「刷新当前工况」重新检查。</p>
      </div>
    </template>
  </div>
</template>

<script>
// 与 PimsLofTm01InputIssueVO 的来源编码一致。库中无值只能说明当前未取到，不能据此断定 AI 漏抓。
const sources = [
  { title: "跨距工况缺项", path: "三维台账 → 当前跨距 → 跨距工况 → 编辑对应工况" },
  { title: "首管参数待核对", path: "管道数据 → 查找上方管道 → 编辑",
    help: "请核对 AI 抓取的原始 Excel。尺寸以图纸为准，压力基准以管线资料为准。" },
  { title: "首管激励标识缺项", path: "管道数据库 → 资源目录 → 对应管道 → 基本信息 → LOF 计算关键激励标识",
    help: "导入源表未采集的字段请查证后补录。已有评分依据时，也可在本页对应 P 项选择「修正」并填写备注。" },
  { title: "基建及运维评分待填", path: "本页 → 基建及运维情况评分（C1～C4）→ 按实际资料选择低、中或高" },
  { title: "阀门参数待核对", path: "阀门信息库 → 查找上方阀门 → 流体中的声速", help: "根据介质物性资料维护，系统结合运行流速判断是否达到音速。" },
  { title: "孔板参数待核对", path: "孔板信息库 → 查找上方孔板 → 流体中的声速", help: "根据介质物性资料维护，系统结合运行流速判断是否达到音速。" },
  { title: "沿程元件待确认", path: "三维台账 → 当前跨距 → 查看 → 经过的元件",
    help: "核对模型及 AI 导入的沿程元件。实际没有减压元件时，按现场依据修正本页 P5 并填写备注。" },
  { title: "工况计算异常", path: "三维台账 → 跨距工况 → 核对温度、压力和单位。压力基准在「管道数据」中核对。",
    help: "若原始数据无误，请联系技术人员核对物性计算范围，无需手填密度或流速。" }
];
const labels = ["正常运行", "特殊瞬态", "B-105%"];
const order = [7, 0, 1, 6, 4, 5, 2, 3];

export default {
  props: {
    issues: { type: Array, default: () => [] },
    segmentNo: String,
    message: String,
    dialog: Boolean
  },
  data() {
    return { expanded: false };
  },
  computed: {
    titles() {
      const names = this.groups.map(group => group.title);
      return names.filter((name, index) => names.indexOf(name) === index).join(" / ");
    },
    conditionNames() {
      return labels.filter((label, index) => this.issues.some(item => item.operatingCondition === index)).join("、");
    },
    groups() {
      const groups = [];
      this.issues.forEach(issue => {
        const code = issue.sourceCode;
        const node = issue.nodeName;
        // 工况参数和推导失败按运行工况分开，公共资料按元件去重，保留所有受影响的评分。
        const condition = [0, 7].includes(code) ? labels[issue.operatingCondition] : "";
        const key = JSON.stringify([code, node, condition]);
        let group = groups.find(item => item.key === key);
        if (!group) {
          group = Object.assign({ key, node, condition, code, fields: [], details: [] }, sources[code]);
          groups.push(group);
        }
        let field = group.fields.find(item => item.name === issue.fieldName);
        if (!field) {
          field = { name: issue.fieldName, scores: [] };
          group.fields.push(field);
        }
        if (!field.scores.includes(issue.scoreKey)) field.scores.push(issue.scoreKey);
        if (issue.detail && !group.details.includes(issue.detail)) group.details.push(issue.detail);
      });
      groups.forEach(group => {
        // 设备和元件可查图纸导入源表，运行现象、负荷占比与振动失效不能由图纸缺项推断。
        if (group.code === 2) {
          const fromRecord = field => field.scores.some(key => ["s7", "s8", "s10"].includes(key))
            || field.name === "低流量运行占比";
          group.rows = [
            { label: "AI 抓取数据导入", fields: group.fields.filter(field => !fromRecord(field)) },
            { label: "运行或检修记录", fields: group.fields.filter(fromRecord) }
          ].filter(row => row.fields.length);
        } else {
          group.rows = [{ label: "", fields: group.fields }];
        }
      });
      return groups.sort((a, b) => order.indexOf(a.code) - order.indexOf(b.code));
    },
    total() {
      return this.groups.reduce((sum, group) => sum + group.fields.length, 0);
    }
  },
  methods: {
    scoreLabel(key) { return key.toUpperCase().replace(/^S/, "P"); }
  }
};
</script>

<style scoped>
.tm01-guide { font-size: 14px; line-height: 1.6; color: #27384c; overflow-wrap: anywhere; text-align: left; }
.tm01-guide__summary, .tm01-guide__toggle, .tm01-guide__heading, .tm01-guide__fields {
  display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px;
}
.tm01-guide__summary, .tm01-guide__toggle {
  background: #fff7e9; color: #844800; padding: 10px 14px; border: 1px solid #f5dbad; border-radius: 6px;
}
.tm01-guide__toggle { width: 100%; text-align: left; cursor: pointer; font: inherit; margin-top: 10px; }
.tm01-guide__toggle span { font-size: 13px; color: #715735; }
.tm01-guide__toggle b, .tm01-guide__summary span:last-child { margin-left: auto; font-weight: 500; }
.tm01-guide__section { padding: 11px 0; border-bottom: 1px solid #e1e7ef; }
.tm01-guide__section:last-of-type { border-bottom: none; padding-bottom: 2px; }
.tm01-guide__heading { margin-bottom: 7px; font-size: 15px; }
.tm01-guide__heading span { color: #506683; font-size: 13px; }
.tm01-guide__row { display: flex; align-items: flex-start; gap: 8px; margin-top: 5px; }
.tm01-guide__fields { gap: 6px; }
.tm01-guide__origin { color: #526477; font-size: 13px; flex: 0 0 145px; padding-top: 4px; }
@media (max-width: 580px) {
  .tm01-guide__row { display: block; }
  .tm01-guide__origin { display: block; margin-bottom: 4px; }
}
.tm01-guide__field { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 5px; border-radius: 4px;
  padding: 3px 8px; background: #eff5fb; border: 1px solid #dce7f3; font-size: 13px; }
.tm01-guide__score { font-size: 12px; color: #125a97; font-weight: 600; }
button.tm01-guide__score { padding: 2px; cursor: pointer; text-decoration: underline; border: 0; background: transparent; }
.tm01-guide p { margin: 6px 0 0; line-height: 1.6; }
.tm01-guide__path { color: #174b80; }
.tm01-guide__problem, .tm01-guide__message { color: #a33613; white-space: pre-wrap; }
.tm01-guide__tip, .tm01-guide__help { color: #526477; font-size: 13px; }
</style>
