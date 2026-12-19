<template>
  <div class="cud-commom-form-style lof-operating-condition-page">
    <div class="cud__scroll--div">
      <el-card class="filter-card">
        <el-form :inline="true" size="small" @submit.native.prevent="search">
          <el-form-item label="跨距编号"><el-input v-model="query.segmentNo" maxlength="100" clearable placeholder="输入跨距编号"></el-input></el-form-item>
          <el-form-item label="运行工况"><el-input v-model="query.keyword" maxlength="255" clearable placeholder="输入工况名称"></el-input></el-form-item>
          <el-form-item>
            <el-button type="primary" @click="search">查询</el-button>
            <el-button @click="reset">重置</el-button>
          </el-form-item>
        </el-form>
      </el-card>
      <el-card>
        <div class="table-button lof-condition-actions">
          <el-button type="primary" size="small" icon="el-icon-plus" @click="openCreate">新增</el-button>
          <el-button size="small" icon="el-icon-upload2" @click="openImport">导入Excel</el-button>
          <el-button size="small" icon="el-icon-download" @click="downloadTemplate">下载模板</el-button>
          <el-button size="small" icon="el-icon-document" @click="exportExcel">导出Excel</el-button>
        </div>
        <el-table :data="records" v-loading="loading" border stripe height="calc(100vh - 295px)" class="cud-office-table">
          <el-table-column prop="segmentNo" label="跨距编号" min-width="120" fixed="left" align="center"></el-table-column>
          <el-table-column prop="unitNo" label="机组" width="80" align="center"></el-table-column>
          <el-table-column prop="systemCode" label="系统" width="90" align="center"></el-table-column>
          <el-table-column prop="operatingCondition" label="运行工况（多选）" min-width="200" align="center" show-overflow-tooltip></el-table-column>
          <el-table-column prop="operatingTemperatureC" label="运行温度（℃）" min-width="130" align="center"></el-table-column>
          <el-table-column prop="operatingPressureMpa" label="运行压力（MPa）" min-width="130" align="center"></el-table-column>
          <el-table-column prop="mediumType" label="介质类型（自动）" min-width="130" align="center"></el-table-column>
          <el-table-column prop="mediumDensityKgM3" label="介质密度（kg/m³，自动）" min-width="165" align="center"></el-table-column>
          <el-table-column prop="massFlowKgS" label="质量流量（kg/s）" min-width="135" align="center"></el-table-column>
          <el-table-column prop="operatingVelocityMS" label="运行流速（m/s，自动）" min-width="160" align="center"></el-table-column>
          <el-table-column prop="fluidKineticEnergy" label="流体动能ρv²（自动）" min-width="155" align="center"></el-table-column>
          <el-table-column prop="dynamicViscosityPaS" label="动力粘度（Pa·s）" min-width="135" align="center"></el-table-column>
          <el-table-column prop="maxFluidKineticEnergy" label="工艺流体最大动能（自动）" min-width="180" align="center"></el-table-column>
          <el-table-column prop="historicalVibrationFeedback" label="历史振动反馈" min-width="180" align="center" show-overflow-tooltip></el-table-column>
          <el-table-column prop="gasMolecularWeightGMol" label="气体分子量（g/mol）" min-width="150" align="center"></el-table-column>
          <el-table-column prop="specificHeatRatio" label="比热容γ（自动）" min-width="130" align="center"></el-table-column>
          <el-table-column prop="fluidBulkModulusPa" label="流体体积模量（自动）" min-width="155" align="center"></el-table-column>
          <el-table-column label="操作" width="105" fixed="right" align="center">
            <template slot-scope="scope">
              <el-button type="text" size="small" @click="openEdit(scope.row)">编辑</el-button>
              <el-button type="text" size="small" class="cud-common-operate-delete" @click="remove(scope.row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <div class="library-pagination cud-special-pagination cud-special-pagination-button">
          <el-pagination background layout="total, sizes, prev, pager, next, jumper" :current-page="query.current" :page-size="query.size" :page-sizes="[10,20,30,40]" :total="total" @size-change="changeSize" @current-change="changePage"></el-pagination>
        </div>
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
        <el-form-item label="运行工况（可多选）">
          <el-select v-model="form.conditionValues" multiple filterable allow-create default-first-option clearable placeholder="选择或输入工况，多个值保存为逗号分隔" style="width:100%">
            <el-option v-for="item in conditionOptions" :key="item" :label="item" :value="item"></el-option>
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

export default {
  name: "LofOperatingConditionLibrary",
  data() {
    return {
      query: { segmentNo: "", keyword: "", current: 1, size: 10 }, records: [], total: 0,
      loading: false, saving: false, dialogVisible: false, editing: false,
      form: {}, basicOptions: [], basicLoading: false, conditionOptions: ["正常运行", "特殊瞬态", "B-105%"]
    };
  },
  created() { this.load(); },
  methods: {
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
    search() { this.query.current = 1; this.load(); },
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
      this.form = { basicInfoId: "", conditionValues: [], operatingTemperatureC: null, operatingPressureMpa: null, massFlowKgS: null, gasMolecularWeightGMol: null };
      this.dialogVisible = true;
      await this.searchBasicInfo("");
    },
    async openEdit(row) {
      this.editing = true;
      this.form = { id: row.id, basicInfoId: row.basicInfoId, conditionValues: (row.operatingCondition || "").split(",").filter(Boolean), operatingTemperatureC: row.operatingTemperatureC, operatingPressureMpa: row.operatingPressureMpa, massFlowKgS: row.massFlowKgS, gasMolecularWeightGMol: row.gasMolecularWeightGMol };
      this.basicOptions = [{ id: row.basicInfoId, segmentNo: row.segmentNo, unitNo: row.unitNo, systemCode: row.systemCode }];
      this.dialogVisible = true;
    },
    async save() {
      if (!this.editing && !this.form.basicInfoId) { this.$message.warning("请选择关联跨距"); return; }
      this.saving = true;
      const payload = Object.assign({}, this.form, { operatingCondition: (this.form.conditionValues || []).join(",") });
      delete payload.conditionValues;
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
    async downloadTemplate() { try { saveAs((await api.template()).data, "LOF工况信息导入模板.xlsx"); } catch (error) { this.$message.error("模板下载失败"); } },
    async exportExcel() { try { saveAs((await api.exportExcel(this.query)).data, "LOF工况信息.xlsx"); } catch (error) { this.$message.error("导出失败"); } }
  }
};
</script>

<style scoped>
.filter-card { margin-bottom: 12px; }
.filter-card .el-form-item { margin-bottom: 0; }
.lof-condition-actions { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 10px; }
.library-pagination { display: flex; justify-content: flex-end; padding-top: 12px; }
</style>
