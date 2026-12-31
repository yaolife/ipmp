<template>
  <div class="scene-control" v-show="visible">
    <div class="scene-control-top">
      <div class="scene-online">
        <i class="scene-online-dot"></i>
        <span>{{ $t("lang.screen_online_count", { count: onlineUser }) }}</span>
      </div>
      <button type="button" class="scene-admin-btn" @click="$emit('admin')">
        <img class="scene-admin-icon" :src="adminIcon" alt="" />
        <span>{{ $t("lang.screen_admin_entry") }}</span>
      </button>
    </div>

    <div class="scene-control-main">
      <div class="scene-control-body" :class="{ 'is-stress': stressEnabled }">
        <div class="scene-mode-tabs">
          <button
            type="button"
            class="scene-mode-tab"
            :class="{ active: isGlobalView }"
            @click="onSwitchMode(true)"
          >
            {{ $t("lang.screen_global_mode") }}
          </button>
          <button
            type="button"
            class="scene-mode-tab"
            :class="{ active: !isGlobalView }"
            @click="onSwitchMode(false)"
          >
            {{ $t("lang.screen_roam_mode") }}
          </button>
        </div>

        <div class="scene-panel" :class="{ 'is-stress': stressEnabled }">
          <label class="scene-stress-toggle">
            <input
              type="checkbox"
              :checked="stressEnabled"
              @change="onToggleStress($event.target.checked)"
            />
            <span
              class="scene-check-box"
              :class="{ checked: stressEnabled }"
            ></span>
            <img class="scene-stress-icon" :src="stressIcon" alt="" />
            <span>{{ $t("lang.screen_stress_analysis") }}</span>
          </label>

          <div class="scene-stress-block" v-show="stressEnabled">
            <div class="scene-stress-main">
              <div class="scene-field-label">
                {{ $t("lang.screen_stress_select") }}
              </div>
              <div class="scene-stress-modes">
                <button
                  v-for="mode in stressModes"
                  :key="mode"
                  type="button"
                  class="scene-stress-mode"
                  :class="{ active: stressMode === mode }"
                  @click="onSelectStressMode(mode)"
                >
                  {{ mode }}
                </button>
              </div>

              <div class="scene-field-label">
                {{ $t("lang.screen_working_condition") }}
              </div>
              <div class="scene-condition" :class="{ open: conditionOpen }">
                <button
                  type="button"
                  class="scene-condition-trigger"
                  @click="conditionOpen = !conditionOpen"
                >
                  <span>{{ workingCondition || workingConditions[0] }}</span>
                  <i class="scene-condition-arrow"></i>
                </button>
                <div class="scene-condition-menu" v-show="conditionOpen">
                  <button
                    v-for="item in workingConditions"
                    :key="item"
                    type="button"
                    class="scene-condition-option"
                    :class="{ active: workingCondition === item }"
                    @click="onSelectCondition(item)"
                  >
                    {{ item }}
                  </button>
                </div>
              </div>
            </div>

            <div class="scene-legend" v-if="legendItems.length">
              <div class="scene-legend-bar">
                <i
                  v-for="item in legendItems"
                  :key="'bar-' + item.color"
                  class="scene-legend-bar-seg"
                  :style="{ background: item.color }"
                ></i>
              </div>
              <div class="scene-legend-labels">
                <div
                  class="scene-legend-item"
                  v-for="item in legendItems"
                  :key="item.color + item.label"
                >
                  <span>{{ item.label }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="scene-tool-bar">
        <button
          type="button"
          class="scene-tool-btn"
          :title="$t('lang.screen_camera')"
          @click="onCameraClick"
        >
          <img class="scene-tool-icon is-camera" :src="cameraIcon" alt="" />
        </button>
        <button
          type="button"
          class="scene-tool-btn"
          :class="{ active: true }"
          :title="
            isGlobalView
              ? $t('lang.screen_global_mode')
              : $t('lang.screen_roam_mode')
          "
          @click="onSwitchMode(!isGlobalView)"
        >
          <img class="scene-tool-icon is-view" :src="viewModeIcon" alt="" />
        </button>
        <button
          type="button"
          class="scene-tool-btn"
          :title="$t('lang.screen_back_factory')"
          @click="onBackFactory"
        >
          <img class="scene-tool-icon is-back" :src="backFactoryIcon" alt="" />
        </button>
      </div>
    </div>

    <div class="scene-floor-list">
      <div class="scene-floor-mark" v-if="isGlobalView">
        <img :src="floorAllIcon" alt="" />
      </div>
      <button
        v-for="floor in floorOptions"
        :key="floor"
        type="button"
        class="scene-floor-item"
        :class="{ active: currentFloor === floor }"
        @click="onSelectFloor(floor)"
      >
        {{ floor }}
      </button>
    </div>
  </div>
</template>

<script>
import stressIcon from "@/assets/img/screen/stress-analysis.png";
import cameraIcon from "@/assets/img/screen/camera.png";
import viewModeIcon from "@/assets/img/screen/view-mode.png";
import backFactoryIcon from "@/assets/img/screen/back-factory.png";
import adminIcon from "@/assets/img/screen/admin.png";
import floorAllIcon from "@/assets/img/screen/floor-all.png";

const GLOBAL_FLOORS = [
  "全部",
  "28.2m",
  "20.2m",
  "16.2m",
  "11.2m",
  "6.2m",
  "0.2m"
];
const ROAM_FLOORS = ["28.2m", "20.2m", "16.2m", "11.2m", "6.2m", "0.2m"];
const STRESS_MODES = ["计算应力", "许用应力", "应力比"];
const WORKING_CONDITIONS = ["一次应力", "二次应力"];
const LEGEND_COLORS = [
  "#ff3b30",
  "#ff9500",
  "#ffcc00",
  "#34c759",
  "#5ac8fa",
  "#007aff"
];
const NONE_CONDITION = "无";
const DEFAULT_STRESS_MODE = "计算应力";
const DEFAULT_CONDITION = "一次应力";
const DEFAULT_GLOBAL_FLOOR = "全部";
const DEFAULT_ROAM_FLOOR = "0.2m";

function extractFloorNumber(value) {
  const text = String(value == null ? "" : value).trim();
  if (!text) return null;
  const matched = text.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  if (!matched) return null;
  const num = Number(matched[0]);
  return Number.isFinite(num) ? num : null;
}

function matchFloorLabel(value, options) {
  const text = String(value == null ? "" : value).trim();
  if (!text) return "";
  if (text === "全部" || /^all$/i.test(text)) {
    return options.indexOf("全部") >= 0 ? "全部" : "";
  }
  if (options.indexOf(text) >= 0) return text;
  const withUnit = /m$/i.test(text) ? text : text + "m";
  if (options.indexOf(withUnit) >= 0) return withUnit;
  const num = extractFloorNumber(text);
  if (num == null) return "";
  let best = "";
  let bestDiff = Infinity;
  options.forEach(function(floor) {
    if (floor === "全部") return;
    const floorNum = extractFloorNumber(floor);
    if (floorNum == null) return;
    const diff = Math.min(
      Math.abs(num - floorNum),
      Math.abs(num - Math.floor(floorNum))
    );
    if (diff < bestDiff) {
      bestDiff = diff;
      best = floor;
    }
  });
  return bestDiff <= 0.35 ? best : "";
}

function normalizeViewMode(value) {
  const text = String(value == null ? "" : value)
    .replace(/^["']+|["']+$/g, "")
    .trim()
    .toLowerCase();
  if (
    text === "global" ||
    text === "全局" ||
    text === "全局模式" ||
    text === "全局视角"
  ) {
    return "global";
  }
  if (
    text === "roam" ||
    text === "漫游" ||
    text === "漫游模式" ||
    text === "漫游视角"
  ) {
    return "roam";
  }
  return "";
}

export default {
  name: "SceneControlPanel",
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    onlineUser: {
      type: Number,
      default: 1
    },
    engineState: {
      type: Object,
      default: function() {
        return {};
      }
    }
  },
  data() {
    return {
      stressIcon: stressIcon,
      cameraIcon: cameraIcon,
      viewModeIcon: viewModeIcon,
      backFactoryIcon: backFactoryIcon,
      adminIcon: adminIcon,
      floorAllIcon: floorAllIcon,
      isGlobalView: true,
      globalLevel: DEFAULT_GLOBAL_FLOOR,
      roamLevel: DEFAULT_ROAM_FLOOR,
      stressEnabled: false,
      stressMode: DEFAULT_STRESS_MODE,
      workingCondition: DEFAULT_CONDITION,
      stressThreshold: [],
      conditionOpen: false,
      stressModes: STRESS_MODES,
      workingConditions: WORKING_CONDITIONS
    };
  },
  computed: {
    floorOptions() {
      return this.isGlobalView ? GLOBAL_FLOORS : ROAM_FLOORS;
    },
    currentFloor() {
      return this.isGlobalView ? this.globalLevel : this.roamLevel;
    },
    legendItems() {
      const values = Array.isArray(this.stressThreshold)
        ? this.stressThreshold
        : [];
      const count = Math.max(
        values.length,
        values.length ? LEGEND_COLORS.length : 0
      );
      const items = [];
      for (let i = 0; i < count; i++) {
        items.push({
          color: LEGEND_COLORS[i] || LEGEND_COLORS[LEGEND_COLORS.length - 1],
          label:
            values[i] == null || values[i] === "" ? "--" : String(values[i])
        });
      }
      return items;
    }
  },
  watch: {
    engineState: {
      immediate: true,
      deep: true,
      handler(state) {
        this.applyEngineState(state);
      }
    },
    visible(val) {
      if (!val) this.conditionOpen = false;
    }
  },
  mounted() {
    document.addEventListener("click", this.onDocumentClick);
    this.bindUeEvents();
  },
  beforeDestroy() {
    document.removeEventListener("click", this.onDocumentClick);
    this.unbindUeEvents();
  },
  methods: {
    bindUeEvents() {
      const ps = this.$pixelStream;
      if (!ps) return;
      ps.on(ps.EVENTS.UE_SWITCH_VIEW, this.onUeSwitchView);
      ps.on(ps.EVENTS.ROAM_HEIGHT, this.onRoamHeight);
    },
    unbindUeEvents() {
      const ps = this.$pixelStream;
      if (!ps) return;
      ps.off(ps.EVENTS.UE_SWITCH_VIEW, this.onUeSwitchView);
      ps.off(ps.EVENTS.ROAM_HEIGHT, this.onRoamHeight);
    },
    applyEngineState(state) {
      const payload =
        this.$pixelStream && this.$pixelStream.normalizeCurrentStatePayload
          ? this.$pixelStream.normalizeCurrentStatePayload(state)
          : state || {};
      if (payload.isGlobalView != null) {
        this.isGlobalView = !!payload.isGlobalView;
      }
      if (payload.GlobalLevel) {
        this.globalLevel =
          matchFloorLabel(payload.GlobalLevel, GLOBAL_FLOORS) ||
          this.globalLevel;
      }
      if (payload.RoamLevel) {
        this.roamLevel =
          matchFloorLabel(payload.RoamLevel, ROAM_FLOORS) || this.roamLevel;
      }
      if (payload.StressMode && STRESS_MODES.indexOf(payload.StressMode) >= 0) {
        this.stressMode = payload.StressMode;
      }
      if (
        payload.StressworkingCondition != null &&
        payload.StressworkingCondition !== ""
      ) {
        const condition = payload.StressworkingCondition;
        this.stressEnabled = condition !== NONE_CONDITION;
        if (WORKING_CONDITIONS.indexOf(condition) >= 0) {
          this.workingCondition = condition;
        }
      }
      if (Array.isArray(payload.StressThreshold)) {
        this.stressThreshold = payload.StressThreshold.slice();
      }
    },
    onUeSwitchView(data) {
      const mode = normalizeViewMode(data);
      if (mode === "global") this.isGlobalView = true;
      if (mode === "roam") this.isGlobalView = false;
    },
    onRoamHeight(data) {
      const floor = matchFloorLabel(data, ROAM_FLOORS);
      if (!floor) return;
      this.isGlobalView = false;
      this.roamLevel = floor;
    },
    onDocumentClick(e) {
      if (!this.conditionOpen) return;
      const root = this.$el;
      if (root && e && e.target && root.contains(e.target)) {
        const box = root.querySelector(".scene-condition");
        if (box && box.contains(e.target)) return;
      }
      this.conditionOpen = false;
    },
    onSwitchMode(isGlobal) {
      if (this.isGlobalView === isGlobal) return;
      this.isGlobalView = isGlobal;
      this.conditionOpen = false;
      if (isGlobal) {
        this.globalLevel = DEFAULT_GLOBAL_FLOOR;
        this.$pixelStream.sendSetGlobalView(true);
        this.$pixelStream.sendSetGlobalLevel(DEFAULT_GLOBAL_FLOOR);
        return;
      }
      this.roamLevel = DEFAULT_ROAM_FLOOR;
      this.$pixelStream.sendSetGlobalView(false);
      this.$pixelStream.sendSetRoamLevel(DEFAULT_ROAM_FLOOR);
    },
    onToggleStress(checked) {
      this.stressEnabled = !!checked;
      this.conditionOpen = false;
      if (this.stressEnabled) {
        if (STRESS_MODES.indexOf(this.stressMode) < 0) {
          this.stressMode = DEFAULT_STRESS_MODE;
        }
        if (WORKING_CONDITIONS.indexOf(this.workingCondition) < 0) {
          this.workingCondition = DEFAULT_CONDITION;
        }
        this.$pixelStream.sendSetStressMode(this.stressMode);
        this.$pixelStream.sendSetStressWorkingCondition(this.workingCondition);
        return;
      }
      this.$pixelStream.sendSetStressWorkingCondition(NONE_CONDITION);
    },
    onSelectStressMode(mode) {
      if (!this.stressEnabled || this.stressMode === mode) return;
      this.stressMode = mode;
      this.$pixelStream.sendSetStressMode(mode);
    },
    onSelectCondition(condition) {
      this.conditionOpen = false;
      if (!this.stressEnabled) return;
      this.workingCondition = condition;
      this.$pixelStream.sendSetStressWorkingCondition(condition);
    },
    onSelectFloor(floor) {
      if (this.currentFloor === floor) return;
      if (this.isGlobalView) {
        this.globalLevel = floor;
        this.$pixelStream.sendSetGlobalLevel(floor);
        return;
      }
      this.roamLevel = floor;
      this.$pixelStream.sendSetRoamLevel(floor);
    },
    onCameraClick() {
      this.$pixelStream.sendCamera();
    },
    onBackFactory() {
      this.$pixelStream.sendReturnFactory();
    }
  }
};
</script>

<style lang="less" scoped>
.scene-control {
  position: fixed;

  top: 6.4%;

  right: 0.7%;

  z-index: 4500;

  display: flex;

  flex-direction: column;

  align-items: flex-end;

  gap: 10px;

  pointer-events: none;

  font-family: Microsoft YaHei, "PingFang SC", sans-serif;

  color: #ffffff;
}

.scene-control-top,
.scene-control-main,
.scene-control-body,
.scene-panel,
.scene-legend,
.scene-floor-list,
.scene-tool-bar,
.scene-admin-btn,
.scene-mode-tab,
.scene-stress-toggle,
.scene-stress-mode,
.scene-condition-trigger,
.scene-condition-option,
.scene-floor-item,
.scene-tool-btn {
  pointer-events: auto;
}

.scene-control-top {
  display: flex;

  align-items: center;

  gap: 12px;
}

.scene-online {
  display: flex;

  align-items: center;

  gap: 8px;

  color: #ffffff;

  font-size: 15px;

  font-weight: 700;

  letter-spacing: 1px;

  line-height: 1;

  white-space: nowrap;

  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
}

.scene-online-dot {
  width: 10px;

  height: 10px;

  border-radius: 50%;

  background: #3dff9a;

  box-shadow: 0 0 0 3px rgba(61, 255, 154, 0.35);

  flex-shrink: 0;
}

.scene-admin-btn {
  box-sizing: border-box;

  min-width: 110px;

  height: 32px;

  padding: 0 12px;

  display: flex;

  align-items: center;

  justify-content: center;

  border-radius: 4px;

  border: 1px solid #49eafc;

  background: rgba(18, 92, 122, 0.72);

  color: #ffffff;

  font-size: 14px;

  line-height: 1;

  white-space: nowrap;

  cursor: pointer;

  outline: none;

  -webkit-appearance: none;

  appearance: none;
}

.scene-admin-icon {
  display: block;

  width: 18px;

  height: 18px;

  margin-right: 6px;

  flex-shrink: 0;
}

.scene-control-main {
  display: flex;

  align-items: flex-start;

  gap: 8px;
}

.scene-control-body {
  display: flex;

  flex-direction: column;

  align-items: stretch;

  gap: 8px;

  width: 248px;
}

.scene-control-body.is-stress {
  width: 340px;
}

.scene-mode-tabs {
  display: flex;

  width: 100%;

  height: 32px;

  border: 1px solid rgba(73, 234, 252, 0.45);

  overflow: hidden;
}

.scene-mode-tab {
  flex: 1;

  height: 100%;

  border: 0;

  background: rgba(10, 32, 52, 0.9);

  color: rgba(255, 255, 255, 0.78);

  font-size: 13px;

  cursor: pointer;

  outline: none;
}

.scene-mode-tab.active {
  border: 1px solid #31536b;

  background: #5edbf7;

  box-shadow: 0 8px 24px 0 rgba(0, 10, 23, 0.22);

  color: #0b2433;

  font-weight: 700;
}

.scene-panel {
  box-sizing: border-box;

  width: 100%;

  padding: 10px 12px 12px;

  background: rgba(8, 28, 48, 0.82);

  border: 1px solid rgba(73, 234, 252, 0.55);

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
}

.scene-stress-toggle {
  display: flex;

  align-items: center;

  gap: 8px;

  font-size: 14px;

  cursor: pointer;

  user-select: none;
}

.scene-stress-toggle input {
  position: absolute;

  opacity: 0;

  pointer-events: none;
}

.scene-check-box {
  box-sizing: border-box;

  width: 14px;

  height: 14px;

  border: 1px solid #49eafc;

  background: transparent;

  position: relative;

  flex-shrink: 0;
}

.scene-check-box.checked {
  background: #1aa7c8;
}

.scene-check-box.checked::after {
  content: "";

  position: absolute;

  left: 3px;

  top: 0;

  width: 5px;

  height: 9px;

  border: 2px solid #ffffff;

  border-top: 0;

  border-left: 0;

  transform: rotate(45deg);
}

.scene-stress-icon {
  display: block;

  width: 16px;

  height: 16px;

  flex-shrink: 0;
}

.scene-stress-block {
  display: flex;

  align-items: stretch;

  gap: 10px;

  margin-top: 10px;
}

.scene-stress-main {
  flex: 1;

  min-width: 0;
}

.scene-field-label {
  margin: 0 0 6px;

  color: rgba(255, 255, 255, 0.82);

  font-size: 13px;
}

.scene-stress-modes {
  display: flex;

  flex-direction: column;

  gap: 6px;

  margin-bottom: 10px;
}

.scene-stress-mode {
  width: 100%;

  height: 28px;

  padding: 0 8px;

  border: 1px solid rgba(73, 234, 252, 0.4);

  background: rgba(10, 32, 52, 0.9);

  color: rgba(255, 255, 255, 0.86);

  font-size: 12px;

  text-align: left;

  cursor: pointer;

  outline: none;
}

.scene-stress-mode.active {
  border-color: #49eafc;

  background: rgba(26, 167, 200, 0.88);

  color: #ffffff;
}

.scene-condition {
  position: relative;
}

.scene-condition-trigger {
  box-sizing: border-box;

  width: 100%;

  height: 30px;

  padding: 0 10px;

  display: flex;

  align-items: center;

  justify-content: space-between;

  border: 1px solid rgba(73, 234, 252, 0.45);

  background: rgba(10, 32, 52, 0.95);

  color: #ffffff;

  font-size: 13px;

  cursor: pointer;

  outline: none;
}

.scene-condition-arrow {
  width: 0;

  height: 0;

  border-left: 5px solid transparent;

  border-right: 5px solid transparent;

  border-top: 6px solid #49eafc;
}

.scene-condition.open .scene-condition-arrow {
  transform: rotate(180deg);
}

.scene-condition-menu {
  position: absolute;

  left: 0;

  right: 0;

  top: 32px;

  z-index: 6;

  border: 1px solid rgba(73, 234, 252, 0.45);

  background: rgba(8, 24, 40, 0.96);
}

.scene-condition-option {
  display: block;

  width: 100%;

  height: 30px;

  padding: 0 10px;

  border: 0;

  background: transparent;

  color: #ffffff;

  font-size: 13px;

  text-align: left;

  cursor: pointer;
}

.scene-condition-option.active,
.scene-condition-option:hover {
  background: rgba(26, 167, 200, 0.55);
}

.scene-legend {
  box-sizing: border-box;

  display: flex;

  align-items: stretch;

  gap: 8px;

  min-width: 86px;

  padding: 4px 0 0;
}

.scene-legend-bar {
  display: flex;

  flex-direction: column;

  width: 12px;

  overflow: hidden;

  border-radius: 2px;
}

.scene-legend-bar-seg {
  flex: 1;

  min-height: 18px;
}

.scene-legend-labels {
  display: flex;

  flex-direction: column;

  justify-content: space-between;
}

.scene-legend-item {
  display: flex;

  align-items: center;

  min-height: 18px;

  color: rgba(255, 255, 255, 0.9);

  font-size: 12px;

  white-space: nowrap;
}

.scene-floor-list {
  position: fixed;

  top: 50%;

  right: 12px;

  z-index: 4500;

  box-sizing: border-box;

  width: 57px;

  padding: 6px 4px 8px;

  transform: translateY(-50%);

  background: rgba(22, 48, 72, 0.9);

  border-radius: 12px;

  pointer-events: auto;
}

.scene-floor-mark {
  box-sizing: border-box;

  width: 100%;

  height: 35px;

  box-sizing: border-box;

  margin: 0 auto 4px;

  display: flex;

  align-items: center;

  justify-content: center;

  border-bottom: 1px solid #a6bdce;

  padding: 17px 10px;
}

.scene-floor-mark img {
  display: block;

  width: 20px;

  height: 14px;
}

.scene-floor-item {
  box-sizing: border-box;

  display: block;

  width: 49px;

  height: 33px;

  margin: 9px auto;

  padding: 0;

  border: 0;

  background: transparent;

  color: #a6bdce;

  text-align: center;

  font-size: 14px;

  font-weight: 400;

  line-height: 24px;

  cursor: pointer;

  outline: none;
}

.scene-floor-item:last-child {
  margin-bottom: 0;
}

.scene-floor-item.active {
  color: #ffc251;

  -webkit-text-stroke-width: 0.75px;

  -webkit-text-stroke-color: #000;

  font-size: 14px;

  font-weight: 500;
}

.scene-floor-item:hover {
  background: rgba(73, 234, 252, 0.12);
}

.scene-tool-bar {
  box-sizing: border-box;

  display: flex;

  flex-direction: column;

  align-items: center;

  gap: 8px;

  padding: 8px 6px;

  background: rgba(8, 20, 34, 0.88);

  border: 1px solid rgba(73, 234, 252, 0.35);
}

.scene-tool-btn {
  box-sizing: border-box;

  width: 32px;

  height: 32px;

  padding: 0;

  display: flex;

  align-items: center;

  justify-content: center;

  border: 1px solid transparent;

  background: transparent;

  cursor: pointer;

  outline: none;
}

.scene-tool-btn.active {
  border: 1px solid #31536b;

  background: #5edbf7;

  box-shadow: 0 8px 24px 0 rgba(0, 10, 23, 0.22);
}

.scene-tool-icon {
  display: block;
}

.scene-tool-icon.is-camera,
.scene-tool-icon.is-view {
  width: 24px;

  height: 24px;
}

.scene-tool-icon.is-back {
  width: 17px;

  height: 15px;
}
</style>
