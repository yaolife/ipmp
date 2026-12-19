<template>
  <div class="screen-page">
    <pixel-stream-loading
      v-if="!loaded"
      :progress="progress"
      :text="loadingTitle"
      :hint="loadingHint"
    ></pixel-stream-loading>
    <div class="screen-scene">
      <div class="videoWrapper" ref="videoWrapper"></div>
    </div>
    <div class="screen-online-count" v-show="onlineCountVisible">
      <i class="screen-online-dot"></i>
      <span>当前在线：{{ onlineUser }}人</span>
    </div>
    <button
      v-if="loaded && treeVisible"
      type="button"
      class="admin-entry"
      @click="goAdminBackend"
    >
      <i
        class="admin-entry-icon"
        :style="{
          WebkitMaskImage: 'url(' + adminEntryIcon + ')',
          maskImage: 'url(' + adminEntryIcon + ')'
        }"
      ></i>
      <span>{{ $t("lang.screen_admin_entry") }}</span>
    </button>
    <div
      class="screen-right"
      :class="{ 'is-monitor': detailTab === 'monitor' }"
      v-show="loaded && detailVisible"
    >
      <asset-detail-panel
        ref="detailPanel"
        :visible="detailVisible"
        :node-name="detailNodeName"
        :directory-path="directoryPath"
        @close="detailVisible = false"
        @tab-change="detailTab = $event"
      ></asset-detail-panel>
    </div>
    <video-monitor-dialog
      :visible="videoMonitorVisible"
      :video-url="videoMonitorUrl"
      @close="closeVideoMonitor"
    ></video-monitor-dialog>
  </div>
</template>

<script>
import AssetDetailPanel from "./components/AssetDetailPanel.vue";
import PixelStreamLoading from "./components/Loading.vue";
import VideoMonitorDialog from "./components/VideoMonitorDialog.vue";
import adminEntryIcon from "@/assets/img/admin-entry.png";
import { syncOnlineCount } from "@/utils/onlineCount";
import { isAccessAllowed3D } from "@/api/api.js";

export default {
  name: "DigitalTwinScreen",
  components: {
    AssetDetailPanel,
    PixelStreamLoading,
    VideoMonitorDialog
  },
  data() {
    return {
      treeData: [],
      currentNode: null,
      directoryPath: [],
      detailNodeName: "",
      detailVisible: false,
      detailTab: "basic",
      treeVisible: false,
      showcaseIconVisible: false,
      syncingFromUe: false,
      currentMeshId: "",
      userInfoLoading: true,
      loaded: false,
      progress: 0,
      pixelStreamRef: null,
      dcHandled: false,
      dcPollTimer: null,
      loadingHint: "",
      adminEntryIcon: adminEntryIcon,
      videoMonitorVisible: false,
      videoMonitorUrl: "",
      pipelineShowCaseSent: false,
      pipelineShowCaseTimer: null,
      engineLoaded: false,
      onlineUser: 1,
      onlineTimer: null,
      onlineCountVisible: false,
      accessAllowed3D: false
    };
  },
  computed: {
    pixelStreamUrl() {
      const metaUrl =
        this.$route && this.$route.meta && this.$route.meta.pixelStreamUrl;
      return metaUrl || this.$pixelStream.getUrl();
    },
    loadingTitle() {
      const meta = this.$route.meta;
      if (meta && typeof meta === "object" && meta.title) {
        return meta.title;
      }
      return "阳江核电融合定位可视化平台";
    },
    routePipelineId() {
      const query = (this.$route && this.$route.query) || {};
      return String(query.PipelineId || query.pipelineId || "").trim();
    }
  },
  watch: {
    routePipelineId() {
      this.pipelineShowCaseSent = false;
      this.clearPipelineShowCaseTimer();
      if (this.engineLoaded) this.schedulePipelineShowCase();
    },
    pixelStreamRef(el) {
      if (!el) return;
      this.bindPeerStreamElement(el);
    }
  },
  created() {
    this.bindUeEvents();
  },
  mounted() {
    this.userInfoLoading = false;
    window.addEventListener("ipmp-showcase", this.onDomShowCase);
    this.refreshOnlineCount();
    this.onlineTimer = setInterval(this.refreshOnlineCount, 60 * 1000);
    this.checkAccessAllowed3D();
  },
  activated() {
    if (!this.accessAllowed3D) return;
    if (!this.pixelStreamRef) {
      this.$nextTick(() => {
        this.ensurePeerStreamVideo();
      });
    }
    this.applyPendingDetail();
  },
  beforeDestroy() {
    if (this.onlineTimer) {
      clearInterval(this.onlineTimer);
      this.onlineTimer = null;
    }
    this.clearDcWatch();
    this.clearPipelineShowCaseTimer();
    this.$pixelStream.setSceneLoaded(false);
    this.unbindUeEvents();
    this.unbindPeerStreamRef();
    window.removeEventListener("ipmp-showcase", this.onDomShowCase);
  },
  methods: {
    refreshOnlineCount() {
      syncOnlineCount().then(count => {
        this.onlineUser = count;
      });
    },
    checkAccessAllowed3D() {
      const self = this;
      isAccessAllowed3D()
        .then(result => {
          if (self._isDestroyed) return;
          const body = result && result.data;
          if (body && body.data === true) {
            self.accessAllowed3D = true;
            self.startScreenBusiness();
            return;
          }
          if (body && body.data === false) {
            self.showAccessBusyTip();
          }
        })
        .catch(() => {});
    },
    showAccessBusyTip() {
      this.loadingHint = "前方资源火爆,请稍后重试";
    },
    startScreenBusiness() {
      const self = this;
      this.$nextTick(function() {
        self.applyPendingDetail();
        self.ensurePeerStreamVideo();
        self.startDcWatch();
        if (self.$pixelStream.lastMenu) {
          self.onSetMenu(self.$pixelStream.lastMenu);
        }
        if (self.$pixelStream.ready) {
          self.$pixelStream.sendGetCurrentState();
        }
      });
    },
    // 数据通道就绪检测：通道已打开但 onDcOpen 事件被漏掉时，主动补发 OPEN + GetCurrentState
    checkDcReady() {
      if (this.dcHandled) return true;
      const el = this.pixelStreamRef;
      if (!el || !el.dc || el.dc.readyState !== "open") return false;
      this.onPeerStreamDcOpen();
      return true;
    },
    startDcWatch() {
      const self = this;
      this.clearDcWatch();
      if (this.checkDcReady()) return;
      let tries = 0;
      this.dcPollTimer = setInterval(function() {
        tries += 1;
        if (self.checkDcReady() || tries > 40 || self._isDestroyed) {
          self.clearDcWatch();
        }
      }, 300);
    },
    clearDcWatch() {
      if (this.dcPollTimer) {
        clearInterval(this.dcPollTimer);
        this.dcPollTimer = null;
      }
    },
    applyPixelStreamId(el) {
      const url = this.pixelStreamUrl;
      if (!el || !url) return url;
      el.id = url;
      el.setAttribute("id", url);
      el.setAttribute("data-url", url);
      el.setAttribute("data-signal", url);
      console.info("[pixelStream] urlPrefix=YJ3DVP", url);
      return url;
    },
    isCorrectStream(el) {
      const wsUrl = (el && el.ws && el.ws.url) || "";
      const idUrl = (el && (el.id || (el.getAttribute && el.getAttribute("id")))) || "";
      const current = wsUrl || idUrl;
      return /[?&]urlPrefix=YJ3DVP(?:&|$)/i.test(current);
    },
    ensurePeerStreamVideo() {
      if (!this.accessAllowed3D) return;
      const wrap = this.$refs.videoWrapper;
      if (!wrap || !this.pixelStreamUrl) return;
      if (this.pixelStreamRef && this.pixelStreamRef.isConnected) {
        if (this.isCorrectStream(this.pixelStreamRef)) {
          this.bindPeerStreamElement(this.pixelStreamRef);
          return;
        }
        this.applyPixelStreamId(this.pixelStreamRef);
        try {
          this.pixelStreamRef.ws.close(1000);
        } catch (e) {}
        if (typeof this.pixelStreamRef.connectedCallback === "function") {
          this.pixelStreamRef.connectedCallback();
        }
        return;
      }
      let el = wrap.querySelector("video.pixelStream");
      if (el && typeof el.emitMessage === "function") {
        this.applyPixelStreamId(el);
        this.applyPeerStreamLayout(el, wrap);
        if (this.pixelStreamRef !== el) {
          this.pixelStreamRef = el;
        }
        this.bindPeerStreamElement(el);
        if (el.ws && el.ws.url && !/[?&]urlPrefix=YJ3DVP(?:&|$)/i.test(el.ws.url) && typeof el.connectedCallback === "function") {
          try {
            el.ws.close(1000);
          } catch (e) {}
          el.connectedCallback();
        }
        return;
      }
      el = document.createElement("video", { is: "peer-stream" });
      el.setAttribute("is", "peer-stream");
      el.setAttribute("idaudio", "");
      el.setAttribute("autoplay", "");
      el.setAttribute("playsinline", "");
      el.muted = true;
      this.applyPixelStreamId(el);
      el.className = "pixelStream";
      this.applyPeerStreamLayout(el, wrap);
      // 先绑定监听再挂载：挂载即开始握手，避免刷新时漏掉 onDcOpen 与引擎首包
      this.bindPeerStreamElement(el);
      wrap.appendChild(el);
      this.pixelStreamRef = el;
    },
    applyPeerStreamLayout(el, wrap) {
      const container = wrap || this.$refs.videoWrapper;
      if (container) {
        container.style.position = "relative";
        container.style.width = "100%";
        container.style.height = "100%";
      }
      if (!el) return;
      el.style.position = "absolute";
      el.style.top = "0";
      el.style.left = "0";
      el.style.right = "0";
      el.style.bottom = "0";
      el.style.width = "100%";
      el.style.height = "100%";
      el.style.display = "block";
      el.style.objectFit = "fill";
      el.style.background = "#000";
    },
    // 绑定 peer-stream 事件。必须在元素 appendChild 之前调用：
    // 元素一挂载就会立刻建立 websocket，刷新页面时服务端是热的、握手很快，
    // 数据通道打开以及引擎首条消息（UserInfo / SetMenu / ReturnCurrentState）
    // 可能早于 Vue watcher 触发而全部丢失，导致引擎一直等不到指令、画面全黑。
    bindPeerStreamElement(el) {
      if (!el || el.__ipmpBound) return;
      el.__ipmpBound = true;
      el.addEventListener("message", this.onPeerStreamMessage);
      el.addEventListener("onDcOpen", this.onPeerStreamDcOpen);
      el.addEventListener("ueDisConnected", this.onPeerStreamDisconnected);
      el.addEventListener("connLimit", this.onPeerStreamConnLimit);
      el.addEventListener("playing", this.onPeerStreamPlaying);
      el.addEventListener("loadeddata", this.onPeerStreamPlaying);
      el.enableChinese = true;
      this.$pixelStream.attachElement(el);
      window.pixelStreamRef = el;
      if (typeof el.emitMessage !== "function") {
        console.error(
          "[pixelStream] peer-stream 未生效，请确认已加载 static/peer-stream.js"
        );
      }
      // peer-stream 只在数据通道首次打开时派发一次 onDcOpen，这里补检测并轮询兜底
      this.checkDcReady();
      this.startDcWatch();
    },
    unbindPeerStreamRef() {
      const el = this.pixelStreamRef;
      if (el) {
        el.__ipmpBound = false;
        el.removeEventListener("message", this.onPeerStreamMessage);
        el.removeEventListener("onDcOpen", this.onPeerStreamDcOpen);
        el.removeEventListener("ueDisConnected", this.onPeerStreamDisconnected);
        el.removeEventListener("connLimit", this.onPeerStreamConnLimit);
        el.removeEventListener("playing", this.onPeerStreamPlaying);
        el.removeEventListener("loadeddata", this.onPeerStreamPlaying);
      }
      if (this.$pixelStream.getElement() === el) {
        this.$pixelStream.attachElement(null);
      }
      this.pixelStreamRef = null;
    },
    onPeerStreamMessage(e) {
      this.$pixelStream.handleMessage(e);
    },
    onPeerStreamDcOpen() {
      this.dcHandled = true;
      this.clearDcWatch();
      if (this.$message && typeof this.$message.closeAll === "function") {
        this.$message.closeAll();
      }
      this.$pixelStream.ready = true;
      this.$pixelStream.send(this.$pixelStream.EVENTS.OPEN, {});
      // 刷新重连时引擎实例可能已经在运行，不会再次主动请求 UserInfo，
      // 前端必须主动上报身份，否则引擎不恢复业务场景（表现为黑屏）
      this.sendUserInfo();
      this.$pixelStream.sendGetCurrentState();
      const self = this;
      [600, 2000].forEach(function(delay) {
        setTimeout(function() {
          if (self._isDestroyed || !self.$pixelStream.ready) return;
          self.sendUserInfo();
          self.$pixelStream.sendGetCurrentState();
          const el = self.pixelStreamRef;
          if (el && typeof el.sendClientResolution === "function") {
            el.sendClientResolution();
          }
        }, delay);
      });
      const el = this.pixelStreamRef;
      this.applyPeerStreamLayout(el);
      if (el && typeof el.sendClientResolution === "function") {
        el.sendClientResolution();
        setTimeout(function() {
          el.sendClientResolution();
        }, 200);
      }
      if (el && typeof el.play === "function") {
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(function() {});
        }
      }
      const modelId = this.$route.params.modelId;
      if (modelId) {
        const self = this;
        setTimeout(function() {
          self.$pixelStream.send("focus", modelId);
        }, 1000);
      }
    },
    onPeerStreamPlaying() {
      // 只代表视频有帧，不代表引擎场景已就绪，这里仅推进进度条
      if (this.loaded) return;
      if (this.progress < 60) this.progress = 60;
    },
    markPixelStreamLoaded() {
      this.loaded = true;
      this.progress = 100;
      this.loadingHint = "";
      this.$pixelStream.setSceneLoaded(true);
    },
    onPeerStreamDisconnected() {
      this.loaded = false;
      this.dcHandled = false;
      this.$pixelStream.ready = false;
      this.$pixelStream.setSceneLoaded(false);
      this.$message.error("服务异常关闭 正在重启");
      const el = this.pixelStreamRef;
      if (el && el.ws && typeof el.ws.close === "function") {
        el.ws.close();
      }
    },
    onPeerStreamConnLimit(e) {
      const limit = e && e.detail;
      this.$message({
        showClose: true,
        message: "连接数已达到上限 连接数上限:" + limit,
        duration: 0,
        type: "warning"
      });
    },
    bindUeEvents() {
      const ps = this.$pixelStream;
      ps.on(ps.EVENTS.SELECT_MESH, this.onUeSelectMesh);
      ps.on(ps.EVENTS.CANCEL_SELECTED_MESH, this.onUeCancelSelectedMesh);
      ps.on(ps.EVENTS.SHOW_DETAILS, this.onUeShowDetails);
      ps.on(ps.EVENTS.SHOW_ONLINE_MONITORING, this.onUeShowOnlineMonitoring);
      ps.on(ps.EVENTS.SET_MENU, this.onSetMenu);
      ps.on(ps.EVENTS.RETURN_CURRENT_STATE, this.onReturnCurrentState);
      ps.on(ps.EVENTS.EXIT_SHOW_CASE, this.onExitShowCase);
      ps.on(ps.EVENTS.OPEN_VIDEO_MONITOR, this.onOpenVideoMonitor);
      ps.on("OpenVideoMonitor", this.onOpenVideoMonitor);
      ps.on(ps.EVENTS.PROGRESS, this.onUeProgress);
      ps.on(ps.EVENTS.USER_INFO, this.onUeUserInfo);
      ps.on("loaded", this.onEngineLoaded);
    },
    unbindUeEvents() {
      const ps = this.$pixelStream;
      ps.off(ps.EVENTS.SELECT_MESH, this.onUeSelectMesh);
      ps.off(ps.EVENTS.CANCEL_SELECTED_MESH, this.onUeCancelSelectedMesh);
      ps.off(ps.EVENTS.SHOW_DETAILS, this.onUeShowDetails);
      ps.off(ps.EVENTS.SHOW_ONLINE_MONITORING, this.onUeShowOnlineMonitoring);
      ps.off(ps.EVENTS.SET_MENU, this.onSetMenu);
      ps.off(ps.EVENTS.RETURN_CURRENT_STATE, this.onReturnCurrentState);
      ps.off(ps.EVENTS.EXIT_SHOW_CASE, this.onExitShowCase);
      ps.off(ps.EVENTS.OPEN_VIDEO_MONITOR, this.onOpenVideoMonitor);
      ps.off("OpenVideoMonitor", this.onOpenVideoMonitor);
      ps.off(ps.EVENTS.PROGRESS, this.onUeProgress);
      ps.off(ps.EVENTS.USER_INFO, this.onUeUserInfo);
      ps.off("loaded", this.onEngineLoaded);
    },
    /** 引擎 loaded 到达后，再按 URL 中的 PipelineId 发送 ShowCase。 */
    onEngineLoaded() {
      this.engineLoaded = true;
      this.markPixelStreamLoaded();
      this.schedulePipelineShowCase();
    },
    clearPipelineShowCaseTimer() {
      if (!this.pipelineShowCaseTimer) return;
      clearTimeout(this.pipelineShowCaseTimer);
      this.pipelineShowCaseTimer = null;
    },
    /**
     * 不能在 loaded 的消息回调里同步发送。
     * 回调还没返回时引擎尚未就绪，ShowCase 会被丢掉，场景仍停在 PipelineNetwork。
     */
    schedulePipelineShowCase() {
      const pipelineId = this.routePipelineId;
      if (!this.engineLoaded || !pipelineId || this.pipelineShowCaseSent) return;
      this.pipelineShowCaseSent = true;
      this.clearPipelineShowCaseTimer();
      const self = this;
      this.pipelineShowCaseTimer = setTimeout(function() {
        self.pipelineShowCaseTimer = null;
        self.$pixelStream.sendShowCase(pipelineId);
      }, 300);
    },
    sendUserInfo() {
      this.$pixelStream.send("userInfo", this.$pixelStream.getUserInfoPayload());
    },
    onUeUserInfo() {
      this.sendUserInfo();
    },
    onUeProgress(data) {
      this.progress = Number(data) || 0;
    },
    getMeshId(node, fallback) {
      return (
        this.$pixelStream.getNodeMeshId(node) ||
        this.$pixelStream.normalizeMeshId(fallback)
      );
    },
    findNodePath(nodes, id, path) {
      const list = Array.isArray(nodes) ? nodes : [];
      for (let i = 0; i < list.length; i++) {
        const node = list[i];
        const next = path.concat(node);
        if (String(node.id) === String(id)) return next;
        const found = this.findNodePath(node.children || [], id, next);
        if (found) return found;
      }
      return null;
    },
    updateDirectoryPath(directoryId) {
      this.directoryPath = directoryId
        ? this.findNodePath(this.treeData, directoryId, []) || []
        : [];
    },
    resolveVideoMonitorUrl(data) {
      if (data == null || data === "") return "";
      if (typeof data === "string") {
        return data.replace(/^["']+|["']+$/g, "").trim();
      }
      var url = data.url || data.URL || data.playURL || data.playUrl || data.data || "";
      return String(url).replace(/^["']+|["']+$/g, "").trim();
    },
    onOpenVideoMonitor(data) {
      var url = this.resolveVideoMonitorUrl(data);
      if (!url) return;
      this.videoMonitorUrl = url;
      this.videoMonitorVisible = true;
    },
    closeVideoMonitor() {
      this.videoMonitorVisible = false;
      this.videoMonitorUrl = "";
    },
    onReturnCurrentState(data) {
      // 引擎能返回当前状态，说明业务已就绪（刷新重连时可能收不到 loaded）
      this.markPixelStreamLoaded();
      const state = this.$pixelStream.normalizeCurrentState(data);
      const states = this.$pixelStream.STATES;
      if (state === states.NONE) {
        this.treeVisible = false;
        this.detailVisible = false;
        this.showcaseIconVisible = false;
        this.$refs.treePanel && this.$refs.treePanel.clearCurrent();
        return;
      }
      if (state === states.PIPELINE_NETWORK) {
        this.treeVisible = true;
        this.showcaseIconVisible = true;
        this.detailVisible = false;
        return;
      }
      if (state === states.SHOW_CASE) {
        this.treeVisible = false;
        this.detailVisible = false;
        this.showcaseIconVisible = false;
        this.$refs.treePanel && this.$refs.treePanel.clearCurrent();
      }
    },
    onSetMenu(data) {
      const menu = String(data == null ? "" : data)
        .replace(/\0/g, "")
        .replace(/^["']+|["']+$/g, "")
        .trim();
      const showPlant =
        menu === this.$pixelStream.MENUS.PIPELINE_NETWORK_PLANT;
      this.treeVisible = showPlant;
      this.onlineCountVisible = showPlant;
      if (showPlant) {
        this.showcaseIconVisible = true;
        this.refreshOnlineCount();
      } else {
        this.detailVisible = false;
        this.$refs.treePanel && this.$refs.treePanel.clearCurrent();
      }
    },
    onExitShowCase(data) {
      const modelNo = this.$pixelStream.normalizeMeshId(data);
      this.treeVisible = true;
      this.showcaseIconVisible = true;
      if (!modelNo) return;
      this.syncingFromUe = true;
      this.currentMeshId = modelNo;
      this.$pixelStream.selectedMeshId = modelNo;
      const node = this.syncTreeByMeshId(modelNo);
      this.currentNode = node;
      this.syncingFromUe = false;
    },
    onTreeShowcase(node, modelNo) {
      const id = String(modelNo == null ? "" : modelNo).trim();
      this.currentNode = node;
      this.currentMeshId = id;
      if (id) this.$pixelStream.selectedMeshId = id;
      this.treeVisible = false;
      this.showcaseIconVisible = false;
    },
    onDomShowCase(e) {
      this.onTreeShowcase(null, e && e.detail);
    },
    goAdminBackend() {
      const route = this.$router.resolve({ path: "/pipeDatabase" });
      window.open(route.href, "_blank");
    },
    applyPendingDetail() {
      const pending = this.$pixelStream.consumePendingDetail();
      if (!pending) return;
      this.openDetailPanel(pending.meshId, pending.tab);
    },
    onTreeLoaded(treeData) {
      this.treeData = treeData || [];
      const pending = this.$pixelStream.pendingDetail;
      const meshId =
        (pending && pending.meshId) ||
        this.currentMeshId ||
        this.$pixelStream.selectedMeshId;
      if (meshId) {
        this.syncTreeByMeshId(meshId);
        if (pending) this.applyPendingDetail();
      }
    },
    onTreeSelect(node, meshId) {
      const id = this.getMeshId(node, meshId);
      this.currentNode = node;
      if (this.syncingFromUe) {
        this.currentMeshId = id;
        return;
      }
      if (this.currentMeshId && this.currentMeshId !== id) {
        this.$pixelStream.sendCancelSelectedMesh(this.currentMeshId);
      }
      this.currentMeshId = id;
      this.$pixelStream.sendSelectMesh(id);
    },
    onTreeUnselect(node, meshId) {
      const id = this.getMeshId(node, meshId) || this.currentMeshId;
      this.currentNode = null;
      if (this.syncingFromUe) {
        this.currentMeshId = "";
        return;
      }
      this.$pixelStream.sendCancelSelectedMesh(id);
      this.currentMeshId = "";
    },
    onTreeClose() {
      this.treeVisible = false;
      this.$refs.treePanel && this.$refs.treePanel.clearCurrent();
    },
    syncTreeByMeshId(meshId) {
      const id = this.$pixelStream.normalizeMeshId(meshId);
      if (!this.$refs.treePanel) return null;
      if (!id) {
        this.$refs.treePanel.clearCurrent();
        return null;
      }
      return this.$refs.treePanel.selectByMeshId(id);
    },
    onUeSelectMesh(data) {
      const meshId = this.$pixelStream.normalizeMeshId(data);
      this.syncingFromUe = true;
      this.currentMeshId = meshId;
      this.$pixelStream.selectedMeshId = meshId;
      const node = this.syncTreeByMeshId(meshId);
      this.currentNode = node;
      this.syncingFromUe = false;
    },
    onUeCancelSelectedMesh(data) {
      const meshId = this.$pixelStream.normalizeMeshId(data);
      if (meshId && this.currentMeshId && meshId !== this.currentMeshId) return;
      this.syncingFromUe = true;
      this.currentMeshId = "";
      this.currentNode = null;
      this.$pixelStream.selectedMeshId = "";
      this.$refs.treePanel && this.$refs.treePanel.clearCurrent();
      this.syncingFromUe = false;
    },
    onUeShowDetails(data) {
      this.openDetailPanel(data, "basic");
    },
    onUeShowOnlineMonitoring(data) {
      this.openDetailPanel(data, "related");
    },
    openDetailPanel(meshId, tab) {
      const id = this.$pixelStream.normalizeMeshId(meshId) || this.currentMeshId;
      this.detailVisible = true;
      this.detailNodeName = id || "";
      this.$nextTick(() => {
        this.$refs.detailPanel && this.$refs.detailPanel.setActiveTab(tab || "basic");
      });
      if (id) {
        this.currentMeshId = id;
        this.$pixelStream.selectedMeshId = id;
        this.syncingFromUe = true;
        const node = this.syncTreeByMeshId(id);
        this.currentNode = node;
        this.syncingFromUe = false;
        if (node && node.id) this.updateDirectoryPath(node.id);
      }
    }
  }
};
</script>

<style lang="less" scoped>
.screen-page {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #000;
}
.screen-scene {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 1;
  overflow: hidden;
  background: #000;
}
.videoWrapper {
  position: relative;
  width: 100%;
  height: 100%;
}
.pixelStream {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: fill;
  background: #000;
}
.screen-left {
  position: absolute;
  left: 1.56%;
  top: 8.33%;
  bottom: 7.41%;
  width: 16.56%;
  z-index: 5000;
  pointer-events: auto;
}
.screen-right {
  position: absolute;
  left: 20%;
  top: 9.26%;
  width: 62%;
  height: 75.93%;
  z-index: 2;
  pointer-events: auto;
}
.screen-right.is-monitor {
  left: 18.2%;
  width: auto;
  right: 0.4%;
}
.screen-online-count {
  position: fixed;
  top: 6.5%;
  right: 10.5%;
  z-index: 4500;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 9.3%;
  height: 5.6%;
  color: #ffffff;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 1px;
  line-height: 1;
  white-space: nowrap;
  pointer-events: none;
  font-family: Microsoft YaHei, "PingFang SC", sans-serif;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
}
.screen-online-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #3dff9a;
  box-shadow: 0 0 0 3px rgba(61, 255, 154, 0.35);
  flex-shrink: 0;
}
</style>
<style lang="less">
.screen-page .admin-entry {
  position: fixed !important;
  top: 13% !important;
  right: 0.89% !important;
  z-index: 4000 !important;
  box-sizing: border-box;
  width: 110px;
  height: 36px;
  padding: 0 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 9px;
  border: 0.5px solid #d0d0d0;
  background: rgba(13, 36, 53, 0.6);
  color: #ffffff;
  font-size: 14px;
  line-height: 1;
  letter-spacing: 0;
  white-space: nowrap;
  cursor: pointer;
  outline: none;
  -webkit-appearance: none;
  appearance: none;
  font-family: Microsoft YaHei, "PingFang SC", sans-serif;
  pointer-events: auto;
}
.screen-page .admin-entry-icon {
  display: inline-block;
  width: 18px;
  height: 18px;
  margin-right: 6px;
  flex-shrink: 0;
  background-color: #84deff;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-position: center;
  mask-position: center;
  -webkit-mask-size: contain;
  mask-size: contain;
}
/* 动态插入的 video 没有 scoped data-v 属性，必须用非 scoped 才能铺满 */
.screen-page .videoWrapper {
  position: relative;
  width: 100%;
  height: 100%;
}
.screen-page .videoWrapper video,
.screen-page video.pixelStream,
.screen-page video[is="peer-stream"] {
  position: absolute !important;
  top: 0 !important;
  left: 0 !important;
  width: 100% !important;
  height: 100% !important;
  display: block !important;
  object-fit: fill !important;
  background: #000;
}
</style>
