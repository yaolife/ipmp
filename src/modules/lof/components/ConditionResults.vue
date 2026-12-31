<template>
  <section class="span-conditions">
    <div class="condition-heading">
      <strong>{{ title }}</strong>
      <span v-if="entries.length">共 {{ entries.length }} 条，切换工况查看对应{{ isResult ? "结果" : "输入" }}</span>
      <el-button type="text" size="mini" :loading="loading" @click="$emit('refresh')">刷新当前工况</el-button>
    </div>
    <div v-if="message" class="condition-warning">{{ message }}</div>
    <template v-if="current">
      <el-radio-group :value="selected" size="small" @input="$emit('select', $event)">
        <el-radio-button v-for="(entry, index) in entries" :key="entry.condition.id || index" :label="index">
          {{ labels[entry.condition.operatingCondition] || entry.condition.legacyCondition || "待确认" }}
          <span v-if="entry.result">{{ summary(entry.result) }}</span>
        </el-radio-button>
      </el-radio-group>
      <div class="condition-values">
        <span v-for="field in fields" :key="field[0]">
          {{ field[1] }} <b>{{ format(current[field[0]], field[2]) }}</b>
        </span>
      </div>
    </template>
  </section>
</template>

<script>
export default {
  props: {
    entries: Array, selected: Number, loading: Boolean, title: String, message: String, isResult: Boolean
  },
  data() {
    return {
      labels: ["正常运行", "特殊瞬态", "B-105%"],
      fields: [
        ["operatingTemperatureC", "运行温度", "℃"], ["operatingPressureMpa", "运行压力", "MPa"],
        ["upstreamStaticPressurePa", "上游静压（阀前静压）", "Pa"],
        ["massFlowKgS", "质量流量", "kg/s"], ["gasMolecularWeightGMol", "气体分子量", "g/mol"],
        ["mediumDensityKgM3", "介质密度", "kg/m³"], ["operatingVelocityMS", "运行流速", "m/s"]
      ]
    };
  },
  computed: {
    current() {
      const entry = this.entries[this.selected];
      return entry && entry.condition;
    }
  },
  methods: {
    format(value, unit) {
      return value == null || value === "" ? "—" : value + " " + unit;
    },
    summary(result) {
      if (result.maxLof != null) return " · 管段综合LOF " + result.maxLof;
      const peak = result.vpeakAllow == null ? result.vPeakAllow : result.vpeakAllow;
      if (peak != null) return " · 峰值速度限值 " + this.format(peak, "mm/s");
      return result.riskLevel == null ? "" : " · " + ["低风险", "中风险", "高风险"][result.riskLevel];
    }
  }
};
</script>

<style scoped>
.span-conditions { background: #f6f9fd; border: 1px solid #dce6f3; padding: 10px 14px; border-radius: 5px; margin-top: 12px; font-size: 13px; }
.condition-heading, .condition-values { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 20px; color: #576b85; }
.condition-heading strong, .condition-values b { color: #243a55; font-weight: 500; }
.condition-heading button { margin-left: auto; }
.condition-values { margin-top: 10px; }
.condition-warning { color: #ac5305; margin: 4px 0 8px; }
</style>
