<template>
  <div class="cud-commom-form-style lof-pipeline-library">
    <div class="cud__scroll--div">
      <el-card>
        <query-form
          ref="queryForm"
          queryFormId="lofPipelineLibrary"
          :queryFields="queryFields"
          :validate-input="true"
          :loading="loading"
          :showMoreSetting="false"
          labelWidth="120px"
          class="cud-commom-form-search"
          @submit="search"
          @resize="initMaxHeight"
        ></query-form>
      </el-card>

      <el-card>
        <div class="table-button">
          <span class="field-note">
            <i class="el-icon-info field-note-icon"></i>
            <span>派生量按管线参数即时计算；未确认的物性保持空值。</span>
          </span>
          <el-button size="small" :disabled="importing" @click="downloadTemplate">下载模板</el-button>
          <el-button size="small" :loading="exporting" @click="exportExcel">导出</el-button>
          <el-button size="small" :loading="importing" @click="$refs.pipelineFile.click()">导入</el-button>
          <el-button size="small" type="primary" @click="openCreate">新增管线</el-button>
          <el-button size="small" :disabled="!selectedIds.length" @click="removeSelected">删除所选</el-button>
        </div>

        <el-row class="cud__table--list" :style="{ height: computedTableHeight + 'px' }">
          <el-table :data="records" v-loading="loading" row-key="id" border stripe
            highlight-current-row class="cud-office-table" header-row-class-name="cud-office-table-header"
            :max-height="computedTableHeight"
            @selection-change="selectionChange">
          <el-table-column type="selection" width="48" fixed="left" align="center"></el-table-column>
          <el-table-column prop="nodeName" label="管线编号" min-width="230" fixed="left" align="center" header-align="center" show-overflow-tooltip></el-table-column>
          <el-table-column prop="outerDiameterMm" label="外径（mm）" width="125" align="center" header-align="center"></el-table-column>
          <el-table-column prop="wallThicknessMm" label="壁厚（mm）" width="125" align="center" header-align="center"></el-table-column>
          <el-table-column prop="nominalWallThicknessMm" label="公称壁厚（mm）" width="155" align="center" header-align="center"></el-table-column>
          <el-table-column prop="wallScheduleCode" width="150" align="center" header-align="center">
            <template slot="header"><span>壁厚等级Sch</span><el-tooltip content="工作簿要求按外径和实际壁厚匹配Sch。目前系统只有Sch等级字典，没有各管径的标准尺寸对照表，因此不会按等级编码猜测。" placement="top"><i class="el-icon-question pipeline-field-rule-icon"></i></el-tooltip></template>
            <template slot-scope="scope">{{ dictionaryLabel("schedule", scope.row.wallScheduleCode) }}</template>
          </el-table-column>
          <el-table-column prop="materialGrade" min-width="175" align="center" header-align="center" show-overflow-tooltip><template slot="header"><span>材料牌号</span><el-tooltip content="来源为图纸或管线清单；作为材料库匹配键。" placement="top"><i class="el-icon-question pipeline-field-rule-icon"></i></el-tooltip></template></el-table-column>
          <el-table-column prop="isDuplexSteel" label="管道材料是否为双相钢" width="172" align="center" header-align="center">
            <template slot-scope="scope">{{ duplexSteelLabel(scope.row.isDuplexSteel) }}</template>
          </el-table-column>
          <el-table-column prop="materialCategory" min-width="110" align="center" header-align="center"><template slot="header"><span>材料类型</span><el-tooltip content="按材料牌号匹配唯一有效材料库记录带出，未匹配或牌号重复时为空。" placement="top"><i class="el-icon-question pipeline-field-rule-icon"></i></el-tooltip></template></el-table-column>
          <el-table-column prop="fatigueLimitMpa" width="210" align="center" header-align="center"><template slot="header"><span>材料常温疲劳极限（MPa）</span><el-tooltip content="按材料牌号匹配唯一有效材料库记录带出。" placement="top"><i class="el-icon-question pipeline-field-rule-icon"></i></el-tooltip></template></el-table-column>
          <el-table-column prop="operatingTemperatureC" label="运行温度（℃）" width="150" align="center" header-align="center"></el-table-column>
          <el-table-column prop="operatingPressureMpa" label="运行压力（MPa）" width="160" align="center" header-align="center">
            <template slot-scope="scope">{{ valueOrDash(scope.row.operatingPressureMpa) }} {{ scope.row.pressureBasisCode == null ? "" : "(" + dictionaryLabel("pressure", scope.row.pressureBasisCode) + ")" }}</template>
          </el-table-column>
          <el-table-column prop="fluidPhaseCode" width="150" align="center" header-align="center">
            <template slot="header"><span>介质类型</span><el-tooltip content="按运行压力P、温度TP使用IAPWS-IF97计算；表压先加数据字典中的大气压。饱和两相状态需额外干度，介质密度留空。" placement="top"><i class="el-icon-question pipeline-field-rule-icon"></i></el-tooltip></template>
            <template slot-scope="scope">{{ dictionaryLabel("phase", scope.row.fluidPhaseCode) }}</template>
          </el-table-column>
          <el-table-column prop="fluidDensityKgM3" width="205" align="center" header-align="center"><template slot="header"><span>介质密度（kg/m³）</span><el-tooltip content="按IAPWS-IF97使用运行绝对压力和温度计算；饱和两相缺少干度时为空。" placement="top"><i class="el-icon-question pipeline-field-rule-icon"></i></el-tooltip></template></el-table-column>
          <el-table-column prop="massFlowKgS" width="200" align="center" header-align="center"><template slot="header"><span>质量流量Q（kg/s）</span><el-tooltip content="工作簿将质量流量定义为数据库/运行监测输入或用户录入，不由P、TP计算。" placement="top"><i class="el-icon-question pipeline-field-rule-icon"></i></el-tooltip></template></el-table-column>
          <el-table-column prop="innerDiameterMm" width="140" align="center" header-align="center"><template slot="header"><span>内径（mm）</span><el-tooltip content="内径 = 外径 − 2 × 实际壁厚。" placement="top"><i class="el-icon-question pipeline-field-rule-icon"></i></el-tooltip></template></el-table-column>
          <el-table-column prop="flowAreaMm2" width="180" align="center" header-align="center"><template slot="header"><span>流通面积（mm²）</span><el-tooltip content="流通面积 = π × 内径² ÷ 4。" placement="top"><i class="el-icon-question pipeline-field-rule-icon"></i></el-tooltip></template></el-table-column>
          <el-table-column prop="operatingVelocityMs" width="180" align="center" header-align="center"><template slot="header"><span>运行流速（m/s）</span><el-tooltip content="运行流速 = 质量流量 ÷（介质密度 × 流通面积），计算前将面积从mm²换算为m²。" placement="top"><i class="el-icon-question pipeline-field-rule-icon"></i></el-tooltip></template></el-table-column>
          <el-table-column prop="fluidKineticEnergy" width="160" align="center" header-align="center"><template slot="header"><span>流体动能ρv²</span><el-tooltip content="流体动能参数 = 介质密度 × 运行流速²。" placement="top"><i class="el-icon-question pipeline-field-rule-icon"></i></el-tooltip></template></el-table-column>
          <el-table-column prop="dynamicViscosityPaS" label="动力粘度系数（Pa·s）" width="170" align="center" header-align="center"></el-table-column>
          <el-table-column label="操作" width="110" fixed="right" align="center" header-align="center">
            <template slot-scope="scope">
              <el-button type="text" size="small" @click="openEdit(scope.row)">编辑</el-button>
              <el-button type="text" size="small" class="danger-text" @click="removeOne(scope.row)">删除</el-button>
            </template>
          </el-table-column>
          <div slot="empty">暂无管线数据</div>
        </el-table>
        </el-row>

        <el-row>
          <div class="cud-special-pagination cud-special-pagination-button">
            <el-pagination
              popper-class="cud-pager-dropdown"
              class="cud__page"
              :current-page="query.current"
              :page-size="query.size"
              :total="total"
              :page-sizes="[10, 20, 30, 40]"
              :pager-count="5"
              layout="total,sizes, prev, pager, next"
              :disabled="loading"
              @size-change="changeSize"
              @current-change="changePage"
            ></el-pagination>
          </div>
        </el-row>
      </el-card>
    </div>

    <input ref="pipelineFile" type="file" accept=".xlsx,.xls" hidden @change="selectWorkbook">
    <el-dialog title="导入管道数据" :visible.sync="importVisible" width="540px" append-to-body
      :close-on-click-modal="false" :show-close="!importing" :close-on-press-escape="!importing">
      <strong class="import-name">{{ importFile && importFile.name }}</strong>
      <p>按管线编号（nodeName）匹配已有管道，未匹配的编号会跳过，不会新增管道。</p>
      <p>维护列留空会清空原值。只读列不会写入，材料和流体参数将按现有规则重新计算。</p>
      <div slot="footer">
        <el-button size="small" :disabled="importing" @click="importVisible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="importing" @click="confirmImport">确认导入</el-button>
      </div>
    </el-dialog>
    <el-dialog :title="editing ? '编辑LOF管线数据' : '新增LOF管线数据'" :visible.sync="dialogVisible"
      width="980px" append-to-body :close-on-click-modal="false" :close-on-press-escape="!saving">
      <el-form v-if="dialogVisible" ref="editForm" :model="form" :rules="rules" label-position="top" size="small"
        class="pipeline-form">
        <div class="form-section-title">管线基础信息</div>
        <el-row :gutter="18">
          <el-col :span="24">
            <el-form-item label="管线编号" prop="nodeName">
              <el-input v-model.trim="form.nodeName" maxlength="500" v-input-check="{ maxLength: 500, maxBytes: 500, kind: 'text' }" placeholder="模型中的管道名称"></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="8"><el-form-item label="外径Dext（mm）" prop="outerDiameterMm"><el-input v-model="form.outerDiameterMm" v-input-check="numberInput" maxlength="32" placeholder="图纸外径"></el-input></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="壁厚T（mm）" prop="wallThicknessMm"><el-input v-model="form.wallThicknessMm" v-input-check="numberInput" maxlength="32" placeholder="图纸壁厚"></el-input></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="公称壁厚（mm）" prop="nominalWallThicknessMm"><el-input v-model="form.nominalWallThicknessMm" v-input-check="numberInput" maxlength="32"></el-input></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="壁厚等级Sch" prop="wallScheduleCode"><el-select v-model="form.wallScheduleCode" clearable placeholder="未确认，不自动猜测"><el-option v-for="item in scheduleOptions" :key="item.value" :label="item.label" :value="item.value"></el-option></el-select></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="材料牌号" prop="materialGrade"><el-input v-model.trim="form.materialGrade" maxlength="100" v-input-check="{ maxLength: 100, maxBytes: 100, kind: 'text' }" placeholder="图纸或管线清单识别值" @blur="resolveMaterialByGrade"></el-input></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="材料类型（材料库带出）"><el-input :value="selectedMaterial.category || '—'" disabled></el-input></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="材料常温疲劳极限（MPa，材料库带出）"><el-input :value="valueOrDash(selectedMaterial.fatigueLimit)" disabled></el-input></el-form-item></el-col>
        </el-row>

        <div class="form-section-title">运行工况与物性</div>
        <el-row :gutter="18">
          <el-col :span="8"><el-form-item label="运行温度TP（℃）" prop="operatingTemperatureC"><el-input v-model="form.operatingTemperatureC" v-input-check="numberInput" maxlength="32"></el-input></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="运行压力P（MPa）" prop="operatingPressureMpa"><el-input v-model="form.operatingPressureMpa" v-input-check="numberInput" maxlength="32"></el-input></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="压力基准" prop="pressureBasisCode"><el-select v-model="form.pressureBasisCode" clearable placeholder="来源未说明时留空"><el-option v-for="item in pressureOptions" :key="item.value" :label="item.label" :value="item.value"></el-option></el-select></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="介质类型（自动）"><el-input :value="dictionaryLabel('phase', form.fluidPhaseCode)" disabled placeholder="保存后按P、TP和压力基准计算"></el-input></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="工作介质或组分" prop="workingMedium"><el-input v-model.trim="form.workingMedium" maxlength="128" v-input-check="{ maxLength: 128, maxBytes: 128, kind: 'text' }"></el-input></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="介质密度ρ（IAPWS-IF97，kg/m³）"><el-input :value="valueOrDash(form.fluidDensityKgM3)" disabled placeholder="填写压力、温度和压力基准后保存计算"></el-input></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="质量流量Q（kg/s）" prop="massFlowKgS"><el-input v-model="form.massFlowKgS" v-input-check="numberInput" maxlength="32" placeholder="未知留空，确认无流量填0"></el-input></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="动力粘度系数μ（Pa·s）" prop="dynamicViscosityPaS"><el-input v-model="form.dynamicViscosityPaS" v-input-check="numberInput" maxlength="32"></el-input></el-form-item></el-col>
        </el-row>

        <div class="form-section-title">只读计算结果</div>
        <el-row :gutter="18">
          <el-col :span="6"><el-form-item label="内径Dint（mm）"><el-input :value="derived.innerDiameterMm" disabled></el-input></el-form-item></el-col>
          <el-col :span="6"><el-form-item label="流通面积A（mm²）"><el-input :value="derived.flowAreaMm2" disabled></el-input></el-form-item></el-col>
          <el-col :span="6"><el-form-item label="运行流速v（m/s）"><el-input :value="derived.operatingVelocityMs" disabled></el-input></el-form-item></el-col>
          <el-col :span="6"><el-form-item label="流体动能ρv²"><el-input :value="derived.fluidKineticEnergy" disabled></el-input></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="来源与待核说明" prop="sourceRemark"><el-input v-model="form.sourceRemark" type="textarea" :rows="2" maxlength="2000" show-word-limit v-input-check="{ maxLength: 2000, maxBytes: 2000, kind: 'multiline' }"></el-input></el-form-item></el-col>
        </el-row>
        <p class="rule-note">几何参数须满足 Dext &gt; 0、0 ≤ T &lt; Dext/2。质量流量Q来自数据库/运行监测或用户录入。介质类型和密度按IAPWS-IF97及明确的压力基准计算。</p>
      </el-form>
      <div slot="footer">
        <el-button size="small" :disabled="saving" @click="dialogVisible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="saving" @click="save">保存</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import api from "./api/pipelineLibrary";
import { downloadBlob } from "../dataLibrary/api/downloadWorkbook";
import queryForm from "@/components/common/queryForm";
import { calcHeight, throttle } from "@/utils/funcUtil";
import { inputTextBytes } from "@/utils/inputValidation";

const EMPTY_FORM = {
  id: "", nodeName: "", outerDiameterMm: "", wallThicknessMm: "", nominalWallThicknessMm: "",
  wallScheduleCode: null, materialGrade: "", operatingTemperatureC: "",
  operatingPressureMpa: "", pressureBasisCode: null, fluidPhaseCode: null, workingMedium: "",
  fluidDensityKgM3: "", massFlowKgS: "", dynamicViscosityPaS: "", sourceRemark: ""
};
const FORM_FIELDS = Object.keys(EMPTY_FORM);

const NUMBER_FIELDS = [
  ["outerDiameterMm", "外径", false], ["wallThicknessMm", "壁厚", false],
  ["nominalWallThicknessMm", "公称壁厚", false], ["operatingTemperatureC", "运行温度", true],
  ["operatingPressureMpa", "运行压力", false], ["fluidDensityKgM3", "介质密度", false],
  ["massFlowKgS", "质量流量", false], ["dynamicViscosityPaS", "动力粘度系数", false]
];

export default {
  name: "LofPipelineLibrary",
  components: { queryForm },
  data() {
    const textRequired = (label, maxLength) => ({ validator: (rule, value, done) => {
      if (!String(value || "").trim()) return done(new Error(label + "不能为空"));
      if (inputTextBytes(value) > maxLength) return done(new Error(label + "长度超出限制"));
      done();
    }, trigger: "blur" });
    const numberRule = (label, allowNegative) => ({ validator: (rule, value, done) => {
      if (value === "" || value === null || value === undefined) return done();
      const text = String(value).trim();
      if (!/^[+-]?\d+(?:\.\d+)?$/.test(text)) return done(new Error(label + "必须是有效数字"));
      const parts = text.replace(/^[+-]/, "").split(".");
      if (parts[0].length > 16 || (parts[1] || "").length > (rule.field === "dynamicViscosityPaS" ? 12 : 8)) {
        return done(new Error(label + "数字精度超出限制"));
      }
      if (!allowNegative && Number(text) < 0) return done(new Error(label + "不能小于0"));
      if (rule.field === "outerDiameterMm" && Number(text) <= 0) return done(new Error("外径必须大于0"));
      done();
    }, trigger: "blur" });
    const rules = { nodeName: [textRequired("管线编号", 500)] };
    NUMBER_FIELDS.forEach(field => { rules[field[0]] = [numberRule(field[1], field[2])]; });
    rules.materialGrade = [{ validator: (rule, value, done) => {
      if (value && inputTextBytes(value, true) > 100) return done(new Error("材料牌号长度超出限制"));
      done();
    }, trigger: "blur" }];
    return {
      query: { keyword: "", current: 1, size: 20 }, records: [], total: 0, loading: false, maxTableHeight: 0,
      importVisible: false, importing: false, exporting: false, importFile: null,
      selectedIds: [], requestId: 0, dialogVisible: false, editing: false, saving: false,
      form: Object.assign({}, EMPTY_FORM), editingRow: {}, rules,
      scheduleOptions: [], pressureOptions: [], phaseOptions: [], materialOptions: [], materialLoading: false
    };
  },
  computed: {
    /** 查询条件：与「小支管信息库」使用同一查询表单组件 */
    queryFields() {
      return [{ name: "keyword", label: "关键词", value: "", type: "input", display: true, order: 1, maxLength: 255 }];
    },
    /** 表格可用高度，由 calcHeight 按窗口与表格位置计算，保持分页紧贴表格底部 */
    computedTableHeight() { return this.maxTableHeight; },
    numberInput() { return { maxLength: 32, kind: "number" }; },
    selectedMaterial() {
      const grade = String(this.form.materialGrade || "").trim().toUpperCase();
      const matches = this.materialOptions.filter(item => String(item.materialGrade || "").trim().toUpperCase() === grade);
      if (matches.length === 1) return matches[0];
      if (matches.length > 1) return {};
      if (grade && grade === String(this.editingRow.materialGrade || "").trim().toUpperCase()) {
        return {
          category: this.editingRow.materialCategory,
          fatigueLimit: this.editingRow.fatigueLimitMpa
        };
      }
      return {};
    },
    derived() {
      const diameter = Number(this.form.outerDiameterMm);
      const thickness = Number(this.form.wallThicknessMm);
      const density = Number(this.form.fluidDensityKgM3);
      const flow = Number(this.form.massFlowKgS);
      if (!this.hasValue(this.form.outerDiameterMm) || !this.hasValue(this.form.wallThicknessMm)
          || diameter <= 0 || thickness < 0 || thickness * 2 >= diameter) {
        return { innerDiameterMm: "—", flowAreaMm2: "—", operatingVelocityMs: "—", fluidKineticEnergy: "—" };
      }
      const innerDiameter = diameter - 2 * thickness;
      const area = Math.PI * innerDiameter * innerDiameter / 4;
      if (!this.hasValue(this.form.fluidDensityKgM3) || density <= 0 || !this.hasValue(this.form.massFlowKgS)) {
        return { innerDiameterMm: this.fixed(innerDiameter), flowAreaMm2: this.fixed(area), operatingVelocityMs: "—", fluidKineticEnergy: "—" };
      }
      const velocity = flow / (density * area / 1000000);
      return {
        innerDiameterMm: this.fixed(innerDiameter), flowAreaMm2: this.fixed(area),
        operatingVelocityMs: this.fixed(velocity), fluidKineticEnergy: this.fixed(density * velocity * velocity)
      };
    }
  },
  created() {
    this.load();
    this.loadDictionaries();
  },
  /** 初始化表格高度，并随窗口缩放重新计算 */
  mounted() {
    this.initMaxHeight();
    this.resizeHandler = throttle(this.initMaxHeight, 500);
    window.addEventListener("resize", this.resizeHandler);
  },
  beforeDestroy() { window.removeEventListener("resize", this.resizeHandler); },
  watch: {
    "form.materialGrade"(value) {
      const grade = String(value || "").trim().toUpperCase();
      const originalGrade = String(this.editingRow.materialGrade || "").trim().toUpperCase();
      const cachedGrade = String((this.materialOptions[0] || {}).materialGrade || "").trim().toUpperCase();
      if (grade !== originalGrade && grade !== cachedGrade) {
        this.materialOptions = [];
      }
    }
  },
  methods: {
    /** 按窗口高度与表格位置计算表格高度，使分页紧贴表格底部 */
    initMaxHeight() { calcHeight(this); },
    hasValue(value) { return value !== "" && value !== null && value !== undefined; },
    fixed(value) { return Number.isFinite(value) ? Number(value).toFixed(6).replace(/0+$/, "").replace(/\.$/, "") : "—"; },
    valueOrDash(value) { return this.hasValue(value) ? value : "—"; },
    result(response) {
      const body = response && response.data;
      if (!body || String(body.code) !== "0") throw new Error(body && (body.msg || body.message) || "操作失败");
      return body.data;
    },
    async downloadTemplate() {
      try {
        await downloadBlob(await api.template(), "管道数据导入模板.xlsx");
      } catch (error) { this.$message.error(error.message || "下载模板失败"); }
    },
    async exportExcel() {
      if (this.exporting) return;
      this.exporting = true;
      try {
        await downloadBlob(await api.exportExcel({ keyword: this.query.keyword }), "管道数据.xlsx");
      } catch (error) { this.$message.error(error.message || "管道数据导出失败"); }
      finally { this.exporting = false; }
    },
    selectWorkbook(event) {
      const file = event.target.files[0];
      event.target.value = "";
      if (!file) return;
      if (!/\.xlsx?$/i.test(file.name) || file.size > 20 * 1024 * 1024) {
        this.$message.warning("请选择不超过 20 MB 的 Excel 文件");
        return;
      }
      this.importFile = file;
      this.importVisible = true;
    },
    async confirmImport() {
      if (!this.importFile || this.importing) return;
      this.importing = true;
      try {
        const result = this.result(await api.importExcel(this.importFile));
        this.importVisible = false;
        this.importFile = null;
        this.selectedIds = [];
        const unmatched = result.unmatchedNodeNames || [];
        const summary = "成功更新 " + result.importedCount + " 条管道";
        if (unmatched.length) {
          this.$alert(summary + "，以下 " + unmatched.length + " 个编号未匹配，已跳过：" +
            unmatched.join("、"), "管道数据导入结果", { confirmButtonText: "知道了" });
        } else {
          this.$message.success(summary);
        }
        await this.load();
      } catch (error) { this.$message.error(error.message || "管道数据导入失败"); }
      finally { this.importing = false; }
    },
    async load() {
      const id = ++this.requestId;
      this.loading = true;
      try {
        const page = this.result(await api.page(this.query));
        if (id !== this.requestId) return;
        this.records = page && page.records || [];
        this.total = Number(page && page.total) || 0;
      } catch (error) {
        if (id === this.requestId) this.$message.error(error.message || "LOF管线数据加载失败");
      } finally {
        if (id === this.requestId) this.loading = false;
      }
    },
    async loadDictionaries() {
      const requests = [
        ["schedule", "LOF_PIPE_SCHEDULE"], ["pressure", "LOF_PRESSURE_BASIS"], ["phase", "LOF_FLUID_PHASE"]
      ];
      await Promise.all(requests.map(async pair => {
        try {
          const items = this.result(await api.dictionary(pair[1]));
          this[pair[0] + "Options"] = this.flattenDictionary(items || []);
        } catch (error) {
          this[pair[0] + "Options"] = [];
        }
      }));
    },
    flattenDictionary(items) {
      const result = [];
      const visit = values => (values || []).forEach(item => {
        if (item.itemValue !== null && item.itemValue !== undefined && /^\d+$/.test(String(item.itemValue))) {
          result.push({ value: Number(item.itemValue), label: item.itemText || item.itemValue });
        }
        visit(item.children);
      });
      visit(items);
      return result;
    },
    dictionaryLabel(type, value) {
      if (value === null || value === undefined || value === "") return "—";
      const options = this[type + "Options"] || [];
      const option = options.find(item => Number(item.value) === Number(value));
      return option ? option.label : "编码" + value;
    },
    duplexSteelLabel(value) {
      if (value === 1) return "是";
      if (value === 0) return "否";
      return "—";
    },
    /** @param {Object} values 查询表单值；点击重置时查询表单也会以空值触发 */
    search(values) {
      const data = values || (this.$refs.queryForm ? this.$refs.queryForm.getQueryForm() : {});
      this.query.keyword = String((data && data.keyword) || "").trim();
      this.query.current = 1;
      this.load();
    },
    reset() { this.query = { keyword: "", current: 1, size: this.query.size }; this.load(); },
    changeSize(size) { this.query.size = size; this.query.current = 1; this.load(); },
    changePage(page) { this.query.current = page; this.load(); },
    selectionChange(rows) { this.selectedIds = rows.map(row => row.id); },
    openCreate() {
      this.editing = false;
      this.editingRow = {};
      this.form = Object.assign({}, EMPTY_FORM);
      this.materialOptions = [];
      this.dialogVisible = true;
    },
    openEdit(row) {
      this.editing = true;
      this.editingRow = row;
      const form = Object.assign({}, EMPTY_FORM);
      FORM_FIELDS.forEach(field => { form[field] = row[field] === undefined ? EMPTY_FORM[field] : row[field]; });
      this.form = form;
      this.materialOptions = row.materialGrade ? [{
        materialGrade: row.materialGrade,
        category: row.materialCategory, fatigueLimit: row.fatigueLimitMpa
      }] : [];
      this.dialogVisible = true;
    },
    async resolveMaterialByGrade() {
      const term = String(this.form.materialGrade || "").trim();
      if (!term) {
        this.materialOptions = [];
        return;
      }
      this.materialLoading = true;
      try {
        const page = this.result(await api.materials({ current: 1, size: 50, materialGrade: term }));
        const rows = page && page.records || [];
        const normalizedTerm = term.toUpperCase();
        const exactMatches = rows.filter(item =>
          String(item.materialGrade || "").trim().toUpperCase() === normalizedTerm);
        this.materialOptions = exactMatches;
      } catch (error) {
        this.materialOptions = [];
        this.$message.error(error.message || "材料库查询失败");
      } finally {
        this.materialLoading = false;
      }
    },
    async save() {
      await this.resolveMaterialByGrade();
      this.$refs.editForm.validate(async valid => {
        if (!valid) return;
        const diameter = this.form.outerDiameterMm === "" ? null : Number(this.form.outerDiameterMm);
        const thickness = this.form.wallThicknessMm === "" ? null : Number(this.form.wallThicknessMm);
        if (diameter !== null && thickness !== null && thickness * 2 >= diameter) {
          this.$message.error("壁厚必须小于外径的一半");
          return;
        }
        this.saving = true;
        try {
          const payload = Object.assign({}, this.form);
          NUMBER_FIELDS.forEach(field => { payload[field[0]] = this.hasValue(payload[field[0]]) ? Number(payload[field[0]]) : null; });
          payload.wallScheduleCode = this.hasValue(payload.wallScheduleCode) ? Number(payload.wallScheduleCode) : null;
          payload.pressureBasisCode = this.hasValue(payload.pressureBasisCode) ? Number(payload.pressureBasisCode) : null;
          payload.fluidPhaseCode = this.hasValue(payload.fluidPhaseCode) ? Number(payload.fluidPhaseCode) : null;
          this.result(this.editing ? await api.update(payload) : await api.create(payload));
          this.$message.success("保存成功");
          this.dialogVisible = false;
          await this.load();
        } catch (error) {
          this.$message.error(error.message || "管线数据保存失败");
        } finally {
          this.saving = false;
        }
      });
    },
    removeOne(row) { this.removeIds([row.id]); },
    removeSelected() { this.removeIds(this.selectedIds.slice()); },
    async removeIds(ids) {
      if (!ids.length) return;
      try {
        await this.$confirm("删除所选管线数据？仍被LOF管段关系引用的数据不能删除。", "确认删除", { type: "warning" });
        this.result(await api.remove(ids));
        this.$message.success("删除成功");
        this.selectedIds = [];
        if (this.records.length === ids.length && this.query.current > 1) this.query.current -= 1;
        await this.load();
      } catch (error) {
        if (error !== "cancel") this.$message.error(error.message || "管线数据删除失败");
      }
    }
  }
};
</script>

<style scoped>
.import-name { overflow-wrap: anywhere; }
.table-button { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 8px; padding-bottom: 10px; }
/* 提示文字：图标与下方表格左边框对齐（表格容器有 padding: 0 10px） */
.field-note { display: flex; align-items: center; margin-right: auto; padding-left: 10px; color: #78818d; font-size: 12px; }
.field-note-icon { display: inline-block; margin-right: 6px; font-size: 14px; color: #ffd34d; transform: rotate(180deg); }
.pipeline-form { max-height: 68vh; overflow-y: auto; padding: 0 12px; }
.form-section-title { padding: 8px 0; margin-bottom: 12px; border-bottom: 1px solid #e5e9ef; color: #26384a; font-weight: 600; }
.pipeline-form .el-select, .pipeline-form .el-input { width: 100%; }
.rule-note { margin: 0; color: #7b8490; font-size: 12px; line-height: 1.7; }
.danger-text { color: #e45656; }
/* 与「小支管信息库」一致：表头与内容居中、表头不换行 */
/deep/ .cud-office-table th .cell,
/deep/ .cud-office-table td .cell { text-align: center; }
/deep/ .cud-office-table th .cell { white-space: nowrap; }
/* 操作列：编辑 / 删除按钮间距加大 */
/deep/ .cud-office-table td .el-button + .el-button { margin-left: 12px; }
</style>
