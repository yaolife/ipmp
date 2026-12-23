<template>
  <div class="lof-segment-selector">
    <el-select :value="value" filterable remote clearable reserve-keyword
      :remote-method="search" :loading="loading" placeholder="输入跨距编号、系统或管线名称搜索"
      size="small" style="width:100%" @visible-change="onVisible" @change="choose">
      <el-option v-for="item in options" :key="String(item.id)" :label="label(item)" :value="String(item.id)"></el-option>
      <div v-if="!loading" class="segment-page-tools" @mousedown.prevent>
        <span>共 {{ total }} 条 · 第 {{ page }} / {{ pageCount }} 页</span>
        <button type="button" :disabled="page <= 1" @click.stop="loadPage(page - 1)">上一页</button>
        <button type="button" :disabled="page >= pageCount" @click.stop="loadPage(page + 1)">下一页</button>
      </div>
    </el-select>
  </div>
</template>
<script>
import api from "../api";
export default {
  name: "LofSegmentSelect",
  props: { value: {type:String,default:""}, selected: {type:Object,default:null} },
  data() { return {rows:[],keyword:"",page:1,total:0,loading:false,loaded:false,requestId:0}; },
  computed: {
    pageCount() { return Math.max(1,Math.ceil(this.total / 30)); },
    options() {
      const rows = this.rows.slice();
      // 已选项即使不在当前搜索页也必须保留标签，不能显示雪花ID或丢失选择。
      if (this.value && !rows.some(row => String(row.id) === this.value)) {
        rows.unshift(this.selected && String(this.selected.id) === this.value ? this.selected : {id:this.value,nodeName:this.value});
      }
      return rows;
    }
  },
  beforeDestroy() { this.requestId += 1; },
  methods: {
    label(item) {
      const name = item.segmentNo || item.nodeName || item.id || "";
      const pipes = item.referencePipeName || item.pipelineName || "";
      const extra = pipes && pipes !== name ? "（管线 " + pipes + "）" : "";
      const unit = item.unitNo == null ? "" : "机组" + item.unitNo + " / ";
      return unit + (item.systemCode || item.parentName || "") + " / " + name + extra;
    },
    onVisible(visible) { if (visible && !this.loaded && !this.loading) this.loadPage(1); },
    search(keyword) {
      this.keyword = String(keyword || "").trim().slice(0,255);
      this.loadPage(1);
    },
    loadPage(page) {
      const requestId = ++this.requestId;
      this.loading = true;
      return api.pageLofSegmentOptions({keyword:this.keyword,current:page,size:30}).then(res => {
        if (requestId !== this.requestId || this._isDestroyed) return;
        if (!res || Number(res.code) !== 0) throw new Error(res && res.msg || "管段选项加载失败");
        const data = res.data || {};
        this.rows = (data.records || []).map(item => Object.assign({},item,{id:String(item.id)}));
        this.total = Number(data.total) || 0;
        this.page = page;
        this.loaded = true;
      }).catch(error => {
        if (requestId !== this.requestId || this._isDestroyed) return;
        this.loaded = false;
        this.$message.error(error.message || "管段选项加载失败");
      }).finally(() => { if (requestId === this.requestId && !this._isDestroyed) this.loading = false; });
    },
    choose(value) {
      const id = value == null ? "" : String(value);
      const option = this.options.find(item => String(item.id) === id) || null;
      this.$emit("selected",option);
      this.$emit("input",id);
      this.$emit("change",id);
    }
  }
};
</script>
<style scoped>
.segment-page-tools {display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-top:1px solid #e8edf3;color:#8793a5;font-size:12px;position:sticky;bottom:0;background:#fff;z-index:1;}
.segment-page-tools button {border:0;background:transparent;color:#315c98;cursor:pointer;font-size:12px;padding:3px;}
.segment-page-tools button:disabled {color:#b7c0cc;cursor:default;}
</style>
