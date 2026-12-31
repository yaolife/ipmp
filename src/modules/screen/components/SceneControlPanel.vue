<template>
  <div class="scene-control" v-show="visible">
    <div class="scene-toolbar">
      <div class="scene-toolbar-item scene-online">
        <i class="fa fa-user scene-online-icon"></i>
        <span class="scene-online-text">
          <span>{{ $t("lang.screen_online_prefix") }}</span>
          <span class="scene-online-count">{{ onlineUser }}</span>
          <span v-if="onlineUnit" class="scene-online-unit">{{ onlineUnit }}</span>
        </span>
      </div>

      <div
        class="scene-toolbar-item scene-stress-item"
        :class="{ active: stressEnabled }"
      >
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
      </div>

      <div class="scene-toolbar-item scene-camera-item">
        <label class="scene-camera-toggle">
          <input
            type="checkbox"
            :checked="cameraEnabled"
            @change="onToggleCamera($event.target.checked)"
          />
          <span
            class="scene-check-box"
            :class="{ checked: cameraEnabled }"
          ></span>
          <img class="scene-tool-icon is-camera" :src="cameraIcon" alt="" />
          <span>{{ $t("lang.screen_camera") }}</span>
        </label>
      </div>

      <div class="scene-toolbar-tail">
        <div class="scene-toolbar-item scene-view-item">
          <img class="scene-tool-icon is-view" :src="viewModeIcon" alt="" />
          <button
            type="button"
            class="scene-mode-tab"
            :class="{ active: isGlobalView }"
            @click="onSwitchMode(true)"
          >
            <span>{{ $t("lang.screen_global_mode") }}</span>
          </button>
          <button
            type="button"
            class="scene-mode-tab"
            :class="{ active: !isGlobalView }"
            @click="onSwitchMode(false)"
          >
            <span>{{ $t("lang.screen_roam_mode") }}</span>
          </button>
        </div>

        <div class="scene-toolbar-item scene-back-item">
          <button
            type="button"
            class="scene-toolbar-btn"
            @click="onBackFactory"
          >
            <img class="scene-tool-icon is-back" :src="backFactoryIcon" alt="" />
            <span>{{ $t("lang.screen_back_factory") }}</span>
          </button>
        </div>

        <div class="scene-toolbar-item">
          <button
            type="button"
            class="scene-toolbar-btn"
            @click="$emit('admin')"
          >
            <img class="scene-admin-icon" :src="adminIcon" alt="" />
            <span>{{ $t("lang.screen_admin_entry") }}</span>
          </button>
        </div>

        <div class="scene-stress-popup" v-show="stressEnabled">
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
                <span
                  class="scene-check-box"
                  :class="{ checked: stressMode === mode }"
                ></span>
                <span>{{ mode }}</span>
              </button>
            </div>
          </div>

          <div class="scene-stress-side">
            <div class="scene-field-label scene-condition-label">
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

            <div class="scene-legend" v-if="legendItems.length">
              <div
                class="scene-legend-item"
                v-for="item in legendItems"
                :key="item.color + item.label"
              >
                <i
                  class="scene-legend-bar-seg"
                  :style="{ background: item.color }"
                ></i>
                <span>{{ item.label }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="scene-floor-list">
      <div class="scene-floor-mark">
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
  "#FF3B1E",
  "#FFFE83",
  "#ACD21F",
  "#50FE51",
  "#15BD83",
  "#3DA9F1"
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
      cameraEnabled: false,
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
    onlineUnit() {
      return this.$t("lang.screen_online_unit");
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
      ps.on(ps.EVENTS.RETURN_STRESS_THRESHOLD, this.onReturnStressThreshold);
    },
    unbindUeEvents() {
      const ps = this.$pixelStream;
      if (!ps) return;
      ps.off(ps.EVENTS.UE_SWITCH_VIEW, this.onUeSwitchView);
      ps.off(ps.EVENTS.ROAM_HEIGHT, this.onRoamHeight);
      ps.off(ps.EVENTS.RETURN_STRESS_THRESHOLD, this.onReturnStressThreshold);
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
    onReturnStressThreshold(data) {
      this.stressThreshold = Array.isArray(data) ? data.slice() : [];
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
      this.$pixelStream.sendSwitchView(isGlobal ? "global" : "roam");
      if (isGlobal) {
        this.globalLevel = DEFAULT_GLOBAL_FLOOR;
        this.$pixelStream.sendShowHeight(DEFAULT_GLOBAL_FLOOR, "global");
        return;
      }
      this.roamLevel = DEFAULT_ROAM_FLOOR;
      this.$pixelStream.sendShowHeight(DEFAULT_ROAM_FLOOR, "roam");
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
      this.$pixelStream.sendSwitchStressMode(this.stressMode, this.workingCondition);
    },
    onSelectCondition(condition) {
      this.conditionOpen = false;
      if (!this.stressEnabled) return;
      this.workingCondition = condition;
      this.$pixelStream.sendSetStressWorkingCondition(condition);
      this.$pixelStream.sendSwitchStressMode(this.stressMode, this.workingCondition);
    },
    onSelectFloor(floor) {
      if (this.currentFloor === floor) return;
      if (this.isGlobalView) {
        this.globalLevel = floor;
      } else {
        this.roamLevel = floor;
      }
      this.$pixelStream.sendShowHeight(
        floor,
        this.isGlobalView ? "global" : "roam"
      );
    },
    onToggleCamera(checked) {
      this.cameraEnabled = !!checked;
      this.$pixelStream.sendShowCamera(this.cameraEnabled);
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
  top: 7%;
  right: 0.7%;
  z-index: 4500;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  pointer-events: none;
  font-family: Microsoft YaHei, "PingFang SC", sans-serif;
  color: #ffffff;
}
.scene-toolbar,
.scene-toolbar-item,
.scene-toolbar-tail,
.scene-stress-popup,
.scene-floor-list,
.scene-stress-toggle,
.scene-camera-toggle,
.scene-toolbar-btn,
.scene-mode-tab,
.scene-stress-mode,
.scene-condition-trigger,
.scene-condition-option,
.scene-floor-item {
  pointer-events: auto;
}
.scene-toolbar {
  display: flex;
  align-items: stretch;
  gap: 8px;
}
.scene-toolbar-item {
  box-sizing: border-box;
  height: 36px;
  display: flex;
  align-items: center;
  background: rgba(8, 28, 48, 0.82);
  border: 1px solid rgba(73, 234, 252, 0.45);
}
.scene-online {
  gap: 8px;
  padding: 0 12px;
  border: 0;
  background: transparent;
  color: #fff;
  font-size: 14px;
  white-space: nowrap;
}
.scene-online-icon {
  color: #fff;
  font-size: 14px;
}
.scene-online-text {
  display: inline-flex;
  align-items: center;
}
.scene-online-unit {
  margin-left: 5px;
}
.scene-stress-item,
.scene-camera-item {
  padding: 0 10px;
}
.scene-stress-item.active {
  border-color: #49eafc;
  box-shadow: 0 0 0 1px rgba(73, 234, 252, 0.35);
}
.scene-toolbar-btn,
.scene-mode-tab {
  box-sizing: border-box;
  height: 100%;
  padding: 0 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 0;
  background: transparent;
  color: #a6bdce;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  outline: none;
}
.scene-toolbar-tail {
  position: relative;
  display: flex;
  align-items: stretch;
  gap: 8px;
}
.scene-view-item {
  gap: 3px;
  padding: 0 6px;
  overflow: hidden;
  margin-right: -8px;
}
.scene-back-item {
  margin-left: 0;
}
.scene-mode-tab {
  min-width: 56px;
  color: #a6bdce;
  font-size: 14px;
  font-weight: 500;
}
.scene-mode-tab.active {
  border: 1px solid #31536b;
  background: #5edbf7;
  box-shadow: 0 8px 24px 0 rgba(0, 10, 23, 0.22);
  color: #000c0d;
  font-size: 14px;
  font-weight: 500;
}
.scene-admin-icon {
  display: block;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}
.scene-stress-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #5edbf7;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  user-select: none;
}
.scene-stress-toggle input,
.scene-camera-toggle input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.scene-camera-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #a6bdce;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  user-select: none;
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
.scene-stress-popup {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  box-sizing: border-box;
  display: flex;
  align-items: stretch;
  height: 260px;
  padding: 0;
  background: rgba(8, 28, 48, 0.88);
  border: 1px solid rgba(73, 234, 252, 0.45);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
}
.scene-stress-main {
  box-sizing: border-box;
  width: 114px;
  flex-shrink: 0;
  padding: 12px 12px 14px 14px;
  border-right: 1px solid #31536b;
}
.scene-stress-side {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: 12px 14px 14px 16px;
}
.scene-field-label {
  margin: 0 0 8px;
  color: rgba(255, 255, 255, 0.82);
  font-size: 13px;
}
.scene-condition-label {
  text-align: center;
}
.scene-stress-modes {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.scene-stress-mode {
  width: 100%;
  height: 28px;
  padding: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.86);
  font-size: 13px;
  text-align: left;
  cursor: pointer;
  outline: none;
}
.scene-stress-mode.active {
  color: #5edbf7;
}
.scene-condition {
  position: relative;
  margin-bottom: 12px;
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
  flex-direction: column;
  flex: 1;
  min-width: 86px;
  min-height: 0;
}
.scene-legend-bar-seg {
  display: block;
  width: 26px;
  flex-shrink: 0;
  align-self: stretch;
}
.scene-legend-item {
  box-sizing: border-box;
  display: flex;
  align-items: stretch;
  flex: 1;
  min-height: 18px;
  border: 1px solid #31536b;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
}
.scene-legend-item + .scene-legend-item {
  margin-top: -1px;
}
.scene-legend-item span {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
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
.scene-floor-list {
  position: fixed;
  top: 60%;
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
</style>
