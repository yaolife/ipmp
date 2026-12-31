/**
 * 像素流通信全局封装（参考 YJ3DVP/web）
 * 用法：
 *   this.$pixelStream.mount(container)
 *   this.$pixelStream.on('SetMenu', (data) => {})
 *   this.$pixelStream.send('focus', modelId)
 */

export const PIXEL_STREAM_EVENT = {
  SET_MENU: "SetMenu",
  OPEN: "open",
  PROGRESS: "progress",
  USER_INFO: "UserInfo",
  ON_DC_OPEN: "onDcOpen",
  UE_DISCONNECTED: "ueDisConnected",
  CONN_LIMIT: "connLimit",
  SELECT_MESH: "SelectMesh",
  CANCEL_SELECTED_MESH: "CancelSelectedMesh",
  SHOW_DETAILS: "ShowDetails",
  SHOW_ONLINE_MONITORING: "ShowOnlineMonitoring",
  SHOW_CASE: "ShowCase",
  EXIT_SHOW_CASE: "ExitShowCase",
  LOC_MESH: "LocMesh",
  OPEN_VIDEO_MONITOR: "openVideoMonitor",
  GET_CURRENT_STATE: "GetCurrentState",
  RETURN_CURRENT_STATE: "ReturnCurrentState",
  SET_GLOBAL_VIEW: "SetGlobalView",
  SET_GLOBAL_LEVEL: "SetGlobalLevel",
  SET_ROAM_LEVEL: "SetRoamLevel",
  SWITCH_VIEW: "SwitchView",
  SHOW_HEIGHT: "ShowHeight",
  SET_STRESS_MODE: "SetStressMode",
  SET_STRESS_WORKING_CONDITION: "SetStressworkingCondition",
  SWITCH_STRESS_MODE: "SwitchStressMode",
  UE_SWITCH_VIEW: "UESwitchView",
  ROAM_HEIGHT: "RoamHeight",
  RETURN_STRESS_THRESHOLD: "ReturnStressThreshold",
  RETURN_FACTORY: "ReturnFactory",
  CAMERA: "Camera",
  SHOW_CAMERA: "ShowCamera",
  /** 三维页结束入口 loading 后派发，供全局浮层门控显示。 */
  SCENE_LOADED: "sceneLoaded"
};

export const PIXEL_STREAM_MENU = {
  PIPELINE_NETWORK_PLANT: "PipelineNetwork_Plant",
  NONE: "None"
};

export const PIXEL_STREAM_STATE = {
  NONE: "None",
  PIPELINE_NETWORK: "PipelineNetwork",
  SHOW_CASE: "ShowCase"
};

function parseUeMessage(detail) {
  if (detail == null || detail === "") return null;
  let msg = detail;
  if (typeof msg === "string") {
    try {
      msg = JSON.parse(
        String(msg)
          .replace(/^\uFEFF/, "")
          .replace(/\0/g, "")
          .trim()
      );
    } catch (e) {
      return { event: "raw", data: detail };
    }
  }
  if (!msg || typeof msg !== "object") {
    return { event: "raw", data: msg };
  }
  return msg;
}

function unwrapQuoted(value) {
  return String(value == null ? "" : value)
    .replace(/^["']+|["']+$/g, "")
    .trim();
}

function normalizeMenuKey(data) {
  if (data == null) return "";
  if (typeof data === "object") {
    return unwrapQuoted(data.menu || data.name || data.key || data.data || "");
  }
  return unwrapQuoted(data);
}

function normalizeCurrentState(data) {
  if (data == null || data === "") return "";
  if (typeof data === "string") {
    const text = unwrapQuoted(data);
    if (!text) return "";
    if (text.charAt(0) === "{" || text.charAt(0) === "[") {
      try {
        return normalizeCurrentState(JSON.parse(text));
      } catch (e) {
        return canonicalizeCurrentState(text);
      }
    }
    return canonicalizeCurrentState(text);
  }
  if (typeof data === "object") {
    const nested =
      data.CurrentState != null
        ? data.CurrentState
        : data.currentState != null
          ? data.currentState
          : data.state != null
            ? data.state
            : null;
    if (nested != null) return normalizeCurrentState(nested);
  }
  return "";
}

function canonicalizeCurrentState(value) {
  const text = unwrapQuoted(value);
  if (/^none$/i.test(text)) return PIXEL_STREAM_STATE.NONE;
  if (/^pipelinenetwork$/i.test(text)) return PIXEL_STREAM_STATE.PIPELINE_NETWORK;
  if (/^showcase$/i.test(text)) return PIXEL_STREAM_STATE.SHOW_CASE;
  return text;
}

function parseMaybeJson(value) {
  if (typeof value !== "string") return value;
  const text = unwrapQuoted(value);
  if (!text) return "";
  if (text.charAt(0) === "{" || text.charAt(0) === "[") {
    try {
      return JSON.parse(text);
    } catch (e) {
      return text;
    }
  }
  return text;
}

function readField(source, keys) {
  if (!source || typeof source !== "object") return undefined;
  for (let i = 0; i < keys.length; i++) {
    if (source[keys[i]] != null) return source[keys[i]];
  }
  return undefined;
}

function toBooleanFlag(value) {
  if (value === true || value === 1) return true;
  if (value === false || value === 0) return false;
  const text = unwrapQuoted(value).toLowerCase();
  if (text === "true" || text === "1") return true;
  if (text === "false" || text === "0") return false;
  return null;
}

function normalizeThresholdList(value) {
  const parsed = parseMaybeJson(value);
  if (!Array.isArray(parsed)) return [];
  return parsed.map(function(item) {
    if (item == null) return "";
    if (typeof item === "object") {
      return unwrapQuoted(
        item.value != null
          ? item.value
          : item.threshold != null
            ? item.threshold
            : item.label != null
              ? item.label
              : item.name != null
                ? item.name
                : item.text != null
                  ? item.text
                  : ""
      );
    }
    return unwrapQuoted(item);
  });
}

/** 保留 ReturnCurrentState 的完整 data，兼容旧引擎只回状态字符串。 */
function normalizeCurrentStatePayload(data) {
  const parsed = parseMaybeJson(data);
  if (parsed == null || parsed === "") {
    return { CurrentState: "" };
  }
  if (typeof parsed !== "object" || Array.isArray(parsed)) {
    return { CurrentState: canonicalizeCurrentState(parsed) };
  }
  const nested = readField(parsed, ["data"]);
  const source =
    nested &&
    typeof nested === "object" &&
    !Array.isArray(nested) &&
    readField(parsed, ["CurrentState", "currentState", "state"]) == null
      ? nested
      : parsed;
  const payload = {};
  Object.keys(source).forEach(function(key) {
    payload[key] = source[key];
  });
  payload.CurrentState = normalizeCurrentState(source);
  const globalView = toBooleanFlag(
    readField(source, ["isGlobalView", "IsGlobalView", "globalView"])
  );
  if (globalView != null) payload.isGlobalView = globalView;
  const globalLevel = readField(source, ["GlobalLevel", "globalLevel"]);
  if (globalLevel != null) payload.GlobalLevel = unwrapQuoted(globalLevel);
  const roamLevel = readField(source, ["RoamLevel", "roamLevel"]);
  if (roamLevel != null) payload.RoamLevel = unwrapQuoted(roamLevel);
  const stressMode = readField(source, ["StressMode", "stressMode"]);
  if (stressMode != null) payload.StressMode = unwrapQuoted(stressMode);
  const workingCondition = readField(source, [
    "StressworkingCondition",
    "StressWorkingCondition",
    "stressworkingCondition",
    "stressWorkingCondition"
  ]);
  if (workingCondition != null) {
    payload.StressworkingCondition = unwrapQuoted(workingCondition);
  }
  const threshold = readField(source, ["StressThreshold", "stressThreshold"]);
  if (threshold != null) payload.StressThreshold = normalizeThresholdList(threshold);
  return payload;
}

function normalizeMeshId(data) {
  if (data == null || data === "") return "";
  if (typeof data === "object") {
    return unwrapQuoted(
      data.meshId ||
        data.modelId ||
        data.pipelineNo ||
        data.modelCode ||
        data.modelNo ||
        data.data ||
        data.id ||
        data.name ||
        ""
    );
  }
  return unwrapQuoted(data);
}

function getNodeMeshId(node) {
  if (!node) return "";
  return normalizeMeshId(
    node.pipelineNo ||
      node.modelCode ||
      node.modelNo ||
      node.nodeName ||
      node.code ||
      node.name
  );
}

const PIXEL_STREAM_ID = "YJ3DVP";

function wsOrigin() {
  if (typeof window === "undefined") return "";
  return window.location.origin.replace(/^http/, "ws");
}

function ensureStreamQuery(url) {
  let raw = String(url || "").trim().replace(/\/+$/, "");
  if (!raw) raw = "/pixelStream";
  raw = raw.replace(/\/YJ3DVP(?=\?|$)/i, "");
  if (!raw || raw === "/") raw = "/pixelStream";
  if (/[?&]urlPrefix=/i.test(raw)) return raw;
  return raw + (raw.indexOf("?") >= 0 ? "&" : "?") + "urlPrefix=" + PIXEL_STREAM_ID;
}

function getPixelStreamUrl() {
  const configured = unwrapQuoted(
    process.env.PIXEL_STREAM_URL || process.env.PIXEL_STREAM_PATH || "/pixelStream"
  );
  const withQuery = ensureStreamQuery(configured);
  if (/^wss?:\/\//i.test(withQuery)) return withQuery;
  const path = withQuery.charAt(0) === "/" ? withQuery : "/" + withQuery;
  return wsOrigin() + path;
}

class PixelStreamClient {
  constructor() {
    this.el = null;
    this.container = null;
    this.ready = false;
    this.sceneLoaded = false;
    this.listeners = {};
    this._nativeHandlers = {};
    this._bindTimer = null;
    this.owned = false;
    this.selectedMeshId = "";
    this.pendingDetail = null;
    this.lastMenu = "";
    this.lastCurrentState = "";
    this.lastCurrentStatePayload = null;
    this.lastUeSwitchView = "";
    this.lastRoamHeight = "";
    this.lastStressThreshold = null;
    this.EVENTS = PIXEL_STREAM_EVENT;
    this.MENUS = PIXEL_STREAM_MENU;
    this.STATES = PIXEL_STREAM_STATE;
  }

  /** 三维场景是否已过入口 loading；未就绪时全局模型列表不得显示。 */
  setSceneLoaded(value) {
    const next = !!value;
    if (this.sceneLoaded === next) return this;
    this.sceneLoaded = next;
    this._emit(PIXEL_STREAM_EVENT.SCENE_LOADED, next);
    return this;
  }

  getUrl() {
    return getPixelStreamUrl();
  }

  normalizeMeshId(data) {
    return normalizeMeshId(data);
  }

  normalizeCurrentState(data) {
    return normalizeCurrentState(data);
  }

  normalizeCurrentStatePayload(data) {
    return normalizeCurrentStatePayload(data);
  }

  getNodeMeshId(node) {
    return getNodeMeshId(node);
  }

  getElement() {
    return this.el;
  }

  attachElement(el) {
    this.el = el || null;
    this.owned = false;
    if (el) {
      el.enableChinese = true;
      window.pixelStreamRef = el;
      window.ps = el;
    }
    return this;
  }

  isReady() {
    return !!(this.ready && this.el);
  }

  on(event, handler) {
    if (!event || typeof handler !== "function") return this;
    if (!this.listeners[event]) this.listeners[event] = [];
    if (this.listeners[event].indexOf(handler) === -1) {
      this.listeners[event].push(handler);
    }
    if (event === PIXEL_STREAM_EVENT.SET_MENU && this.lastMenu) {
      const menu = this.lastMenu;
      setTimeout(function() {
        try {
          handler(menu);
        } catch (e) {
          console.error("[pixelStream] listener error:", e);
        }
      }, 0);
    }
    if (
      event === PIXEL_STREAM_EVENT.RETURN_CURRENT_STATE &&
      (this.lastCurrentStatePayload || this.lastCurrentState)
    ) {
      const state = this.lastCurrentStatePayload || this.lastCurrentState;
      setTimeout(function() {
        try {
          handler(state);
        } catch (e) {
          console.error("[pixelStream] listener error:", e);
        }
      }, 0);
    }
    if (event === PIXEL_STREAM_EVENT.UE_SWITCH_VIEW && this.lastUeSwitchView) {
      const view = this.lastUeSwitchView;
      setTimeout(function() {
        try {
          handler(view);
        } catch (e) {
          console.error("[pixelStream] listener error:", e);
        }
      }, 0);
    }
    if (event === PIXEL_STREAM_EVENT.ROAM_HEIGHT && this.lastRoamHeight) {
      const height = this.lastRoamHeight;
      setTimeout(function() {
        try {
          handler(height);
        } catch (e) {
          console.error("[pixelStream] listener error:", e);
        }
      }, 0);
    }
    if (
      event === PIXEL_STREAM_EVENT.RETURN_STRESS_THRESHOLD &&
      Array.isArray(this.lastStressThreshold)
    ) {
      const threshold = this.lastStressThreshold.slice();
      setTimeout(function() {
        try {
          handler(threshold);
        } catch (e) {
          console.error("[pixelStream] listener error:", e);
        }
      }, 0);
    }
    return this;
  }

  off(event, handler) {
    if (!event) {
      this.listeners = {};
      return this;
    }
    if (!this.listeners[event]) return this;
    if (!handler) {
      delete this.listeners[event];
      return this;
    }
    this.listeners[event] = this.listeners[event].filter(function(item) {
      return item !== handler;
    });
    return this;
  }

  once(event, handler) {
    const self = this;
    const wrap = function() {
      self.off(event, wrap);
      handler.apply(null, arguments);
    };
    return this.on(event, wrap);
  }

  _emit(event, payload, raw) {
    const list = this.listeners[event];
    if (!list || !list.length) return;
    list.slice().forEach(function(handler) {
      try {
        handler(payload, raw);
      } catch (e) {
        console.error("[pixelStream] listener error:", e);
      }
    });
  }

  getUserInfoPayload() {
    const name =
      (typeof sessionStorage !== "undefined" &&
        (sessionStorage.getItem("user") || sessionStorage.getItem("userName"))) ||
      "admin";
    return {
      id: name,
      name: name,
      fullName: name
    };
  }

  handleMessage(e) {
    let msg = parseUeMessage(e && e.detail);
    if (!msg) return;
    // 兼容引擎嵌套格式：{"data":{"event":"loaded"}}
    if (
      !msg.event &&
      msg.data &&
      typeof msg.data === "object" &&
      msg.data.event
    ) {
      msg = {
        event: msg.data.event,
        data: msg.data.data != null ? msg.data.data : ""
      };
    }
    if (
      msg.event === "raw" &&
      (msg.data === true ||
        msg.data === false ||
        msg.data === "true" ||
        msg.data === "false")
    ) {
      return;
    }
    if (msg.event === "input" && typeof msg.data === "boolean") {
      return;
    }
    if (
      msg.event === PIXEL_STREAM_EVENT.USER_INFO ||
      msg.event === "UserInfo" ||
      msg.event === "userInfo"
    ) {
      this.send("userInfo", this.getUserInfoPayload());
    }
    if (msg.event === PIXEL_STREAM_EVENT.SET_MENU) {
      msg.data = normalizeMenuKey(msg.data);
      this.lastMenu = msg.data;
    } else if (msg.event === PIXEL_STREAM_EVENT.RETURN_CURRENT_STATE) {
      const payload = normalizeCurrentStatePayload(msg.data);
      this.lastCurrentStatePayload = payload;
      this.lastCurrentState = payload.CurrentState || "";
      msg.data = payload;
    } else if (msg.event === PIXEL_STREAM_EVENT.UE_SWITCH_VIEW) {
      msg.data = unwrapQuoted(msg.data).toLowerCase();
      this.lastUeSwitchView = msg.data;
    } else if (msg.event === PIXEL_STREAM_EVENT.ROAM_HEIGHT) {
      msg.data = unwrapQuoted(msg.data);
      this.lastRoamHeight = msg.data;
    } else if (msg.event === PIXEL_STREAM_EVENT.RETURN_STRESS_THRESHOLD) {
      msg.data = normalizeThresholdList(msg.data);
      this.lastStressThreshold = msg.data.slice();
    } else if (
      msg.event === PIXEL_STREAM_EVENT.SELECT_MESH ||
      msg.event === PIXEL_STREAM_EVENT.CANCEL_SELECTED_MESH ||
      msg.event === PIXEL_STREAM_EVENT.SHOW_DETAILS ||
      msg.event === PIXEL_STREAM_EVENT.SHOW_ONLINE_MONITORING ||
      msg.event === PIXEL_STREAM_EVENT.SHOW_CASE ||
      msg.event === PIXEL_STREAM_EVENT.EXIT_SHOW_CASE
    ) {
      msg.data = normalizeMeshId(msg.data);
    }
    this._emit("message", msg, msg);
    if (msg.event) this._emit(msg.event, msg.data, msg);
  }

  bind(el) {
    this.unbind();
    this.el = el || null;
    if (!this.el) return this;
    this.el.enableChinese = true;
    const self = this;
    this._nativeHandlers = {
      message: function(e) {
        self.handleMessage(e);
      },
      onDcOpen: function() {
        self.ready = true;
        self.send(PIXEL_STREAM_EVENT.OPEN, {});
        self._emit(PIXEL_STREAM_EVENT.ON_DC_OPEN, null);
      },
      ueDisConnected: function() {
        self.ready = false;
        self.setSceneLoaded(false);
        self._emit(PIXEL_STREAM_EVENT.UE_DISCONNECTED, null);
      },
      connLimit: function(e) {
        self._emit(PIXEL_STREAM_EVENT.CONN_LIMIT, e && e.detail);
      }
    };
    Object.keys(this._nativeHandlers).forEach(function(name) {
      self.el.addEventListener(name, self._nativeHandlers[name]);
    });
    window.pixelStreamRef = this.el;
    window.ps = this.el;
    return this;
  }

  unbind() {
    const el = this.el;
    const handlers = this._nativeHandlers;
    if (el && handlers) {
      Object.keys(handlers).forEach(function(name) {
        el.removeEventListener(name, handlers[name]);
      });
    }
    this.el = null;
    this.ready = false;
    this.setSceneLoaded(false);
    this._nativeHandlers = {};
    return this;
  }

  findElement() {
    if (this.el && this.el.tagName === "VIDEO") return this.el;
    if (window.pixelStreamRef && window.pixelStreamRef.tagName === "VIDEO") {
      return window.pixelStreamRef;
    }
    if (window.ps && window.ps.tagName === "VIDEO") return window.ps;
    return (
      document.querySelector('video[is="peer-stream"]') ||
      document.querySelector("video.pixelStream") ||
      document.querySelector("video.pixel-stream")
    );
  }

  bindExisting() {
    const el = this.findElement();
    if (!el) return false;
    if (this.el === el) return true;
    this.owned = false;
    this.bind(el);
    return true;
  }

  bindWhenReady(interval) {
    const self = this;
    this.bindExisting();
    if (this._bindTimer) return this;
    this._bindTimer = setInterval(function() {
      self.bindExisting();
    }, interval || 500);
    return this;
  }

  stopBindWatch() {
    if (this._bindTimer) {
      clearInterval(this._bindTimer);
      this._bindTimer = null;
    }
    return this;
  }

  mount(container, url) {
    this.unmount();
    if (!container) return null;
    this.container = container;
    const video = document.createElement("video", { is: "peer-stream" });
    const signalUrl = url || this.getUrl();
    video.id = signalUrl;
    video.setAttribute("id", signalUrl);
    video.setAttribute("data-url", signalUrl);
    video.setAttribute("data-signal", signalUrl);
    video.setAttribute("idaudio", "");
    video.className = "pixel-stream";
    video.style.cssText =
      "width:100%;height:100%;display:block;object-fit:fill;background:#000;";
    this.owned = true;
    this.bind(video);
    container.appendChild(video);
    if (typeof video.emitMessage !== "function") {
      console.error(
        "[pixelStream] peer-stream 未生效，请确认已加载 static/peer-stream.js"
      );
    }
    return video;
  }

  unmount() {
    const el = this.el;
    const owned = this.owned;
    this.unbind();
    if (owned && el) {
      try {
        if (el.ws && typeof el.ws.close === "function") el.ws.close(1000);
        if (el.pc && typeof el.pc.close === "function") el.pc.close();
      } catch (e) {
        console.warn("[pixelStream] close error:", e);
      }
      if (el.parentNode) el.parentNode.removeChild(el);
    }
    this.owned = false;
    this.container = null;
    return this;
  }

  emitMessage(msg) {
    const el = this.findElement();
    if (!el) {
      console.warn("[pixelStream] 像素流尚未就绪，无法发送", msg);
      return;
    }
    if (this.el !== el) this.attachElement(el);
    if (typeof el.emitMessage !== "function") {
      console.warn("[pixelStream] peer-stream 未生效，无法发送", msg);
      return;
    }
    try {
      return el.emitMessage(msg);
    } catch (e) {
      console.warn("[pixelStream] 发送失败", msg, e);
    }
  }

  send(event, data) {
    if (event && typeof event === "object") {
      return this.emitMessage(event);
    }
    return this.emitMessage({
      event: event,
      data: data == null ? "" : data
    });
  }

  sendSelectMesh(meshId) {
    const id = normalizeMeshId(meshId);
    if (!id) return;
    this.selectedMeshId = id;
    return this.send(PIXEL_STREAM_EVENT.SELECT_MESH, id);
  }

  sendCancelSelectedMesh(meshId) {
    const id = normalizeMeshId(meshId) || this.selectedMeshId;
    if (!id) return;
    if (this.selectedMeshId === id) this.selectedMeshId = "";
    return this.send(PIXEL_STREAM_EVENT.CANCEL_SELECTED_MESH, id);
  }

  sendGetCurrentState() {
    return this.send(PIXEL_STREAM_EVENT.GET_CURRENT_STATE, "");
  }

  sendSetGlobalView(isGlobalView) {
    return this.send(PIXEL_STREAM_EVENT.SET_GLOBAL_VIEW, !!isGlobalView);
  }

  sendSetGlobalLevel(level) {
    return this.send(PIXEL_STREAM_EVENT.SET_GLOBAL_LEVEL, unwrapQuoted(level));
  }

  sendSetRoamLevel(level) {
    return this.send(PIXEL_STREAM_EVENT.SET_ROAM_LEVEL, unwrapQuoted(level));
  }

  sendSwitchView(viewMode) {
    const mode = unwrapQuoted(viewMode).toLowerCase() === "roam" ? "roam" : "global";
    return this.send(PIXEL_STREAM_EVENT.SWITCH_VIEW, mode);
  }

  sendShowHeight(level, viewMode) {
    const mode = unwrapQuoted(viewMode).toLowerCase() === "roam" ? "roam" : "global";
    return this.send(PIXEL_STREAM_EVENT.SHOW_HEIGHT, {
      level: unwrapQuoted(level),
      viewMode: mode
    });
  }

  sendSetStressMode(mode) {
    return this.send(PIXEL_STREAM_EVENT.SET_STRESS_MODE, unwrapQuoted(mode));
  }

  sendSetStressWorkingCondition(condition) {
    return this.send(
      PIXEL_STREAM_EVENT.SET_STRESS_WORKING_CONDITION,
      unwrapQuoted(condition)
    );
  }

  sendSwitchStressMode(mode, workingCondition) {
    return this.send(PIXEL_STREAM_EVENT.SWITCH_STRESS_MODE, {
      mode: unwrapQuoted(mode),
      workingCondition: unwrapQuoted(workingCondition)
    });
  }

  sendReturnFactory() {
    return this.send(PIXEL_STREAM_EVENT.RETURN_FACTORY, "");
  }

  sendCamera() {
    return this.send(PIXEL_STREAM_EVENT.CAMERA, "");
  }

  sendShowCamera(visible) {
    return this.send(PIXEL_STREAM_EVENT.SHOW_CAMERA, visible ? "true" : "false");
  }

  sendShowCase(modelNo) {
    const id = unwrapQuoted(modelNo);
    this.selectedMeshId = id;
    if (typeof window !== "undefined" && typeof window.sendShowCase === "function") {
      return window.sendShowCase(id);
    }
    return this.send(PIXEL_STREAM_EVENT.SHOW_CASE, id);
  }

  /** 触发引擎定位到指定 mesh：{ event: "LocMesh", data: "" } */
  sendLocMesh(modelNo) {
    const id = unwrapQuoted(modelNo);
    if (typeof window !== "undefined" && typeof window.sendLocMesh === "function") {
      return window.sendLocMesh(id);
    }
    return this.send(PIXEL_STREAM_EVENT.LOC_MESH, id);
  }

  setPendingDetail(meshId, tab) {
    const id = normalizeMeshId(meshId);
    this.pendingDetail = {
      meshId: id,
      tab: tab || "basic"
    };
    if (id) this.selectedMeshId = id;
    return this.pendingDetail;
  }

  consumePendingDetail() {
    const pending = this.pendingDetail;
    this.pendingDetail = null;
    return pending;
  }
}

const pixelStream = new PixelStreamClient();

export {
  PIXEL_STREAM_ID,
  normalizeMenuKey,
  normalizeMeshId,
  normalizeCurrentState,
  normalizeCurrentStatePayload,
  getNodeMeshId,
  getPixelStreamUrl
};
export default pixelStream;
