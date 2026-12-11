<template>
  <div class="cud-commom-form-style">
    <div class="cud__scroll--div">
      <el-card>
        <query-form
          :validate-input="true"
          queryFormId="weldInfoLibrary"
          :queryFields="queryFields"
          :loading="loading"
          :showMoreSetting="false"
          labelWidth="120px"
          @resize="initMaxHeight"
          @submit="search"
          ref="queryForm"
          class="cud-commom-form-search"
        ></query-form>
      </el-card>
      <el-card>
        <div class="table-button">
          <el-button size="small" :disabled="importing" @click="downloadTemplate">下载模板</el-button>
          <el-button size="small" :loading="exporting" @click="exportExcel">导出</el-button>
          <el-button size="small" type="primary" :loading="importing" @click="openImport">导入</el-button>
        </div>
        <el-row class="cud__table--list" :style="{ height: computedTableHeight + 'px' }">
          <el-table :key="tableKey" :data="records" v-loading="loading" row-key="id" lazy :load="loadChildren"
            :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
            :empty-text="$t('cm.nodata')" highlight-current-row border stripe
            :max-height="computedTableHeight" :row-class-name="rowClass"
            header-row-class-name="cud-office-table-header" class="cud-office-table weld-table">
            <el-table-column prop="nodeName" label="主管段 / 模型焊缝名称" min-width="270" fixed="left" align="center" header-align="center" show-overflow-tooltip>
              <template slot-scope="scope">
                <span>{{ scope.row.nodeName }}</span>
                <el-tag v-if="scope.row.hasChildren" size="mini" type="info" class="weld-count">{{ scope.row.weldCount }}条</el-tag>
              </template>
            </el-table-column>
            <el-table-column v-for="field in fields" :key="field.prop" :prop="field.prop" :label="field.label"
              :min-width="field.width || 150" align="center" header-align="center" show-overflow-tooltip :formatter="formatCell"></el-table-column>
            <el-table-column prop="parentName" label="关联主管段" min-width="170" align="center" header-align="center" show-overflow-tooltip></el-table-column>
            <el-table-column label="操作" width="80" fixed="right" align="center" header-align="center">
              <template slot-scope="scope">
                <el-button v-if="!scope.row.hasChildren" type="text" size="small" class="cud-common-operate-edit" @click="openEdit(scope.row)">编辑</el-button>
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
    <input ref="fileInput" type="file" accept=".xlsx,.xls" hidden @change="importExcel">
    <el-dialog title="编辑焊缝信息" :visible.sync="dialogVisible" width="900px" append-to-body
      :close-on-click-modal="false" :close-on-press-escape="!saving" :show-close="!saving" class="weld-editor">
      <div class="weld-identity"><span>模型焊缝：{{ form.nodeName }}</span><span>主管段：{{ form.parentName }}</span></div>
      <el-form v-if="dialogVisible" ref="editForm" :model="form" :rules="rules" label-position="top" size="small">
        <el-row :gutter="22">
          <el-col v-for="field in fields" :key="field.prop" :span="field.wide ? 24 : 8">
            <el-form-item :label="field.label" :prop="field.prop">
              <el-select v-if="field.boolean" v-model="form[field.prop]" clearable placeholder="未维护">
                <el-option label="否" :value="0"></el-option><el-option label="是" :value="1"></el-option>
              </el-select>
              <el-input v-else-if="field.numeric" v-model="form[field.prop]" v-input-check="{ maxLength: 32, kind: 'number' }"
                maxlength="32" placeholder="未维护"></el-input>
              <el-input v-else v-model="form[field.prop]" :type="field.wide ? 'textarea' : 'text'" :rows="field.wide ? 2 : undefined"
                :maxlength="field.maxLength" v-input-check="inputRule(field)" :placeholder="field.placeholder || '未维护'"
                :show-word-limit="field.wide"></el-input>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <div slot="footer">
        <el-button size="small" :disabled="saving" @click="dialogVisible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="saving" @click="save">保存</el-button>
      </div>
    </el-dialog>
    <el-dialog title="导入焊缝信息" :visible.sync="importVisible" width="540px" :close-on-click-modal="false" append-to-body>
      <p class="weld-import-name">{{ importFile && importFile.name }}</p>
      <p>按“模型焊缝名称”匹配当前启用模型。只更新已有焊缝，不新建模型节点。</p>
      <p>请使用本页模板。参数列留空会清空该项；关联主管段仅用于核对，不支持改绑。</p>
      <p>对焊管座、双相钢材料填写0（否）或1（是）。到声源距离填写“声源名称:距离”，单位为米，多个以分号分隔。</p>
      <div slot="footer">
        <el-button size="small" :disabled="importing" @click="importVisible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="importing" @click="confirmImport">确认导入</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import api from "./api/weld";
import queryForm from "@/components/common/queryForm";
import { throttle, calcHeight } from "@/utils/funcUtil";
import { inputTextBytes, sanitizeInput } from "@/utils/inputValidation";

const FIELDS = [
  { prop: "weldCode", label: "编码", maxLength: 128, maxBytes: 128 },
  { prop: "discontinuityName", label: "不连续点名称", maxLength: 255, maxBytes: 255, width: 190 },
  { prop: "weldType", label: "焊缝类型", maxLength: 128, maxBytes: 128 },
  { prop: "weldCategory", label: "焊接形式", maxLength: 128, maxBytes: 128 },
  { prop: "stressConcentrationFactor", label: "应力集中系数", numeric: true },
  { prop: "fatigueLevel", label: "疲劳等级", maxLength: 128, maxBytes: 128 },
  { prop: "visualDefectStandard", label: "目视巡检缺陷参考标准", maxLength: 500, maxBytes: 500, wide: true, width: 230 },
  { prop: "branchOuterDiameter", label: "支管外径dext(mm)", numeric: true },
  { prop: "branchThickness", label: "支管壁厚t(mm)", numeric: true },
  { prop: "weldedBoss", label: "对焊管座", boolean: true, width: 110 },
  { prop: "duplexSteel", label: "双相钢材料", boolean: true, width: 120 },
  { prop: "sourceDistances", label: "到声源距离(m)", maxLength: 2000, wide: true, width: 250, placeholder: "例如：5ABP002DI:2.4;5ABP011VL:3.6" }
];

const UNIT_OPTIONS = [{ label: "全部", value: "" }].concat([1, 2, 3, 4, 5, 6].map(unit => ({ label: unit + "号机", value: unit })));

export default {
  name: "WeldInfoLibrary",
  components: { queryForm },
  data() {
    return { query: { keyword: "", unitNo: undefined, current: 1, size: 10 }, appliedQuery: {},
      records: [], total: 0, loading: false, tableKey: 0, requestId: 0, maxTableHeight: 0,
      fields: FIELDS,
      queryFields: [
        { name: "keyword", label: "关键词", placeholder: "主管段 / 焊缝名称 / 编码 / 不连续点名称", value: "", type: "input", display: true, order: 1, maxLength: 100, maxBytes: 100 },
        { name: "unitNo", label: "所属机组", value: "", type: "select", display: true, order: 2, fieldMap: UNIT_OPTIONS }
      ],
      form: {}, dialogVisible: false, saving: false, exporting: false,
      importing: false, importVisible: false, importFile: null };
  },
  computed: {
    computedTableHeight() { return this.maxTableHeight; },
    rules() {
      const rules = {};
      this.fields.forEach(field => { rules[field.prop] = [{ validator: (rule, value, done) => {
        const error = this.fieldError(field, value);
        done(error ? new Error(error) : undefined);
      }, trigger: "blur" }]; });
      return rules;
    }
  },
  created() { this.load(); },
  mounted() {
    this.initMaxHeight();
    this.throttleFunc = throttle(this.initMaxHeight, 500);
    window.addEventListener("resize", this.throttleFunc);
  },
  beforeDestroy() { this.requestId += 1; window.removeEventListener("resize", this.throttleFunc); },
  methods: {
    initMaxHeight() { calcHeight(this); },
    rowClass({ row }) { return row.hasChildren ? "weld-parent-row" : ""; },
    inputRule(field) { return { maxLength: field.maxLength, maxBytes: field.maxBytes, kind: field.multiline ? "multiline" : "text" }; },
    formatCell(row, column, value) {
      if (row.hasChildren) return "";
      if (value === null || value === undefined || value === "") return "—";
      if (column.property === "weldedBoss" || column.property === "duplexSteel") return value === 1 ? "是" : "否";
      return value;
    },
    result(res) {
      const body = res && res.data;
      if (!body || String(body.code) !== "0") throw new Error(body && (body.msg || body.message) || "操作失败");
      return body.data;
    },
    async load() {
      const id = ++this.requestId;
      this.loading = true;
      this.tableKey += 1;
      this.records = [];
      this.appliedQuery = Object.assign({}, this.query);
      try {
        const page = this.result(await api.page(this.appliedQuery));
        if (id !== this.requestId) return;
        this.records = page.records || [];
        this.total = Number(page.total) || 0;
      } catch (error) {
        if (id === this.requestId) { this.total = 0; this.$message.error(error.message || "焊缝列表加载失败"); }
      } finally {
        if (id === this.requestId) this.loading = false;
        this.$nextTick(this.initMaxHeight);
      }
    },
    async loadChildren(row, treeNode, resolve) {
      const id = this.requestId;
      try {
        const children = this.result(await api.children(Object.assign({}, this.appliedQuery, { parentId: row.id })));
        resolve(id === this.requestId ? children || [] : []);
      } catch (error) {
        resolve([]);
        if (id === this.requestId) this.$message.error((error.message || "焊缝加载失败") + "，请重新查询后展开");
      }
    },
    search(form) {
      const queryForm = form || (this.$refs.queryForm && this.$refs.queryForm.getQueryForm()) || {};
      const unitNo = queryForm.unitNo;
      this.query.keyword = (queryForm.keyword || "").trim();
      this.query.unitNo = unitNo === "" || unitNo === undefined || unitNo === null ? undefined : unitNo;
      this.query.current = 1;
      this.load();
    },
    reset() { this.query = { keyword: "", unitNo: undefined, current: 1, size: this.query.size }; this.load(); },
    changeSize(size) { this.query.size = size; this.search(); },
    changePage(page) { this.query.current = page; this.load(); },
    openEdit(row) { this.form = Object.assign({}, row); this.dialogVisible = true; },
    fieldError(field, value) {
      if (value === null || value === undefined || value === "") return "";
      if (field.numeric) {
        if (!/^[+-]?\d+(?:\.\d+)?$/.test(String(value))) return "请填写有效数字";
        const parts = String(value).replace(/^[+-]/, "").split(".");
        const integerDigits = field.prop === "stressConcentrationFactor" ? 12 : 16;
        const fractionDigits = field.prop === "stressConcentrationFactor" ? 6 : 8;
        if (parts[0].replace(/^0+/, "").length > integerDigits || (parts[1] || "").replace(/0+$/, "").length > fractionDigits) return "最多" + integerDigits + "位整数和" + fractionDigits + "位小数";
        const number = Number(value);
        if (field.prop !== "branchThickness" && number <= 0) return "必须大于0";
        if (field.prop === "branchThickness" && (number < 0 || this.form.branchOuterDiameter !== null && this.form.branchOuterDiameter !== "" &&
            this.form.branchOuterDiameter !== undefined && number * 2 >= Number(this.form.branchOuterDiameter))) return "壁厚必须大于等于0且小于外径的一半";
        return "";
      }
      if (field.boolean) return value === 0 || value === 1 ? "" : "请选择是或否";
      if (String(value).length > field.maxLength || field.maxBytes && inputTextBytes(value) > field.maxBytes) return "内容超出字段长度限制";
      if (sanitizeInput(value, this.inputRule(field)) !== String(value)) return "内容包含非法或不可见字符";
      if (field.prop === "sourceDistances") {
        const names = new Set();
        const invalid = String(value).split(/[;；]/).some(part => {
          const pair = part.trim().split(/[:：]/);
          if (pair.length !== 2 || !pair[0].trim() || pair[0].trim().length > 128 || names.has(pair[0].trim()) || !/^\d+(?:\.\d+)?$/.test(pair[1].trim())) return true;
          names.add(pair[0].trim());
          const number = pair[1].trim().split(".");
          return number[0].replace(/^0+/, "").length > 16 || (number[1] || "").replace(/0+$/, "").length > 8;
        });
        if (invalid) return "格式：声源名称:距离，多个以分号分隔，声源不能重复";
      }
      return "";
    },
    save() {
      if (this.saving) return;
      this.$refs.editForm.validate(async valid => {
        if (!valid) return;
        const body = { nodeName: this.form.nodeName };
        this.fields.forEach(field => { body[field.prop] = this.form[field.prop] === "" || this.form[field.prop] === undefined ? null : this.form[field.prop]; });
        this.saving = true;
        try {
          this.result(await api.update(body));
          this.$message.success("保存成功"); this.dialogVisible = false; this.load();
        } catch (error) { this.$message.error(error.message || "保存失败"); }
        finally { this.saving = false; }
      });
    },
    openImport() { if (this.importing) return; this.$refs.fileInput.value = ""; this.$refs.fileInput.click(); },
    importExcel(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      if (!/\.(xlsx|xls)$/i.test(file.name) || file.size > 20 * 1024 * 1024) { this.$message.warning("请选择20MB以内的Excel文件"); return; }
      this.importFile = file; this.importVisible = true;
    },
    async confirmImport() {
      if (!this.importFile || this.importing) return;
      const data = new FormData(); data.append("file", this.importFile); this.importing = true;
      try {
        const count = this.result(await api.importExcel(data));
        this.$message.success("导入成功，共更新" + count + "条焊缝");
        this.importVisible = false; this.importFile = null; this.load();
      } catch (error) { this.$message.error(error.message || "导入失败"); }
      finally { this.importing = false; }
    },
    async downloadBlob(response, name) {
      const contentType = response.headers && response.headers["content-type"] || "";
      if (contentType.indexOf("json") >= 0) {
        const text = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsText(response.data); });
        const error = JSON.parse(text); throw new Error(error.msg || error.message || "下载失败");
      }
      const href = URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a"); link.href = href; link.download = name;
      document.body.appendChild(link); link.click(); document.body.removeChild(link); URL.revokeObjectURL(href);
    },
    async downloadTemplate() {
      try { await this.downloadBlob(await api.template(), "焊缝信息库导入模板.xlsx"); }
      catch (error) { this.$message.error(error.message || "模板下载失败"); }
    },
    async exportExcel() {
      if (this.exporting) return; this.exporting = true;
      try { await this.downloadBlob(await api.exportExcel(this.appliedQuery), "焊缝信息库.xlsx"); }
      catch (error) { this.$message.error(error.message || "导出失败"); }
      finally { this.exporting = false; }
    }
  }
};
</script>

<style lang="less" scoped>
.el-card.is-always-shadow {
  margin-left: 15px;
}
/deep/ .el-button--text {
  user-select: unset;
}
.table-button {
  text-align: right;
}
.cud-commom-form-search.cud-query-form /deep/ .el-form-item {
  display: flex !important;
  align-items: center !important;
  margin-bottom: 0 !important;
}
.cud-commom-form-search.cud-query-form /deep/ .el-form-item__label {
  flex: 0 0 auto !important;
  width: auto !important;
  float: none !important;
  text-align: left !important;
  justify-content: flex-start !important;
  padding-right: 8px !important;
  white-space: nowrap !important;
  word-break: keep-all !important;
}
.cud-commom-form-search.cud-query-form /deep/ .el-form-item__content {
  flex: 0 0 auto !important;
  margin-left: 0 !important;
  float: none !important;
  display: flex !important;
  align-items: center !important;
}
.cud-commom-form-search.cud-query-form /deep/ .el-form-item__content > .el-input {
  width: 460px !important;
}
.cud-commom-form-search.cud-query-form /deep/ .el-form-item__content > .el-select {
  width: 160px !important;
}
/deep/ .cud-office-table th > .cell,
/deep/ .cud-office-table td > .cell {
  text-align: center;
}
.weld-count { margin-left: 8px; }
.weld-table /deep/ .weld-parent-row { background: #f3f6fa; font-weight: 600; }
.weld-identity { display: flex; flex-wrap: wrap; gap: 12px 28px; padding: 12px 16px; margin-bottom: 18px; background: #f5f7fa; color: #606266; border-radius: 4px; }
.weld-editor /deep/ .el-dialog { max-width: calc(100vw - 40px); }
.weld-editor /deep/ .el-dialog__body { max-height: 65vh; overflow: auto; }
.weld-editor /deep/ .el-select { width: 100%; }
.weld-editor /deep/ .el-form-item__label { line-height: 22px; padding-bottom: 6px; }
.weld-import-name { font-weight: 600; overflow-wrap: anywhere; }
</style>
