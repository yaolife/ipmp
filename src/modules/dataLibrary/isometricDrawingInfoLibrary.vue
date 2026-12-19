<template>
  <div class="cud-commom-form-style isometric-drawing-library">
    <div class="cud__scroll--div">
      <el-card>
        <query-form
          ref="queryForm"
          queryFormId="isometricDrawingInfoLibrary"
          :queryFields="queryFields"
          :validate-input="true"
          :loading="loading"
          :showMoreSetting="false"
          labelWidth="120px"
          class="cud-commom-form-search"
          @submit="search"
          @resize="initHeight"
        ></query-form>
      </el-card>

      <el-card>
        <div class="table-button">
          <el-button size="small" :disabled="importing" @click="downloadTemplate">下载模板</el-button>
          <el-button size="small" type="primary" :loading="importing" @click="openImport">导入</el-button>
        </div>
        <el-row class="cud__table--list" :style="{ height: computedTableHeight + 'px' }">
          <el-table
            :data="records"
            v-loading="loading"
            row-key="id"
            border
            stripe
            highlight-current-row
            :max-height="computedTableHeight"
            header-row-class-name="cud-office-table-header"
            class="cud-office-table"
          >
          <el-table-column prop="nodeName" label="节点名称" min-width="260" align="center" header-align="center" show-overflow-tooltip></el-table-column>
          <el-table-column prop="isometricDrawingNo" label="等轴图图号" min-width="280" align="center" header-align="center" show-overflow-tooltip></el-table-column>
          <el-table-column label="操作" width="140" fixed="right" align="center" header-align="center">
            <template slot-scope="scope">
              <el-button type="text" size="small" class="cud-common-operate-edit" @click="openEdit(scope.row)">编辑</el-button>
              <el-button type="text" size="small" class="cud-common-operate-delete" @click="removeOne(scope.row)">删除</el-button>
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

    <input ref="fileInput" type="file" accept=".xlsx,.xls" hidden @change="selectImportFile">

    <el-dialog title="编辑等轴图图号" :visible.sync="editVisible" width="540px" append-to-body :close-on-click-modal="false">
      <div class="record-identity">节点名称：{{ form.nodeName }}</div>
      <el-form ref="editForm" :model="form" :rules="rules" label-position="top" size="small">
        <el-form-item label="等轴图图号" prop="isometricDrawingNo">
          <el-input
            v-model.trim="form.isometricDrawingNo"
            maxlength="255"
            show-word-limit
            v-input-check="{ maxLength: 255, maxBytes: 255, kind: 'text' }"
          ></el-input>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button size="small" :disabled="saving" @click="editVisible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="saving" @click="save">保存</el-button>
      </div>
    </el-dialog>

    <el-dialog title="导入等轴图图号" :visible.sync="importVisible" width="540px" append-to-body :close-on-click-modal="false">
      <p class="import-file-name">{{ importFile && importFile.name }}</p>
      <p>读取工作簿中的“等轴图图号”工作表。按管线图层原名匹配，已有名称更新图号，不存在的名称新增记录。</p>
      <p>也可以使用两列表头模板导入。节点名称和等轴图图号都不能为空。</p>
      <div slot="footer">
        <el-button size="small" :disabled="importing" @click="importVisible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="importing" @click="confirmImport">确认导入</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import api from "./api/isometricDrawing";
import queryForm from "@/components/common/queryForm";
import { calcHeight, throttle } from "@/utils/funcUtil";

export default {
  name: "IsometricDrawingInfoLibrary",
  components: { queryForm },
  data() {
    return {
      query: { keyword: "", current: 1, size: 10 },
      records: [],
      total: 0,
      loading: false,
      requestId: 0,
      maxTableHeight: 0,
      form: { id: "", nodeName: "", isometricDrawingNo: "" },
      editVisible: false,
      saving: false,
      importVisible: false,
      importing: false,
      importFile: null,
      rules: {
        isometricDrawingNo: [{ required: true, message: "请输入等轴图图号", trigger: "blur" }]
      }
    };
  },
  computed: {
    /** 查询条件：与「小支管信息库」使用同一查询表单组件 */
    queryFields() {
      return [{ name: "keyword", label: "关键词", value: "", type: "input", display: true, order: 1, maxLength: 255 }];
    },
    computedTableHeight() {
      return this.maxTableHeight;
    }
  },
  created() {
    this.load();
  },
  mounted() {
    this.initHeight();
    this.resizeHandler = throttle(this.initHeight, 500);
    window.addEventListener("resize", this.resizeHandler);
  },
  beforeDestroy() {
    this.requestId += 1;
    window.removeEventListener("resize", this.resizeHandler);
  },
  methods: {
    /** 根据当前窗口和表格区域计算可用高度。 */
    initHeight() {
      calcHeight(this);
    },
    /** 读取统一API包装中的业务数据，并将业务失败转换为可显示异常。 */
    result(response) {
      const body = response && response.data;
      if (!body || String(body.code) !== "0") {
        throw new Error(body && (body.msg || body.message) || "操作失败");
      }
      return body.data;
    },
    /** 按当前筛选条件加载分页数据，并忽略已经过期的并发请求。 */
    async load() {
      const requestId = ++this.requestId;
      this.loading = true;
      try {
        const page = this.result(await api.page(Object.assign({}, this.query)));
        if (requestId !== this.requestId) return;
        this.records = page.records || [];
        this.total = Number(page.total) || 0;
      } catch (error) {
        if (requestId === this.requestId) {
          this.records = [];
          this.total = 0;
          this.$message.error(error.message || "等轴图图号加载失败");
        }
      } finally {
        if (requestId === this.requestId) this.loading = false;
        this.$nextTick(this.initHeight);
      }
    },
    /** 从当前关键词开始查询。 */
    /** @param {Object} values 查询表单值；点击重置时查询表单也会以空值触发 */
    search(values) {
      const data = values || (this.$refs.queryForm ? this.$refs.queryForm.getQueryForm() : {});
      this.query.keyword = String((data && data.keyword) || "").trim();
      this.query.current = 1;
      this.load();
    },
    /** 清空搜索词并恢复第一页。 */
    reset() {
      this.query = { keyword: "", current: 1, size: this.query.size };
      this.load();
    },
    /** 切换分页大小并重新查询第一页。 */
    changeSize(size) {
      this.query.size = size;
      this.query.current = 1;
      this.load();
    },
    /** 查询指定页。 */
    changePage(page) {
      this.query.current = page;
      this.load();
    },
    /** 打开编辑框，节点名称只读，仅允许修改图号。 */
    openEdit(row) {
      this.form = {
        id: row.id,
        nodeName: row.nodeName,
        isometricDrawingNo: row.isometricDrawingNo || ""
      };
      this.editVisible = true;
    },
    /** 校验并保存选中记录的图号。 */
    save() {
      if (this.saving) return;
      this.$refs.editForm.validate(async valid => {
        if (!valid) return;
        this.saving = true;
        try {
          this.result(await api.update({
            id: this.form.id,
            isometricDrawingNo: this.form.isometricDrawingNo.trim()
          }));
          this.$message.success("保存成功");
          this.editVisible = false;
          await this.load();
        } catch (error) {
          this.$message.error(error.message || "等轴图图号保存失败");
        } finally {
          this.saving = false;
        }
      });
    },
    /** 确认后逻辑删除所选图号，保留数据库审计历史。 */
    async removeOne(row) {
      try {
        await this.$confirm("删除节点“" + row.nodeName + "”对应的等轴图图号？", "确认删除", { type: "warning" });
        this.result(await api.remove(row.id));
        this.$message.success("删除成功");
        if (this.records.length === 1 && this.query.current > 1) this.query.current -= 1;
        await this.load();
      } catch (error) {
        if (error !== "cancel") this.$message.error(error.message || "等轴图图号删除失败");
      }
    },
    /** 打开文件选择器前清除旧文件选择。 */
    openImport() {
      if (this.importing) return;
      this.$refs.fileInput.value = "";
      this.$refs.fileInput.click();
    },
    /** 校验导入文件扩展名和大小后显示导入确认信息。 */
    selectImportFile(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      if (!/\.(xlsx|xls)$/i.test(file.name) || file.size > 20 * 1024 * 1024) {
        this.$message.warning("请选择20MB以内的Excel文件");
        return;
      }
      this.importFile = file;
      this.importVisible = true;
    },
    /** 发送Excel，后端按节点名称更新已有图号或新增映射。 */
    async confirmImport() {
      if (!this.importFile || this.importing) return;
      const data = new FormData();
      data.append("file", this.importFile);
      this.importing = true;
      try {
        const count = this.result(await api.importExcel(data));
        this.$message.success("导入成功，共处理" + count + "条图号");
        this.importVisible = false;
        this.importFile = null;
        await this.load();
      } catch (error) {
        this.$message.error(error.message || "等轴图图号导入失败");
      } finally {
        this.importing = false;
      }
    },
    /** 处理二进制模板下载以及后端返回的JSON错误。 */
    async downloadBlob(response, filename) {
      const contentType = response.headers && response.headers["content-type"] || "";
      if (contentType.indexOf("json") >= 0) {
        const text = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsText(response.data);
        });
        const error = JSON.parse(text);
        throw new Error(error.msg || error.message || "模板下载失败");
      }
      const href = URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = href;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(href);
    },
    /** 下载包含节点名称和图号表头的两列表格模板。 */
    async downloadTemplate() {
      try {
        await this.downloadBlob(await api.template(), "等轴图图号导入模板.xlsx");
      } catch (error) {
        this.$message.error(error.message || "模板下载失败");
      }
    }
  }
};
</script>

<style lang="less" scoped>
.isometric-drawing-library .table-button { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 10px; }
.isometric-drawing-library .record-identity { padding: 12px 14px; margin-bottom: 16px; background: #f5f7fa; color: #606266; border-radius: 4px; }
.isometric-drawing-library .import-file-name { font-weight: 600; overflow-wrap: anywhere; }
/* 与「小支管信息库」一致：表头与内容居中、表头不换行 */
/deep/ .cud-office-table th .cell,
/deep/ .cud-office-table td .cell { text-align: center; }
/deep/ .cud-office-table th .cell { white-space: nowrap; }
</style>
