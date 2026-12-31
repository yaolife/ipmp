import api from "./api";
import ConditionResults from "./components/ConditionResults";

// 当前工况控制能否发起计算。回看历史只依赖该版本的快照，不能用当前工况替换。
export default {
  components: { ConditionResults },
  data() {
    return {
      liveConditions: [], conditionsLoading: false, conditionError: "",
      conditionVersion: null, selectedCondition: 0, viewingHistory: false
    };
  },
  computed: {
    conditionWarning() {
      if (this.conditionsLoading) return "";
      if (this.conditionError) return this.conditionError;
      if (!this.liveConditions.length) return "该跨距尚无工况，请先在三维台账维护至少一条运行工况。";
      const types = this.liveConditions.map(row => row.operatingCondition);
      if (types.some((type, index) => ![0, 1, 2].includes(type) || types.indexOf(type) !== index)) {
        return "当前跨距存在未确认或重复的运行工况，请先在三维台账核对。";
      }
      return "";
    },
    conditionReady() {
      return !this.conditionsLoading && !this.conditionWarning;
    },
    conditionEntries() {
      if (this.conditionVersion) return this.conditionVersion.conditionResults || [];
      return this.liveConditions.map(condition => ({ condition }));
    },
    conditionTitle() {
      if (!this.conditionVersion) return "当前跨距工况";
      const version = this.conditionVersion.versionNo;
      if (!this.conditionEntries.length) return "历史版本 V" + version + "（旧版未保存工况）";
      if (version == null) return "分工况预览";
      return (this.viewingHistory ? "历史版本 V" : "已保存版本 V") + version + " · 工况快照";
    },
    activeCondition() {
      const entry = this.conditionEntries[this.selectedCondition];
      return entry && entry.condition;
    }
  },
  watch: {
    activeCondition() { this.syncLiveCondition(); },
    segmentId() {
      this.liveConditions = [];
      this.clearConditionResults();
      this.loadConditions();
    },
    "$route.query.historyId"() { this.openRouteHistory(); }
  },
  mounted() { this.openRouteHistory(); },
  activated() {
    if (this.segmentId && !this.conditionsLoading) this.loadConditions();
    this.openRouteHistory();
  },
  deactivated() { this._openedHistory = ""; },
  methods: {
    syncLiveCondition() {
      if (this.conditionVersion || !this.applyOperatingCondition) return;
      this.applyOperatingCondition(this.activeCondition || {});
    },
    refreshConditions() {
      if (this.conditionVersion) {
        if (this.scheduleRecalc) this.scheduleRecalc();
        else if (this.resetEvaluationResult) this.resetEvaluationResult();
        else this.applyResult(null);
      }
      this.loadConditions();
    },
    openRouteHistory() {
      this.$nextTick(() => {
        const route = this.$route;
        const id = route.query.historyId;
        if (!id || !route.path.endsWith("/" + this.assessmentPage) || route.query.segmentId !== this.segmentId) return;
        if (this._openedHistory === id) return;
        this._openedHistory = id;
        Promise.resolve(this._segmentDetailPromise).then(() => {
          if (route !== this.$route) return;
          if (this.loadHistoryDetail) this.loadHistoryDetail({ id });
          else this.loadHistory({ id });
        });
      });
    },
    loadConditions() {
      this.conditionError = "";
      this.conditionsLoading = !!this.segmentId;
      if (!this.segmentId) return;
      const current = this.captureSegmentRequest("spanConditions");
      api.getLofOperatingConditions(this.segmentId).then(res => {
        if (!current()) return;
        if (!this.isSuccessCode(res && res.code)) throw new Error((res && res.msg) || "跨距工况加载失败");
        this.liveConditions = res.data || [];
        if (!this.conditionVersion && !this.liveConditions[this.selectedCondition]) this.selectedCondition = 0;
      }).catch(error => {
        if (current()) this.conditionError = error.message || "跨距工况加载失败";
      }).finally(() => {
        if (current()) this.conditionsLoading = false;
      });
    },
    clearConditionResults() {
      this.conditionVersion = null;
      this.viewingHistory = false;
      this.selectedCondition = 0;
    },
    showConditionResults(data, history) {
      const previous = this.activeCondition;
      this.conditionVersion = data;
      this.viewingHistory = !!history;
      const index = this.conditionEntries.findIndex(item => previous &&
        item.condition.operatingCondition === previous.operatingCondition);
      this.selectCondition(Math.max(0, index));
    },
    selectCondition(index) {
      this.selectedCondition = index;
      const version = this.conditionVersion;
      if (!version) return;
      const entry = this.conditionEntries[index];
      // 表单会直接修改嵌套数组，切换时始终复制快照，防止串改另一条工况。
      const data = JSON.parse(JSON.stringify(entry ? entry.result : version));
      data.id = version.id;
      data.versionNo = version.versionNo;
      if (this.applyHistoryInputs) this.applyHistoryInputs(data.inputs);
      if (this.viewingHistory && this.conditionOverrides) {
        this.conditionOverrides = { c1: null, c2: null, c3: null, c4: null };
      }
      if (this.applyBackendResult) this.applyBackendResult(data);
      else this.applyResult(data);
    }
  }
};
