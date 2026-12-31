<template>
  <div class="cud-commom-form-style lof-operating-condition-page">
    <div class="cud__scroll--div">
      <el-card>
        <query-form
          ref="queryForm"
          queryFormId="lofOperatingConditionLibrary"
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
        <div class="table-button lof-condition-actions">
          <el-button type="primary" size="small" icon="el-icon-plus" @click="openCreate">新增</el-button>
          <el-button size="small" icon="el-icon-upload2" @click="openImport">导入Excel</el-button>
          <el-button size="small" icon="el-icon-download" title="每行填写一种运行工况，同一跨距的多种工况请分行填写" @click="downloadTemplate">下载模板</el-button>
          <el-button size="small" icon="el-icon-document" @click="exportExcel">导出Excel</el-button>
        </div>
        <el-row class="cud__table--list" :style="{ height: computedTableHeight + 'px' }">
          <el-table :data="records" v-loading="loading" border stripe class="cud-office-table"
            :max-height="computedTableHeight">
          <el-table-column prop="segmentNo" label="跨距编号" min-width="140" fixed="left" align="center"></el-table-column>
          <el-table-column prop="unitNo" label="机组" width="90" align="center"></el-table-column>
          <el-table-column prop="systemCode" label="系统" width="100" align="center"></el-table-column>
          <el-table-column prop="operatingCondition" label="运行工况" min-width="220" align="center" show-overflow-tooltip>
            <template slot-scope="{ row }">{{ conditionOptions[row.operatingCondition] || row.legacyCondition || "待确认" }}</template>
          </el-table-column>
          <el-table-column prop="operatingTemperatureC" label="运行温度（℃）" min-width="150" align="center"></el-table-column>
          <el-table-column prop="operatingPressureMpa" label="运行压力（MPa）" min-width="160" align="center"></el-table-column>
          <el-table-column prop="mediumType" label="介质类型（自动）" min-width="160" align="center"></el-table-column>
          <el-table-column prop="mediumDensityKgM3" label="介质密度（kg/m³，自动）" min-width="210" align="center"></el-table-column>
          <el-table-column prop="massFlowKgS" label="质量流量（kg/s）" min-width="170" align="center"></el-table-column>
          <el-table-column prop="operatingVelocityMS" label="运行流速（m/s，自动）" min-width="210" align="center"></el-table-column>
          <el-table-column prop="fluidKineticEnergy" label="流体动能ρv²（自动）" min-width="200" align="center"></el-table-column>
          <el-table-column prop="dynamicViscosityPaS" label="动力粘度系数（Pa·s）" min-width="170" align="center"></el-table-column>
          <el-table-column prop="maxFluidKineticEnergy" label="工艺流体最大动能（自动）" min-width="230" align="center"></el-table-column>
          <el-table-column prop="historicalVibrationFeedback" label="类似管道振动经验反馈" min-width="190" align="center" show-overflow-tooltip></el-table-column>
          <el-table-column prop="gasMolecularWeightGMol" label="气体分子量（g/mol）" min-width="190" align="center"></el-table-column>
          <el-table-column prop="specificHeatRatio" label="比热容γ（自动）" min-width="170" align="center"></el-table-column>
          <el-table-column prop="fluidBulkModulusPa" label="流体体积模量（自动）" min-width="200" align="center"></el-table-column>
          <el-table-column label="操作" width="105" fixed="right" align="center">
            <template slot-scope="scope">
              <el-button type="text" size="small" @click="openEdit(scope.row)">编辑</el-button>
              <el-button type="text" size="small" class="cud-common-operate-delete" @click="remove(scope.row)">删除</el-button>
            </template>
          </el-table-column>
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
    <input ref="fileInput" type="file" accept=".xls,.xlsx" hidden @change="importFile">
    <el-dialog :title="editing ? '编辑LOF工况' : '新增LOF工况'" :visible.sync="dialogVisible" width="760px" append-to-body :close-on-click-modal="false">
      <el-form v-if="dialogVisible" ref="form" :model="form" label-position="top" size="small">
        <el-form-item label="关联跨距" required>
          <el-select v-model="form.basicInfoId" filterable remote clearable :remote-method="searchBasicInfo" :loading="basicLoading" :disabled="editing" placeholder="输入跨距编号搜索" style="width:100%">
            <el-option v-for="item in basicOptions" :key="item.id" :label="basicLabel(item)" :value="item.id"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="运行工况" required>
          <el-select v-model="form.operatingCondition" placeholder="请选择运行工况" style="width:100%">
            <el-option v-for="(item, code) in conditionOptions" :key="code" :label="item" :value="code"></el-option>
          </el-select>
        </el-form-item>
        <el-row :gutter="18">
          <el-col :span="12"><el-form-item label="运行温度（℃）"><el-input v-model="form.operatingTemperatureC" v-input-check="{ maxLength: 32, kind: 'number' }" maxlength="32" clearable></el-input></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="运行压力（MPa）"><el-input v-model="form.operatingPressureMpa" v-input-check="{ maxLength: 32, kind: 'number' }" maxlength="32" clearable></el-input></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="质量流量（kg/s）"><el-input v-model="form.massFlowKgS" v-input-check="{ maxLength: 32, kind: 'number' }" maxlength="32" clearable></el-input></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="气体分子量（g/mol）"><el-input v-model="form.gasMolecularWeightGMol" v-input-check="{ maxLength: 32, kind: 'number' }" maxlength="32" clearable></el-input></el-form-item></el-col>
        </el-row>
        <el-alert title="其他字段按工作簿规则由基础数据带出、系统计算或关联历史记录，本页面只读展示。" type="info" :closable="false" show-icon></el-alert>
      </el-form>
      <div slot="footer">
        <el-button size="small" @click="dialogVisible=false">取消</el-button>
        <el-button size="small" type="primary" :loading="saving" @click="save">保存</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import api from "./api/lofOperatingCondition";
import { saveAs } from "file-saver";
import queryForm from "@/components/common/queryForm";
import { calcHeight, throttle } from "@/utils/funcUtil";

export default {
  name: "LofOperatingConditionLibrary",
  components: { queryForm },
  data() {
    return {
      query: { segmentNo: "", keyword: "", current: 1, size: 10 }, records: [], total: 0,
      loading: false, saving: false, dialogVisible: false, editing: false, maxTableHeight: 0,
      form: {}, basicOptions: [], basicLoading: false, conditionOptions: ["正常运行", "特殊瞬态", "B-105%"]
    };
  },
  computed: {
    /** 查询条件：与「小支管信息库」使用同一查询表单组件 */
    queryFields() {
      return [
        { name: "segmentNo", label: "跨距编号", value: "", type: "input", display: true, order: 1, maxLength: 100 },
        { name: "keyword", label: "运行工况", value: "", type: "input", display: true, order: 2, maxLength: 255 }
      ];
    },
    /** 表格可用高度，由 calcHeight 按窗口与表格位置计算，保持分页紧贴表格底部 */
    computedTableHeight() { return this.maxTableHeight; }
  },
  created() { this.load(); },
  /** 初始化表格高度，并随窗口缩放重新计算 */
  mounted() {
    this.initMaxHeight();
    this.resizeHandler = throttle(this.initMaxHeight, 500);
    window.addEventListener("resize", this.resizeHandler);
  },
  beforeDestroy() { window.removeEventListener("resize", this.resizeHandler); },
  methods: {
    /** 按窗口高度与表格位置计算表格高度，使分页紧贴表格底部 */
    initMaxHeight() { calcHeight(this); },
    result(res) {
      const body = res && res.data;
      if (!body || String(body.code) !== "0") throw new Error(body && (body.msg || body.message) || "操作失败");
      return body.data;
    },
    async load() {
      this.loading = true;
      try {
        const page = this.result(await api.page(this.query));
        this.records = page.records || [];
        this.total = page.total || 0;
      } catch (error) { this.$message.error(error.message || "LOF工况查询失败"); }
      finally { this.loading = false; }
    },
    /** @param {Object} values 查询表单值；点击重置时查询表单也会以空值触发 */
    search(values) {
      const data = values || (this.$refs.queryForm ? this.$refs.queryForm.getQueryForm() : {});
      this.query.segmentNo = String((data && data.segmentNo) || "").trim();
      this.query.keyword = String((data && data.keyword) || "").trim();
      this.query.current = 1;
      this.load();
    },
    reset() { this.query = { segmentNo: "", keyword: "", current: 1, size: this.query.size }; this.load(); },
    changeSize(size) { this.query.size = size; this.query.current = 1; this.load(); },
    changePage(page) { this.query.current = page; this.load(); },
    basicLabel(item) { return `${item.segmentNo || "未编号"} / ${item.unitNo || "未指定机组"}号机 / ${item.systemCode || "未指定系统"}`; },
    async searchBasicInfo(keyword) {
      this.basicLoading = true;
      try { this.basicOptions = this.result(await api.basicOptions(keyword || "")) || []; }
      catch (error) { this.$message.error(error.message || "跨距列表加载失败"); }
      finally { this.basicLoading = false; }
    },
    async openCreate() {
      this.editing = false;
      this.form = { basicInfoId: "", operatingCondition: null, operatingTemperatureC: null, operatingPressureMpa: null, massFlowKgS: null, gasMolecularWeightGMol: null };
      this.dialogVisible = true;
      await this.searchBasicInfo("");
    },
    async openEdit(row) {
      this.editing = true;
      this.form = { id: row.id, basicInfoId: row.basicInfoId, operatingCondition: row.operatingCondition, operatingTemperatureC: row.operatingTemperatureC, operatingPressureMpa: row.operatingPressureMpa, massFlowKgS: row.massFlowKgS, gasMolecularWeightGMol: row.gasMolecularWeightGMol };
      this.basicOptions = [{ id: row.basicInfoId, segmentNo: row.segmentNo, unitNo: row.unitNo, systemCode: row.systemCode }];
      this.dialogVisible = true;
    },
    async save() {
      if (!this.editing && !this.form.basicInfoId) { this.$message.warning("请选择关联跨距"); return; }
      if (this.form.operatingCondition == null) {
        this.$message.warning("请选择运行工况");
        return;
      }
      this.saving = true;
      const payload = Object.assign({}, this.form);
      try {
        this.result(this.editing ? await api.update(payload) : await api.create(payload));
        this.$message.success("保存成功");
        this.dialogVisible = false;
        this.load();
      } catch (error) { this.$message.error(error.message || "保存失败"); }
      finally { this.saving = false; }
    },
    remove(row) {
      this.$confirm(`确定删除跨距 ${row.segmentNo} 的LOF工况记录吗？`, "提示", { type: "warning" }).then(async () => {
        try { this.result(await api.remove({ ids: [row.id] })); this.$message.success("删除成功"); this.load(); }
        catch (error) { this.$message.error(error.message || "删除失败"); }
      }).catch(() => {});
    },
    openImport() { this.$refs.fileInput.value = ""; this.$refs.fileInput.click(); },
    async importFile(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const body = new FormData(); body.append("file", file);
      this.loading = true;
      try {
        const result = this.result(await api.importExcel(body));
        const misses = result.unmatchedSegments || [];
        this.$alert(`成功导入或更新 ${result.successCount || 0} 条。${misses.length ? `未匹配跨距：${misses.join("、")}` : "所有跨距均已匹配。"}`, "导入结果", { type: misses.length ? "warning" : "success" });
        this.load();
      } catch (error) { this.$message.error(error.message || "导入失败"); }
      finally { this.loading = false; event.target.value = ""; }
    },
    async downloadTemplate() { try { saveAs((await api.template()).data, "跨距工况批量导入模板.xlsx"); } catch (error) { this.$message.error("模板下载失败"); } },
    async exportExcel() { try { saveAs((await api.exportExcel(this.query)).data, "LOF工况信息.xlsx"); } catch (error) { this.$message.error("导出失败"); } }
  }
};
</script>

<style scoped>
.lof-condition-actions { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 10px; }
/* 与「小支管信息库」一致：表头与内容居中、表头不换行 */
/deep/ .cud-office-table th .cell,
/deep/ .cud-office-table td .cell { text-align: center; }
/deep/ .cud-office-table th .cell { white-space: nowrap; }
</style>
