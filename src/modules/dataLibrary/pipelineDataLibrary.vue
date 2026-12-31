<template>
  <div class="cud-commom-form-style pipeline-data-library-page">
    <div class="cud__scroll--div">
      <el-card>
        <query-form :validate-input="true"
          :key="libraryType"
          :queryFormId="libraryType === 'material' ? 'materialLibrary' : 'operatingConditionLibrary'"
          :queryFields="queryFields"
          :loading="loading"
          :showMoreSetting="false"
          labelWidth="80px"
          @resize="initMaxHeight"
          @submit="search"
          ref="queryForm"
          class="cud-commom-form-search"
        ></query-form>
      </el-card>

      <el-card>
        <div class="table-button library-actions">
          <el-button type="primary" size="small" icon="el-icon-plus" @click="openCreate">新增</el-button>
          <el-button size="small" icon="el-icon-upload2" @click="openImport">导入Excel</el-button>
          <el-button size="small" icon="el-icon-download" @click="downloadTemplate">下载模板</el-button>
          <el-button size="small" icon="el-icon-document" @click="exportExcel">导出Excel</el-button>
          <el-button size="small" type="danger" icon="el-icon-delete" :disabled="!selected.length" @click="removeSelected">批量删除</el-button>
          <input ref="fileInput" type="file" accept=".xls,.xlsx" style="display:none" @change="importExcel">
        </div>
        <el-row class="cud__table--list" :style="{ height: computedTableHeight + 'px' }">
          <el-table
            :data="records"
            v-loading="loading"
            :empty-text="$t('cm.nodata')"
            highlight-current-row
            border
            stripe
            :max-height="computedTableHeight"
            header-row-class-name="cud-office-table-header"
            class="cud-office-table"
            @selection-change="selected = $event"
          >
          <el-table-column type="selection" width="50" align="center"></el-table-column>
          <el-table-column type="index" label="序号" width="60" align="center" :index="indexMethod"></el-table-column>
          <template v-for="column in columns">
            <el-table-column :key="column.prop" :prop="column.prop" :label="column.label" :min-width="column.width || 120" :formatter="column.formatter" align="center" header-align="center" show-overflow-tooltip></el-table-column>
          </template>
          <el-table-column label="操作" width="130" fixed="right" align="center">
            <template slot-scope="scope">
              <el-button type="text" size="small" @click="openEdit(scope.row)">编辑</el-button>
              <el-button type="text" size="small" class="cud-common-operate-delete" @click="removeRow(scope.row)">删除</el-button>
            </template>
          </el-table-column>
          </el-table>
        </el-row>
        <el-row>
        <div class="library-pagination cud-special-pagination cud-special-pagination-button">
          <el-pagination
            background
            layout="total, sizes, prev, pager, next, jumper"
            :current-page="query.current"
            :page-size="query.size"
            :page-sizes="[10, 20, 30, 40]"
            :total="total"
            @size-change="changeSize"
            @current-change="changePage"
          ></el-pagination>
        </div>
        </el-row>
      </el-card>

      <el-dialog :title="editing ? '编辑' : '新增'" :visible.sync="dialogVisible" :width="libraryType === 'material' ? '1000px' : '760px'" :class="{ 'material-library-dialog': libraryType === 'material' }" append-to-body>
        <div v-if="libraryType === 'material'" slot="title" class="material-dialog-title">
          <div class="material-title-icon"><i class="el-icon-collection"></i></div>
          <div>
            <strong>{{ editing ? '编辑材料' : '新增材料' }}</strong>
            <span>{{ form.materialGrade || '材料数据库' }}<template v-if="form.unsNo"> · UNS: {{ form.unsNo }}</template></span>
          </div>
        </div>
        <!-- 弹窗关闭即释放编辑区，避免上次已访问的曲线控件在再次新增时参与全量更新。 -->
        <template v-if="dialogVisible && libraryType === 'material'">
          <el-tabs v-model="materialTab" class="material-editor-tabs" v-loading="materialDetailLoading">
            <el-tab-pane label="基本信息" name="basic">
              <el-form ref="form" :model="form" :rules="materialCreateRules" label-position="top" size="small" class="library-form material-basic-form">
                <section v-for="section in materialBasicSections" :key="section.key" class="material-form-section">
                  <div class="material-section-heading">
                    <span class="material-section-index">{{ section.index }}</span>
                    <div><h3>{{ section.title }}</h3><p>{{ section.description }}</p></div>
                  </div>
                  <el-row :gutter="24" class="material-field-row">
                    <el-col v-for="field in section.fields" :key="field.prop" :xs="24" :sm="field.span === 24 ? 24 : 12" :lg="field.span || 8">
                      <el-form-item :label="field.label" :prop="field.prop">
                        <el-input v-input-check="{ maxLength: 1000, maxBytes: 1000, kind: 'multiline' }" v-if="field.prop === 'remarks'" v-model="form.remarks" type="textarea" :rows="2" placeholder="可填写材料来源、适用条件或其他说明" maxlength="1000"></el-input>
                        <el-input v-input-check="{ maxLength: field.maxLength, maxBytes: field.maxBytes, kind: field.inputKind }" v-else-if="field.type !== 'number'" v-model="form[field.prop]" :placeholder="'请输入' + field.label" :maxlength="field.maxLength"></el-input>
                        <el-input-number v-input-check="{ maxLength: field.maxLength, maxBytes: field.maxBytes, kind: 'number' }" v-else v-model="form[field.prop]" :controls="false" :precision="field.precision === undefined ? 3 : field.precision" placeholder="请输入数值" :maxlength="field.maxLength"></el-input-number>
                      </el-form-item>
                    </el-col>
                  </el-row>
                </section>
              </el-form>
            </el-tab-pane>
            <el-tab-pane label="力学性能（S / Sm / Su / Sy）" name="mechanical" lazy>
              <template v-if="materialTab === 'mechanical'">
                <el-alert type="info" :closable="false" show-icon title="参数按温度维护；温度范围列 -30~40℃ 在该温区内使用同一数值。尺寸/厚度留空表示通用，仅作为默认条件。" class="curve-help"></el-alert>
                <div v-for="property in mechanicalProperties" :key="property.key" class="curve-section">
                  <div class="curve-section-heading">
                    <div><strong>{{ property.title }}</strong><span>{{ property.source }}</span></div>
                    <div class="curve-actions">
                      <el-button size="mini" icon="el-icon-plus" @click="addMechanicalRow(property.key)">添加行</el-button>
                      <el-button size="mini" type="danger" icon="el-icon-delete" :disabled="!curveRows(property.key).length" @click="removeMechanicalRow(property.key)">删除末行</el-button>
                    </div>
                  </div>
                  <div class="curve-table-wrap">
                    <table class="material-curve-table">
                      <thead><tr><th class="condition-column">尺寸/厚度 (mm)</th><th v-for="temperature in mechanicalTemperatures(property)" :key="temperature">{{ temperature }}℃</th></tr></thead>
                      <tbody>
                        <tr v-for="(row, rowIndex) in curveRows(property.key)" :key="property.key + '-' + rowIndex">
                          <td class="condition-column"><el-input v-input-check="{ maxLength: 32, kind: 'expression' }" :value="row && row.sizeCondition" size="mini" placeholder="通用" @input="setSizeCondition(row, $event)" @change="validateSizeCondition(row)" maxlength="32"></el-input></td>
                          <td v-for="temperature in mechanicalTemperatures(property)" :key="temperature"><el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" :value="getCurveCell(row, temperature)" size="mini" :controls="false" :precision="3" placeholder="" @input="setCurveCell(row, temperature, $event)" maxlength="32"></el-input-number></td>
                        </tr>
                        <tr v-if="!curveRows(property.key).length"><td :colspan="mechanicalTemperatures(property).length + 1" class="curve-empty">暂无数据行，点击“添加行”维护</td></tr>
                      </tbody>
                    </table>
                  </div>
                  <div class="curve-preview">
                    <strong>{{ property.title }}预览</strong>
                    <el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" v-model="preview.designTemperature" size="small" :controls="false" :precision="3" placeholder="设计温度(℃)" maxlength="32"></el-input-number>
                    <el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" v-model="preview.thickness" size="small" :controls="false" :precision="3" placeholder="厚度(mm)" maxlength="32"></el-input-number>
                    <el-button size="small" type="primary" @click="previewMechanical(property.key)">计算</el-button>
                    <span>{{ previewResult.mechanical && previewResult.mechanical[property.key] || '输入温度和厚度后查看插值结果' }}</span>
                  </div>
                </div>
              </template>
            </el-tab-pane>
            <el-tab-pane label="热物性（α / k / ρ）" name="thermal" lazy>
              <template v-if="materialTab === 'thermal'">
                <el-alert type="info" :closable="false" show-icon title="按材料温度录入热膨胀系数、导热系数和密度。空单元格表示该温度点没有数据。" class="curve-help"></el-alert>
                <div class="curve-section">
                  <div class="curve-section-heading"><div><strong>热物性</strong><span>α：×10⁻⁶/℃；B：mm/m（20℃基准）；k：W/(m·℃)；ρ：kg/m³</span></div></div>
                  <div class="curve-table-wrap">
                    <table class="material-curve-table">
                      <thead><tr><th class="condition-column">参数</th><th v-for="temperature in thermalAxis" :key="temperature">{{ temperature }}℃</th></tr></thead>
                      <tbody><tr v-for="property in thermalProperties" :key="property.key"><th class="condition-column">{{ property.label }}</th><td v-for="temperature in thermalAxis" :key="temperature"><el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" :value="getThermalCell(property.key, temperature)" size="mini" :controls="false" :precision="3" placeholder="" @input="setThermalCell(property.key, temperature, $event)" maxlength="32"></el-input-number></td></tr></tbody>
                    </table>
                  </div>
                  <div class="curve-preview">
                    <strong>温度插值预览</strong><el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" v-model="preview.designTemperature" size="small" :controls="false" :precision="3" placeholder="设计温度(℃)" maxlength="32"></el-input-number>
                    <el-button size="small" type="primary" @click="previewThermal">计算</el-button><span>{{ previewResult.thermal || '输入温度后查看可用参数' }}</span>
                  </div>
                </div>
              </template>
            </el-tab-pane>
            <el-tab-pane label="弹性模量 E" name="elastic" lazy>
              <template v-if="materialTab === 'elastic'">
                <el-alert type="info" :closable="false" show-icon title="按温度维护弹性模量，单位统一为 Pa；已有数值按 Pa 使用，不换算；温度超出数据范围时不外推。" class="curve-help"></el-alert>
                <div class="curve-section">
                  <div class="curve-section-heading"><div><strong>弹性模量 E（Pa）</strong><span>ASME BPVC Section II Part D · Table TM-1</span></div></div>
                  <div class="curve-table-wrap">
                    <table class="material-curve-table">
                      <thead><tr><th class="condition-column">参数</th><th v-for="temperature in elasticAxis" :key="temperature">{{ temperature }}℃</th></tr></thead>
                      <tbody><tr><th class="condition-column">E (Pa)</th><td v-for="temperature in elasticAxis" :key="temperature"><el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" :value="getElasticCell(temperature)" size="mini" :controls="false" :precision="3" placeholder="" @input="setElasticCell(temperature, $event)" maxlength="32"></el-input-number></td></tr></tbody>
                    </table>
                  </div>
                  <div class="curve-preview">
                    <strong>温度插值预览</strong><el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" v-model="preview.designTemperature" size="small" :controls="false" :precision="3" placeholder="设计温度(℃)" maxlength="32"></el-input-number>
                    <el-button size="small" type="primary" @click="previewElastic">计算</el-button><span>{{ previewResult.elastic || '输入温度后查看插值结果' }}</span>
                  </div>
                </div>
              </template>
            </el-tab-pane>
            <el-tab-pane label="疲劳曲线" name="fatigue" lazy>
              <material-fatigue-curve-editor v-if="materialTab === 'fatigue' && !materialDetailLoading"
                v-model="form.fatigueCurve" :elastic-values="form.elasticModulusCurveValues"></material-fatigue-curve-editor>
            </el-tab-pane>
          </el-tabs>
        </template>
        <el-form v-else-if="dialogVisible" ref="form" :model="form" :rules="operatingRules" label-width="150px" size="small" class="library-form">
          <el-row :gutter="16" class="library-field-row">
            <el-col v-for="field in formFields" :key="field.prop" :span="field.span || 12">
              <el-form-item :label="field.label" :prop="field.prop">
                <el-select v-if="field.type === 'unit'" v-model="form[field.prop]" placeholder="请选择机组" style="width:100%">
                  <el-option label="5号机" :value="5"></el-option>
                </el-select>
                <el-select v-else-if="field.type === 'level'" v-model="form[field.prop]" placeholder="请选择等级" style="width:100%">
                  <el-option label="低" :value="0"></el-option>
                  <el-option label="中" :value="1"></el-option>
                  <el-option label="高" :value="2"></el-option>
                </el-select>
                <el-input v-input-check="{ maxLength: field.maxLength, maxBytes: field.maxBytes, kind: field.inputKind }" v-else-if="field.type !== 'number'" v-model="form[field.prop]" :placeholder="field.placeholder || '请输入'" :maxlength="field.maxLength"></el-input>
                <el-input-number v-input-check="{ maxLength: field.maxLength, maxBytes: field.maxBytes, kind: 'number' }" v-else v-model="form[field.prop]" :controls="false" :min="field.min" :max="field.max" :precision="field.precision === undefined ? 3 : field.precision" style="width:100%" :maxlength="field.maxLength"></el-input-number>
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
        <div slot="footer" class="library-editor-footer">
          <span v-if="libraryType === 'material'" class="material-footer-note">基本信息与各温度参数将一起保存</span>
          <div>
            <el-button size="small" @click="dialogVisible = false">取消</el-button>
            <el-button type="primary" size="small" :loading="saving || materialDetailLoading" :disabled="materialDetailLoading" @click="save">保存</el-button>
          </div>
        </div>
      </el-dialog>
    </div>
  </div>
</template>

<script>
import api from "./api";
import MaterialFatigueCurveEditor from "./components/MaterialFatigueCurveEditor";
import { emptyFatigueCurve } from "./fatigueCurve";
import queryForm from "@/components/common/queryForm";
import { calcHeight, throttle } from "@/utils/funcUtil";

const MATERIAL_FIELDS = [
  { prop: "materialGrade", label: "材料牌号", maxLength: 255, maxBytes: 255 },
  { prop: "unsNo", label: "UNS编号", maxLength: 64, maxBytes: 64 },
  { prop: "category", label: "材料大类", maxLength: 100, maxBytes: 100 },
  { prop: "subcategory", label: "材料子类", maxLength: 100, maxBytes: 100 },
  { prop: "productForm", label: "产品形式", maxLength: 100, maxBytes: 100 },
  { prop: "specificationNo", label: "规范号", maxLength: 100, maxBytes: 100 },
  { prop: "pNo", label: "P-No", maxLength: 50, maxBytes: 50 },
  { prop: "groupNo", label: "Group No.", maxLength: 50, maxBytes: 50 },
  { prop: "tensileStrength", label: "抗拉强度Su(MPa)", type: "number", maxLength: 32 },
  { prop: "yieldStrength", label: "屈服强度Sy(MPa)", type: "number", maxLength: 32 },
  { prop: "elasticModulus", label: "弹性模量E(Pa)", type: "number", maxLength: 32 },
  { prop: "poissonRatio", label: "泊松比", type: "number", maxLength: 32 },
  { prop: "materialDensity", label: "材料密度(kg/m³)", type: "number", maxLength: 32 },
  { prop: "fatigueLimit", label: "材料常温疲劳极限(MPa)", type: "number", maxLength: 32 },
  { prop: "minDesignTemperature", label: "最低设计温度(℃)", type: "number", maxLength: 32 },
  { prop: "maxDesignTemperature", label: "最高设计温度(℃)", type: "number", maxLength: 32 },
  { prop: "remarks", label: "备注", maxLength: 1000, maxBytes: 1000, inputKind: "multiline" }
];
const OPERATING_FIELDS = [
  { prop: "conditionCode", label: "工况编码", maxLength: 255, maxBytes: 255 },
  { prop: "unitNo", label: "所属机组", type: "unit", maxLength: 32 },
  { prop: "annualUnplannedStops", label: "年均非计划停运次数", type: "number", precision: 0, maxLength: 32 },
  { prop: "annualStartStops", label: "年启停次数", type: "number", precision: 0, maxLength: 32 },
  { prop: "periodicOperation", label: "是否有周期性操作", maxLength: 50, maxBytes: 50 },
  { prop: "annualFastValveActions", label: "年快阀动作次数", type: "number", precision: 0, maxLength: 32 },
  { prop: "c2Level", label: "C2 电厂维护计划（含腐蚀管理）有效性", type: "level", maxLength: 32 },
  { prop: "lastInspectionDate", label: "上次探伤日期", maxLength: 50, maxBytes: 50 },
  { prop: "corrosionRate", label: "腐蚀速率(mm/a)", type: "number", maxLength: 32 },
  { prop: "coatingStatus", label: "涂层状态", maxLength: 100, maxBytes: 100 },
  { prop: "chlorideContent", label: "氯离子含量(ppm)", type: "number", maxLength: 32 },
  { prop: "c3Level", label: "C3 是否有周期性操作", type: "level", maxLength: 32 },
  { prop: "dailyLoadFluctuation", label: "日负荷波动率(%)", type: "number", maxLength: 32 },
  { prop: "monthlyStartStop", label: "月度启停次数", type: "number", maxLength: 32 },
  { prop: "remarks", label: "备注", maxLength: 1000, maxBytes: 1000, inputKind: "multiline" }
];
const TEMPERATURE_AXES = {
  s: ["-30~40", 65, 100, 125, 150, 175, 200, 225, 250, 275, 300, 325, 350, 375, 400, 425, 450, 475, 500, 525, 550, 575, 600, 625, 650],
  sm: ["-30~40", 65, 100, 125, 150, 175, 200, 225, 250, 275, 300, 325, 350, 375, 400, 425, 450, 475, 500, 525],
  su: ["-30~40", 100, 150, 200, 250, 300, 325, 350, 375, 400, 425, 450, 475, 500, 525],
  sy: ["-30~40", 65, 100, 125, 150, 175, 200, 225, 250, 275, 300, 325, 350, 375, 400, 425, 450, 475, 500, 525],
  thermal: [20, 50, 75, 100, 125, 150, 175, 200, 225, 250, 275, 300, 325, 350, 375, 400, 425, 450, 475, 500, 525, 550, 575, 600, 625, 650, 675, 700, 725, 750, 775, 800, 825],
  elastic: [-200, -125, -75, 25, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700]
};
const emptyValues = temperatures => temperatures.reduce((result, temperature) => { result[String(temperature)] = null; return result; }, {});
// 表头按单行宽度留出左右内边距，避免中文表头被挤成两行。
const columnMinWidth = label => {
  const width = Array.from(String(label || "")).reduce((sum, char) => sum + (char.charCodeAt(0) > 127 ? 16 : 9), 40);
  return Math.max(100, Math.ceil(width));
};
const newMaterialForm = () => ({
  fatigueCurve: emptyFatigueCurve(),
  mechanicalCurveRows: {
    s: [{ sizeCondition: null, values: emptyValues(TEMPERATURE_AXES.s) }],
    sm: [{ sizeCondition: null, values: emptyValues(TEMPERATURE_AXES.sm) }],
    su: [{ sizeCondition: null, values: emptyValues(TEMPERATURE_AXES.su) }],
    sy: [{ sizeCondition: null, values: emptyValues(TEMPERATURE_AXES.sy) }]
  },
  thermalCurveValues: {
    alpha: emptyValues(TEMPERATURE_AXES.thermal),
    conductivity: emptyValues(TEMPERATURE_AXES.thermal),
    density: emptyValues(TEMPERATURE_AXES.thermal)
  },
  elasticModulusCurveValues: emptyValues(TEMPERATURE_AXES.elastic)
});
const normalizeMaterialForm = source => {
  const parseStructure = value => {
    if (typeof value !== "string") return value;
    try { return JSON.parse(value); } catch (error) { return null; }
  };
  const target = Object.assign(newMaterialForm(), source || {});
  target.mechanicalCurveRows = parseStructure(target.mechanicalCurveRows);
  target.thermalCurveValues = parseStructure(target.thermalCurveValues);
  target.elasticModulusCurveValues = parseStructure(target.elasticModulusCurveValues);
  const blank = newMaterialForm();
  if (!target.mechanicalCurveRows || typeof target.mechanicalCurveRows !== "object") {
    target.mechanicalCurveRows = newMaterialForm().mechanicalCurveRows;
  }
  Object.keys(blank.mechanicalCurveRows).forEach(key => {
    const rows = target.mechanicalCurveRows && target.mechanicalCurveRows[key];
    target.mechanicalCurveRows[key] = (Array.isArray(rows) ? rows : newMaterialForm().mechanicalCurveRows[key]).map(row => ({
      sizeCondition: row && row.sizeCondition || null,
      values: Object.assign({}, emptyValues(TEMPERATURE_AXES[key]), row && row.values || {})
    }));
  });
  if (!target.thermalCurveValues || typeof target.thermalCurveValues !== "object") {
    target.thermalCurveValues = newMaterialForm().thermalCurveValues;
  }
  Object.keys(blank.thermalCurveValues).forEach(key => {
    target.thermalCurveValues[key] = Object.assign({}, emptyValues(TEMPERATURE_AXES.thermal), target.thermalCurveValues && target.thermalCurveValues[key] || {});
  });
  if (!target.elasticModulusCurveValues || typeof target.elasticModulusCurveValues !== "object") {
    target.elasticModulusCurveValues = newMaterialForm().elasticModulusCurveValues;
  }
  target.elasticModulusCurveValues = Object.assign({}, emptyValues(TEMPERATURE_AXES.elastic), target.elasticModulusCurveValues || {});
  target.fatigueCurve = Object.assign(emptyFatigueCurve(), parseStructure(target.fatigueCurve) || {});
  return target;
};

export default {
  name: "PipelineDataLibrary",
  components: { queryForm, MaterialFatigueCurveEditor },
  data() {
    return {
      libraryType: this.$route.meta && this.$route.meta.libraryType || "material",
      query: this.emptyQuery(),
      records: [],
      selected: [],
      total: 0,
      loading: false,
      saving: false,
      dialogVisible: false,
      editing: false,
      form: newMaterialForm(),
      materialTab: "basic",
      materialDetailLoading: false,
      materialDetailRequestId: 0,
      maxTableHeight: 0,
      preview: { designTemperature: null, thickness: null },
      previewResult: { mechanical: {}, thermal: "", elastic: "" },
      materialBaseFields: [
        { prop: "materialGrade", maxLength: 255, maxBytes: 255, label: "材料牌号" }, { prop: "unsNo", maxLength: 64, maxBytes: 64, label: "UNS编号" }, { prop: "category", maxLength: 100, maxBytes: 100, label: "材料大类" },
        { prop: "subcategory", maxLength: 100, maxBytes: 100, label: "材料子类" }, { prop: "productForm", maxLength: 100, maxBytes: 100, label: "产品形式" }, { prop: "specificationNo", maxLength: 100, maxBytes: 100, label: "规范号" },
        { prop: "pNo", maxLength: 50, maxBytes: 50, label: "P-No" }, { prop: "groupNo", maxLength: 50, maxBytes: 50, label: "Group No." }, { prop: "tensileStrength", maxLength: 32, label: "常温抗拉强度 Su (MPa)", type: "number" },
        { prop: "yieldStrength", maxLength: 32, label: "常温屈服强度 Sy (MPa)", type: "number" }, { prop: "elasticModulus", maxLength: 32, label: "常温弹性模量 E (Pa)", type: "number" },
        { prop: "poissonRatio", maxLength: 32, label: "泊松比", type: "number" }, { prop: "materialDensity", maxLength: 32, label: "常温密度 ρ (kg/m³)", type: "number" },
        { prop: "fatigueLimit", maxLength: 32, label: "材料常温疲劳极限 (MPa)", type: "number" }, { prop: "minDesignTemperature", maxLength: 32, label: "最低设计温度 (℃)", type: "number" },
        { prop: "maxDesignTemperature", maxLength: 32, label: "最高设计温度 (℃)", type: "number" }, { prop: "remarks", maxLength: 1000, maxBytes: 1000, label: "备注", span: 24 }
      ],
      mechanicalProperties: [
        { key: "s", title: "最大许用应力 S (MPa)", source: "ASME II-D Table 1A / 1B", temperatures: TEMPERATURE_AXES.s },
        { key: "sm", title: "设计应力强度 Sm (MPa)", source: "ASME II-D Table 5A / 5B", temperatures: TEMPERATURE_AXES.sm },
        { key: "su", title: "抗拉强度 Su (MPa)", source: "ASME II-D Table U", temperatures: TEMPERATURE_AXES.su },
        { key: "sy", title: "屈服强度 Sy (MPa)", source: "ASME II-D Table Y", temperatures: TEMPERATURE_AXES.sy }
      ],
      thermalProperties: [
        { key: "alpha", label: "热膨胀系数 α (×10⁻⁶/℃)", precision: 5 },
        { key: "expansion", label: "线膨胀量 B (mm/m，20℃基准)", precision: 5 },
        { key: "conductivity", label: "导热系数 k (W/(m·℃))", precision: 5 },
        { key: "density", label: "密度 ρ (kg/m³)", precision: 3 }
      ],
      thermalTemperatures: TEMPERATURE_AXES.thermal,
      elasticTemperatures: TEMPERATURE_AXES.elastic
    };
  },
  computed: {
    thermalAxis() {
      const values = this.form && this.form.thermalCurveValues || {};
      return this.mergeTemperatureAxis(this.thermalTemperatures, Object.keys(values).map(key => values[key]));
    },
    elasticAxis() {
      return this.mergeTemperatureAxis(this.elasticTemperatures, [this.form && this.form.elasticModulusCurveValues]);
    },
    // 运行工况新增和编辑都校验匹配标识，其他业务字段仍保持可选。
    operatingRules() {
      if (this.libraryType !== "operating") return {};
      return {
        conditionCode: [{ required: true, whitespace: true, message: "请输入工况编码", trigger: "blur" }],
        unitNo: [{ required: true, type: "number", message: "请选择所属机组", trigger: "change" }]
      };
    },
    // 材料必填限制仍仅用于新增，保持已有材料编辑规则。
    materialCreateRules() {
      if (this.libraryType !== "material" || this.editing) return {};
      return {
        materialGrade: [{ required: true, whitespace: true, message: "请输入材料牌号", trigger: "blur" }],
        subcategory: [{ required: true, whitespace: true, message: "请输入材料子类", trigger: "blur" }]
      };
    },
    // 仅调整基础字段的展示分组，字段名称、数值精度及保存请求保持原有契约。
    materialBasicSections() {
      return [
        { key: "identity", index: "01", title: "材料标识", description: "维护材料牌号、分类及规范信息", keys: ["materialGrade", "unsNo", "category", "subcategory", "productForm", "specificationNo", "pNo", "groupNo"] },
        { key: "properties", index: "02", title: "常温性能", description: "按字段标注的单位填写材料性能参数", keys: ["tensileStrength", "yieldStrength", "elasticModulus", "poissonRatio", "materialDensity", "fatigueLimit"] },
        { key: "conditions", index: "03", title: "适用温度与备注", description: "维护设计温度范围及补充说明", keys: ["minDesignTemperature", "maxDesignTemperature", "remarks"] }
      ].map(section => Object.assign({}, section, {
        fields: section.keys.map(key => this.materialBaseFields.find(field => field.prop === key))
      }));
    },
    fields() { return this.libraryType === "material" ? MATERIAL_FIELDS : OPERATING_FIELDS; },
    columns() {
      return this.fields.map(item => ({
        prop: item.prop,
        label: item.label,
        width: columnMinWidth(item.label),
        formatter: item.prop === "unitNo" ? this.formatUnitNo : (item.type === "number" ? this.formatNumber : undefined)
      }));
    },
    formFields() { return this.fields; },
    pageTitle() { return this.libraryType === "material" ? "材料信息库" : "运行工况库"; },
    computedTableHeight() { return this.maxTableHeight; },
    queryFields() {
      if (this.libraryType === "operating") {
        return [
          { name: "conditionCode", maxLength: 255, maxBytes: 255, label: "工况编码", value: "", type: "input", display: true, order: 1 },
          { name: "unitNo", maxLength: 255, label: "所属机组", value: "", type: "select", display: true, order: 2, fieldMap: [{ label: "5号机", value: 5 }] }
        ];
      }
      return [
        { name: "materialGrade", maxLength: 255, maxBytes: 255, label: "材料牌号", value: "", type: "input", display: true, order: 1 },
        { name: "unsNo", maxLength: 64, maxBytes: 64, label: "UNS编号", value: "", type: "input", display: true, order: 2 },
        { name: "category", maxLength: 100, maxBytes: 100, label: "材料大类", value: "", type: "input", display: true, order: 3 }
      ];
    }
  },
  watch: {
    dialogVisible(visible) {
      if (!visible) {
        // 已关闭的详情请求不得回填到下次新增或编辑会话中。
        this.materialDetailRequestId += 1;
        this.materialDetailLoading = false;
      }
    },
    "$route.path"() {
      this.switchType();
      this.$nextTick(this.initMaxHeight);
    }
  },
  mounted() {
    this.switchType();
    this.initMaxHeight();
    this.throttleFunc = throttle(this.initMaxHeight, 500);
    window.addEventListener("resize", this.throttleFunc);
  },
  beforeDestroy() {
    this.materialDetailRequestId += 1;
    window.removeEventListener("resize", this.throttleFunc);
  },
  methods: {
    /** 展示已导入的原始温度档位，避免固定表头隐藏原型数据；不重采样或改写数值。 */
    mergeTemperatureAxis(defaults, curves) {
      const keys = new Set((defaults || []).map(String));
      (curves || []).forEach(values => Object.keys(values || {}).forEach(key => keys.add(key)));
      return Array.from(keys).sort((a,b) => {
        const numeric = value => Number(String(value).split("~")[0]);
        return numeric(a) - numeric(b);
      });
    },
    mechanicalTemperatures(property) {
      return this.mergeTemperatureAxis(property.temperatures, this.curveRows(property.key).map(row => row.values));
    },
    // 机组编号仅在列表展示时转换名称，筛选和保存仍使用数字编号。
    formatUnitNo(row, column, value) {
      return value === null || value === undefined || value === "" ? "-" : value + "号机";
    },
    // 页面统一保留三位小数，接口和保存数据仍保留原始精度。
    formatNumber(row, column, value) {
      if (value === null || value === undefined || value === "") return "-";
      const number = Number(value);
      return Number.isFinite(number) ? number.toFixed(3) : value;
    },
    emptyQuery() { return { current: 1, size: 10, materialGrade: "", unsNo: "", category: "", conditionCode: "", unitNo: null }; },
    initMaxHeight() { calcHeight(this); },
    indexMethod(index) { return (this.query.current - 1) * this.query.size + index + 1; },
    switchType() { this.libraryType = this.$route.meta && this.$route.meta.libraryType || (this.$route.path.indexOf("operating") >= 0 ? "operating" : "material"); this.query = this.emptyQuery(); this.selected = []; this.load(); },
    load() {
      this.loading = true;
      api.page(this.libraryType, this.query).then(res => {
        const data = res && res.data && res.data.data;
        this.records = data && data.records || [];
        this.total = data && data.total || 0;
      }).catch(() => { this.$message.error("查询失败，请稍后重试"); }).finally(() => { this.loading = false; });
    },
    search(form) {
      const next = this.emptyQuery();
      next.size = this.query.size;
      if (form && typeof form === "object") {
        ["materialGrade", "unsNo", "category", "conditionCode"].forEach(key => {
          if (form[key] !== undefined && form[key] !== null) next[key] = String(form[key]).trim();
        });
        if (form.unitNo !== undefined && form.unitNo !== "" && form.unitNo !== null) next.unitNo = form.unitNo;
      }
      this.query = next;
      this.load();
    },
    reset() { this.query = this.emptyQuery(); this.load(); },
    changeSize(size) { this.query.size = size; this.query.current = 1; this.load(); },
    changePage(page) { this.query.current = page; this.load(); },
    openCreate() {
      this.materialDetailRequestId += 1;
      this.materialDetailLoading = false;
      this.editing = false;
      this.materialTab = "basic";
      this.form = this.libraryType === "material" ? newMaterialForm() : {};
      this.resetPreview();
      this.dialogVisible = true;
    },
    openEdit(row) {
      if (this.libraryType !== "material") {
        this.editing = true;
        this.form = Object.assign({}, row);
        this.dialogVisible = true;
        return;
      }
      // 先用列表行打开弹窗，基础信息可立即展示；曲线大字段在后台详情请求完成后再替换。
      const requestId = ++this.materialDetailRequestId;
      this.editing = true;
      this.materialTab = "basic";
      this.form = normalizeMaterialForm(row);
      this.resetPreview();
      this.dialogVisible = true;
      this.materialDetailLoading = true;
      api.find("material", row.id).then(res => {
        if (requestId !== this.materialDetailRequestId) return;
        const result = res && res.data && res.data.data;
        if (!result) throw new Error("材料记录不存在");
        this.form = normalizeMaterialForm(result);
        this.resetPreview();
      }).catch(error => {
        if (requestId === this.materialDetailRequestId) this.$message.error(error.message || "材料详情查询失败");
      }).finally(() => {
        if (requestId === this.materialDetailRequestId) this.materialDetailLoading = false;
      });
    },
    curveRows(key) { return this.form.mechanicalCurveRows && this.form.mechanicalCurveRows[key] || []; },
    setSizeCondition(row, value) {
      if (row) this.$set(row, "sizeCondition", value);
    },
    getCurveCell(row, temperature) {
      return row && row.values ? row.values[temperature] : null;
    },
    setCurveCell(row, temperature, value) {
      if (!row) return;
      if (!row.values || typeof row.values !== "object") this.$set(row, "values", {});
      this.$set(row.values, temperature, value);
    },
    getThermalCell(key, temperature) {
      const values = this.form && this.form.thermalCurveValues && this.form.thermalCurveValues[key];
      return values ? values[temperature] : null;
    },
    setThermalCell(key, temperature, value) {
      if (!this.form.thermalCurveValues || typeof this.form.thermalCurveValues !== "object") this.$set(this.form, "thermalCurveValues", {});
      if (!this.form.thermalCurveValues[key] || typeof this.form.thermalCurveValues[key] !== "object") this.$set(this.form.thermalCurveValues, key, {});
      this.$set(this.form.thermalCurveValues[key], temperature, value);
    },
    getElasticCell(temperature) {
      return this.form && this.form.elasticModulusCurveValues ? this.form.elasticModulusCurveValues[temperature] : null;
    },
    setElasticCell(temperature, value) {
      if (!this.form.elasticModulusCurveValues || typeof this.form.elasticModulusCurveValues !== "object") this.$set(this.form, "elasticModulusCurveValues", {});
      this.$set(this.form.elasticModulusCurveValues, temperature, value);
    },
    addMechanicalRow(key) {
      this.$set(this.form.mechanicalCurveRows, key, this.curveRows(key).concat([{ sizeCondition: null, values: emptyValues(TEMPERATURE_AXES[key]) }]));
    },
    removeMechanicalRow(key) {
      const rows = this.curveRows(key);
      if (!rows.length) return;
      this.form.mechanicalCurveRows[key] = rows.slice(0, -1);
    },
    validateSizeCondition(row) {
      const value = (row.sizeCondition || "").trim();
      if (value && !/^(<=|>=|<|>|=)\s*\d+(\.\d+)?$/.test(value)) {
        this.$message.warning("尺寸/厚度仅填写比较条件，例如 >20、>=20、<=20 或 =20");
        row.sizeCondition = null;
      } else {
        row.sizeCondition = value || null;
      }
    },
    resetPreview() {
      this.preview = { designTemperature: null, thickness: null };
      this.previewResult = { mechanical: {}, thermal: "", elastic: "" };
    },
    setMechanicalPreview(key, value) {
      if (!this.previewResult) this.$set(this, "previewResult", { mechanical: {}, thermal: "", elastic: "" });
      if (!this.previewResult.mechanical) this.$set(this.previewResult, "mechanical", {});
      this.$set(this.previewResult.mechanical, key, value);
    },
    interpolateCurve(values, temperature) {
      if (temperature === null || temperature === undefined || temperature === "") return null;
      const target = Number(temperature);
      if (!Number.isFinite(target)) return null;
      const rangeKey = Object.keys(values || {}).find(key => key.indexOf("~") >= 0 && values[key] !== null && values[key] !== undefined && values[key] !== "");
      let rangePoint = null;
      if (rangeKey) {
        const bounds = rangeKey.split("~").map(Number);
        rangePoint = { temperature: bounds[1], value: Number(values[rangeKey]) };
        if (target >= bounds[0] && target <= bounds[1]) return rangePoint.value;
        if (target < bounds[0]) return null;
      }
      const pointSet = Object.keys(values || {})
        .filter(key => key.indexOf("~") < 0)
        .map(key => ({ temperature: Number(key), value: values[key] }))
        .filter(point => Number.isFinite(point.temperature) && point.value !== null && point.value !== undefined && point.value !== "")
        .concat(rangePoint ? [rangePoint] : [])
        .sort((a, b) => a.temperature - b.temperature)
        .filter((point, index, points) => index === 0 || point.temperature !== points[index - 1].temperature);
      if (!pointSet.length) return null;
      if (pointSet.some(point => point.temperature === target)) return pointSet.find(point => point.temperature === target).value;
      const lower = pointSet.filter(point => point.temperature < target).pop();
      const upper = pointSet.find(point => point.temperature > target);
      if (!lower || !upper) return null;
      return Number(lower.value) + (Number(upper.value) - Number(lower.value)) * (target - lower.temperature) / (upper.temperature - lower.temperature);
    },
    previewMechanical(key) {
      const rows = this.curveRows(key);
      const thickness = Number(this.preview.thickness);
      if (!Number.isFinite(thickness) || thickness <= 0) { this.setMechanicalPreview(key, "请输入有效厚度"); return; }
      const matching = rows.filter(row => this.matchesSizeCondition(row.sizeCondition, thickness));
      const generic = rows.find(row => !row.sizeCondition);
      const selected = matching.length === 1 ? matching[0] : (matching.length > 1 ? null : generic);
      if (!selected) { this.setMechanicalPreview(key, matching.length > 1 ? "尺寸条件重叠，无法唯一选择" : "没有匹配的尺寸条件或通用行"); return; }
      const result = this.interpolateCurve(selected.values, this.preview.designTemperature);
      this.setMechanicalPreview(key, result === null ? "温度超出数据范围或缺少相邻温度数据" : `${key.toUpperCase()} (${this.preview.designTemperature}℃) = ${result.toFixed(3)} MPa`);
    },
    matchesSizeCondition(condition, thickness) {
      if (!condition) return false;
      const match = condition.match(/^(<=|>=|<|>|=)\s*(\d+(?:\.\d+)?)$/);
      if (!match) return false;
      const limit = Number(match[2]);
      return { "<": thickness < limit, "<=": thickness <= limit, ">": thickness > limit, ">=": thickness >= limit, "=": thickness === limit }[match[1]];
    },
    previewThermal() {
      const temperature = this.preview.designTemperature;
      const values = this.form.thermalCurveValues;
      const alpha = this.interpolateCurve(values.alpha, temperature);
      const conductivity = this.interpolateCurve(values.conductivity, temperature);
      const density = this.interpolateCurve(values.density, temperature);
      this.previewResult.thermal = [alpha === null ? null : `α ${alpha.toFixed(3)} ×10⁻⁶/℃`, conductivity === null ? null : `k ${conductivity.toFixed(3)} W/(m·℃)`, density === null ? null : `ρ ${density.toFixed(3)} kg/m³`].filter(Boolean).join("；") || "该温度附近没有可插值数据";
    },
    previewElastic() {
      const result = this.interpolateCurve(this.form.elasticModulusCurveValues, this.preview.designTemperature);
      this.previewResult.elastic = result === null ? "温度超出数据范围或缺少相邻温度数据" : `E (${this.preview.designTemperature}℃) = ${result.toFixed(3)} Pa`;
    },
    save() {
      if (this.saving || this.materialDetailLoading) return;
      if (this.libraryType === "operating" || (this.libraryType === "material" && !this.editing)) {
        this.$refs.form.validate(valid => {
          if (valid) {
            this.persistForm();
          } else {
            // 用户可能在曲线页签保存，校验失败时回到基本信息展示具体缺失项。
            if (this.libraryType === "material") this.materialTab = "basic";
            this.$message.warning(this.libraryType === "material" ? "请填写材料牌号和材料子类" : "请填写工况编码和所属机组");
          }
        });
        return;
      }
      this.persistForm();
    },
    /** 校验通过后按原有协议提交整份材料或运行工况表单。 */
    persistForm() {
      if (this.saving) return;
      this.saving = true;
      const request = this.editing ? api.update(this.libraryType, this.form) : api.create(this.libraryType, this.form);
      request.then(res => {
        if (res.data && res.data.code === 0) { this.$message.success("保存成功"); this.dialogVisible = false; this.load(); }
        else this.$message.error(res.data && res.data.msg || "保存失败");
      }).catch(() => { this.$message.error("保存失败，请稍后重试"); }).finally(() => { this.saving = false; });
    },
    removeRow(row) { this.removeIds([row.id]); },
    removeSelected() { this.removeIds(this.selected.map(row => row.id)); },
    removeIds(ids) {
      this.$confirm("删除后记录将不再出现在列表中，是否继续？", "提示", { type: "warning" }).then(() => api.remove(this.libraryType, { ids: ids })).then(res => {
        if (res.data && res.data.code === 0) { this.$message.success("删除成功"); this.load(); this.selected = []; }
        else this.$message.error(res.data && res.data.msg || "删除失败");
      }).catch(() => {});
    },
    openImport() { this.$refs.fileInput.value = ""; this.$refs.fileInput.click(); },
    importExcel(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const data = new FormData(); data.append("file", file);
      api.importExcel(this.libraryType, data).then(res => {
        if (res.data && res.data.code === 0) { this.$message.success("导入成功，共导入" + res.data.data + "条"); this.load(); }
        else this.$message.error(res.data && res.data.msg || "导入失败");
      }).catch(() => { this.$message.error("导入失败，请检查Excel格式"); });
    },
    downloadTemplate() { api.template(this.libraryType).then(res => this.downloadBlob(res, this.pageTitle + "导入模板.xlsx")); },
    exportExcel() { api.exportExcel(this.libraryType, this.query).then(res => this.downloadBlob(res, this.pageTitle + ".xlsx")); },
    downloadBlob(res, name) {
      const blob = new Blob([res.data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = name; link.style.display = "none";
      document.body.appendChild(link); link.click(); document.body.removeChild(link); URL.revokeObjectURL(link.href);
    }
  }
};
</script>

<style lang="less" scoped>
.el-card.is-always-shadow { margin-left: 15px; }
/deep/ .el-button--text { user-select: unset; }
.table-button { text-align: right; }
/deep/ .el-form-item__label { white-space: nowrap; }
/deep/ .cud-commom-form-search .el-form-item { display: flex; align-items: center; padding-right: 12px; }
/deep/ .cud-commom-form-search .el-form-item__label { width: 120px !important; flex: 0 0 120px; float: none; padding-right: 4px; line-height: 32px; flex-shrink: 0; justify-content: flex-start; text-align: left; }
/deep/ .cud-commom-form-search .el-form-item__content { margin-left: 0 !important; flex: none; float: none; width: 50%; max-width: 220px; min-width: 0; }
/deep/ .cud-commom-form-search .el-input,
/deep/ .cud-commom-form-search .el-select { width: 100%; }
/deep/ .el-card:first-child .el-card__body { padding-left: 10px; padding-right: 10px; }
.pipeline-data-library-page { padding-bottom: 20px; }
.library-actions { text-align: right; margin-bottom: 12px; }
.library-pagination { padding: 16px 0 4px; text-align: right; }
.library-field-row { display:flex; flex-wrap:wrap; }
.library-field-row::before, .library-field-row::after { display:none; }
.library-form /deep/ .el-form-item__error { position:absolute; top:100%; left:0; padding-top:4px; line-height:16px; }
.library-form /deep/ .el-input-number { text-align: left; }
.library-form /deep/ .el-input-number .el-input__inner { text-align: left; }
/deep/ .cud-office-table th > .cell,
/deep/ .cud-office-table td > .cell { display: block; text-align: center; }
/deep/ .cud-office-table th > .cell { white-space: nowrap; word-break: keep-all; }
.library-editor-footer { display:flex; align-items:center; justify-content:flex-end; }
/* 弹窗容器：固定高度，三段 flex 布局 —— 整条高度链必须所有环节都是 flex + min-height:0 才能正确出滚动条 */
.material-library-dialog /deep/ .el-dialog {
  display:flex; flex-direction:column;
  height:78vh;
  background:#fff;
  border-radius:12px;
  overflow:hidden;
  /* 让 el-dialog 不要被 width:100% 和 margin 干扰实际宽度 */
  width:1000px !important;
  margin:auto !important;
}
/* el-dialog 还有一个 wrapper 层，也要保证它不干扰 flex */
.material-library-dialog /deep/ .el-dialog__wrapper { align-items:center; }

.material-library-dialog /deep/ .el-dialog__header {
  padding:6px 20px;
  border-bottom:1px solid #e5eaf1;
  background:#fff;
  flex-shrink:0;
  margin:0;               /* 去掉 el-dialog 默认的 margin-right:0 */
  display:flex;
  align-items:center;
}
.material-library-dialog /deep/ .el-dialog__headerbtn { top:12px; right:16px; }

/* body 是 flex 中间段，但 body 本身不滚，tabs content 才滚 —— 这样 tab header 固定 */
.material-library-dialog /deep/ .el-dialog__body {
  flex:1 1 auto;
  min-height:0;           /* 关键：允许 body 被压缩 */
  padding:0;              /* body 自己没有 padding，让 tabs 统一处理 */
  overflow:hidden;
  display:flex;
  flex-direction:column;
}

.material-library-dialog /deep/ .el-dialog__footer {
  padding:10px 20px;
  border-top:1px solid #e5eaf1;
  background:#fff;
  flex-shrink:0;
  margin:0;
}

/* 标题区 */
.material-dialog-title { display:flex; align-items:center; }
.material-title-icon { width:32px; height:32px; margin-right:10px; border-radius:7px; background:#edf3fc; color:#315c98; display:flex; align-items:center; justify-content:center; font-size:16px; flex-shrink:0; }
.material-dialog-title > div:last-child { min-width:0; }
.material-dialog-title strong { display:block; color:#263449; font-size:15px; line-height:22px; font-weight:600; }
.material-dialog-title span { display:block; color:#8491a3; font-size:12px; line-height:16px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }

/* ======= Tabs —— 整条高度链都必须 min-height:0 ======= */
.material-editor-tabs {
  width:100%;
  flex:1 1 auto;
  min-height:0;           /* 关键：否则 tabs 会撑破 body */
  display:flex;
  flex-direction:column;
  padding:4px 20px 8px;   /* 统一的左右内边距，覆盖 body padding:0 */
  box-sizing:border-box;
  overflow:hidden;
}
.material-editor-tabs /deep/ .el-tabs {
  flex:1 1 auto;
  min-height:0;
  display:flex;
  flex-direction:column;
}
.material-editor-tabs /deep/ .el-tabs__header {
  margin:0;
  padding-top:0;
  flex-shrink:0;
}
.material-editor-tabs /deep/ .el-tabs__item { height:36px; line-height:36px; font-weight:500; font-size:14px; }
.material-editor-tabs /deep/ .el-tabs__nav-wrap::after { height:1px; background:#e5eaf1; }
/* __content 是唯一滚动容器 —— 超出这里就出滚动条 */
.material-editor-tabs /deep/ .el-tabs__content {
  flex:1 1 auto;
  min-height:0;
  overflow-y:auto;
  overflow-x:hidden;
  padding-top:8px;
}
/* pane 高度自然撑开，不要 height:100% 把自己卡死 */
.material-editor-tabs /deep/ .el-tab-pane {
  min-height:0;
  overflow:visible;
}

/* 基本信息卡片 */
.material-basic-form { padding-bottom:8px; }
.material-form-section {
  padding:16px 20px 4px;
  margin-bottom:12px;
  background:#fff;
  border:1px solid #e8edf4;
  border-radius:10px;
  box-shadow:0 1px 3px rgba(25,47,80,.04);
}
.material-section-heading { display:flex; align-items:center; margin-bottom:14px; }
.material-section-index {
  display:flex; align-items:center; justify-content:center;
  width:26px; height:26px; margin-right:8px;
  border-radius:5px; background:#eef3fa; color:#416695;
  font-size:11px; font-weight:600;
}
.material-section-heading h3 { margin:0; color:#2c3e55; font-size:14px; line-height:20px; font-weight:600; }
.material-section-heading p { margin:2px 0 0; color:#8a96a6; font-size:12px; line-height:16px; }

/* 关键：消除 el-row 自带的 gutter 负 margin，它是整个弹窗横向滚动条的根因 */
.material-field-row {
  display:flex; flex-wrap:wrap;
  margin-left:0 !important;
  margin-right:0 !important;
}
.material-field-row::before,
.material-field-row::after { display:none; }
.material-field-row /deep/ .el-col { padding-left:12px; padding-right:12px; }

/* 表单元素 */
.material-basic-form /deep/ .el-form-item { margin-bottom:16px; }
.material-basic-form /deep/ .el-form-item__label {
  float:none; display:block; padding:0 0 6px;
  color:#536174; font-size:13px; line-height:18px; font-weight:500;
}
.material-basic-form /deep/ .el-form-item__content { margin-left:0; line-height:34px; }
.material-basic-form /deep/ .el-form-item__error { position:absolute; top:100%; left:0; padding-top:4px; line-height:14px; }
.material-basic-form /deep/ .el-input-number { width:100%; line-height:32px; }
.material-basic-form /deep/ .el-input__inner {
  height:34px; line-height:34px; padding:0 10px;
  border-color:#dce3ed; border-radius:5px; color:#303f53; font-size:13px;
}
.material-basic-form /deep/ .el-textarea__inner {
  padding:8px 10px; border-color:#dce3ed; border-radius:5px;
  font-family:inherit; font-size:13px;
}
.material-basic-form /deep/ .el-input__inner:hover,
.material-basic-form /deep/ .el-textarea__inner:hover { border-color:#a9bbd1; }
.material-basic-form /deep/ .el-input__inner:focus,
.material-basic-form /deep/ .el-textarea__inner:focus { border-color:#416fa8; box-shadow:0 0 0 2px rgba(65,111,168,.08); }

/* footer */
.material-library-dialog .library-editor-footer { justify-content:space-between; max-width:none; }
.material-footer-note { color:#8a96a6; font-size:12px; }
.material-library-dialog .library-editor-footer .el-button { min-width:80px; }
/* 仅 table 内容居中，section heading / preview / help 等保持原有布局不变 */
.curve-help { margin-bottom:6px; }
.curve-section { margin:0 0 8px; border:1px solid #ebeef5; border-radius:4px; background:#fff; }
/* heading 上下 padding 从 8px 缩到 6px，更紧凑 */
.curve-section-heading { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:6px 14px; background:#f7f9fc; border-bottom:1px solid #ebeef5; }
.curve-section-heading > div:first-child { display:flex; flex-direction:column; gap:2px; }
.curve-section-heading strong { color:#303133; font-size:14px; }
.curve-section-heading span { color:#909399; font-size:12px; }
.curve-actions { display:flex; gap:8px; flex-shrink:0; }
.curve-table-wrap { width:100%; overflow:auto; }
/* table 内部：th/td 已经有 text-align:center，只需 input-number 也居中 */
.material-curve-table { width:max-content; min-width:100%; border-collapse:collapse; font-size:12px; }
.material-curve-table th,.material-curve-table td { min-width:92px; padding:4px 6px; border-right:1px solid #ebeef5; border-bottom:1px solid #ebeef5; text-align:center; white-space:nowrap; }
.material-curve-table th { color:#606266; background:#fafafa; font-weight:600; }
.material-curve-table .condition-column { position:sticky; left:0; z-index:1; min-width:150px; background:#fff; }
.material-curve-table thead .condition-column { z-index:2; }
.material-curve-table /deep/ .el-input,.material-curve-table /deep/ .el-input-number { width:100px; }
/* table 内 input-number 居中显示 —— 这才是 table 内容居中 */
.material-curve-table /deep/ .el-input-number .el-input__inner { padding-left:5px; padding-right:5px; text-align:center; }
/* curve-preview 保持原来 flex-wrap 默认左对齐 */
.curve-preview { display:flex; align-items:center; flex-wrap:wrap; gap:10px; padding:10px 14px; }
.curve-preview strong { margin-right:4px; color:#606266; }
.curve-preview > span { color:#606266; line-height:1.5; }
.curve-empty { color:#909399; padding:16px !important; }
@media (max-width:768px) {
  .curve-section-heading { align-items:flex-start; flex-direction:column; }
  .curve-preview { align-items:flex-start; }
  .material-library-dialog /deep/ .el-dialog__header { padding:14px 16px; }
  .material-library-dialog /deep/ .el-dialog__body { padding:0 12px; }
  .material-library-dialog /deep/ .el-dialog__footer { padding:12px 16px; }
  .material-form-section { padding:16px 16px 0; }
  .material-footer-note { max-width:45%; line-height:18px; }
}
</style>
