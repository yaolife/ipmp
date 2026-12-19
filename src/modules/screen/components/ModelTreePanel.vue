<template>
  <div class="model-tree-panel">
    <div class="panel-header">
      <span class="panel-header-title">{{ $t("lang.screen_tree_title") }}</span>
    </div>
    <div class="panel-search">
      <el-input
        v-model="filterText"
        :placeholder="$t('lang.screen_tree_search')"
        maxlength="64"
        suffix-icon="el-icon-search"
        size="small"
        clearable
      ></el-input>
    </div>
    <div class="panel-tree" v-loading="loading">
      <el-tree
        ref="resourceTree"
        :key="treeRenderKey"
        node-key="id"
        :data="treeData"
        :props="treeProps"
        :lazy="treeLazy"
        :load="treeLazy ? loadTreeNode : undefined"
        highlight-current
        :expand-on-click-node="false"
        :filter-node-method="filterTreeNode"
        :empty-text="$t('cm.nodata')"
        @node-click="onNodeClick"
      >
        <span class="tree-node" :data-node-id="data && data.id" slot-scope="{ node, data }">
          <el-tooltip
            effect="dark"
            placement="top"
            :content="node.label"
            popper-class="model-tree-tooltip"
            :open-delay="400"
            :enterable="false"
            :append-to-body="true"
          >
            <span class="tree-node-label">{{ node.label }}</span>
          </el-tooltip>
          <button
            v-if="node && node.isLeaf"
            type="button"
            class="tree-locate-btn"
            title="定位"
            :data-node-id="data && data.id"
            @click.stop.prevent="onLocateClick(data, node)"
            @mousedown.stop
          >
            <i class="el-icon-location-outline tree-locate-icon"></i>
          </button>
          <button
            v-show="iconVisible"
            type="button"
            class="tree-showcase-btn"
            :data-showcase="getShowcaseModelNo(data, node)"
            :data-node-id="data && data.id"
            @click.stop.prevent="onShowcaseClick($event, data, node)"
            @mousedown.stop="onShowcaseClick($event, data, node)"
          >
            <img class="tree-showcase-icon" :src="showcaseIcon" alt="" />
          </button>
        </span>
      </el-tree>
    </div>
  </div>
</template>

<script>
import api from "@/modules/drafts/api";
import { getNodeMeshId, normalizeMeshId } from "@/utils/pixelStream";
import pixelStream from "@/utils/pixelStream";
import showcaseIcon from "@/assets/img/showcase-icon.png";

function getNodeLabel(item) {
  return (item && (item.nodeName || item.name)) || "";
}

function normalizeTree(list) {
  if (!Array.isArray(list)) return [];
  return list.map(item => {
    const node = Object.assign({}, item, {
      nodeName: getNodeLabel(item),
      name: getNodeLabel(item)
    });
    node.children = normalizeTree(item && item.children);
    return node;
  });
}

export default {
  name: "ModelTreePanel",
  props: {
    iconVisible: {
      type: Boolean,
      default: true
    }
  },
  data() {
    return {
      loading: false,
      filterText: "",
      treeData: [],
      treeLazy: true,
      treeRenderKey: 0,
      treeProps: {
        children: "children",
        label: "nodeName",
        isLeaf: "leaf"
      },
      currentNodeId: null,
      currentMeshId: "",
      showcaseIcon: showcaseIcon,
      lastShowcaseAt: 0
    };
  },
  watch: {
    filterText() {
      // 输入变化时立即使旧请求失效，避免清空搜索后旧的全量结果覆盖根节点。
      const requestId = ++this._treeRequestId;
      clearTimeout(this._treeSearchTimer);
      this._treeSearchTimer = setTimeout(() => {
        if (this.filterText.trim()) {
          this.showFullTree(requestId);
        } else {
          // 点清空或删光关键字：取消进行中的定位滚动，回到首屏根节点。
          this._scrollToken += 1;
          clearTimeout(this._scrollTimer);
          this._scrollTimer = null;
          this.loadTree(false, true);
        }
      }, 250);
    }
  },
  created() {
    // 大树缓存和索引不参与 Vue 深度响应；只有当前展示的树交给 Element UI。
    this._treeRequestId = 0;
    this._selectionRequestId = 0;
    this._scrollToken = 0;
    this._scrollTimer = null;
    this._nodeLookup = Object.create(null);
    this._meshKeyLookup = Object.create(null);
    this._fullTree = null;
    this._fullTreePromise = null;
  },
  mounted() {
    this.loadTree();
    window.addEventListener("ipmp-showcase", this.onWindowShowCase);
  },
  beforeDestroy() {
    this._isDestroyed = true;
    clearTimeout(this._treeSearchTimer);
    clearTimeout(this._scrollTimer);
    this._treeRequestId += 1;
    this._selectionRequestId += 1;
    this._scrollToken += 1;
    window.removeEventListener("ipmp-showcase", this.onWindowShowCase);
  },
  methods: {
    isSuccessCode(code) {
      return code === 0 || code === "0";
    },
    filterTreeNode(value, data) {
      if (!value) return true;
      const keyword = value.toLowerCase();
      return getNodeLabel(data).toLowerCase().indexOf(keyword) !== -1;
    },
    pickShowcaseText(value) {
      return String(value == null ? "" : value)
        .replace(/\0/g, "")
        .replace(/^["']+|["']+$/g, "")
        .trim();
    },
    /** 引擎 meshId 与目录名常差分隔符/后缀，统一成字母数字再匹配。 */
    toMeshLookupKey(value) {
      return this.pickShowcaseText(value)
        .replace(/[^a-zA-Z0-9]/g, "")
        .toUpperCase();
    },
    getShowcaseModelNo(data, node) {
      const source = data || (node && node.data) || {};
      const label = (node && node.label) || getNodeLabel(source);
      const candidates = [
        source.pipelineNo,
        source.modelCode,
        source.modelNo,
        source.kks,
        source.kksCode,
        source.pipeNo,
        source.sysName,
        source.pipelineName,
        source.modelName,
        source.resourceName,
        source.directoryName,
        source.nodeName,
        source.name,
        source.code,
        label,
        source.id
      ];
      for (let i = 0; i < candidates.length; i++) {
        const text = this.pickShowcaseText(candidates[i]);
        if (text) return text;
      }
      return "";
    },
    onShowcaseClick(e, data, node) {
      if (e) {
        if (typeof e.stopPropagation === "function") e.stopPropagation();
        if (typeof e.preventDefault === "function") e.preventDefault();
      }
      const payload = data || (node && node.data) || {};
      const modelNo = this.getShowcaseModelNo(payload, node);
      this.dispatchShowCase(payload, modelNo);
    },
    /** 叶子节点定位按钮：向引擎发送 { event: "LocMesh", data: "" } 事件，data 取节点 meshId/modelNo。 */
    onLocateClick(data, node) {
      const payload = data || (node && node.data) || {};
      const meshId = getNodeMeshId(payload) || this.getShowcaseModelNo(payload, node) || "";
      if (!meshId) return;
      if (typeof window.sendLocMesh === "function") {
        window.sendLocMesh(meshId);
      } else {
        pixelStream.sendLocMesh(meshId);
      }
      this.$emit("locate", payload, meshId);
    },
    onWindowShowCase(e) {
      const id = this.pickShowcaseText(e && e.detail);
      const now = Date.now();
      if (this.lastShowcaseAt && now - this.lastShowcaseAt < 400) return;
      this.lastShowcaseAt = now;
      const payload = this.findNodeByMeshId(id) || {};
      this.$emit("showcase", payload, id);
    },
    dispatchShowCase(payload, modelNo) {
      const now = Date.now();
      if (this.lastShowcaseAt && now - this.lastShowcaseAt < 400) return;
      this.lastShowcaseAt = now;
      const id = this.pickShowcaseText(modelNo);
      if (typeof window.sendShowCase === "function") {
        window.sendShowCase(id);
      } else if (this.$pixelStream && this.$pixelStream.sendShowCase) {
        this.$pixelStream.sendShowCase(id);
      }
      this.$emit("showcase", payload, id);
    },
    /**
     * 仅加载启用模型的根节点，避免首次打开时请求并展开整个模型。
     * @param notifyLoaded 首次加载时通知场景恢复选中；清空搜索时不触发全树反选。
     * @param forceRoots 清空搜索时强制回到根节点。场景定位展开的全量树不能被普通刷新盖掉。
     */
    loadTree(notifyLoaded, forceRoots) {
      const requestId = ++this._treeRequestId;
      this.loading = true;
      return api
        .getLatestEnabledModelTreeRoots()
        .then(res => {
          if (requestId !== this._treeRequestId) return;
          if (!this.isSuccessCode(res && res.code)) throw new Error((res && res.msg) || this.$t("cm.fail"));
          // 完整树已经用于定位选中节点时，不再用根节点把列表盖掉。
          if (!forceRoots && !this.treeLazy) return;
          this.treeLazy = true;
          this.treeRenderKey += 1;
          this.treeData = normalizeTree(res.data);
          this.indexNodes(this.treeData);
          if (forceRoots) {
            this.$nextTick(() => {
              this.resetTreeScroll();
              const tree = this.$refs.resourceTree;
              if (!tree) return;
              // 根列表里没有的深层选中项不展开，保持和首次进入一样的收起状态。
              if (this.currentNodeId && tree.getNode(this.currentNodeId)) {
                tree.setCurrentKey(this.currentNodeId);
              } else {
                tree.setCurrentKey(null);
              }
            });
          } else {
            this.setCurrentKey(this.currentNodeId);
          }
          if (notifyLoaded !== false) this.$emit("loaded", this.treeData);
        })
        .catch(error => {
          if (requestId !== this._treeRequestId) return;
          this.treeData = [];
          this.$message.error(error.message || this.$t("cm.fail"));
        })
        .finally(() => {
          if (requestId === this._treeRequestId) this.loading = false;
        });
    },
    /** 按展开节点查询直接子节点，保留节点的定位和详情联动字段。 */
    loadTreeNode(node, resolve) {
      // Element UI 在新建懒加载树时也会请求虚拟根节点，必须回填已取得的根数据。
      if (node && node.level === 0) {
        resolve(this.treeData);
        return;
      }
      const data = node && node.data;
      if (!data || !data.id) {
        resolve([]);
        return;
      }
      const renderKey = this.treeRenderKey;
      api.getLatestEnabledModelTreeChildren(data.id).then(res => {
        if (renderKey !== this.treeRenderKey || this._isDestroyed) return;
        if (!this.isSuccessCode(res && res.code)) throw new Error((res && res.msg) || this.$t("cm.fail"));
        const children = normalizeTree(res.data);
        this.indexNodes(children);
        resolve(children);
        this.setCurrentKey(this.currentNodeId);
      }).catch(error => {
        if (renderKey !== this.treeRenderKey || this._isDestroyed) return;
        resolve([]);
        // 加载失败不永久标为叶节点，用户可再次展开重试。
        node.loaded = false;
        node.isLeaf = false;
        this.$message.error(error.message || this.$t("cm.fail"));
      });
    },
    /** 搜索或场景反选时才获取完整轻量树，并复用同一请求和缓存。 */
    getFullTree() {
      if (this._fullTree) return Promise.resolve(this._fullTree);
      if (this._fullTreePromise) return this._fullTreePromise;
      this._fullTreePromise = api.getLatestEnabledModelTree().then(res => {
        if (!this.isSuccessCode(res && res.code)) throw new Error((res && res.msg) || this.$t("cm.fail"));
        const tree = normalizeTree(res.data);
        if (!this._isDestroyed) {
          this._fullTree = tree;
          this.indexNodes(tree);
        }
        return tree;
      }).finally(() => {
        this._fullTreePromise = null;
      });
      return this._fullTreePromise;
    },
    /** 切换为普通树后再过滤，确保能够搜到尚未展开的深层节点。 */
    showFullTree(requestId, silent) {
      if (!silent) this.loading = true;
      return this.getFullTree().then(tree => {
        if (requestId !== this._treeRequestId) return;
        if (this.treeLazy) {
          this.treeLazy = false;
          this.treeRenderKey += 1;
        }
        this.treeData = tree;
        return this.$nextTick(() => {
          if (requestId !== this._treeRequestId) return;
          const resourceTree = this.$refs.resourceTree;
          if (resourceTree) resourceTree.filter(this.filterText.trim());
          this.setCurrentKey(this.currentNodeId);
        });
      }).catch(error => {
        if (requestId === this._treeRequestId) this.$message.error(error.message || this.$t("cm.fail"));
      }).finally(() => {
        if (!silent && requestId === this._treeRequestId) this.loading = false;
      });
    },
    /** 同名时保留更深的元件，避免父目录先被索引后抢走场景定位。 */
    preferIndexedNode(current, next) {
      if (!current) return next;
      if (!next) return current;
      const currentLevel = Number(current.levelNo);
      const nextLevel = Number(next.levelNo);
      if (!isNaN(nextLevel) && (isNaN(currentLevel) || nextLevel > currentLevel)) return next;
      if (!isNaN(currentLevel) && (isNaN(nextLevel) || currentLevel > nextLevel)) return current;
      const currentLeaf = !current.children || !current.children.length;
      const nextLeaf = !next.children || !next.children.length;
      if (nextLeaf && !currentLeaf) return next;
      if (currentLeaf && !nextLeaf) return current;
      return next;
    },
    /** 索引懒加载节点及其模型别名，供场景选中和展示命令快速查找。 */
    indexNodes(list) {
      (list || []).forEach(node => {
        [getNodeMeshId(node), node.pipelineNo, node.modelCode, node.modelNo,
          node.pipelineName, node.modelName, node.nodeName, node.name, node.code, node.id
        ].forEach(value => {
          const key = this.pickShowcaseText(value);
          if (!key) return;
          this._nodeLookup[key] = this.preferIndexedNode(this._nodeLookup[key], node);
          const meshKey = this.toMeshLookupKey(key);
          if (meshKey) {
            this._meshKeyLookup[meshKey] = this.preferIndexedNode(this._meshKeyLookup[meshKey], node);
          }
        });
        this.indexNodes(node.children);
      });
    },
    onNodeClick(data) {
      this._selectionRequestId += 1;
      const meshId = getNodeMeshId(data);
      const sameNode =
        this.currentNodeId != null && String(this.currentNodeId) === String(data && data.id);
      if (sameNode) {
        this.clearCurrent();
        this.$emit("unselect", data, meshId);
        return;
      }
      this.currentNodeId = data && data.id;
      this.currentMeshId = meshId;
      this.setCurrentKey(this.currentNodeId);
      this.$emit("select", data, meshId);
    },
    clearCurrent() {
      this._selectionRequestId += 1;
      this.currentNodeId = null;
      this.currentMeshId = "";
      this.setCurrentKey(null);
    },
    findNodeByMeshId(meshId) {
      const id = this.pickShowcaseText(meshId);
      if (!id) return null;
      // 1. 全量精确匹配
      if (this._nodeLookup[id]) return this._nodeLookup[id];
      // 2. 全量匹配不上时，去掉分隔符再匹配
      const meshKey = this.toMeshLookupKey(id);
      if (!meshKey) return null;
      if (this._meshKeyLookup[meshKey]) return this._meshKeyLookup[meshKey];
      // 3. 引擎 id 常多一段前缀或尾缀。只接受长度接近的包含关系，避免短码误中。
      if (meshKey.length < 8) return null;
      let best = null;
      let bestScore = 0;
      const keys = Object.keys(this._meshKeyLookup);
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        if (!key || key.length < 8) continue;
        if (key.indexOf(meshKey) === -1 && meshKey.indexOf(key) === -1) continue;
        const shorter = Math.min(key.length, meshKey.length);
        const longer = Math.max(key.length, meshKey.length);
        if (shorter / longer < 0.75) continue;
        const node = this._meshKeyLookup[key];
        const level = Number(node && node.levelNo) || 0;
        if (!best || shorter > bestScore || (shorter === bestScore && level > (Number(best.levelNo) || 0))) {
          best = node;
          bestScore = shorter;
        }
      }
      return best;
    },
    selectByMeshId(meshId) {
      const selectionId = ++this._selectionRequestId;
      const node = this.findNodeByMeshId(meshId);
      const tree = this.$refs.resourceTree;
      if (!node || !tree || !tree.getNode(node.id)) {
        // UE 可直接选中未展开的元件；此时按需获取整树，只展开选中节点的祖先。
        const requestId = this._treeRequestId;
        return this.getFullTree().then(() => {
          if (selectionId !== this._selectionRequestId || requestId !== this._treeRequestId) return null;
          const matched = this.findNodeByMeshId(meshId);
          if (!matched) return null;
          this.currentNodeId = matched.id;
          this.currentMeshId = getNodeMeshId(matched) || normalizeMeshId(meshId);
          return this.showFullTree(requestId, true).then(() => {
            if (selectionId !== this._selectionRequestId || requestId !== this._treeRequestId) {
              return null;
            }
            // 整树重挂载后再设一次选中，确保滚入可视区。
            this.setCurrentKey(matched.id);
            return matched;
          });
        }).catch(error => {
          if (selectionId === this._selectionRequestId && !this._isDestroyed) {
            this.$message.error(error.message || this.$t("cm.fail"));
          }
          return null;
        });
      }
      this.currentNodeId = node.id;
      this.currentMeshId = getNodeMeshId(node) || normalizeMeshId(meshId);
      this.setCurrentKey(node.id);
      return node;
    },
    /** 仅展开选中节点的祖先路径，过滤状态下也强制把这条路径显示出来。 */
    revealNode(id) {
      const tree = this.$refs.resourceTree;
      if (!tree || !id) return null;
      const node = tree.getNode(id);
      if (!node) return null;
      let current = node;
      while (current && current.level > 0) {
        current.visible = true;
        current = current.parent;
      }
      let parent = node.parent;
      while (parent && parent.level > 0) {
        if (!parent.expanded && typeof parent.expand === "function") {
          parent.expand(null, true);
        } else if (!parent.expanded) {
          parent.expanded = true;
        }
        parent = parent.parent;
      }
      return node;
    },
    resetTreeScroll() {
      const panel = this.$el && this.$el.querySelector(".panel-tree");
      if (panel) panel.scrollTop = 0;
    },
    /** 按当前展开且可见的节点计算目标行号，不依赖尚未画完的 DOM。 */
    visibleRowIndex(id) {
      const tree = this.$refs.resourceTree;
      const root = tree && tree.store && tree.store.root;
      if (!root || id == null) return -1;
      const target = String(id);
      let index = -1;
      let found = -1;
      const walk = node => {
        const children = node.childNodes || [];
        for (let i = 0; i < children.length; i++) {
          const child = children[i];
          if (child.visible === false) continue;
          index += 1;
          const childId = child.data && child.data.id != null ? String(child.data.id) : "";
          if (childId === target) found = index;
          if (child.expanded) walk(child);
        }
      };
      walk(root);
      return found;
    },
    findNodeContent(id) {
      const tree = this.$refs.resourceTree;
      if (!tree || !tree.$el || id == null || id === "") return null;
      const target = String(id);
      const rows = tree.$el.querySelectorAll(".tree-node[data-node-id]");
      for (let i = 0; i < rows.length; i++) {
        if (rows[i].getAttribute("data-node-id") === target) {
          return rows[i].closest(".el-tree-node__content") || rows[i];
        }
      }
      return null;
    },
    scrollPanelToRow(panel, index) {
      if (!panel || index < 0) return false;
      const sample = panel.querySelector(".el-tree-node__content");
      const rowHeight = sample && sample.offsetHeight > 0 ? sample.offsetHeight : 32;
      const nextTop = index * rowHeight - (panel.clientHeight - rowHeight) / 2;
      const maxTop = Math.max(0, panel.scrollHeight - panel.clientHeight);
      const desired = Math.max(0, Math.min(nextTop, maxTop));
      if (Math.abs(panel.scrollTop - desired) > 1) panel.scrollTop = desired;
      // 行还没渲染完时，滚动高度不够，目标会被夹在底部，需要继续等。
      return panel.scrollHeight >= (index + 1) * rowHeight;
    },
    setCurrentKey(id) {
      clearTimeout(this._scrollTimer);
      this._scrollTimer = null;
      this.$nextTick(() => {
        if (!this.$refs.resourceTree) return;
        const tree = this.$refs.resourceTree;
        if (!id) {
          tree.setCurrentKey(null);
          return;
        }
        this.revealNode(id);
        tree.setCurrentKey(id);
        this.$nextTick(() => {
          this.scrollNodeIntoView(id);
        });
      });
    },
    /** 将当前选中节点滚入左侧列表可视区（仅滚动 .panel-tree）。 */
    scrollNodeIntoView(id) {
      const scrollToken = ++this._scrollToken;
      clearTimeout(this._scrollTimer);
      this._scrollTimer = null;
      const started = Date.now();
      const maxDuration = 4000;
      let lastHeight = -1;
      let stableHits = 0;
      let settledOnce = false;

      const nodeInView = (panel, nodeEl) => {
        if (!panel || !nodeEl) return false;
        const panelRect = panel.getBoundingClientRect();
        const nodeRect = nodeEl.getBoundingClientRect();
        if (nodeRect.height < 1 || nodeRect.width < 1) return false;
        return nodeRect.top >= panelRect.top - 1 && nodeRect.bottom <= panelRect.bottom + 1;
      };

      const centerNode = (panel, nodeEl) => {
        const panelRect = panel.getBoundingClientRect();
        const nodeRect = nodeEl.getBoundingClientRect();
        const delta = nodeRect.top - panelRect.top;
        const nextTop = panel.scrollTop + delta - (panel.clientHeight - nodeEl.offsetHeight) / 2;
        const maxTop = Math.max(0, panel.scrollHeight - panel.clientHeight);
        panel.scrollTop = Math.max(0, Math.min(nextTop, maxTop));
      };

      const tick = () => {
        if (this._isDestroyed || !id || scrollToken !== this._scrollToken) return;
        const panel = this.$el && this.$el.querySelector(".panel-tree");
        const tree = this.$refs.resourceTree;
        if (!panel || !tree) {
          this._scrollTimer = setTimeout(tick, 50);
          return;
        }
        tree.setCurrentKey(id);
        this.revealNode(id);
        const index = this.visibleRowIndex(id);
        const nodeEl = this.findNodeContent(id);
        // 已经在可视区内就不要再用行号滚动，避免和实测位置来回拉。
        const laidOut = nodeInView(panel, nodeEl) ? true : this.scrollPanelToRow(panel, index);
        const height = panel.scrollHeight;
        if (height > 0 && height === lastHeight) stableHits += 1;
        else stableHits = 0;
        lastHeight = height;

        const elapsed = Date.now() - started;
        const layoutSettled = stableHits >= 2 && laidOut && nodeEl && nodeEl.offsetHeight > 0;
        if (layoutSettled && !nodeInView(panel, nodeEl)) {
          centerNode(panel, nodeEl);
          stableHits = 0;
          this._scrollTimer = setTimeout(tick, 160);
          return;
        }
        if (layoutSettled && nodeInView(panel, nodeEl)) {
          if (!settledOnce) {
            settledOnce = true;
            // 展开动画结束后再确认一次，避免节点被后续增高顶出可视区。
            this._scrollTimer = setTimeout(tick, 320);
            return;
          }
          return;
        }
        if (elapsed >= maxDuration) {
          if (nodeEl && nodeEl.offsetHeight > 0 && !nodeInView(panel, nodeEl)) {
            centerNode(panel, nodeEl);
          } else {
            this.scrollPanelToRow(panel, index);
          }
          return;
        }
        this._scrollTimer = setTimeout(tick, 50);
      };

      this.$nextTick(tick);
    }
  }
};
</script>

<style lang="less" scoped>
.model-tree-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 0;
  box-sizing: border-box;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid #49eafc;
  -webkit-backdrop-filter: blur(5.5px);
  backdrop-filter: blur(5.5px);
  color: #ffffff;
  overflow: hidden;
}
.panel-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  height: 34px;
  line-height: 34px;
  padding: 0 12px;
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 1px;
  color: #ffffff;
  text-align: center;
  border-bottom: 0;
  position: relative;
}
.panel-header::after {
  content: "";
  position: absolute;
  left: 4px;
  right: 4px;
  bottom: 0;
  height: 1px;
  background: #49eafc;
}
.panel-header-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.panel-search {
  flex-shrink: 0;
  margin: 10px 12px;
  /deep/ .el-input__inner {
    height: 32px;
    line-height: 32px;
    background: rgba(0, 0, 0, 0.35);
    border: 1px solid rgba(255, 255, 255, 0.3);
    color: #ffffff;
    border-radius: 2px;
  }
  /deep/ .el-input__inner::placeholder {
    color: rgba(255, 255, 255, 0.45);
  }
  /deep/ .el-input__icon,
  /deep/ .el-input__suffix {
    color: rgba(255, 255, 255, 0.7);
  }
}
.panel-tree {
  flex: 1;
  min-height: 0;
  padding: 0 0 0 12px;
  overflow: auto;
  scrollbar-width: thin;
  scrollbar-color: #ffffff rgba(255, 255, 255, 0.16);
  /deep/ .el-loading-mask {
    background: rgba(0, 0, 0, 0.35);
  }
  /deep/ .el-tree {
    background: transparent;
    color: rgba(255, 255, 255, 0.88);
  }
  /deep/ .el-tree-node__content {
    height: 32px;
    background: transparent;
    display: flex;
    align-items: center;
    padding-right: 8px;
    overflow: visible;
  }
  /deep/ .el-tree-node__content:hover {
    background: rgba(255, 255, 255, 0.08);
  }
  /deep/ .el-tree--highlight-current
    .el-tree-node.is-current
    > .el-tree-node__content {
    background: #1677ff;
    color: #ffffff;
  }
  /deep/ .el-tree-node__expand-icon {
    color: rgba(255, 255, 255, 0.7);
  }
  /deep/ .el-tree-node__expand-icon.is-leaf {
    color: transparent;
  }
  /deep/ .el-tree__empty-text {
    color: rgba(255, 255, 255, 0.45);
  }
}
.panel-tree::-webkit-scrollbar,
.panel-tree /deep/ .el-tree::-webkit-scrollbar {
  width: 8px;
  height: 20px;
}
.panel-tree::-webkit-scrollbar-track,
.panel-tree /deep/ .el-tree::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.16);
}
.panel-tree::-webkit-scrollbar-thumb,
.panel-tree /deep/ .el-tree::-webkit-scrollbar-thumb {
  background: #ffffff;
  border-radius: 3px;
  min-height: 20px;
}
.panel-tree::-webkit-scrollbar-thumb:hover,
.panel-tree /deep/ .el-tree::-webkit-scrollbar-thumb:hover {
  background: #f2f2f2;
}
.tree-node {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  width: 0;
  font-size: 13px;
}
.tree-node-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tree-showcase-btn {
  flex-shrink: 0;
  box-sizing: border-box;
  width: 22px;
  height: 22px;
  min-width: 22px;
  min-height: 22px;
  margin-left: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  outline: none;
  -webkit-appearance: none;
  appearance: none;
  z-index: 2;
  pointer-events: auto;
  position: relative;
  border-radius: 2px;
  transition: background 0.2s;
}
.tree-showcase-btn:hover {
  background: rgba(73, 234, 252, 0.18);
}
.tree-showcase-btn:active {
  background: rgba(73, 234, 252, 0.28);
}
/* 展示图标：原始白色 PNG 通过 filter 着色为主题青蓝 #49eafc（与定位按钮同色） */
.tree-showcase-icon {
  width: 18px;
  height: 18px;
  display: block;
  pointer-events: none;
  filter: brightness(0) saturate(100%) invert(80%) sepia(48%) saturate(1900%) hue-rotate(152deg) brightness(103%) contrast(102%);
  transition: filter 0.2s;
}
.tree-showcase-btn:hover .tree-showcase-icon {
  filter: brightness(0) saturate(100%) invert(90%) sepia(28%) saturate(1700%) hue-rotate(152deg) brightness(108%) contrast(103%);
}
/* 叶子节点定位按钮：尺寸与 showcase 按钮一致，使用主题色突出定位语义 */
.tree-locate-btn {
  flex-shrink: 0;
  box-sizing: border-box;
  width: 22px;
  height: 22px;
  min-width: 22px;
  min-height: 22px;
  margin-left: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  outline: none;
  -webkit-appearance: none;
  appearance: none;
  z-index: 2;
  pointer-events: auto;
  position: relative;
  color: #49eafc;
  border-radius: 2px;
  transition: background 0.2s, color 0.2s;
}
.tree-locate-icon {
  font-size: 16px;
  line-height: 1;
  pointer-events: none;
}
.tree-locate-btn:hover {
  background: rgba(73, 234, 252, 0.18);
  color: #7df3ff;
}
.tree-locate-btn:active {
  background: rgba(73, 234, 252, 0.28);
}
/deep/ .el-tree-node.is-current .tree-locate-btn {
  color: #ffffff;
}
/deep/ .el-tree-node.is-current .tree-locate-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}
/deep/ .el-tree-node.is-current .tree-showcase-icon {
  opacity: 1;
  filter: brightness(0) invert(1);
}
/deep/ .el-tree-node.is-current .tree-showcase-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}
</style>
<style lang="less">
.model-tree-panel .tree-node {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  width: 0;
  font-size: 13px;
}
.model-tree-panel .tree-node-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.model-tree-panel .tree-showcase-btn {
  flex-shrink: 0;
  box-sizing: border-box;
  width: 22px;
  height: 22px;
  min-width: 22px;
  min-height: 22px;
  margin-left: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  outline: none;
  -webkit-appearance: none;
  appearance: none;
  border-radius: 2px;
  transition: background 0.2s;
}
.model-tree-panel .tree-showcase-btn:hover {
  background: rgba(73, 234, 252, 0.18);
}
.model-tree-panel .tree-showcase-btn:active {
  background: rgba(73, 234, 252, 0.28);
}
.model-tree-panel .tree-showcase-icon {
  width: 18px;
  height: 18px;
  display: block;
  pointer-events: none;
  filter: brightness(0) saturate(100%) invert(80%) sepia(48%) saturate(1900%) hue-rotate(152deg) brightness(103%) contrast(102%);
  transition: filter 0.2s;
}
.model-tree-panel .tree-showcase-btn:hover .tree-showcase-icon {
  filter: brightness(0) saturate(100%) invert(90%) sepia(28%) saturate(1700%) hue-rotate(152deg) brightness(108%) contrast(103%);
}
.model-tree-panel .tree-locate-btn {
  flex-shrink: 0;
  box-sizing: border-box;
  width: 22px;
  height: 22px;
  min-width: 22px;
  min-height: 22px;
  margin-left: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  outline: none;
  -webkit-appearance: none;
  appearance: none;
  color: #49eafc;
  border-radius: 2px;
  transition: background 0.2s, color 0.2s;
}
.model-tree-panel .tree-locate-icon {
  font-size: 16px;
  line-height: 1;
  pointer-events: none;
}
.model-tree-panel .tree-locate-btn:hover {
  background: rgba(73, 234, 252, 0.18);
  color: #7df3ff;
}
.model-tree-panel .tree-locate-btn:active {
  background: rgba(73, 234, 252, 0.28);
}

/* ======= 节点悬浮提示：深色毛玻璃 + 主题青边 + 圆角阴影（替代原生 title） ======= */
/* append-to-body 后 popper 挂在 body 下，用 body 前缀提高优先级，确保覆盖 Element 默认 .is-dark */
body .el-tooltip__popper.model-tree-tooltip {
  background: rgba(18, 30, 46, 0.95) !important;
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(73, 234, 252, 0.35) !important;
  border-radius: 6px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(73, 234, 252, 0.06);
  padding: 8px 12px;
  font-size: 13px;
  line-height: 1.6;
  color: #e6f6ff !important;
  max-width: 320px;
  word-break: break-all;
  letter-spacing: 0.2px;
  /* 三维画布 z-index:1，树面板所在浮层 z-index:2147482000，入口 loading 2147483000。
     tooltip 必须高于树面板浮层、低于 loading，否则会被浮层整体压住而不可见。 */
  z-index: 2147482500 !important;
}
body .el-tooltip__popper.model-tree-tooltip[x-placement^="top"] .popper__arrow {
  border-top-color: rgba(73, 234, 252, 0.35) !important;
}
body .el-tooltip__popper.model-tree-tooltip[x-placement^="top"] .popper__arrow::after {
  border-top-color: rgba(18, 30, 46, 0.95) !important;
}
body .el-tooltip__popper.model-tree-tooltip[x-placement^="bottom"] .popper__arrow {
  border-bottom-color: rgba(73, 234, 252, 0.35) !important;
}
body .el-tooltip__popper.model-tree-tooltip[x-placement^="bottom"] .popper__arrow::after {
  border-bottom-color: rgba(18, 30, 46, 0.95) !important;
}
body .el-tooltip__popper.model-tree-tooltip[x-placement^="left"] .popper__arrow {
  border-left-color: rgba(73, 234, 252, 0.35) !important;
}
body .el-tooltip__popper.model-tree-tooltip[x-placement^="left"] .popper__arrow::after {
  border-left-color: rgba(18, 30, 46, 0.95) !important;
}
body .el-tooltip__popper.model-tree-tooltip[x-placement^="right"] .popper__arrow {
  border-right-color: rgba(73, 234, 252, 0.35) !important;
}
body .el-tooltip__popper.model-tree-tooltip[x-placement^="right"] .popper__arrow::after {
  border-right-color: rgba(18, 30, 46, 0.95) !important;
}
</style>
