<template>
  <div class="cud-commom-form-style">
    <div class="cud__scroll--div">
      <el-card>
        <query-form
          :key="kind"
          :validate-input="true"
          :queryFormId="'componentInfo-' + kind"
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
          <el-table :key="tableKey" :data="records" v-loading="loading" row-key="id"
            :lazy="!isDirectLibrary" :load="isDirectLibrary || kind === 'equipment' ? undefined : loadChildren"
            :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
            :empty-text="$t('cm.nodata')" highlight-current-row border stripe
            :max-height="computedTableHeight" :row-class-name="rowClass"
            header-row-class-name="cud-office-table-header" class="cud-office-table component-table">
            <el-table-column prop="nodeName" :label="kind === 'equipment' ? '设备编号' : (isDirectLibrary ? library.label + '编号（模型KKS）' : '主管段 / KKS（模型名称）')" min-width="270" fixed="left" align="center" header-align="center" show-overflow-tooltip>
              <template slot-scope="scope">
                <span>{{ scope.row.nodeName }}</span>
                <el-tag v-if="!isDirectLibrary && kind !== 'equipment' && scope.row.hasChildren" size="mini" type="info" class="component-count">{{ scope.row.componentCount }}条</el-tag>
              </template>
            </el-table-column>
            <el-table-column v-for="field in fields" :key="field.prop" :prop="field.prop" :label="field.label"
              :min-width="headerMinWidth(field)" align="center" header-align="center" show-overflow-tooltip :formatter="formatCell">
              <template slot="header">
                <span>{{ field.label }}</span>
                <el-tooltip :content="field.rule || '来源：对应元件信息表维护；该字段没有配置单独的自动计算公式。'" placement="top" effect="dark">
                  <i class="el-icon-question component-field-rule-icon"></i>
                </el-tooltip>
              </template>
            </el-table-column>
            <el-table-column v-if="!isDirectLibrary && kind !== 'equipment'" prop="parentName" label="关联主管段" min-width="170" align="center" header-align="center" show-overflow-tooltip></el-table-column>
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
    <el-dialog :title="'编辑' + library.label + '信息'" :visible.sync="dialogVisible" width="900px" append-to-body
      :close-on-click-modal="false" :close-on-press-escape="!saving" :show-close="!saving" class="component-editor">
      <div class="component-identity"><span>模型{{ library.label }}：{{ form.nodeName }}</span><span v-if="!isDirectLibrary && kind !== 'equipment'">主管段：{{ form.parentName }}</span></div>
      <el-form v-if="dialogVisible" ref="editForm" :model="form" :rules="rules" label-position="top" size="small">
        <el-row :gutter="22">
          <el-col v-for="field in editableFields" :key="field.prop" :span="field.wide ? 24 : 8">
            <el-form-item :label="field.label" :prop="field.prop">
              <el-select v-if="field.options" v-model="form[field.prop]" clearable placeholder="未维护">
                <el-option v-for="option in field.options" :key="option.value" :label="option.label" :value="option.value"></el-option>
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
    <el-dialog :title="'导入' + library.label + '信息'" :visible.sync="importVisible" width="540px" :close-on-click-modal="false" append-to-body>
      <p class="component-import-name">{{ importFile && importFile.name }}</p>
      <p v-if="isDirectLibrary">按“{{ library.importKeyLabel || ('模型' + library.label + '名称') }}”匹配专属信息表中的已有记录，只更新这些记录。</p>
      <p v-else>按“{{ library.importKeyLabel || ('模型' + library.label + '名称') }}”匹配当前启用模型。只更新已有{{ library.label }}，不新建模型节点。</p>
      <p>{{ library.importHelp }}</p>
      <p>枚举按模板表头填写整数编码（例如：0否、1是）。压力与温度请按表头单位填写。</p>
      <div slot="footer">
        <el-button size="small" :disabled="importing" @click="importVisible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="importing" @click="confirmImport">确认导入</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import createApi from "./api/componentInfo";
import LIBRARIES from "./componentLibraryFields";
import queryForm from "@/components/common/queryForm";
import { throttle, calcHeight } from "@/utils/funcUtil";
import { inputTextBytes, sanitizeInput } from "@/utils/inputValidation";

const UNIT_OPTIONS = [{ label: "全部", value: "" }].concat([1, 2, 3, 4, 5, 6].map(unit => ({ label: unit + "号机", value: unit })));

export default {
  name: "ComponentInfoLibrary",
  components: { queryForm },
  props: { kind: { type: String, required: true } },
  data() {
    return { query: { keyword: "", unitNo: undefined, current: 1, size: 10 }, appliedQuery: {},
      records: [], total: 0, loading: false, tableKey: 0, requestId: 0, maxTableHeight: 0,
      form: {}, dialogVisible: false, saving: false, exporting: false,
      importing: false, importVisible: false, importFile: null };
  },
  computed: {
    library() { return LIBRARIES[this.kind]; },
    fields() {
      return this.isDirectLibrary
        ? this.library.fields.filter(field => field.prop !== "componentType")
        : this.library.fields;
    },
    isDirectLibrary() { return this.kind === "valve" || this.kind === "orifice"; },
    editableFields() {
      const editableProps = this.library.editableProps;
      return editableProps
        ? this.fields.filter(field => editableProps.indexOf(field.prop) >= 0)
        : this.fields.filter(field => !field.readonly);
    },
    api() { return createApi(this.library.base, this.library.label); },
    computedTableHeight() { return this.maxTableHeight; },
    queryFields() {
      const keyword = { name: "keyword", label: "关键词", placeholder: this.library.searchPlaceholder, value: "", type: "input", display: true, order: 1, maxLength: 100, maxBytes: 100 };
      if (this.kind === "equipment" || this.isDirectLibrary) return [keyword];
      return [keyword, { name: "unitNo", label: "所属机组", value: "", type: "select", display: true, order: 2, fieldMap: UNIT_OPTIONS }];
    },
    rules() {
      const rules = {};
      this.fields.forEach(field => { rules[field.prop] = [{ validator: (rule, value, done) => {
        const error = this.fieldError(field, value);
        done(error ? new Error(error) : undefined);
      }, trigger: "blur" }]; });
      return rules;
    }
  },
  watch: { kind() { this.dialogVisible = false; this.importVisible = false; this.importFile = null; this.reset(); this.$nextTick(this.initMaxHeight); } },
  created() { this.load(); },
  mounted() {
    this.initMaxHeight();
    this.throttleFunc = throttle(this.initMaxHeight, 500);
    window.addEventListener("resize", this.throttleFunc);
  },
  beforeDestroy() { this.requestId += 1; window.removeEventListener("resize", this.throttleFunc); },
  methods: {
    initMaxHeight() { calcHeight(this); },
    rowClass({ row }) { return row.hasChildren ? "component-parent-row" : ""; },
    inputRule(field) { return { maxLength: field.maxLength, maxBytes: field.maxBytes, kind: field.multiline ? "multiline" : "text" }; },
    formatCell(row, column, value) {
      if (row.hasChildren) return "";
      if (value === null || value === undefined || value === "") return "—";
      const field = this.fields.find(item => item.prop === column.property);
      if (field && field.options) {
        const option = field.options.find(item => item.value === value);
        return option ? option.label : "未知类型（" + value + "）";
      }
      return value;
    },
    // 按表头文案长度计算最小列宽，保证表头不换行、不出现省略号
    headerMinWidth(field) {
      const text = String((field && field.label) || "");
      let textWidth = 0;
      for (let i = 0; i < text.length; i += 1) {
        textWidth += text.charCodeAt(i) > 255 ? 14 : 8;
      }
      const configured = Number((field && field.width) || 150);
      return Math.max(configured, Math.ceil(textWidth) + 56);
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
        const page = this.result(await this.api.page(this.appliedQuery));
        if (id !== this.requestId) return;
        this.records = page.records || [];
        this.total = Number(page.total) || 0;
      } catch (error) {
        if (id === this.requestId) { this.total = 0; this.$message.error(error.message || this.library.label + "列表加载失败"); }
      } finally {
        if (id === this.requestId) this.loading = false;
        this.$nextTick(this.initMaxHeight);
      }
    },
    async loadChildren(row, treeNode, resolve) {
      const id = this.requestId;
      try {
        const children = this.result(await this.api.children(Object.assign({}, this.appliedQuery, { parentId: row.id })));
        resolve(id === this.requestId ? children || [] : []);
      } catch (error) {
        resolve([]);
        if (id === this.requestId) this.$message.error((error.message || this.library.label + "加载失败") + "，请重新查询后展开");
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
        const integerDigits = field.integerDigits;
        const fractionDigits = field.fractionDigits;
        if (parts[0].replace(/^0+/, "").length > integerDigits || (parts[1] || "").replace(/0+$/, "").length > fractionDigits) return "最多" + integerDigits + "位整数和" + fractionDigits + "位小数";
        const number = Number(value);
        if (!Number.isFinite(number) || (field.positive ? number <= 0 : number < 0)) return field.positive ? "必须大于0" : "必须大于等于0";
        if (field.integer && (!Number.isInteger(number) || number > 2147483647)) return "请填写0至2147483647的整数";
        return "";
      }
      if (field.options) return field.options.some(item => item.value === value) ? "" : "请选择有效选项";
      if (String(value).length > field.maxLength || field.maxBytes && inputTextBytes(value) > field.maxBytes) return "内容超出字段长度限制";
      if (sanitizeInput(value, this.inputRule(field)) !== String(value)) return "内容包含非法或不可见字符";
      return "";
    },
    save() {
      if (this.saving) return;
      this.$refs.editForm.validate(async valid => {
        if (!valid) return;
        const body = { nodeName: this.form.nodeName };
        this.editableFields.forEach(field => {
          const value = this.form[field.prop];
          body[field.prop] = value === "" || value === undefined || value === null ? null : field.integer ? Number(value) : value;
        });
        this.saving = true;
        try {
          this.result(await this.api.update(body));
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
        const result = this.result(await this.api.importExcel(data)) || {};
        const count = Number(typeof result === "number" ? result : result.importedCount) || 0;
        const unmatched = Array.isArray(result.unmatchedNodeNames) ? result.unmatchedNodeNames : [];
        this.$message.success("导入完成，成功更新" + count + "条" + this.library.label);
        if (unmatched.length) {
          this.$alert("以下节点未匹配当前启用模型，未导入：" + unmatched.join("、"), "未匹配节点", {
            confirmButtonText: "知道了",
            customClass: "component-import-unmatched"
          });
        }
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
      try { await this.downloadBlob(await this.api.template(), this.library.title + "导入模板.xlsx"); }
      catch (error) { this.$message.error(error.message || "模板下载失败"); }
    },
    async exportExcel() {
      if (this.exporting) return; this.exporting = true;
      try { await this.downloadBlob(await this.api.exportExcel(this.appliedQuery), this.library.title + ".xlsx"); }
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
/* 表头不换行、不显示省略号，配合按文案加宽的列宽完整显示标题 */
/deep/ .cud-office-table th > .cell {
  white-space: nowrap;
  word-break: keep-all;
  text-overflow: clip;
}
.component-count { margin-left: 8px; }
.component-table /deep/ .component-parent-row { background: #f3f6fa; font-weight: 600; }
.component-identity { display: flex; flex-wrap: wrap; gap: 12px 28px; padding: 12px 16px; margin-bottom: 18px; background: #f5f7fa; color: #606266; border-radius: 4px; }
.component-editor /deep/ .el-dialog { max-width: calc(100vw - 40px); }
.component-editor /deep/ .el-dialog__body { max-height: 65vh; overflow: auto; }
.component-editor /deep/ .el-select { width: 100%; }
.component-editor /deep/ .el-form-item__label { line-height: 22px; padding-bottom: 6px; }
.component-field-rule-icon { margin-left: 4px; color: #7b8da3; cursor: help; }
.component-import-name { font-weight: 600; overflow-wrap: anywhere; }
</style>
