<template>
  <div
    class="pipeline-model-tree-overlay"
    v-show="overlayVisible"
  >
    <model-tree-panel
      v-if="panelMounted"
      ref="treePanel"
      :icon-visible="showcaseIconVisible"
      @loaded="onTreeLoaded"
      @select="onTreeSelect"
      @unselect="onTreeUnselect"
      @showcase="onTreeShowcase"
      @close="visible = false"
    ></model-tree-panel>
  </div>
</template>

<script>
import ModelTreePanel from "./ModelTreePanel.vue";

export default {
  name: "PipelineModelTreeOverlay",
  components: {
    ModelTreePanel
  },
  data() {
    return {
      visible: false,
      sceneReady: false,
      showcaseIconVisible: false,
      syncingFromUe: false,
      currentMeshId: ""
    };
  },
  computed: {
    isDigitalTwinPage() {
      const path = this.$route.path || "";
      return (
        path === "/YJ3DVP" ||
        path.indexOf("/YJ3DVP/") === 0 ||
        path === "/screen" ||
        path.indexOf("/screen/") === 0
      );
    },
    /** 仅三维页、入口 loading 结束后，且引擎要求展示时才显示。 */
    overlayVisible() {
      return this.isDigitalTwinPage && this.sceneReady && this.visible;
    },
    panelMounted() {
      return this.overlayVisible;
    }
  },
  created() {
    const ps = this.$pixelStream;
    this.sceneReady = !!ps.sceneLoaded;
    ps.on(ps.EVENTS.SCENE_LOADED, this.onSceneLoaded);
    ps.on(ps.EVENTS.SET_MENU, this.onSetMenu);
    ps.on(ps.EVENTS.RETURN_CURRENT_STATE, this.onReturnCurrentState);
    ps.on(ps.EVENTS.EXIT_SHOW_CASE, this.onExitShowCase);
    ps.on(ps.EVENTS.SELECT_MESH, this.onUeSelectMesh);
    ps.on(ps.EVENTS.CANCEL_SELECTED_MESH, this.onUeCancelSelectedMesh);
    ps.on(ps.EVENTS.SHOW_DETAILS, this.onUeShowDetails);
    ps.on(ps.EVENTS.SHOW_ONLINE_MONITORING, this.onUeShowOnlineMonitoring);
    // 入口未完成时只记录意图，不立刻挂载列表，避免盖在 loading 上。
    if (this.sceneReady && ps.lastMenu) this.onSetMenu(ps.lastMenu);
  },
  mounted() {
    this.$pixelStream.bindWhenReady();
    window.addEventListener("ipmp-showcase", this.onDomShowCase);
  },
  beforeDestroy() {
    const ps = this.$pixelStream;
    ps.off(ps.EVENTS.SCENE_LOADED, this.onSceneLoaded);
    ps.off(ps.EVENTS.SET_MENU, this.onSetMenu);
    ps.off(ps.EVENTS.RETURN_CURRENT_STATE, this.onReturnCurrentState);
    ps.off(ps.EVENTS.EXIT_SHOW_CASE, this.onExitShowCase);
    ps.off(ps.EVENTS.SELECT_MESH, this.onUeSelectMesh);
    ps.off(ps.EVENTS.CANCEL_SELECTED_MESH, this.onUeCancelSelectedMesh);
    ps.off(ps.EVENTS.SHOW_DETAILS, this.onUeShowDetails);
    ps.off(ps.EVENTS.SHOW_ONLINE_MONITORING, this.onUeShowOnlineMonitoring);
    this.$pixelStream.stopBindWatch();
    window.removeEventListener("ipmp-showcase", this.onDomShowCase);
  },
  methods: {
    getMeshId(node, fallback) {
      return (
        this.$pixelStream.getNodeMeshId(node) ||
        this.$pixelStream.normalizeMeshId(fallback)
      );
    },
    onSceneLoaded(ready) {
      this.sceneReady = !!ready;
      if (!this.sceneReady) return;
      const ps = this.$pixelStream;
      if (ps.lastCurrentStatePayload) this.onReturnCurrentState(ps.lastCurrentStatePayload);
      else if (ps.lastCurrentState) this.onReturnCurrentState(ps.lastCurrentState);
      else if (ps.lastMenu) this.onSetMenu(ps.lastMenu);
    },
    onReturnCurrentState(data) {
      const state = this.$pixelStream.normalizeCurrentState(data);
      const states = this.$pixelStream.STATES;
      if (state === states.NONE) {
        this.visible = false;
        this.showcaseIconVisible = false;
        this.$refs.treePanel && this.$refs.treePanel.clearCurrent();
        return;
      }
      if (state === states.PIPELINE_NETWORK) {
        this.visible = true;
        this.showcaseIconVisible = true;
        return;
      }
      if (state === states.SHOW_CASE) {
        this.visible = false;
        this.showcaseIconVisible = false;
        this.$refs.treePanel && this.$refs.treePanel.clearCurrent();
      }
    },
    onSetMenu(data) {
      const menu = String(data == null ? "" : data)
        .replace(/\0/g, "")
        .replace(/^["']+|["']+$/g, "")
        .trim();
      const showPlant = menu === this.$pixelStream.MENUS.PIPELINE_NETWORK_PLANT;
      this.visible = showPlant;
      if (showPlant) this.showcaseIconVisible = true;
    },
    onExitShowCase(data) {
      const modelNo = this.$pixelStream.normalizeMeshId(data);
      this.visible = true;
      this.showcaseIconVisible = true;
      if (!modelNo) return;
      this.syncingFromUe = true;
      this.currentMeshId = modelNo;
      this.$pixelStream.selectedMeshId = modelNo;
      this.syncTreeByMeshId(modelNo);
      this.syncingFromUe = false;
    },
    onTreeShowcase(node, modelNo) {
      const id = String(modelNo == null ? "" : modelNo).trim();
      this.currentMeshId = id;
      if (id) this.$pixelStream.selectedMeshId = id;
      this.visible = false;
      this.showcaseIconVisible = false;
    },
    onDomShowCase(e) {
      this.onTreeShowcase(null, e && e.detail);
    },
    onTreeLoaded() {
      const meshId = this.$pixelStream.selectedMeshId || this.currentMeshId;
      if (meshId) this.syncTreeByMeshId(meshId);
    },
    onTreeSelect(node, meshId) {
      const id = this.getMeshId(node, meshId);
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
      if (this.syncingFromUe) {
        this.currentMeshId = "";
        return;
      }
      this.$pixelStream.sendCancelSelectedMesh(id);
      this.currentMeshId = "";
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
      this.syncTreeByMeshId(meshId);
      this.syncingFromUe = false;
    },
    onUeCancelSelectedMesh(data) {
      const meshId = this.$pixelStream.normalizeMeshId(data);
      if (meshId && this.currentMeshId && meshId !== this.currentMeshId) return;
      this.syncingFromUe = true;
      this.currentMeshId = "";
      this.$pixelStream.selectedMeshId = "";
      this.$refs.treePanel && this.$refs.treePanel.clearCurrent();
      this.syncingFromUe = false;
    },
    onUeShowDetails(data) {
      this.openDigitalTwinDetail(data, "basic");
    },
    onUeShowOnlineMonitoring(data) {
      this.openDigitalTwinDetail(data, "related");
    },
    openDigitalTwinDetail(meshId, tab) {
      const id = this.$pixelStream.normalizeMeshId(meshId) || this.currentMeshId;
      if (this.isDigitalTwinPage) return;
      this.$pixelStream.setPendingDetail(id, tab);
      this.$router.push({ path: "/YJ3DVP" });
    }
  }
};
</script>

<style lang="less" scoped>
.pipeline-model-tree-overlay {
  position: fixed;
  left: 1.56%;
  top: 8.33%;
  bottom: 7.41%;
  width: 16.56%;
  /* 必须低于入口 loading（2147483000），避免刷新时盖在首页上。 */
  z-index: 2147482000;
  pointer-events: auto;
}
</style>
