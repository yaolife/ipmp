<template>
  <div class="cud-commom-form-style">
    <div class="cud__scroll--div">
      <div class="lof-page" v-loading="pageLoading || segmentDetailLoading">
        <div class="card">
          <div class="card-header">
            <div class="card-title">定性评估设置</div>
          </div>
          <div class="card-body">
            <div class="form-row lof-form-row-4">
              <div class="form-group form-group-active-select">
                <label>跨距选择</label>
                <lof-segment-select v-model="segmentId" :selected="currentSegment"
                  @selected="rememberSegmentOption" @change="onSegmentChange"></lof-segment-select>
              </div>
              <div class="form-group">
                <label>评估类型</label>
                <div class="radio-group">
                  <input id="modeNew" type="radio" value="new" v-model="assessmentType" @change="onAssessmentTypeChange">
                  <label for="modeNew">new（新设计/新建管线）</label>
                  <input id="modeOperate" type="radio" value="operate" v-model="assessmentType" @change="onAssessmentTypeChange">
                  <label for="modeOperate">operate（在役运行机组管线）</label>
                </div>
              </div>
              <div class="form-group">
                <label>管段综合LOF（Main_LOF）</label>
                <input type="text" :value="mainLofText" readonly>
              </div>
              <div class="form-group">
                <label>管道支撑类型</label>
                <input type="text" :value="supportText" readonly>
              </div>
            </div>
            <div class="mt-12" style="display: flex; gap: 8px; align-items: center">
              <el-button
                type="primary"
                size="small"
                :loading="evaluating"
                :disabled="!segmentId || !conditionReady || saving"
                @click="evaluate"
              >执行定性评估</el-button>
              <el-button
                type="success"
                size="small"
                :loading="saving"
                :disabled="!segmentId || !conditionReady || evaluating"
                @click="save"
              >保存评估版本</el-button>
              <span class="text-sm text-muted">执行时计算全部工况，保存时按当前工况重新计算并生成一个版本。</span>
            </div>
            <condition-results v-if="segmentId" :entries="conditionEntries" :selected="selectedCondition"
              :title="conditionTitle" :loading="conditionsLoading" :message="conditionWarning"
              :is-result="!!conditionVersion" @select="selectCondition" @refresh="refreshConditions" />
            <tm01-input-guide v-if="!conditionVersion && conditionReady && (visibleIssues.length || checkMessage)"
              :key="segmentId" :issues="visibleIssues" :message="checkMessage" @locate="locateScore" />
          </div>
        </div>
        <div class="grid lof-grid-2">
          <div class="card">
            <div class="card-header">
              <div class="card-title">潜在激励因素评分</div>
            </div>
            <div class="card-body">
              <div
                class="score-card"
                v-for="(item, index) in incentives"
                :key="item.id"
              >
                <div class="score-header">
                  <div class="score-name" @click="openIncentiveDrawer(item)">
                    {{ item.name }}
                  </div>
                  <div class="flex gap-8">
                    <div>
                      自动：
                      <span class="badge" :class="scoreClass(autoScore(item.id))">
                        {{ displayScore(autoScore(item.id)) }}
                      </span>
                    </div>
                    <div class="flex gap-4">
                      <span>修正：</span>
                      <select
                        class="score-select"
                        :ref="'rating-' + item.id"
                        :value="currentScore(item.id)"
                        @change="onManualScoreChange(item, $event)"
                      >
                        <option value="" disabled>请评估</option>
                        <option
                          v-for="opt in scoreOptions"
                          :key="opt.value"
                          :value="opt.value"
                        >{{ opt.label }}</option>
                      </select>
                      <button
                        v-if="hasManualScore(item.id)"
                        class="btn btn-xs btn-secondary"
                        type="button"
                        @click="clearManualScore(item)"
                      >恢复自动</button>
                    </div>
                  </div>
                </div>
                <div class="score-reason" @click="openIncentiveDrawer(item)">
                  判定依据：{{ incentiveReason(item.id) }}
                </div>
              </div>
            </div>
          </div>

          <div>
            <div class="card">
              <div class="card-header">
                <div class="card-title">基建及运维情况评分（C1～C4）</div>
              </div>
              <div class="card-body">
                <div class="form-row">
                  <div
                    class="form-group"
                    v-for="item in conditions"
                    :key="item.id"
                  >
                    <label>{{ item.id.toUpperCase() }} {{ item.name }}</label>
                    <select :ref="'rating-' + item.id" v-model.number="conditionOverrides[item.id]" @change="onConditionOverrideChange">
                      <option :value="null">自动带出 / 未填写</option>
                      <option :value="0">低</option>
                      <option :value="1">中</option>
                      <option :value="2">高</option>
                    </select>
                    <div class="help-text">{{ conditionText(item) }}</div>
                  </div>
                </div>
                <div class="help-text mt-12">
                  可在此补充 C1～C4 等级，选择「自动带出 / 未填写」可恢复自动取值。
                </div>
              </div>
            </div>

            <div class="card">
              <div class="card-header">
                <div class="card-title">定性评估最终得分</div>
              </div>
              <div class="card-body">
                <div class="result-box">
                  <div class="result-item" @click="openLevelDrawer">
                    <div class="label">定性评估等级</div>
                    <div class="value">
                      <span class="badge" :class="riskMeta(result.riskLevel).cls">
                        {{ riskMeta(result.riskLevel).text }}
                      </span>
                    </div>
                  </div>
                  <div class="result-item">
                    <div class="label">版本号</div>
                    <div class="value">{{ result.versionNo != null ? 'V' + result.versionNo : '-' }}</div>
                  </div>
                  <div class="result-item">
                    <div class="label">是否需定量</div>
                    <div class="value">{{ quantitativeText }}</div>
                  </div>
                  <div class="result-item">
                    <div class="label">高/中/低计数</div>
                    <div class="value">{{ scoreCounts.high }} / {{ scoreCounts.medium }} / {{ scoreCounts.low }}</div>
                  </div>
                </div>
                <div class="mt-12" v-if="result.quantitativeRequired">
                  <router-link class="btn btn-primary" :to="quantitativeRoute">执行定量评估</router-link>
                </div>
              </div>
            </div>

            <div class="card">
              <div class="card-header">
                <div class="card-title">需定量评估的激励机制清单</div>
              </div>
              <div class="card-body">
                <div class="help-text" v-if="!requiredMechanisms.length">暂无需定量评估的激励项</div>
                <div v-else>
                  <span
                    class="badge badge-high"
                    style="margin: 0 6px 6px 0"
                    v-for="(name, idx) in requiredMechanisms"
                    :key="idx"
                  >{{ name }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">版本历史</div>
          </div>
          <div class="card-body">
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>版本</th>
                    <th>时间</th>
                    <th>管段</th>
                    <th>操作人</th>
                    <th>等级</th>
                    <th>备注</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!history.length">
                    <td colspan="6" class="text-muted">暂无历史记录</td>
                  </tr>
                  <tr
                    v-for="row in history"
                    :key="row.id"
                    :class="{ active: result.id === row.id }"
                    @click="loadHistory(row)"
                  >
                    <td>{{ row.versionNo != null ? 'V' + row.versionNo : '-' }}</td>
                    <td>{{ row.createDate || '-' }}</td>
                    <td>{{ segmentLabelById(row.segmentId) }}</td>
                    <td>{{ row.createUserName || row.createUserNo || '-' }}</td>
                    <td>
                      <span class="badge" :class="riskMeta(row.riskLevel).cls">
                        {{ riskMeta(row.riskLevel).text }}
                      </span>
                    </td>
                    <td>{{ remarksText(row.remarks) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="mt-12" style="text-align: right" v-if="historyTotal > historySize">
              <el-pagination
                small
                layout="prev, pager, next"
                :current-page="historyCurrent"
                :page-size="historySize"
                :total="historyTotal"
                @current-change="onHistoryPageChange"
              ></el-pagination>
            </div>
          </div>
        </div>
      </div>
    </div>

    <el-dialog title="填写修正备注" :visible.sync="remarkVisible" width="480px" append-to-body>
      <el-form label-width="90px" size="small">
        <el-form-item label="激励项">
          <el-input :value="pendingRemark.name" disabled></el-input>
        </el-form-item>
        <el-form-item label="修正分值">
          <el-input :value="pendingRemark.score" disabled></el-input>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-input-check="{ maxLength: 250, kind: 'multiline' }"
            type="textarea"
            :rows="4"
            v-model="pendingRemark.text"
            placeholder="请说明修正依据..."
           maxlength="250"></el-input>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button size="small" @click="cancelRemark">取消</el-button>
        <el-button type="primary" size="small" @click="confirmRemark">确认</el-button>
      </div>
    </el-dialog>

    <el-dialog
      :visible="issueDialog.visible" :title="issueDialog.title" width="860px" top="5vh"
      custom-class="tm01-issues-dialog" append-to-body
      :show-close="false" :close-on-click-modal="false" :close-on-press-escape="false"
    >
      <tm01-input-guide v-if="issueDialog.visible" dialog :segment-no="issueDialog.segmentNo"
        :issues="issueDialog.issues" :message="issueDialog.message" />
      <div slot="footer">
        <el-button type="primary" size="small" @click="issueDialog.visible = false">确定</el-button>
      </div>
    </el-dialog>

    <lof-trace-drawer
      :visible.sync="drawerVisible"
      :trace="drawerTrace"
    ></lof-trace-drawer>
  </div>
</template>

<script>
import Tm01InputGuide from "./components/Tm01InputGuide";
import LofTraceDrawer from "./components/LofTraceDrawer";
import LofSegmentSelect from "./components/LofSegmentSelect";
import api from "./api";
import conditionResultsMixin from "./conditionResultsMixin";
import assessmentRequestMixin from "./assessmentRequestMixin";
import { calculateSupportType } from "./utils";
import {
  INCENTIVES,
  CONDITIONS,
  SCORE_OPTIONS,
  scoreClass,
  riskMeta
} from "./constants";
import "./lof.css";

function emptyResult() {
  return {
    id: "",
    versionNo: null,
    riskLevel: null,
    quantitativeRequired: false,
    requiredMechanisms: [],
    autoScores: {},
    manualScores: {},
    conditionScores: {},
    remarks: {},
    calculationDetail: {}
  };
}

const INCENTIVE_RULES = {
  s1: "ρv²＜5000为低，5000≤ρv²＜20000为中，ρv²≥20000为高。",
  s2: "存在往复机械为高；仅旋转机械为中；两者均无为低。原始定性答案存在时以原始答案为准。",
  s3: "往复式设备为高；螺杆或齿轮式设备为中；不存在相应设备为低。原始定性答案存在时以原始答案为准。",
  s4: "按跨距关联压缩机已维护的失速等级取最高值。无有效等级时，沿用管段离心设备及低流量运行占比判定。",
  s5: "存在阻塞流或音速流为高；仅存在节流件为中；两者均不存在为低。",
  s6: "存在快速开启或快速关闭的阀门为高，否则为低。",
  s7: "存在空化或闪蒸可能为高，否则为低。",
  s8: "存在段塞两相流为高，否则为低。",
  s9: "跨距中确认有热电偶套管时为高。其余情况优先采用已维护的侵入式元件评分，再根据热电偶或取样探头信息判断。仅凭温度测点编号无法确认有套管。",
  s10: "无历史记录为低；轻微异响为中；疲劳、泄漏或剧烈振动为高。"
};

const CONDITION_RULES = {
  c1: "施工质量按管道制造、焊接和检验标准综合判定。",
  c2: "电厂维护计划（含腐蚀管理）有效性按维护计划执行和腐蚀防护情况判定。",
  c3: "根据运行模式和负荷波动情况判断是否有周期性操作。",
  c4: "按年均非计划停运次数确定等级。"
};

export default {
  mixins: [conditionResultsMixin, assessmentRequestMixin],
  components: { LofTraceDrawer, LofSegmentSelect, Tm01InputGuide },
  data() {
    return {
      assessmentPage: "qualitativeAssessment",
      inputIssues: [],
      checkMessage: "",
      issueDialog: { visible: false, title: "", segmentNo: "", issues: [], message: "" },
      incentives: INCENTIVES,
      conditions: CONDITIONS,
      scoreOptions: SCORE_OPTIONS,
      segments: [],
      segmentId: "",
      assessmentType: "new",
      conditionOverrides: { c1: null, c2: null, c3: null, c4: null },
      currentSegment: null,
      mainLof: null,
      result: emptyResult(),
      history: [],
      historyCurrent: 1,
      historySize: 10,
      historyTotal: 0,
      pageLoading: false,
      evaluating: false,
      saving: false,
      remarkVisible: false,
      pendingRemark: { id: "", name: "", score: "", text: "", prev: 1 },
      drawerVisible: false,
      drawerTrace: { title: "计算追溯详情", sections: [] }
    };
  },
  computed: {
    conditionSegment() {
      const condition = this.activeCondition;
      return Object.assign({}, this.currentSegment, condition ? {
        fluidDensity: condition.mediumDensityKgM3, maxVelocity: condition.operatingVelocityMS,
        massFlow: condition.massFlowKgS, operatingTemperature: condition.operatingTemperatureC,
        operatingPressure: condition.operatingPressureMpa
      } : {});
    },
    mainLofText() {
      if (this.mainLof == null || this.mainLof === "") return "-";
      const value = Number(this.mainLof);
      return isFinite(value) ? value.toFixed(4) : "-";
    },
    supportText() {
      const seg = this.currentSegment || {};
      if (seg.supportTypeName || seg.supportTypeValue) {
        return seg.supportTypeName || seg.supportTypeValue;
      }
      const calculated = calculateSupportType(
        seg.spanReference != null ? seg.spanReference : seg.spanActual,
        seg.outerDiameter != null ? seg.outerDiameter : seg.od
      );
      if (calculated) return calculated + "（自动判定）";
      const stored = (
        seg.supportType ||
        seg.support ||
        seg.hangerType ||
        seg.stiffnessGrade ||
        ""
      );
      if (stored) return stored;
      return "-";
    },
    visibleIssues() {
      // 始终保留未修正时的全量检查结果，手动修正或恢复自动时直接按评分键更新清单。
      const manual = this.result.manualScores || {};
      return this.inputIssues.filter(issue =>
        manual[issue.scoreKey] == null && this.conditionOverrides[issue.scoreKey] == null);
    },
    quantitativeText() {
      if (this.result.riskLevel == null && !this.result.id) return "-";
      if (this.result.quantitativeRequired === true) return "是";
      if (this.result.quantitativeRequired === false) return "否";
      return "-";
    },
    requiredMechanisms() {
      const list = this.result.requiredMechanisms;
      if (!Array.isArray(list)) return [];
      return list.map(id => {
        const item = this.incentives.find(incentive => incentive.id === id);
        return item ? item.name : id;
      });
    },
    quantitativeRoute() {
      return {
        path: "/lof/quantitativeAssessment",
        query: this.segmentId ? { segmentId: this.segmentId } : {}
      };
    },
    scoreCounts() {
      let high = 0;
      let medium = 0;
      let low = 0;
      this.incentives.forEach(item => {
        const score = Number(this.currentScore(item.id));
        if (score === 3) high += 1;
        else if (score === 2) medium += 1;
        else if (score === 1) low += 1;
      });
      return { high, medium, low };
    }
  },
  watch: {
    liveConditions() {
      if (this.segmentId && this.liveConditions.length && !this.conditionError) this.checkInputs();
      else this.inputIssues = [];
    }
  },
  created() {
    this.loadSegments();
  },
  /**
   * 多页签使用 keep-alive 缓存页面；重新切回 TM01 时刷新关联的最新评估结果。
   * 这样在其他页签保存 TM02 新版本后，管段综合LOF（Main_LOF） 不会继续显示旧版本值。
   */
  activated() {
    if (this.selectRouteSegment((this.$route && this.$route.query) || {})) return;
    if (!this.segmentId) return;
    this.loadLatestMainLof();
    this.loadHistoryPage();
  },
  beforeRouteUpdate(to, from, next) {
    this.selectRouteSegment(to.query || {});
    next();
  },
  methods: {
    async checkInputs() {
      const current = this.captureSegmentRequest("inputCheck");
      try {
        const res = await api.checkTm01Inputs({ segmentId: this.segmentId, assessmentType: this.assessmentType });
        if (!current()) return false;
        if (!this.isSuccessCode(res && res.code) || !Array.isArray(res.data)) throw new Error();
        this.inputIssues = res.data;
        this.checkMessage = "";
        return true;
      } catch (error) {
        if (current()) {
          this.inputIssues = [];
          this.checkMessage = "暂时无法检查全部输入，请刷新当前工况或执行评估查看原因。";
        }
        return false;
      }
    },
    locateScore(key) {
      const refs = this.$refs["rating-" + key];
      const select = Array.isArray(refs) ? refs[0] : refs;
      if (select) {
        select.scrollIntoView({ block: "center" });
        select.focus({ preventScroll: true });
      }
    },
    async showInputFailure(message, title, current, payload) {
      // 执行时以最新库值为准，旧接口或非缺参错误保留原文，不能用其他工况的清单代替。
      const missing = typeof message === "string" && message.includes("缺少定性评估参数");
      const checked = missing && await this.checkInputs();
      if (!current() || JSON.stringify(this.buildPayload()) !== JSON.stringify(payload)) return;
      const issues = checked ? this.visibleIssues : [];
      const segment = this.currentSegment || {};
      this.issueDialog = {
        visible: true,
        title: issues.length ? "请核对定性评估输入" : title,
        segmentNo: segment.segmentNo || segment.nodeName || this.segmentId,
        issues,
        message: issues.length ? "" : this.readableFailure(message, missing)
      };
    },
    readableFailure(message, missing) {
      if (!missing) return String(message);
      // 兼容旧后端或检查接口临时不可用的情况，拆分字段、去重，并保留原工况名称。
      const parts = message.split("当前管段缺少定性评估参数：");
      if (parts.length !== 2) return message;
      const fields = parts[1].split("、");
      const unique = fields.filter((item, index) => fields.indexOf(item) === index);
      return parts[0] + "请核对以下评估输入\n• " + unique.join("\n• ");
    },
    selectRouteSegment(query) {
      const requestedId = query.segmentId || query.segment;
      if (requestedId == null || requestedId === "") return false;
      const id = String(requestedId);
      // 缓存页重新进入及同页路由切换均直接按跳转ID加载详情。
      if (this.segmentId === id) return false;
      this.segmentId = id;
      this.onSegmentChange(id);
      return true;
    },
    scoreClass,
    riskMeta,
    isSuccessCode(code) {
      return code === 0 || code === "0";
    },
    errorMessage(error, fallback) {
      const data = error && error.response && error.response.data;
      return (data && data.msg) || (error && error.msg) || fallback;
    },
    segmentLabel(item) {
      if (!item) return "-";
      if (item.labelPath) return item.labelPath;
      const no = item.pipelineNo || item.segmentNo || item.nodeName || item.kks || "";
      const name = item.pipelineName || item.segmentName || item.name || "";
      if (no && name && no !== name) return no + "（" + name + "）";
      return no || name || item.id || "-";
    },
    segmentLabelById(id) {
      const found = this.segments.find(item => item.id === id);
      return found ? this.segmentLabel(found) : id || "-";
    },
    unwrapList(data) {
      if (Array.isArray(data)) return data;
      if (data && Array.isArray(data.records)) return data.records;
      if (data && Array.isArray(data.list)) return data.list;
      return [];
    },
    autoScore(id) {
      const scores = this.result.autoScores || {};
      return scores[id];
    },
    currentScore(id) {
      const manual = (this.result.manualScores || {})[id];
      if (manual != null && manual !== "") return Number(manual);
      const auto = this.autoScore(id);
      if (auto != null && auto !== "") return Number(auto);
      return "";
    },
    hasManualScore(id) {
      const manual = this.result.manualScores || {};
      return manual[id] != null && manual[id] !== "";
    },
    displayScore(score) {
      return score == null || score === "" ? "-" : score;
    },
    incentiveReason(id) {
      const remarks = (this.result.remarks || {})[id];
      if (remarks) return "人工修正：" + remarks;
      const detail = this.result.calculationDetail || {};
      const item = detail[id];
      if (item && typeof item === "object") {
        return item.reason || item.rule || item.desc || JSON.stringify(item);
      }
      if (typeof item === "string") return item;
      if (this.autoScore(id) == null) return "执行评估后显示自动判定依据";
      return this.autoScoreReason(id);
    },
    autoScoreReason(id) {
      const segment = this.conditionSegment;
      const value = this.autoScore(id);
      const yes = code => Number(code) === 1;
      const reasons = {
        s1: "介质密度 × 运行流速²决定流动诱导湍流等级",
        s2: yes(segment.hasReciprocatingEquipment) || yes(segment.hasCentrifugalEquipment)
          ? "存在旋转或往复机械" : "未识别旋转或往复机械",
        s3: yes(segment.hasReciprocatingEquipment) ? "存在往复式/正排量设备" : "未识别正排量设备",
        s4: yes(segment.hasCentrifugalEquipment)
          ? "存在离心设备，结合低流量运行占比判断" : "未识别离心压缩机旋转失速",
        s5: yes(segment.isChokedFlow)
          ? "存在阻塞或音速流"
          : (yes(segment.hasThrottlingElement) ? "存在节流件" : "未识别阻塞流或节流件"),
        s6: Number(segment.fastActingValveType) > 0 ? "存在快动阀" : "未识别快动阀",
        s7: yes(segment.hasFlashingCavitation) ? "存在闪蒸或空化" : "未识别闪蒸或空化",
        s8: yes(segment.hasSlugFlow) ? "存在段塞两相流" : "未识别段塞流",
        s9: "该版本未记录侵入式元件判定依据",
        s10: "根据历史振动失效记录（等级）判断"
      };
      return (reasons[id] || "后端规则自动判定") + "，自动评分 " + value;
    },
    conditionText(item) {
      const override = this.conditionOverrides[item.id];
      const score = override == null ? (this.result.conditionScores || {})[item.id] : Number(override) + 1;
      if (score == null || score === "") {
        return this.visibleIssues.some(issue => issue.scoreKey === item.id)
          ? "未自动带出，请在上方选择等级" : "判定依据：" + item.source;
      }
      const labels = { 1: "低", 2: "中", 3: "高" };
      return labels[Number(score)] + (override == null ? "（自动）" : "（手动）") + "；来源：" + item.source;
    },
    remarksText(remarks) {
      if (!remarks) return "-";
      if (typeof remarks === "string") return remarks || "-";
      const values = Object.keys(remarks)
        .map(key => remarks[key])
        .filter(Boolean);
      return values.length ? values.join("；") : "-";
    },
    buildPayload() {
      const manualScores = {};
      const remarks = {};
      const manual = this.result.manualScores || {};
      const remarkMap = this.result.remarks || {};
      this.incentives.forEach(item => {
        // 即使手工值恰好等于自动评分，也必须提交，自动评分可能只是缺参时的占位低档。
        if (manual[item.id] != null) {
          manualScores[item.id] = Number(manual[item.id]);
        }
        if (remarkMap[item.id]) remarks[item.id] = remarkMap[item.id];
      });
      const payload = {
        segmentId: this.segmentId,
        assessmentType: this.assessmentType
      };
      const conditionScores = {};
      this.conditions.forEach(item => {
        const value = this.conditionOverrides[item.id];
        if (value != null && value !== "") conditionScores[item.id] = Number(value);
      });
      if (Object.keys(conditionScores).length) payload.conditionScores = conditionScores;
      if (Object.keys(manualScores).length) payload.manualScores = manualScores;
      if (Object.keys(remarks).length) payload.remarks = remarks;
      return payload;
    },
    onConditionOverrideChange() {
      this.invalidateEvaluationResult();
    },
    applyResult(data) {
      const next = emptyResult();
      if (!data) {
        this.clearConditionResults();
        this.result = next;
        return;
      }
      next.id = data.id || "";
      next.versionNo = data.versionNo;
      next.riskLevel = data.riskLevel;
      next.quantitativeRequired = data.quantitativeRequired;
      next.requiredMechanisms = data.requiredMechanisms || [];
      next.autoScores = data.autoScores || {};
      next.manualScores = data.manualScores || {};
      next.conditionScores = data.conditionScores || {};
      next.remarks = data.remarks || {};
      next.calculationDetail = data.calculationDetail || {};
      this.result = next;
    },
    // 分页选择器按需加载，路由跳转直接沿用原按ID查询详情流程。
    loadSegments() { this.selectRouteSegment((this.$route && this.$route.query) || {}); },
    rememberSegmentOption(option) { this.segments = option ? [option] : []; },
    onSegmentChange(id) {
      this.invalidateSegmentRequests();
      this.inputIssues = [];
      this.checkMessage = "";
      const isCurrent = this.captureSegmentRequest("segmentDetail");
      this.currentSegment = this.segments.find(item => item.id === id) || null;
      this.conditionOverrides = { c1: null, c2: null, c3: null, c4: null };
      this.applyResult(null);
      this.history = [];
      this.historyTotal = 0;
      this.historyCurrent = 1;
      this.mainLof = null;
      if (!id) return;
      this.segmentDetailLoading = true;
      api
        .getCalculationInputs(id)
        .then(res => {
          if (!isCurrent()) return;
          this.segmentDetailLoading = false;
          if (this.isSuccessCode(res && res.code) && res.data) {
            const resolved = res.data;
            this.currentSegment = Object.assign({}, resolved.mainPipe || {}, {
              id: String(resolved.segmentId || id),
              nodeName: resolved.segmentNo || "",
              segmentNo: resolved.segmentNo || "",
              unitNo: resolved.unitNo,
              systemCode: resolved.systemCode,
              referencePipeName: resolved.referencePipeName,
              spanLengthM: resolved.spanLengthM,
              supportTypeCode: resolved.supportTypeCode,
              supportTypeName: resolved.supportTypeName,
              supportTypeValue: resolved.supportTypeValue,
              components: resolved.components || [],
              operatingCondition: resolved.operatingCondition || null
            });
          }
        })
        .catch(error => {
          if (!isCurrent()) return;
          this.segmentDetailLoading = false;
          this.$message.error(this.errorMessage(error, "管段详情加载失败"));
        });
      this.loadLatestMainLof();
      this.loadHistoryPage();
    },
    onAssessmentTypeChange() {
      this.applyResult(null);
    },
    evaluate() {
      if (!this.segmentId) {
        this.$message.warning("请选择管段");
        return;
      }
      const isCurrent = this.captureSegmentRequest("evaluation");
      const payload = JSON.parse(JSON.stringify(this.buildPayload()));
      this.evaluating = true;
      api
        .evaluate(payload)
        .then(res => {
          if (!isCurrent()) return;
          if (JSON.stringify(this.buildPayload()) !== JSON.stringify(payload)) return;
          if (!this.isSuccessCode(res && res.code)) {
            return this.showInputFailure((res && res.msg) || "评估失败", "定性评估未完成", isCurrent, payload);
          }
          this.showConditionResults(res.data);
          this.$message.success((res && res.msg) || "评估完成");
          this.loadHistoryPage();
        })
        .catch(error => {
          if (!isCurrent()) return;
          return this.showInputFailure(this.errorMessage(error, "评估失败"), "定性评估未完成", isCurrent, payload);
        }).finally(() => {
          if (isCurrent()) this.evaluating = false;
        });
    },
    save() {
      if (!this.segmentId) {
        this.$message.warning("请选择管段");
        return;
      }
      if (this.saving) return;
      const isCurrent = this.captureSegmentRequest("save");
      const payload = JSON.parse(JSON.stringify(this.buildPayload()));
      this.saving = true;
      this.$confirm("保存后将生成新的定性评估版本，是否继续？", "保存确认", {
        type: "warning"
      }).then(() => {
        if (!isCurrent()) return;
        return api.save(payload);
      }).then(res => {
        if (!isCurrent()) return;
        if (!this.isSuccessCode(res && res.code)) {
          return this.showInputFailure((res && res.msg) || "保存失败", "评估版本未保存", isCurrent, payload);
        }
        if (JSON.stringify(this.buildPayload()) === JSON.stringify(payload)) this.showConditionResults(res.data);
        this.$message.success((res && res.msg) || "保存成功");
        this.historyCurrent = 1;
        this.loadHistoryPage();
      }).catch(error => {
        if (!isCurrent()) return;
        if (error !== "cancel" && error !== "close") {
          return this.showInputFailure(this.errorMessage(error, "保存失败"), "评估版本未保存", isCurrent, payload);
        }
      }).finally(() => {
        if (isCurrent()) this.saving = false;
      });
    },
    loadLatestMainLof() {
      const isCurrent = this.captureSegmentRequest("mainLof");
      if (!this.segmentId) {
        this.mainLof = null;
        return;
      }
      api.pageTm02History({
        segmentId: this.segmentId,
        current: 1,
        size: 1
      }).then(res => {
        if (!isCurrent()) return;
        if (!this.isSuccessCode(res && res.code)) return;
        const records = this.unwrapList(res.data);
        this.mainLof = records.length ? records[0].maxLof : null;
      }).catch(() => {
        if (!isCurrent()) return;
        this.mainLof = null;
      });
    },
    loadHistoryPage() {
      if (!this.segmentId) return;
      const isCurrent = this.captureSegmentRequest("historyPage");
      api
        .pageHistory({
          segmentId: this.segmentId,
          current: this.historyCurrent,
          size: this.historySize
        })
        .then(res => {
          if (!isCurrent()) return;
          if (!this.isSuccessCode(res && res.code)) return;
          const data = res.data || {};
          this.history = this.unwrapList(data);
          this.historyTotal = Number(data.total || this.history.length || 0);
        })
        .catch(error => {
          if (!isCurrent()) return;
          this.$message.error(this.errorMessage(error, "版本历史加载失败"));
        });
    },
    onHistoryPageChange(page) {
      this.historyCurrent = page;
      this.loadHistoryPage();
    },
    loadHistory(row) {
      if (!row || !row.id) return;
      const isCurrent = this.captureSegmentRequest("historyDetail");
      api
        .getDetail(row.id)
        .then(res => {
          if (!isCurrent()) return;
          if (!this.isSuccessCode(res && res.code)) {
            this.$message.error((res && res.msg) || "详情加载失败");
            return;
          }
          this.showConditionResults(res.data, true);
          if (res.data && res.data.assessmentType) {
            this.assessmentType = res.data.assessmentType;
          }
        })
        .catch(error => {
          if (!isCurrent()) return;
          this.$message.error(this.errorMessage(error, "详情加载失败"));
        });
    },
    onManualScoreChange(item, event) {
      const next = Number(event.target.value);
      const prev = this.currentScore(item.id);
      event.target.value = prev;
      this.pendingRemark = {
        id: item.id,
        name: item.name,
        score: next,
        text: (this.result.remarks || {})[item.id] || "",
        prev: prev
      };
      this.remarkVisible = true;
    },
    cancelRemark() {
      this.remarkVisible = false;
      this.pendingRemark = { id: "", name: "", score: "", text: "", prev: 1 };
    },
    confirmRemark() {
      const text = (this.pendingRemark.text || "").trim();
      if (!text) {
        this.$message.warning("备注为必填项");
        return;
      }
      const id = this.pendingRemark.id;
      this.$set(this.result.manualScores, id, Number(this.pendingRemark.score));
      this.$set(this.result.remarks, id, text);
      this.remarkVisible = false;
      this.invalidateEvaluationResult();
    },
    clearManualScore(item) {
      if (!item) return;
      this.$delete(this.result.manualScores, item.id);
      this.$delete(this.result.remarks, item.id);
      this.invalidateEvaluationResult();
    },
    /**
     * 保留用户人工修正内容并清除旧的综合结果，等待用户主动执行后端评估。
     */
    invalidateEvaluationResult() {
      this.clearConditionResults();
      this.result.id = "";
      this.result.versionNo = null;
      this.result.riskLevel = null;
      this.result.quantitativeRequired = false;
      this.result.requiredMechanisms = [];
      this.result.conditionScores = {};
      this.result.calculationDetail = {};
    },
    scoreText(score) {
      const labels = { 1: "Low（低）", 2: "Medium（中）", 3: "High（高）" };
      return labels[Number(score)] || "-";
    },
    incentiveParameterRows(id) {
      const segment = this.conditionSegment;
      const yesNo = value => value == null ? "-" : (Number(value) === 1 ? "是" : "否");
      const basis = (this.result.calculationDetail || {})[id];
      if (basis && basis.scores) return [{ label: basis.label, value: basis.value }];
      const rows = {
        s1: [
          { label: "介质密度 ρ", value: segment.fluidDensity == null ? "-" : segment.fluidDensity + " kg/m³" },
          { label: "运行流速 v", value: segment.maxVelocity == null ? "-" : segment.maxVelocity + " m/s" },
          { label: "ρv²", value: segment.fluidDensity != null && segment.maxVelocity != null
            ? (Number(segment.fluidDensity) * Math.pow(Number(segment.maxVelocity), 2)).toFixed(4)
            : "-" }
        ],
        s2: [
          { label: "是否配套往复设备", value: yesNo(segment.hasReciprocatingEquipment) },
          { label: "是否配套离心设备", value: yesNo(segment.hasCentrifugalEquipment) }
        ],
        s3: [{ label: "是否配套往复/正排量设备", value: yesNo(segment.hasReciprocatingEquipment) }],
        s4: [
          { label: "是否配套离心设备", value: yesNo(segment.hasCentrifugalEquipment) },
          { label: "低流量运行占比", value: segment.lowFlowRatio == null ? "-" : segment.lowFlowRatio + "%" }
        ],
        s5: [
          { label: "是否含节流件", value: yesNo(segment.hasThrottlingElement) },
          { label: "是否阻塞或音速流", value: yesNo(segment.isChokedFlow) }
        ],
        s6: [{ label: "快动阀类型编码", value: segment.fastActingValveType }],
        s7: [{ label: "是否存在闪蒸或空化", value: yesNo(segment.hasFlashingCavitation) }],
        s8: [{ label: "是否存在段塞两相流", value: yesNo(segment.hasSlugFlow) }],
        s9: basis && basis.label ? [{ label: basis.label, value: basis.value }]
          : [{ label: "判定依据", value: this.autoScore("s9") == null ? "待评估" : "该版本未记录" }],
        s10: [{ label: "历史振动失效记录（等级）", value: segment.vibrationFailureHistory }]
      };
      return rows[id] || [];
    },
    openIncentiveDrawer(item) {
      const autoScore = this.autoScore(item.id);
      const manualScore = (this.result.manualScores || {})[item.id];
      const effectiveScore = this.currentScore(item.id);
      const basis = (this.result.calculationDetail || {})[item.id];
      const source = item.id === "s9" || (basis && basis.scores)
        ? (basis && basis.source) || (autoScore == null ? "待评估" : "该版本未记录")
        : "PIMS_DATA_RESOURCE_DIRECTORY 管段台账";
      this.drawerTrace = {
        title: item.name + " 判定详情",
        sections: [
          { title: "判定规则", text: INCENTIVE_RULES[item.id] || "按照管段台账参数自动判定。" },
          { title: "数据来源", rows: [{ label: "来源", value: source }] },
          { title: "读取的自动参数", rows: this.incentiveParameterRows(item.id) },
          {
            title: "本次判定过程",
            text: this.incentiveReason(item.id) + "；自动评分=" + this.displayScore(autoScore)
          },
          {
            title: "当前结果",
            rows: [
              { label: "自动评分", value: this.displayScore(autoScore) + " / " + this.scoreText(autoScore) },
              { label: "人工修正", value: manualScore == null ? "未修正" : manualScore + " / " + this.scoreText(manualScore) },
              { label: "最终采用", value: this.displayScore(effectiveScore) + " / " + this.scoreText(effectiveScore) },
              { label: "修正说明", value: (this.result.remarks || {})[item.id] || "-" }
            ]
          }
        ]
      };
      this.drawerVisible = true;
    },
    openConditionDrawer(item) {
      const score = (this.result.conditionScores || {})[item.id];
      const segment = this.conditionSegment;
      const fieldMap = {
        c1: [{ label: "制造标准", value: segment.manufacturingStandard }, { label: "C1 施工质量", value: segment.c1Level }],
        c2: [{ label: "C2 电厂维护计划（含腐蚀管理）有效性", value: segment.c2Level }],
        c3: [{ label: "周期性操作说明", value: segment.periodicOperation }, { label: "C3 是否有周期性操作", value: segment.c3Level }],
        c4: [
          { label: "年启停次数", value: segment.annualStartStops },
          { label: "年均非计划停运次数", value: segment.annualUnplannedStops },
          { label: "年快阀动作次数", value: segment.annualFastValveActions },
          { label: "C4 年均非计划停运次数", value: segment.c4Level }
        ]
      };
      this.drawerTrace = {
        title: item.id.toUpperCase() + " " + item.name,
        sections: [
          { title: "判定规则", text: CONDITION_RULES[item.id] },
          { title: "数据来源", rows: [{ label: "来源", value: item.source }] },
          { title: "读取参数", rows: fieldMap[item.id] || [] },
          { title: "当前结果", rows: [{ label: "基建及运维情况评分", value: this.displayScore(score) + " / " + this.scoreText(score) }] }
        ]
      };
      this.drawerVisible = true;
    },
    openLevelDrawer() {
      const detail = this.result.calculationDetail || {};
      const effective = detail.effectiveScores || {};
      this.drawerTrace = {
        title: "整体等级计算详情",
        sections: [
          {
            title: "定级规则",
            text: detail.rule || "High优先于Medium，C1～C4最高档计入综合等级；P1～P9评分为2或3时建议进入定量评估。"
          },
          {
            title: "评分统计",
            rows: [
              { label: "High数量", value: detail.highCount },
              { label: "Medium数量", value: detail.mediumCount },
              { label: "C1～C4最高档", value: detail.conditionMax },
              { label: "各激励最终评分", value: effective }
            ]
          },
          {
            title: "当前结果",
            rows: [
              { label: "定性评估等级", value: this.riskMeta(this.result.riskLevel).text },
              { label: "是否需要定量评估", value: this.quantitativeText },
              { label: "需定量评估的激励机制清单", value: this.requiredMechanisms }
            ]
          }
        ]
      };
      this.drawerVisible = true;
    }
  }
};
</script>

<style>
/* 弹框挂载到 body，单独限制内容区高度，长清单滚动时确定按钮保持可见。 */
.tm01-issues-dialog.el-dialog {
  max-width: calc(100vw - 32px);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  margin-bottom: 0;
}
.tm01-issues-dialog.el-dialog > .el-dialog__body {
  padding: 16px 22px;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.tm01-issues-dialog.el-dialog > .el-dialog__footer {
  border-top: 1px solid #e1e7ef;
  padding: 12px 22px;
  text-align: right;
}
</style>

