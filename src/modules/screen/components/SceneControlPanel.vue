<template>
  <div class="scene-control" v-show="visible">
    <div class="scene-control-top">
      <div class="scene-online">
        <i class="scene-online-dot"></i>
        <span>{{ $t("lang.screen_online_count", { count: onlineUser }) }}</span>
      </div>
      <button type="button" class="scene-admin-btn" @click="$emit('admin')">
        <i
          class="scene-admin-icon"
          :style="{
            WebkitMaskImage: 'url(' + adminEntryIcon + ')',
            maskImage: 'url(' + adminEntryIcon + ')'
          }"
        ></i>
        <span>{{ $t("lang.screen_admin_entry") }}</span>
      </button>
    </div>

    <div class="scene-control-main">
      <div class="scene-panel">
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

        <label class="scene-stress-toggle">
          <input
            type="checkbox"
            :checked="stressEnabled"
            @change="onToggleStress($event.target.checked)"
          />
          <span class="scene-check-box" :class="{ checked: stressEnabled }"></span>
          <span>{{ $t("lang.screen_stress_analysis") }}</span>
        </label>

        <div class="scene-stress-block" v-show="stressEnabled">
          <div class="scene-field-label">{{ $t("lang.screen_stress_select") }}</div>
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

          <div class="scene-field-label">{{ $t("lang.screen_working_condition") }}</div>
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
      </div>

      <div class="scene-legend" v-if="stressEnabled && legendItems.length">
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

      <div class="scene-floor-list">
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
  </div>
</template>

<script>
import adminEntryIcon from "@/assets/img/admin-entry.png";

const GLOBAL_FLOORS = ["全部", "28.2m", "20.2m", "16.2m", "11.2m", "6.2m", "0.2m"];
const ROAM_FLOORS = ["28.2m", "20.2m", "16.2m", "11.2m", "6.2m", "0.2m"];
const STRESS_MODES = ["全局应力", "应力比", "计算应力"];
const WORKING_CONDITIONS = ["一次应力", "二次应力"];
const LEGEND_COLORS = ["#ff3b30", "#ff9500", "#ffcc00", "#34c759", "#5ac8fa", "#007aff"];
const NONE_CONDITION = "无";
const DEFAULT_STRESS_MODE = "计算应力";
const DEFAULT_CONDITION = "一次应力";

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
    const diff = Math.min(Math.abs(num - floorNum), Math.abs(num - Math.floor(floorNum)));
    if (diff < bestDiff) {
      bestDiff = diff;
      best = floor;
    }
  });
  return bestDiff <= 0.35 ? best : "";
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
      adminEntryIcon: adminEntryIcon,
      isGlobalView: true,
      globalLevel: "全部",
      roamLevel: "28.2m",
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
      const values = Array.isArray(this.stressThreshold) ? this.stressThreshold : [];
      const count = Math.max(values.length, values.length ? LEGEND_COLORS.length : 0);
      const items = [];
      for (let i = 0; i < count; i++) {
        items.push({
          color: LEGEND_COLORS[i] || LEGEND_COLORS[LEGEND_COLORS.length - 1],
          label: values[i] == null || values[i] === "" ? "--" : String(values[i])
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
  },
  beforeDestroy() {
    document.removeEventListener("click", this.onDocumentClick);
  },
  methods: {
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
          matchFloorLabel(payload.GlobalLevel, GLOBAL_FLOORS) || this.globalLevel;
      }
      if (payload.RoamLevel) {
        this.roamLevel =
          matchFloorLabel(payload.RoamLevel, ROAM_FLOORS) || this.roamLevel;
      }
      if (payload.StressMode && STRESS_MODES.indexOf(payload.StressMode) >= 0) {
        this.stressMode = payload.StressMode;
      }
      if (payload.StressworkingCondition != null && payload.StressworkingCondition !== "") {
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
      this.$pixelStream.sendSetGlobalView(isGlobal);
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
.scene-panel,
.scene-legend,
.scene-floor-list,
.scene-admin-btn,
.scene-mode-tab,
.scene-stress-toggle,
.scene-stress-mode,
.scene-condition-trigger,
.scene-condition-option,
.scene-floor-item {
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
  display: inline-block;
  width: 16px;
  height: 16px;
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
.scene-control-main {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.scene-panel {
  box-sizing: border-box;
  width: 248px;
  padding: 10px 12px 12px;
  background: rgba(8, 28, 48, 0.82);
  border: 1px solid rgba(73, 234, 252, 0.55);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
}
.scene-mode-tabs {
  display: flex;
  width: 100%;
  height: 32px;
  margin-bottom: 12px;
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
  background: #1aa7c8;
  color: #ffffff;
  font-weight: 700;
}
.scene-stress-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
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
.scene-field-label {
  margin: 8px 0 6px;
  color: rgba(255, 255, 255, 0.82);
  font-size: 13px;
}
.scene-stress-modes {
  display: flex;
  gap: 6px;
}
.scene-stress-mode {
  flex: 1;
  height: 28px;
  padding: 0 4px;
  border: 1px solid rgba(73, 234, 252, 0.4);
  background: rgba(10, 32, 52, 0.9);
  color: rgba(255, 255, 255, 0.86);
  font-size: 12px;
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
  min-height: 148px;
  padding: 10px 8px;
  background: rgba(8, 28, 48, 0.82);
  border: 1px solid rgba(73, 234, 252, 0.55);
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
  box-sizing: border-box;
  width: 72px;
  padding: 6px 0;
  background: rgba(8, 20, 34, 0.88);
  border: 1px solid rgba(73, 234, 252, 0.35);
}
.scene-floor-item {
  display: block;
  width: 100%;
  height: 28px;
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.86);
  font-size: 13px;
  cursor: pointer;
  outline: none;
}
.scene-floor-item.active {
  background: rgba(26, 167, 200, 0.9);
  color: #ffffff;
  font-weight: 700;
}
.scene-floor-item:hover {
  background: rgba(73, 234, 252, 0.16);
}
</style>
