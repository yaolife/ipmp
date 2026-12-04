<template>
  <div class="fatigue-editor">
    <el-alert title="按材料维护设计疲劳曲线；Sa 单位 MPa，基准模量 E_RT 与弹性模量页统一为 Pa。预设须确认适用范围后使用，保存不会覆盖基本信息中的疲劳极限。" type="info" :closable="false" show-icon></el-alert>
    <section class="fatigue-card">
      <div class="fatigue-heading"><strong>设计疲劳曲线</strong><div class="fatigue-actions">
        <el-select v-model="presetCode" size="small" placeholder="选择原型提供的标准曲线" :loading="presetLoading" clearable>
          <el-option v-for="preset in presets" :key="preset.code" :label="preset.name" :value="preset.code"></el-option>
        </el-select>
        <el-button size="small" :disabled="!presetCode" @click="applyPreset">应用预设</el-button>
        <el-button size="small" @click="exportPoints" :disabled="!curve.points.length">导出曲线数据</el-button>
        <el-button size="small" type="text" @click="clearCurve">清空曲线</el-button>
      </div></div>
      <el-row :gutter="16" class="fatigue-fields">
        <el-col :xs="24" :sm="12"><label>曲线标识</label><el-input v-input-check="{maxLength:64,maxBytes:64}" :value="curve.code" @input="setField('code',$event)" size="small" maxlength="64" placeholder="如 I-9.1M-A"></el-input></el-col>
        <el-col :xs="24" :sm="12"><label>曲线名称 / 适用说明</label><el-input v-input-check="{maxLength:255,maxBytes:255}" :value="curve.name" @input="setField('name',$event)" size="small" maxlength="255"></el-input></el-col>
        <el-col :xs="24" :sm="12"><label>曲线图注基准模量 E_RT（Pa）</label><el-input-number v-input-check="{maxLength:32,kind:'number'}" :value="curve.referenceElasticModulus" @input="setField('referenceElasticModulus',$event)" :controls="false" :min="0" size="small"></el-input-number></el-col>
        <el-col :xs="24" :sm="12"><label>适用最高温度 T_max（℃）</label><el-input-number v-input-check="{maxLength:32,kind:'number'}" :value="curve.maxTemperature" @input="setField('maxTemperature',$event)" :controls="false" size="small"></el-input-number></el-col>
        <el-col :span="24"><label>曲线数据来源</label><el-input v-input-check="{maxLength:1000,maxBytes:1000,kind:'multiline'}" :value="curve.source" @input="setField('source',$event)" size="small" type="textarea" :rows="2" maxlength="1000"></el-input></el-col>
      </el-row>
      <div class="fatigue-summary">数据点 {{ curve.points.length }} 个 · S_el @ 1×10¹¹：{{ format(enduranceLimit) }} MPa</div>
    </section>
    <section class="fatigue-card">
      <div class="fatigue-heading"><strong>S-N 双对数插值预览</strong><span>N &lt; 10 拒绝；N &gt; 10¹¹ 封顶；不跨空白档</span></div>
      <div class="fatigue-preview-controls">
        <label>循环次数 N（次）</label><el-input-number v-input-check="{maxLength:32,kind:'number'}" v-model="cycles" :controls="false" size="small" @change="invalidate"></el-input-number>
        <label>温度 T（℃）</label><el-input-number v-input-check="{maxLength:32,kind:'number'}" v-model="temperature" :controls="false" size="small" @change="invalidate"></el-input-number>
        <el-button type="primary" size="small" :loading="previewLoading" @click="preview">计算 Sa(N)</el-button>
      </div>
      <div v-if="result" class="fatigue-preview-result" :class="{'is-warning': result.status !== 0}">
        <span>Sa(N)：<b>{{ format(result.stressAmplitude) }}</b> MPa</span>
        <span>Sa(T)：<b>{{ format(result.correctedStressAmplitude) }}</b> MPa</span>
        <span>E(T)：{{ format(result.elasticModulus) }} Pa</span>
        <span>S_el(T)：{{ format(result.correctedFatigueLimit) }} MPa</span>
        <p>{{ result.message }}</p>
      </div>
      <p v-else class="fatigue-note">温度修正 Sa(T) = Sa(N) × E(T) / E_RT，只修正一次；E(T) 来自当前材料“弹性模量 E”页，缺值或超温时不作修正。</p>
    </section>
    <section class="fatigue-card">
      <div class="fatigue-heading"><strong>Sa(N) 曲线</strong><span>双对数坐标 · N（次）— Sa（MPa）</span></div>
      <svg v-if="chart.paths.length" class="fatigue-chart" viewBox="0 0 900 320" role="img" aria-label="疲劳曲线双对数图">
        <g v-for="tick in chart.xTicks" :key="'x'+tick.value"><line :x1="tick.x" y1="20" :x2="tick.x" y2="270" class="chart-grid"/><text :x="tick.x" y="290" text-anchor="middle">{{ tick.label }}</text></g>
        <g v-for="tick in chart.yTicks" :key="'y'+tick.value"><line x1="72" :y1="tick.y" x2="875" :y2="tick.y" class="chart-grid"/><text x="62" :y="tick.y+4" text-anchor="end">{{ tick.label }}</text></g>
        <path d="M72 20 V270 H875" class="chart-axis"/>
        <polyline v-for="(path,index) in chart.paths" :key="'path'+index" :points="path" fill="none" stroke="#315685" stroke-width="2.5"/>
        <circle v-for="(point,index) in chart.points" :key="'point'+index" :cx="point.x" :cy="point.y" r="3.5" fill="#fff" stroke="#315685" stroke-width="2"><title>N={{ point.n }}，Sa={{ point.sa }} MPa</title></circle>
        <text x="475" y="315" text-anchor="middle">N（次，对数）</text><text transform="translate(16 145) rotate(-90)" text-anchor="middle">Sa（MPa，对数）</text>
      </svg>
      <div v-else class="fatigue-empty">尚无有效曲线点，请应用预设或维护下方数据点。</div>
    </section>
    <section class="fatigue-card">
      <div class="fatigue-heading"><strong>曲线数据点（{{ curve.points.length }} 点）</strong><div>
        <el-button size="mini" @click="addPoint" :disabled="curve.points.length >= 200">添加点</el-button>
        <el-button size="mini" @click="sortPoints">按循环次数排序</el-button>
      </div></div>
      <el-table class="fatigue-points" :data="curve.points" size="mini" border max-height="320" empty-text="尚未维护曲线点">
        <el-table-column type="index" label="序号" width="64" align="center" header-align="center"></el-table-column>
        <el-table-column label="循环次数 N（次）" min-width="240" align="center" header-align="center">
          <template slot-scope="scope">
            <el-input-number v-input-check="{maxLength:32,kind:'number'}" :value="scope.row.cycles" @input="setPoint(scope.$index,'cycles',$event)" :controls="false" size="small" placeholder="请输入"></el-input-number>
          </template>
        </el-table-column>
        <el-table-column label="应力幅 Sa（MPa，空值为断点）" min-width="280" align="center" header-align="center">
          <template slot-scope="scope">
            <el-input-number v-input-check="{maxLength:32,kind:'number'}" :value="scope.row.stressAmplitude" @input="setPoint(scope.$index,'stressAmplitude',$event)" :controls="false" size="small" placeholder="空值为断点"></el-input-number>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="88" align="center" header-align="center">
          <template slot-scope="scope"><el-button type="text" size="mini" @click="removePoint(scope.$index)">删除</el-button></template>
        </el-table-column>
      </el-table>
    </section>
  </div>
</template>
<script>
import api from "../api";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import { fatigueChart, emptyFatigueCurve } from "../fatigueCurve";
export default {
  name: "MaterialFatigueCurveEditor",
  props: { value: {type:Object,default:null}, elasticValues: {type:Object,default:null} },
  data() {
    return {presets:[],presetCode:"",presetLoading:false,cycles:30000,temperature:null,result:null,previewLoading:false,requestId:0};
  },
  computed: {
    curve() {
      const curve = Object.assign(emptyFatigueCurve(), this.value || {});
      curve.points = Array.isArray(curve.points) ? curve.points : [];
      return curve;
    },
    chart() { return fatigueChart(this.curve.points); },
    enduranceLimit() {
      const point = this.curve.points.find(p => p && Number(p.cycles) === 1e11);
      return point ? point.stressAmplitude : null;
    }
  },
  watch: {
    value: {deep:true,handler() { this.invalidate(); }},
    elasticValues: {deep:true,handler() { this.invalidate(); }}
  },
  created() {
    this.presetLoading = true;
    api.fatiguePresets().then(res => {
      if (this._isDestroyed) return;
      if (!res.data || Number(res.data.code) !== 0) throw new Error(res.data && res.data.msg || "预设加载失败");
      this.presets = res.data.data || [];
    }).catch(error => { if (!this._isDestroyed) this.$message.error(error.message || "疲劳曲线预设加载失败"); })
      .finally(() => { if (!this._isDestroyed) this.presetLoading = false; });
  },
  beforeDestroy() { this.requestId += 1; },
  methods: {
    format(value) { return value == null || value === "" ? "—" : Number(value).toLocaleString("zh-CN", {maximumFractionDigits:3}); },
    invalidate() { this.requestId += 1; this.previewLoading = false; this.result = null; },
    emitCurve(curve) { this.invalidate(); this.$emit("input", curve); },
    setField(key,value) { this.emitCurve(Object.assign({},this.curve,{[key]:value === undefined ? null : value})); },
    setPoint(index,key,value) {
      const points = this.curve.points.map((p,i) => i === index ? Object.assign({},p,{[key]:value === undefined ? null : value}) : p);
      this.setField("points",points);
    },
    addPoint() { this.setField("points",this.curve.points.concat({cycles:null,stressAmplitude:null})); },
    removePoint(index) { this.setField("points",this.curve.points.filter((p,i) => i !== index)); },
    sortPoints() { this.setField("points",this.curve.points.slice().sort((a,b) => Number(a.cycles)-Number(b.cycles))); },
    applyPreset() {
      const preset = this.presets.find(p => p.code === this.presetCode);
      if (!preset) return;
      this.$confirm("将替换当前疲劳曲线及数据点，请确认该曲线适用于当前材料。", "应用曲线预设", {type:"warning"})
        .then(() => { if (!this._isDestroyed) this.emitCurve(JSON.parse(JSON.stringify(preset))); }).catch(() => {});
    },
    clearCurve() {
      this.$confirm("清空当前材料的疲劳曲线，保存后生效，是否继续？", "清空确认", {type:"warning"})
        .then(() => { if (!this._isDestroyed) this.emitCurve(emptyFatigueCurve()); }).catch(() => {});
    },
    preview() {
      const payload = {fatigueCurve:this.curve,elasticModulusCurveValues:this.elasticValues,cycles:this.cycles,temperature:this.temperature};
      const requestId = ++this.requestId;
      this.previewLoading = true;
      api.previewFatigue(payload).then(res => {
        if (requestId !== this.requestId || this._isDestroyed) return;
        if (!res.data || Number(res.data.code) !== 0) throw new Error(res.data && res.data.msg || "预览失败");
        this.result = res.data.data;
      }).catch(error => { if (requestId === this.requestId && !this._isDestroyed) this.$message.error(error.message || "疲劳曲线预览失败"); })
        .finally(() => { if (requestId === this.requestId && !this._isDestroyed) this.previewLoading = false; });
    },
    async exportPoints() {
      try {
        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet("疲劳曲线");
        sheet.addRow(["曲线标识","曲线名称","N（次）","Sa（MPa）","E_RT（Pa）","最高温度（℃）","来源"]);
        this.curve.points.forEach(p => sheet.addRow([
          this.curve.code || "", this.curve.name || "", p.cycles, p.stressAmplitude,
          this.curve.referenceElasticModulus, this.curve.maxTemperature, this.curve.source || ""
        ]));
        sheet.columns.forEach((column,index) => { column.width = index === 6 ? 65 : index === 1 ? 35 : 22; });
        sheet.getRow(1).font = {bold:true};
        const data = await workbook.xlsx.writeBuffer();
        saveAs(new Blob([data], {type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}), "材料疲劳曲线.xlsx");
      } catch (error) { this.$message.error("疲劳曲线导出失败"); }
    }
  }
};
</script>
<style scoped>
.fatigue-editor {padding-bottom:12px;color:#35465c;}
.fatigue-card {margin-top:14px;border:1px solid #e4eaf1;border-radius:7px;overflow:hidden;background:#fff;}
.fatigue-heading {padding:12px 14px;background:#f7f9fc;border-bottom:1px solid #e4eaf1;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}
.fatigue-heading span,.fatigue-note {font-size:12px;color:#7d8998;}
.fatigue-actions,.fatigue-preview-controls {display:flex;align-items:center;flex-wrap:wrap;gap:8px;}
.fatigue-actions .el-select {width:230px;}
.fatigue-fields {padding:6px 14px;}
.fatigue-fields .el-col {margin:8px 0;}
.fatigue-fields label {display:block;font-size:12px;margin-bottom:6px;}
.fatigue-fields .el-input-number {width:100%;}
.fatigue-summary {padding:10px 14px;font-size:12px;background:#fafbfd;}
.fatigue-preview-controls {padding:14px;}
.fatigue-preview-controls label {font-size:12px;}
.fatigue-preview-controls .el-input-number {width:150px;}
.fatigue-preview-result {padding:0 14px 12px;color:#315685;font-size:13px;display:flex;gap:12px;flex-wrap:wrap;}
.fatigue-preview-result p {width:100%;margin:0;font-size:12px;}
.fatigue-preview-result.is-warning {color:#9b6c1c;}
.fatigue-note {padding:0 14px 12px;margin:0;line-height:1.8;}
.fatigue-chart {display:block;width:100%;height:auto;min-height:220px;}
.fatigue-chart text {fill:#758298;font-size:11px;}
.chart-grid {stroke:#e8edf3;stroke-width:1;}
.chart-axis {stroke:#a8b4c4;fill:none;}
.fatigue-empty {padding:50px 12px;text-align:center;color:#8d98a8;font-size:13px;}
.fatigue-points {width:100%;}
.fatigue-points /deep/ th {background:#f7f9fc;color:#3d4d63;}
.fatigue-points /deep/ th .cell,
.fatigue-points /deep/ td .cell {text-align:center;padding:8px 12px;}
.fatigue-points /deep/ th .cell {line-height:20px;font-weight:600;}
.fatigue-points /deep/ td .cell {line-height:32px;}
.fatigue-points /deep/ .el-input-number,
.fatigue-points /deep/ .el-input-number .el-input {width:100%;display:block;}
.fatigue-points /deep/ .el-input-number .el-input__inner {
  width:100%;height:32px;line-height:32px;padding:0 12px;
  text-align:center;border:1px solid #d5deea;border-radius:4px;
  background:#f8fafc;color:#243044;font-size:13px;cursor:pointer;
  transition:border-color .15s,background .15s,box-shadow .15s;
}
.fatigue-points /deep/ .el-input-number .el-input__inner:hover {border-color:#b7c6d8;background:#fff;}
.fatigue-points /deep/ .el-input-number .el-input__inner:focus {
  border-color:#315685;background:#fff;box-shadow:0 0 0 2px rgba(49,86,133,.12);
}
.fatigue-points /deep/ .el-button--text {padding:0;font-size:13px;}
</style>
