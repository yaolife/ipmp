import api from "./api";
import { isSuccessCode, unwrapList } from "./utils";
import assessmentRequestMixin from "./assessmentRequestMixin";

export default {
  mixins: [assessmentRequestMixin],
  data() {
    return {
      pageLoading: false,
      segments: [],
      segmentId: "",
      currentSegment: null
    };
  },
  created() {
    this.loadSegments();
  },
  activated() {
    // 缓存页面再次进入时created不会执行，必须重新应用跳转指定的管段。
    this.selectRouteSegment((this.$route && this.$route.query) || {});
  },
  beforeRouteUpdate(to, from, next) {
    this.selectRouteSegment(to.query || {});
    next();
  },
  methods: {
    isSuccessCode: isSuccessCode,
    unwrapList: unwrapList,
    selectRouteSegment(query) {
      const requestedId = query.segmentId || query.segment;
      if (requestedId == null || requestedId === "") return;
      const id = String(requestedId);
      // 路由跳转直接按字符串ID读取详情，不依赖候选页是否包含该节点。
      if (this.segmentId === id) return;
      this.segmentId = id;
      if (typeof this.onSegmentChange === "function") this.onSegmentChange(id);
    },
    segmentLabel(item) {
      if (!item) return "-";
      if (item.labelPath) return item.labelPath;
      const no = item.pipelineNo || item.segmentNo || item.nodeName || item.kks || "";
      const name = item.pipelineName || item.segmentName || item.name || "";
      if (no && name && no !== name) return no + "（" + name + "）";
      return no || name || item.id || "-";
    },
    // 不再加载整树，候选由分页选择器在展开时请求。
    loadSegments() { this.selectRouteSegment((this.$route && this.$route.query) || {}); },
    rememberSegmentOption(option) { this.segments = option ? [option] : []; },
    loadSegmentDetail(id) {
      const isCurrent = this.captureSegmentRequest("segmentDetail");
      if (!id) {
        this.currentSegment = null;
        if (typeof this.onSegmentLoaded === "function") this.onSegmentLoaded(null);
        return Promise.resolve(null);
      }
      const local = this.segments.find(item => item.id === id) || null;
      this.currentSegment = local;
      this.segmentDetailLoading = true;
      return api
        .getCalculationInputs(id)
        .then(res => {
          if (!isCurrent()) return null;
          this.segmentDetailLoading = false;
          if (this.isSuccessCode(res && res.code) && res.data) {
            const resolved = res.data;
            this.currentSegment = Object.assign({}, resolved.mainPipe || {}, {
              id: String(resolved.segmentId || id),
              nodeName: resolved.segmentNo || resolved.nodeName || (local && local.nodeName) || "",
              segmentNo: resolved.segmentNo || "",
              unitNo: resolved.unitNo,
              systemCode: resolved.systemCode,
              referencePipeName: resolved.referencePipeName,
              spanLengthM: resolved.spanLengthM,
              supportTypeCode: resolved.supportTypeCode,
              supportTypeName: resolved.supportTypeName,
              supportTypeValue: resolved.supportTypeValue,
              components: resolved.components || [],
              spanValveMass: resolved.spanValveMass || null,
              operatingCondition: resolved.operatingCondition || null
            });
          }
          if (typeof this.onSegmentLoaded === "function") {
            this.onSegmentLoaded(this.currentSegment);
          }
          return this.currentSegment;
        })
        .catch(() => {
          if (!isCurrent()) return null;
          this.segmentDetailLoading = false;
          this.$message.error("管段详情加载失败");
          if (typeof this.onSegmentLoaded === "function") {
            this.onSegmentLoaded(this.currentSegment);
          }
          return this.currentSegment;
        });
    }
  }
};
