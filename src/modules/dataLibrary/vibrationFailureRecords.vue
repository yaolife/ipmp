<template>
  <div class="cud-commom-form-style vibration-failure-page">
    <div class="cud__scroll--div">
      <el-card>
        <query-form ref="queryForm" queryFormId="vibrationFailureRecords" :queryFields="queryFields"
          :validate-input="true" :loading="loading" :showMoreSetting="false" labelWidth="120px"
          class="cud-commom-form-search" @submit="search" @resize="initMaxHeight"></query-form>
      </el-card>
      <el-card>
        <div class="table-button record-toolbar">
          <div>
            <el-button type="primary" size="small" icon="el-icon-plus" @click="openCreate">新增</el-button>
            <el-button size="small" :disabled="!selected.length || deleting || loading" :loading="deleting" @click="removeRecords(selected)">批量删除</el-button>
          </div>
          <div>
            <el-button size="small" :disabled="importing || downloading" @click="downloadTemplate">下载模板</el-button>
            <el-button size="small" :loading="exporting" :disabled="loading" @click="exportExcel">导出</el-button>
            <el-button size="small" :loading="importing" @click="openImport">导入</el-button>
          </div>
        </div>
        <el-alert v-if="dictionaryError" :title="dictionaryError" type="warning" :closable="false" show-icon class="dictionary-alert">
          <el-button type="text" size="mini" @click="loadOptions">重新加载字典</el-button>
        </el-alert>
        <el-row class="cud__table--list" :style="{ height: computedTableHeight + 'px' }">
          <el-table ref="recordsTable" v-loading="loading" :data="records" border stripe row-key="id" class="cud-office-table"
            :max-height="computedTableHeight"
            header-row-class-name="cud-office-table-header" @selection-change="selected = $event">
          <el-table-column type="selection" width="48" align="center"></el-table-column>
          <el-table-column type="index" label="序号" width="65" align="center" :index="rowIndex"></el-table-column>
          <el-table-column prop="pipelineCode" label="管线编号" min-width="230" show-overflow-tooltip>
            <template slot-scope="scope">{{ scope.row.pipelineCode || '—' }}</template>
          </el-table-column>
          <el-table-column prop="failureRecord" label="历史振动失效记录" min-width="380" show-overflow-tooltip>
            <template slot-scope="scope"><span class="record-preview">{{ scope.row.failureRecord || '—' }}</span></template>
          </el-table-column>
          <el-table-column prop="correctiveActionReady" label="纠正措施已到位" min-width="155" align="center">
            <template slot-scope="scope">{{ statusLabel(scope.row.correctiveActionReady) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="175" fixed="right" align="center">
            <template slot-scope="scope">
              <el-button type="text" size="small" @click="openRecord(scope.row, true)">查看</el-button>
              <el-button type="text" size="small" @click="openRecord(scope.row, false)">编辑</el-button>
              <el-button type="text" size="small" class="cud-common-operate-delete" :disabled="deleting" @click="removeRecords([scope.row])">删除</el-button>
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
    <el-dialog :title="readonly ? '历史振动失效记录详情' : editing ? '编辑历史振动失效记录' : '新增历史振动失效记录'"
      :visible.sync="dialogVisible" width="760px" append-to-body :close-on-click-modal="false" :close-on-press-escape="!saving"
      :show-close="!saving" @closed="closeEditor" class="vibration-failure-editor">
      <el-form v-if="dialogVisible" ref="recordForm" v-loading="editorLoading" :model="form" :rules="rules" label-position="top" size="small">
        <el-row :gutter="24">
          <el-col :span="15">
            <el-form-item label="管线编号" prop="pipelineCode">
              <el-input v-model="form.pipelineCode" :readonly="readonly" maxlength="500" v-input-check="{ maxLength: 500, maxBytes: 500 }" placeholder="例如 5ABP-507-W004-SRP"></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="9">
            <el-form-item label="纠正措施已到位" prop="correctiveActionReady">
              <el-input v-if="readonly" :value="statusLabel(form.correctiveActionReady)" readonly></el-input>
              <el-select v-else v-model="form.correctiveActionReady" clearable :disabled="!options.length" placeholder="未确认" style="width:100%">
                <el-option v-for="option in options" :key="option.value" :label="option.label" :value="option.value"></el-option>
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="历史振动失效记录" prop="failureRecord">
          <el-input v-model="form.failureRecord" type="textarea" :rows="10" maxlength="4000" show-word-limit :readonly="readonly"
            v-input-check="{ maxLength: 4000, kind: 'multiline' }" placeholder="填写历史振动失效的实际情况，可分行记录"></el-input>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button size="small" :disabled="saving" @click="dialogVisible = false">{{ readonly ? '关闭' : '取消' }}</el-button>
        <el-button v-if="!readonly" size="small" type="primary" :loading="saving" :disabled="editorLoading" @click="save">保存</el-button>
      </div>
    </el-dialog>
    <input ref="fileInput" type="file" accept=".xlsx,.xls" hidden @change="chooseFile">
    <el-dialog title="导入历史振动失效记录" :visible.sync="importVisible" width="580px" append-to-body :close-on-click-modal="false"
      :close-on-press-escape="!importing" :show-close="!importing">
      <p class="import-file-name">{{ importFile && importFile.name }}</p>
      <p>请按模板填写三列。纠正措施填写数字编码 0 或 1，留空表示未确认。</p>
      <p>导入仅新增，不覆盖已有历史；同一管线允许多条记录，重复导入会增加新记录。</p>
      <p>任意一行校验失败时，整批不导入。支持 20MB 以内、单次最多 10000 条记录。</p>
      <div slot="footer">
        <el-button size="small" :disabled="importing" @click="importVisible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="importing" @click="confirmImport">确认导入</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import api from "./api/vibrationFailure";
import queryForm from "@/components/common/queryForm";
import { calcHeight, throttle } from "@/utils/funcUtil";
import { validateInputText } from "@/utils/inputValidation";

/** 资产管理历史失效事实页面，不依赖模型筛选树或最新模型接口。 */
export default {
  name: "VibrationFailureRecords",
  components: { queryForm },
  /** @return {Object} 分页、异步请求和弹窗状态；新增状态默认未确认 */
  data() {
    return {
      query: { current: 1, size: 10, pipelineCode: "", correctiveActionReady: null }, appliedQuery: {},
      records: [], total: 0, selected: [], loading: false, requestId: 0, options: [], dictionaryError: "", maxTableHeight: 0,
      dialogVisible: false, editing: false, readonly: false, editorLoading: false, editorRequestId: 0,
      form: { id: null, pipelineCode: "", failureRecord: "", correctiveActionReady: null }, saving: false,
      deleting: false, exporting: false, downloading: false, importing: false, importVisible: false, importFile: null
    };
  },
  computed: {
    /** 表格可用高度，由 calcHeight 按窗口与表格位置计算，保持分页紧贴表格底部 */
    computedTableHeight() { return this.maxTableHeight; },
    /** @return {Array} 查询及重置共用条件，状态编码0不能被当作空值 */
    queryFields() {
      return [
        { name: "pipelineCode", label: "管线编号", value: "", type: "input", display: true, order: 1, maxLength: 500, maxBytes: 500 },
        { name: "correctiveActionReady", label: "纠正措施已到位", value: "", type: "select", display: true, order: 2,
          fieldMap: [{ label: "全部", value: "" }].concat(this.options) }
      ];
    },
    /** @return {Object} 与后端逐字段一致的可空校验 */
    rules() {
      return {
        pipelineCode: [{ validator: (rule, value, done) => {
          try { validateInputText(value, { maxLength: 500, maxBytes: 500 }, "管线编号"); done(); }
          catch (error) { done(error); }
        }, trigger: "blur" }],
        failureRecord: [{ validator: (rule, value, done) => {
          try { validateInputText(value, { maxLength: 4000, kind: "multiline" }, "历史振动失效记录"); done(); }
          catch (error) { done(error); }
        }, trigger: "blur" }],
        correctiveActionReady: [{ validator: (rule, value, done) => {
          done(value === null || value === undefined || value === "" || value === 0 || value === 1 ? undefined : new Error("请选择有效状态"));
        }, trigger: "change" }]
      };
    }
  },
  /** 先获取字典再初始化筛选，失败仍允许读取已有历史。 */
  async created() { await this.loadOptions(); this.load(); },
  /** 初始化表格高度，并随窗口缩放重新计算 */
  mounted() {
    this.initMaxHeight();
    this.resizeHandler = throttle(this.initMaxHeight, 500);
    window.addEventListener("resize", this.resizeHandler);
  },
  /** 离开页面后忽略旧请求，防止迟到响应改写已销毁页面。 */
  beforeDestroy() {
    this.requestId += 1; this.editorRequestId += 1;
    window.removeEventListener("resize", this.resizeHandler);
  },
  methods: {
    /** 按窗口高度与表格位置计算表格高度，使分页紧贴表格底部 */
    initMaxHeight() { calcHeight(this); },
    /** @param {Object} response axios响应 @return {*} 成功数据，失败抛出业务消息 */
    result(response) {
      const body = response && response.data;
      if (!body || String(body.code) !== "0") throw new Error(body && (body.msg || body.message) || "操作失败");
      return body.data;
    },
    /** 加载原生字典标签，校验0/1均存在，禁止用硬编码标签掩盖字典缺失。 */
    async loadOptions() {
      try {
        const items = this.result(await api.options()) || [];
        const options = items.filter(item => item.itemValue === "0" || item.itemValue === "1")
          .map(item => ({ value: Number(item.itemValue), label: item.itemText }));
        if (options.length !== 2 || new Set(options.map(item => item.value)).size !== 2 || options.some(item => !item.label)) {
          throw new Error("请在数据字典中维护 LOF_YES_NO 的有效0/1选项");
        }
        this.options = options; this.dictionaryError = "";
      } catch (error) { this.dictionaryError = error.message || "纠正措施字典加载失败"; }
    },
    /** @param {number|null} value 状态编码 @return {string} 字典标签或未确认提示 */
    statusLabel(value) {
      if (value === null || value === undefined || value === "") return "未确认";
      const option = this.options.find(item => item.value === value);
      return option ? option.label : "未维护编码（" + value + "）";
    },
    /** @param {number} index 当前页行号 @return {number} 跨页序号 */
    rowIndex(index) { return (this.query.current - 1) * this.query.size + index + 1; },
    /** 只接收最后一次分页响应；删除末页数据时退回仍存在的最后一页。 */
    async load() {
      const request = ++this.requestId;
      this.loading = true; this.selected = [];
      this.appliedQuery = Object.assign({}, this.query);
      try {
        const page = this.result(await api.page(this.appliedQuery));
        if (request !== this.requestId) return;
        this.total = Number(page.total) || 0;
        const last = Math.max(1, Math.ceil(this.total / this.query.size));
        if (this.query.current > last) { this.query.current = last; return this.load(); }
        this.records = page.records || [];
      } catch (error) {
        if (request === this.requestId) { this.records = []; this.total = 0; this.$message.error(error.message || "查询失败"); }
      } finally { if (request === this.requestId) this.loading = false; }
    },
    /** @param {Object} values 查询表单值，重置时为空条件；状态0保留 */
    search(values) {
      const data = values || this.$refs.queryForm.getQueryForm();
      this.query.pipelineCode = (data.pipelineCode || "").trim();
      const status = data.correctiveActionReady;
      this.query.correctiveActionReady = status === "" || status === null || status === undefined ? null : Number(status);
      this.query.current = 1; this.load();
    },
    /** @param {number} size 新每页数量 */
    changeSize(size) { this.query.size = size; this.query.current = 1; this.load(); },
    /** @param {number} current 新页码 */
    changePage(current) { this.query.current = current; this.load(); },
    /** 打开独立空表单，取消历史编辑后不残留旧主键或状态。 */
    openCreate() {
      this.editorRequestId += 1; this.editorLoading = false; this.editing = false; this.readonly = false;
      this.form = { id: null, pipelineCode: "", failureRecord: "", correctiveActionReady: null }; this.dialogVisible = true;
      this.$nextTick(() => { if (this.$refs.recordForm) this.$refs.recordForm.clearValidate(); });
    },
    /** @param {Object} row 当前行 @param {boolean} readonly 是否只读查看；详情始终按历史主键查询 */
    async openRecord(row, readonly) {
      const request = ++this.editorRequestId;
      this.dialogVisible = true; this.editing = true; this.readonly = readonly; this.editorLoading = true;
      this.form = { id: row.id, pipelineCode: "", failureRecord: "", correctiveActionReady: null };
      try {
        const item = this.result(await api.find(row.id));
        if (request === this.editorRequestId && this.dialogVisible) this.form = Object.assign({}, item);
      } catch (error) {
        if (request === this.editorRequestId) { this.dialogVisible = false; this.$message.error(error.message || "详情加载失败"); }
      } finally { if (request === this.editorRequestId) this.editorLoading = false; }
    },
    /** 关闭弹窗后使未完成的详情请求失效。 */
    closeEditor() { this.editorRequestId += 1; this.editorLoading = false; },
    /** 校验后只发送白名单字段；主动把下拉清空转换为null，避免丢失0。 */
    save() {
      if (this.saving || this.editorLoading || this.readonly) return;
      this.$refs.recordForm.validate(async valid => {
        if (!valid) return;
        const status = this.form.correctiveActionReady;
        const body = { pipelineCode: this.form.pipelineCode || null, failureRecord: this.form.failureRecord || null,
          correctiveActionReady: status === "" || status === undefined || status === null ? null : status };
        if (this.editing) body.id = this.form.id;
        this.saving = true;
        try {
          this.result(await (this.editing ? api.update(body) : api.create(body)));
          this.$message.success("保存成功"); this.dialogVisible = false; this.load();
        } catch (error) { this.$message.error(error.message || "保存失败"); }
        finally { this.saving = false; }
      });
    },
    /** @param {Array<Object>} rows 用户确认后逻辑删除的记录，取消不发送请求 */
    async removeRecords(rows) {
      if (this.deleting || !rows.length) return;
      const ids = rows.map(row => row.id);
      try { await this.$confirm("确认删除选中的 " + ids.length + " 条历史振动失效记录？", "删除确认", { type: "warning" }); }
      catch (error) { return; }
      this.deleting = true;
      try { this.result(await api.remove(ids)); this.$message.success("删除成功"); this.load(); }
      catch (error) { this.$message.error(error.message || "删除失败"); }
      finally { this.deleting = false; }
    },
    /** 打开文件选择，同一个文件可再次选择，但导入均为新增。 */
    openImport() { if (!this.importing) { this.$refs.fileInput.value = ""; this.$refs.fileInput.click(); } },
    /** @param {Event} event 文件选择事件，前端与后端均限制20MB */
    chooseFile(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      if (!/\.(xlsx|xls)$/i.test(file.name) || file.size > 20 * 1024 * 1024) { this.$message.warning("请选择20MB以内的xls或xlsx文件"); return; }
      this.importFile = file; this.importVisible = true;
    },
    /** 用户确认后上传文件，失败保留弹窗和原文件以便修正。 */
    async confirmImport() {
      if (this.importing || !this.importFile) return;
      const data = new FormData(); data.append("file", this.importFile); this.importing = true;
      try {
        const count = this.result(await api.importExcel(data));
        this.$message.success("导入成功，共新增 " + count + " 条历史记录");
        this.importVisible = false; this.importFile = null; this.query.current = 1; this.load();
      } catch (error) { this.$message.error(error.message || "导入失败"); }
      finally { this.importing = false; }
    },
    /** @param {Object} response 下载响应 @param {string} name 固定下载文件名；JSON错误不能保存成假Excel */
    async downloadBlob(response, name) {
      const type = response.headers && response.headers["content-type"] || "";
      if (type.indexOf("json") >= 0 || response.data && response.data.type && response.data.type.indexOf("json") >= 0) {
        const text = await new Promise((resolve, reject) => {
          const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsText(response.data);
        });
        const error = JSON.parse(text); throw new Error(error.msg || "下载失败");
      }
      const href = URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a"); link.href = href; link.download = name;
      document.body.appendChild(link); link.click(); document.body.removeChild(link); URL.revokeObjectURL(href);
    },
    /** 下载空模板，状态编码说明由固定协议表头提供。 */
    async downloadTemplate() {
      if (this.downloading) return; this.downloading = true;
      try { await this.downloadBlob(await api.template(), "历史振动失效记录导入模板.xlsx"); }
      catch (error) { this.$message.error(error.message || "模板下载失败"); }
      finally { this.downloading = false; }
    },
    /** 导出最后一次已应用筛选条件内的全部记录，不受当前页限制。 */
    async exportExcel() {
      if (this.exporting || this.loading) return; this.exporting = true;
      try { await this.downloadBlob(await api.exportExcel(this.appliedQuery), "历史振动失效记录.xlsx"); }
      catch (error) { this.$message.error(error.message || "导出失败"); }
      finally { this.exporting = false; }
    }
  }
};
</script>

<style scoped>
.record-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.dictionary-alert { margin: 0 0 14px; }
.record-preview { white-space: pre-line; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 22px; }
.import-file-name { color: #2567b1; font-weight: 600; overflow-wrap: anywhere; }
/* 与「小支管信息库」一致：表头与内容居中、表头不换行 */
/deep/ .cud-office-table th .cell,
/deep/ .cud-office-table td .cell { text-align: center; }
/deep/ .cud-office-table th .cell { white-space: nowrap; }
</style>
