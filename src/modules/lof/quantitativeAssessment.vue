<template>
  <div class="cud-commom-form-style">
    <div class="cud__scroll--div">
      <div class="lof-page lof-quantitative-page" v-loading="pageLoading || segmentDetailLoading">
        <div class="card">
          <div class="card-header">
            <div class="card-title">定量评估设置</div>
          </div>
          <div class="card-body">
            <div class="form-row form-row-3">
              <div class="form-group">
                <label>跨距选择</label>
                <lof-segment-select v-model="segmentId" :selected="currentSegment"
                  @selected="rememberSegmentOption" @change="onSegmentChange"></lof-segment-select>
              </div>
              <div class="form-group">
                <label>KKS 编码</label>
                <input type="text" :value="params.kks" readonly>
              </div>
              <div class="form-group">
                <label>当前失效可能性分级</label>
                <input type="text" :value="mainLevel" readonly>
              </div>
            </div>
            <div class="mt-12" style="display: flex; gap: 8px; align-items: center">
              <el-button
                type="primary"
                size="small"
                :loading="evaluating"
                :disabled="!segmentId || !conditionReady || saving"
                @click="evaluateTm02"
              >执行定量评估</el-button>
              <el-button
                type="success"
                size="small"
                :loading="saving"
                :disabled="!segmentId || !conditionReady || evaluating"
                @click="saveTm02"
              >保存评估版本</el-button>
              <span class="text-sm text-muted">执行时计算全部工况，保存时按当前工况重新计算并生成一个版本。</span>
            </div>
            <condition-results v-if="segmentId" :entries="conditionEntries" :selected="selectedCondition"
              :title="conditionTitle" :loading="conditionsLoading" :message="conditionWarning"
              :is-result="!!conditionVersion" @select="selectCondition" @refresh="refreshConditions" />
            <template v-if="conditionVersion && equipmentRows.length">
              <div class="section-title">当前工况设备明细</div>
              <p class="text-muted">每项取有效 LOF 最大值。定性排除的机理仅展示原始结果，不计入综合 LOF。</p>
              <el-table :data="equipmentRows" size="mini" border max-height="300">
                <el-table-column prop="mechanism" label="计算机理" min-width="150" />
                <el-table-column prop="nodeName" label="设备编号" min-width="165" show-overflow-tooltip />
                <el-table-column prop="deviceType" label="设备类型" min-width="125" show-overflow-tooltip />
                <el-table-column label="单台 LOF" width="115">
                  <template slot-scope="{ row }">{{ row.result.LOF == null ? "—" : fmt(row.result.LOF, 4) }}</template>
                </el-table-column>
                <el-table-column label="汇总状态" min-width="120">
                  <template slot-scope="{ row }">
                    <el-tag v-if="row.controlling" type="success" size="mini">本项最大值</el-tag>
                    <span v-else>{{ row.excluded ? "定性已排除" : row.result.LOF == null ? "未评估" : "已计算" }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="110">
                  <template slot-scope="{ row }">
                    <el-button type="text" size="mini" @click="openEquipmentResult(row)">输入与结果</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </template>
            <template v-if="conditionVersion && branchForms.length">
              <div class="section-title">当前工况小支管明细（各项汇总取有效最大值）</div>
              <el-table :data="branchForms" size="mini" border max-height="260">
                <el-table-column prop="name" label="小支管名称" min-width="190" />
                <el-table-column label="支管内径 (mm)" width="140">
                  <template slot-scope="scope">{{ scope.row.dead.branchDiameter == null ? "—" : fmt(scope.row.dead.branchDiameter, 2) }}</template>
                </el-table-column>
                <el-table-column v-for="factor in ['tm03', 'f6']" :key="factor" min-width="170"
                  :label="factor === 'tm03' ? 'TM03 小支管 LOF' : 'F6 侧支管脉动 LOF'">
                  <template slot-scope="scope">{{ branchScoreText(scope.row.name, factor) }}</template>
                </el-table-column>
              </el-table>
            </template>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">定量评估参数</div>
          </div>
          <div class="card-body">
            <div class="tabs">
              <div
                class="tab"
                :class="{ active: paramTab === 'pipe' }"
                @click="paramTab = 'pipe'"
              >管段参数</div>
              <div
                class="tab"
                :class="{ active: paramTab === 'hfa' }"
                @click="paramTab = 'hfa'"
              >高频声激励</div>
              <div
                class="tab"
                :class="{ active: paramTab === 'sbc' }"
                @click="paramTab = 'sbc'"
              >SBC 小管</div>
              <div
                class="tab"
                :class="{ active: paramTab === 'thermo' }"
                @click="paramTab = 'thermo'"
              >热电偶套管</div>
              <div
                class="tab"
                :class="{ active: paramTab === 'other' }"
                @click="paramTab = 'other'"
              >其他激励参数</div>
            </div>

            <div v-show="paramTab === 'pipe'" class="tab-panel">
              <div class="form-row form-row-equal-4">
                <div class="form-group">
                  <label>外径 Dext (mm)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="params.od" maxlength="32">
                </div>
                <div class="form-group">
                  <label>壁厚 T (mm)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="params.thickness" maxlength="32">
                </div>
                <div class="form-group">
                  <label>有效支撑跨距 (m)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.1" v-model.number="params.span" maxlength="32">
                </div>
                <div class="form-group">
                  <label>管道支撑类型</label>
                  <input type="text" :value="params.support" readonly>
                </div>
              </div>
              <div class="form-row form-row-equal-4">
                <div class="form-group">
                  <label>典型固有频率 fn (Hz)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.1" v-model.number="params.fn" @input="scheduleRecalc" maxlength="32">
                </div>
                <div class="form-group">
                  <label>X 计算值</label>
                  <input type="text" :value="xValue" readonly>
                </div>
                <div class="form-group">
                  <label>阈值 X1 / X2 / X3</label>
                  <input type="text" :value="xThresholdsText" readonly>
                </div>
              </div>
            </div>

            <div v-show="paramTab === 'hfa'" class="tab-panel">
              <div class="form-row form-row-equal-4">
                <div class="form-group">
                  <label>运行压力 P (MPa)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.001" :value="hfa.P" readonly title="由跨距工况带入，请在三维台账维护" maxlength="32">
                </div>
                <div class="form-group">
                  <label>运行温度 TP (℃)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.1" :value="hfa.TP" readonly title="由跨距工况带入，请在三维台账维护" maxlength="32">
                </div>
                <div class="form-group">
                  <label>流体中的声速 c (m/s)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.1" v-model.number="hfa.c" maxlength="32">
                </div>
                <div class="form-group">
                  <label>气体分子量 Mw</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" :value="hfa.Mw" readonly title="由跨距工况带入，请在三维台账维护" maxlength="32">
                </div>
              </div>
              <div class="form-row form-row-equal-4">
                <div class="form-group">
                  <label>主管外径 Dext (mm)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="hfa.Dext" maxlength="32">
                </div>
                <div class="form-group">
                  <label>主管壁厚 T (mm)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="hfa.T" maxlength="32">
                </div>
                <div class="form-group">
                  <label>质量流量 Q (kg/s)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.01" :value="hfa.Q" readonly title="由跨距工况带入，请在三维台账维护" maxlength="32">
                </div>
                <div class="form-group">
                  <label>介质密度 ρ (kg/m³)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.01" :value="hfa.rho" readonly title="由跨距工况带入，请在三维台账维护" maxlength="32">
                </div>
              </div>
              <div class="form-row form-row-2 hfa-count-row">
                <div class="form-group">
                  <label>声源数量</label>
                  <select v-model.number="hfa.sourceCount" @change="syncHfaSourceCount">
                    <option v-for="count in hfaCountOptions" :key="'source-count-' + count" :value="count">{{ count }}</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>焊接不连续点数量</label>
                  <select v-model.number="hfa.discontinuityCount" @change="syncHfaDiscontinuityCount">
                    <option v-for="count in hfaCountOptions" :key="'point-count-' + count" :value="count">{{ count }}</option>
                  </select>
                </div>
              </div>
              <div class="divider"></div>
              <div class="section-title">声源配置</div>
              <div v-for="(source, index) in hfa.sources" :key="'source-' + index" class="parameter-block">
                <div class="parameter-block-title">声源 {{ index + 1 }}</div>
                <div class="form-row form-row-equal-4">
                  <div class="form-group">
                    <label>声源名称</label>
                    <input v-input-check="{ maxLength: 128 }" type="text" v-model="source.name" @input="scheduleRecalc" maxlength="128">
                  </div>
                  <div class="form-group">
                    <label>是否为安装降噪构件的阀门</label>
                    <select v-model="source.hasSilencer" @change="scheduleRecalc">
                      <option :value="null" disabled>请选择</option>
                      <option :value="true">是</option>
                      <option :value="false">否</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label>阀门声功率级降低量级 (dB)</label>
                    <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="source.reduction" @input="scheduleRecalc" maxlength="32">
                  </div>
                  <div class="form-group">
                    <label>是否存在音速流动条件</label>
                    <select v-model="source.sonic" @change="scheduleRecalc">
                      <option :value="null" disabled>请选择</option>
                      <option :value="true">是</option>
                      <option :value="false">否</option>
                    </select>
                  </div>
                </div>
                <div class="form-row form-row-equal-4">
                  <div class="form-group">
                    <label>声源上游压力 P1 (Pa)</label>
                    <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="source.upstreamPressure" @input="scheduleRecalc" maxlength="32">
                  </div>
                  <div class="form-group">
                    <label>声源下游压力 P2 (Pa)</label>
                    <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="source.downstreamPressure" @input="scheduleRecalc" maxlength="32">
                  </div>
                  <div class="form-group">
                    <label>上游温度 Te (K)</label>
                    <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.1" v-model.number="source.upstreamTemperature" @input="scheduleRecalc" maxlength="32">
                  </div>
                </div>
              </div>

              <div class="divider"></div>
              <div class="section-title">焊接不连续点配置</div>
              <div v-for="(point, index) in hfa.discontinuities" :key="'point-' + index" class="parameter-block">
                <div class="parameter-block-title">不连续点 {{ index + 1 }}</div>
                <div class="form-row form-row-equal-4">
                  <div class="form-group">
                    <label>焊接不连续名称</label>
                    <input v-input-check="{ maxLength: 128 }" type="text" v-model="point.name" @input="scheduleRecalc" maxlength="128">
                  </div>
                  <div class="form-group">
                    <label>支管外径 dext (mm)</label>
                    <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="point.branchOuterDiameter" @input="scheduleRecalc" maxlength="32">
                  </div>
                  <div class="form-group">
                    <label>支管壁厚 t (mm)</label>
                    <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="point.branchThickness" @input="scheduleRecalc" maxlength="32">
                  </div>
                </div>
                <div class="parameter-subtitle">各声源到当前不连续点的距离</div>
                <div class="form-row form-row-equal-4">
                  <div v-for="(source, sourceIndex) in hfa.sources" :key="'distance-' + index + '-' + sourceIndex" class="form-group">
                    <label>声源{{ sourceIndex + 1 }}至不连续点{{ index + 1 }}距离 Ldis (m){{ source.name ? "（" + source.name + "）" : "" }}</label>
                    <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" min="0" step="0.001" v-model.number="point.sourceDistances[sourceIndex]" @input="scheduleRecalc" maxlength="32">
                  </div>
                </div>
                <div class="form-row form-row-3">
                  <div class="form-group">
                    <label>连接是否为对焊管座</label>
                    <select v-model="point.weldedBoss" @change="scheduleRecalc">
                      <option :value="null" disabled>请选择</option>
                      <option :value="false">否</option>
                      <option :value="true">是</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label>管道材料是否为双相钢</label>
                    <select v-model="point.duplexSteel" @change="scheduleRecalc">
                      <option :value="null" disabled>请选择</option>
                      <option :value="false">否</option>
                      <option :value="true">是</option>
                    </select>
                  </div>
                </div>
              </div>
              <div class="result-box mt-12" v-if="hfaResult">
                <div class="result-item" @click="openMetric('Dint', hfaResult.Dint)">
                  <div class="label">内径 Dint (mm)</div>
                  <div class="value">{{ fmt(hfaResult.Dint, 2) }}</div>
                </div>
                <div class="result-item" @click="openMetric('A', hfaResult.A)">
                  <div class="label">流通面积 A (mm²)</div>
                  <div class="value">{{ fmt(hfaResult.A, 2) }}</div>
                </div>
                <div class="result-item" @click="openMetric('v', hfaResult.v)">
                  <div class="label">运行流速 v (m/s)</div>
                  <div class="value">{{ fmt(hfaResult.v, 3) }}</div>
                </div>
                <div class="result-item" @click="openMetric('sources', (hfaResult.sources || []).length)">
                  <div class="label">声源数量</div>
                  <div class="value">{{ (hfaResult.sources || []).length }}</div>
                </div>
                <div class="result-item" @click="openMetric('discontinuities', (hfaResult.discontinuities || []).length)">
                  <div class="label">不连续点数量</div>
                  <div class="value">{{ (hfaResult.discontinuities || []).length }}</div>
                </div>
                <div class="result-item" @click="openMetric('LOF', hfaResult.LOF)">
                  <div class="label">高频声激励LOF</div>
                  <div class="value" style="color: var(--danger)">{{ fmt(hfaResult.LOF, 2) }}</div>
                </div>
              </div>
            </div>

            <div v-show="paramTab === 'sbc'" class="tab-panel">
              <div v-if="branchForms.length" class="form-group">
                <label>当前小支管（共 {{ branchForms.length }} 根，执行时逐根评估）</label>
                <select :value="selectedBranch" @change="selectBranch($event.target.value)">
                  <option v-for="row in branchForms" :key="row.name" :value="row.name">{{ row.name }}</option>
                </select>
              </div>
              <p v-else class="text-muted">参数从所选小支管的基础资料带出。</p>
              <div class="form-row form-row-2">
                <div class="form-group">
                  <label>SBC类型</label>
                  <select v-model.number="sbc.type" @change="scheduleRecalc">
                    <option :value="null" disabled>请选择</option>
                    <option :value="1">Type 1：悬臂支管</option>
                    <option :value="2">Type 2：同主管连续支管</option>
                    <option :value="3">Type 3：带中间支撑连续支管</option>
                    <option :value="4">Type 4：跨不同主管连续支管</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>接头型式</label>
                  <select v-model="sbc.fitting" @change="scheduleRecalc">
                    <option value="" disabled>请选择</option>
                    <option v-for="item in sbcFittings" :key="item.value" :value="item.value">{{ item.label }}</option>
                  </select>
                </div>
              </div>
              <div class="form-row form-row-equal-4">
                <div class="form-group">
                  <label>支管外径 d (mm)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="sbc.od" @input="scheduleRecalc" maxlength="32">
                </div>
                <div class="form-group">
                  <label>支管Sch</label>
                  <select v-model="sbc.sbcSchedule" @change="scheduleRecalc"><option value="" disabled>请选择</option><option v-for="value in sbcSchedules" :key="value" :value="value">{{ value }}</option></select>
                </div>
                <div class="form-group">
                  <label>支管长度 L (mm)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="sbc.l" @input="scheduleRecalc" maxlength="32">
                </div>
                <div class="form-group">
                  <label>阀门数量</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" min="0" step="1" v-model.number="sbc.valveCount" @input="scheduleRecalc" maxlength="32">
                </div>
              </div>
              <div class="form-row form-row-equal-4">
                <div class="form-group">
                  <label>主管外径 Dext (mm)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="sbc.mainOd" @input="scheduleRecalc" maxlength="32">
                </div>
                <div class="form-group">
                  <label>主管Sch</label>
                  <select v-model="sbc.mainSchedule" @change="scheduleRecalc"><option value="" disabled>请选择</option><option v-for="value in sbcSchedules" :key="value" :value="value">{{ value }}</option></select>
                </div>
                <div class="form-group">
                  <label>主管LOF</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" min="0" max="1" step="0.01" v-model.number="sbc.mainLof" @input="scheduleRecalc" maxlength="32">
                </div>
                <div class="form-group">
                  <label>支管在主管上的位置</label>
                  <select v-model="sbc.location" @change="scheduleRecalc">
                    <option value="" disabled>请选择</option><option value="valve">阀门/变径/弯头/三通附近 ±10D</option><option value="mid_span">跨中</option><option value="partial_support">部分限位支撑 ±2D</option><option value="fixed_support">固定支撑 ±2D</option>
                  </select>
                </div>
              </div>
              <div class="form-row form-row-2">
                <div class="form-group"><label>ANSI 900 及以上阀门</label><select v-model="sbc.ansi900plus" @change="scheduleRecalc"><option :value="null" disabled>请选择</option><option :value="false">否</option><option :value="true">是</option></select></div>
              </div>
              <div v-if="sbc.type === 2 || sbc.type === 3" class="form-row form-row-equal-4">
                <div class="form-group"><label>第一侧/第一跨长度 (mm)</label><input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="sbc.firstSpanLength" @input="scheduleRecalc" maxlength="32"></div>
                <div class="form-group"><label>第二侧/后续跨长度 (mm)</label><input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="sbc.subSpanLength" @input="scheduleRecalc" maxlength="32"></div>
                <div v-if="sbc.type === 2" class="form-group"><label>第二侧阀门数</label><input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" min="0" step="1" v-model.number="sbc.sideBValveCount" @input="scheduleRecalc" maxlength="32"></div>
                <template v-if="sbc.type === 3">
                  <div class="form-group"><label>第一跨有未支撑质量</label><select v-model="sbc.hasMass" @change="scheduleRecalc"><option :value="null" disabled>请选择</option><option :value="true">是</option><option :value="false">否</option></select></div>
                  <div class="form-group"><label>后续跨有未支撑质量</label><select v-model="sbc.hasMassSub" @change="scheduleRecalc"><option :value="null" disabled>请选择</option><option :value="true">是</option><option :value="false">否</option></select></div>
                </template>
              </div>
              <div v-if="sbc.type === 4" class="form-row form-row-2">
                <div class="form-group"><label>端部 A 长度 (mm)</label><input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="sbc.endALength" @input="scheduleRecalc" maxlength="32"></div>
                <div class="form-group"><label>端部 B 长度 (mm)</label><input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="sbc.endBLength" @input="scheduleRecalc" maxlength="32"></div>
              </div>
              <div class="result-box mt-12">
                <div class="result-item" @click="openSbcMetric('lofGeom')"><div class="label">几何评分LOF_GEOM</div><div class="value">{{ fmt(sbcResult.lofGeom, 3) }}</div></div>
                <div class="result-item" @click="openSbcMetric('lofLoc')"><div class="label">位置评分LOF_LOC</div><div class="value">{{ fmt(sbcResult.lofLoc, 3) }}</div></div>
                <div v-if="sbc.type === 3" class="result-item" @click="openSbcMetric('modifierFirst')"><div class="label">第一跨 Modifier</div><div class="value">{{ fmt(sbcResult.modifierFirst, 3) }}</div></div>
                <div v-if="sbc.type === 3" class="result-item" @click="openSbcMetric('modifierSub')"><div class="label">后续跨 Modifier</div><div class="value">{{ fmt(sbcResult.modifierSub, 3) }}</div></div>
                <div class="result-item" @click="openSbcMetric('modifier')"><div class="label">SBC Modifier</div><div class="value">{{ fmt(sbcResult.modifier, 3) }}</div></div>
                <div class="result-item" @click="openSbcMetric('mainLof')"><div class="label">主管LOF</div><div class="value">{{ fmt(sbcResult.mainLof, 3) }}</div></div>
                <div class="result-item" @click="openSbcMetric('base')"><div class="label">基准值 Base</div><div class="value">{{ fmt(sbcResult.base, 3) }}</div></div>
                <div class="result-item" @click="openSbcMetric('LOF')">
                  <div class="label">SBC_LOF</div>
                  <div class="value">{{ fmt(sbcResult.lof, 3) }}</div>
                </div>
                <div class="result-item" @click="openSbcMetric('level')">
                  <div class="label">SBC风险等级</div>
                  <div class="value">
                    <span class="badge" :class="riskBadgeClass(sbcResult.level)">{{ sbcResult.level }}</span>
                  </div>
                </div>
              </div>
            </div>

            <div v-show="paramTab === 'thermo'" class="tab-panel">
              <p v-if="equipmentGroups.tm04.length > 1" class="text-muted">
                逐台计算套管（{{ equipmentGroups.tm04.join("、") }}）。尺寸在设备信息库维护，计算后可在设备明细查看每台结果。
              </p>
              <template v-else>
              <p class="text-muted">参数从所选热电偶套管的“LOF 基础参数”带出，请在详情维护后重新选择。</p>
              <div class="form-row form-row-2">
                <div class="form-group">
                  <label>运行压力 P (MPa)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.01" :value="thermo.P" readonly title="由跨距工况带入，请在三维台账维护" @input="scheduleRecalc" maxlength="32">
                </div>
                <div class="form-group">
                  <label>运行温度 TP (℃)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.1" :value="thermo.TP" readonly title="由跨距工况带入，请在三维台账维护" @input="scheduleRecalc" maxlength="32">
                </div>
              </div>
              <div class="form-row form-row-equal-4">
                <div class="form-group">
                  <label>外径 Dext (mm)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="thermo.Dext" @input="scheduleRecalc" maxlength="32">
                </div>
                <div class="form-group">
                  <label>壁厚 T (mm)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="thermo.T" @input="scheduleRecalc" maxlength="32">
                </div>
                <div class="form-group">
                  <label>壁厚等级Sch</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.1" v-model.number="thermo.Sch" @input="scheduleRecalc" maxlength="32">
                </div>
                <div class="form-group">
                  <label>开孔补强情况</label>
                  <select v-model="thermo.reinforcement" @change="scheduleRecalc">
                    <option value="" disabled>请选择</option>
                    <option value="不带补强">不带补强</option>
                    <option value="带90°间隔补强">带90°间隔补强</option>
                  </select>
                </div>
              </div>
              <div class="form-row form-row-3">
                <div class="form-group">
                  <label>介质密度 ρf (kg/m³)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.001" :value="thermo.rhoF" readonly title="由跨距工况带入，请在三维台账维护" @input="scheduleRecalc" maxlength="32">
                </div>
                <div class="form-group">
                  <label>运行流速 v (m/s)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.001" :value="thermo.v" readonly title="由跨距工况带入，请在三维台账维护" @input="scheduleRecalc" maxlength="32">
                </div>
                <div class="form-group">
                  <label>动力粘度系数 μ (Pa·s)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.000001" v-model.number="thermo.mu" :readonly="!!(activeCondition && activeCondition.dynamicViscosityPaS != null)" @input="changeTubeViscosity" maxlength="32">
                </div>
              </div>
              <div class="divider"></div>
              <div class="form-row form-row-2">
                <div class="form-group">
                  <label>热套管类型</label>
                  <select v-model="thermo.twType" @change="scheduleRecalc">
                    <option value="" disabled>请选择</option>
                    <option value="straight">直型</option>
                    <option value="tapered">锥型</option>
                    <option value="stepped">台阶型</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>支撑点到套管尖端长度 Ltw (m)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.001" v-model.number="thermo.Ltw" @input="scheduleRecalc" maxlength="32">
                </div>
              </div>
              <div class="form-row form-row-3">
                <div class="form-group">
                  <label>内孔直径 dtw (mm)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="thermo.dtw" @input="scheduleRecalc" maxlength="32">
                </div>
                <div class="form-group">
                  <label>套管弹性模量 Etw (Pa)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number"
                    v-model.number="thermo.Etw" @input="scheduleRecalc" maxlength="32">
                </div>
                <div class="form-group">
                  <label>套管材料密度 ρtw (kg/m³)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="thermo.rhoTw" @input="scheduleRecalc" maxlength="32">
                </div>
              </div>
              <div v-if="thermo.twType === 'straight'" class="form-row form-row-2">
                <div class="form-group">
                  <label>直型外径 Dtw (mm)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="thermo.Dtw" @input="scheduleRecalc" maxlength="32">
                </div>
              </div>
              <div v-if="thermo.twType === 'tapered'" class="form-row form-row-3">
                <div class="form-group">
                  <label>锥形底座外径 D1 (mm)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="thermo.D1" @input="scheduleRecalc" maxlength="32">
                </div>
                <div class="form-group">
                  <label>锥形尖端外径 D2 (mm)</label>
                  <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="thermo.D2" @input="scheduleRecalc" maxlength="32">
                </div>
              </div>
              <div v-if="thermo.twType === 'stepped'">
                <div class="form-row form-row-3">
                  <div class="form-group">
                    <label>锥形底座外径 D1 (mm)</label>
                    <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="thermo.D1" @input="scheduleRecalc" maxlength="32">
                  </div>
                  <div class="form-group">
                    <label>锥形尖端外径 D2 (mm)</label>
                    <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="thermo.D2" @input="scheduleRecalc" maxlength="32">
                  </div>
                </div>
                <div class="form-row form-row-2">
                  <div class="form-group">
                    <label>台阶型最大直径段长度 L1 (m)</label>
                    <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.001" v-model.number="thermo.L1" @input="scheduleRecalc" maxlength="32">
                  </div>
                  <div class="form-group">
                    <label>台阶型较小直径段长度 L2 (m)</label>
                    <input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" step="0.001" v-model.number="thermo.L2" @input="scheduleRecalc" maxlength="32">
                  </div>
                </div>
              </div>
              </template>
              <div class="result-box mt-12" v-if="thermoResult">
                <div class="result-item" @click="openThermoMetric('FM')">
                  <div class="label">母管壁厚修正系数 FM</div>
                  <div class="value">{{ fmt(thermoResult.FM, 2) }}</div>
                </div>
                <div class="result-item" @click="openThermoMetric('Dint')">
                  <div class="label">内径 Dint (mm)</div>
                  <div class="value">{{ fmt(thermoResult.Dint, 2) }}</div>
                </div>
                <div class="result-item" @click="openThermoMetric('Re')">
                  <div class="label">雷诺数 Re</div>
                  <div class="value">{{ fmtExp(thermoResult.Re) }}</div>
                </div>
                <div class="result-item" @click="openThermoMetric('fn')">
                  <div class="label">套管固有频率 fn (Hz)</div>
                  <div class="value">{{ fmt(thermoResult.fn, 2) }}</div>
                </div>
                <div class="result-item" @click="openThermoMetric('FeFn')">
                  <div class="label">Fe / fn</div>
                  <div class="value">{{ fmt(thermoResult.FeFn, 4) }}</div>
                </div>
                <div class="result-item" @click="openThermoMetric('LOF')">
                  <div class="label">热电偶套管LOF</div>
                  <div class="value" style="color: var(--danger)">{{ fmt(thermoResult.LOF, 2) }}</div>
                </div>
                <div class="result-item" @click="openThermoMetric('level')">
                  <div class="label">热电偶套管风险等级</div>
                  <div class="value">
                    <span class="badge" :class="riskBadgeClass(thermoLevel)">{{ thermoLevel }}</span>
                  </div>
                </div>
              </div>
            </div>
            <div v-show="paramTab === 'other'" class="tab-panel">
              <div class="section-title">往复脉动</div>
              <p v-if="equipmentGroups.f4.length" class="text-muted">
                设备库逐台取值（{{ equipmentGroups.f4.join("、") }}），每台的参数与结果见设备明细。
              </p>
              <div v-else class="form-row form-row-equal-4">
                <div class="form-group"><label>容积式机器功率 (kW)</label><input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="other.reciprocating.power" @input="scheduleRecalc" maxlength="32"></div>
                <div class="form-group"><label>容积式机器排放压力 (bar)</label><input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="other.reciprocating.pressure" @input="scheduleRecalc" maxlength="32"></div>
                <div class="form-group"><label>设备具体信息是否已知</label><select v-model="other.reciprocating.equipmentKnown" @change="scheduleRecalc"><option :value="null" disabled>请选择</option><option :value="1">是</option><option :value="0">否</option></select></div>
                <div class="form-group"><label>脉动报告是否满足API618/674要求</label><select v-model="other.reciprocating.passApi618" @change="scheduleRecalc"><option :value="null" disabled>请选择</option><option :value="true">是</option><option :value="false">否</option></select></div>
              </div>
              <div class="section-title">旋转失速</div>
              <p v-if="equipmentGroups.f5.length" class="text-muted">
                设备库逐台取值（{{ equipmentGroups.f5.join("、") }}），每台的参数与结果见设备明细。
              </p>
              <div v-else class="form-row form-row-3">
                <div class="form-group"><label>压缩机具体信息是否已知</label><select v-model="other.rotatingStall.known" @change="scheduleRecalc"><option :value="null" disabled>请选择</option><option :value="true">是</option><option :value="false">否</option></select></div>
                <div class="form-group"><label>压缩机是否显示旋转失速特性</label><select v-model="other.rotatingStall.hasStall" @change="scheduleRecalc"><option :value="null" disabled>请选择</option><option :value="true">是</option><option :value="false">否</option></select></div>
                <div class="form-group"><label>是否在低流量（失速）条件运行</label><select v-model="other.rotatingStall.lowFlow" @change="scheduleRecalc"><option :value="null" disabled>请选择</option><option :value="true">是</option><option :value="false">否</option></select></div>
              </div>
              <div class="section-title">侧支管脉动</div>
              <p v-if="branchForms.length" class="text-muted">按小支管库的封闭状态和几何尺寸逐根计算。执行后可在工况下查看各支管结果。</p>
              <div v-else class="form-row form-row-equal-4">
                <div class="form-group">
                  <label>{{ branchDiameterLabel }} (mm)</label>
                  <input type="number" :value="conditionVersion ? other.deadBranch.branchDiameter : branchGeometry.inner" readonly>
                  <small v-if="!conditionVersion && branchGeometry.warning" style="color: var(--warning)">{{ branchGeometry.warning }}</small>
                  <small v-else-if="legacyDiameter">旧版记录未区分内外径，按当时输入展示</small>
                </div>
                <div class="form-group"><label>支管长度 (m)</label><input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="other.deadBranch.branchLength" @input="scheduleRecalc" maxlength="32"></div>
                <div class="form-group"><label>雷诺数 Re（自动）</label><input type="number" :value="other.deadBranch.reynolds" readonly></div>
                <div class="form-group"><label>特征长度 dcrit (mm)（自动）</label><input type="number" :value="other.deadBranch.criticalDiameter" readonly></div>
                <div class="form-group"><label>频率比 Fe/Fs（自动）</label><input type="number" step="0.001" :value="other.deadBranch.frequencyRatio" readonly></div>
              </div>
              <div class="section-title">阀门水锤</div>
              <div class="form-row form-row-equal-4">
                <div class="form-group"><label>水锤工况类型</label><select v-model="other.waterHammer.type" @change="scheduleRecalc"><option value="">请选择</option><option value="干气阀门快速打开">干气阀门快速打开</option><option value="液体或多相阀打开">液体或多相阀打开</option><option value="液体或多相阀关闭">液体或多相阀关闭</option></select></div>
                <div class="form-group">
                  <label>水锤目标阀门</label>
                  <select v-model="other.waterHammer.valveNodeName" @change="scheduleRecalc">
                    <option value="">{{ hammerValves.length ? "请选择沿程阀门" : "跨距内无阀门" }}</option>
                    <option v-if="other.waterHammer.valveNodeName && !hammerValves.includes(other.waterHammer.valveNodeName)"
                            :value="other.waterHammer.valveNodeName" disabled>{{ other.waterHammer.valveNodeName }}（历史）</option>
                    <option v-for="node in hammerValves" :key="node" :value="node">{{ node }}</option>
                  </select>
                </div>
                <div class="form-group"><label>最大冲击力 Fmax（自动）</label><input type="number" :value="other.waterHammer.maxImpactForce" readonly></div>
                <div class="form-group"><label>公称壁厚 (mm)</label><input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="other.waterHammer.nominalThickness" @input="scheduleRecalc" maxlength="32"></div>
                <div class="form-group"><label>荷载限值 Flim（自动）</label><input type="number" :value="other.waterHammer.loadLimit" readonly></div>
              </div>
              <div class="text-sm text-muted" v-if="other.waterHammer.type">
                <div v-if="other.waterHammer.type.includes('液体') && !other.waterHammer.valveNodeName">
                  {{ hammerValves.length ? "请选择沿程阀门，以读取该阀门的水锤参数。" : "请核对三维台账中的沿程阀门。" }}
                </div>
                <div v-if="other.waterHammer.type.includes('关闭')">
                  <span v-if="valveStaticPressure != null">
                    上游静压（阀前静压）P1 {{ valveStaticPressure }} Pa
                    <span v-if="!viewingHistory">（本跨距当前工况运行压力 × 1,000,000）</span>
                  </span>
                  <span v-else-if="viewingHistory">该历史版本未记录阀前静压。</span>
                  <span v-else>请在三维台账 › 跨距工况中补充本工况的运行压力（MPa）。</span>
                </div>
                <div v-if="other.waterHammer.type.includes('液体') && other.waterHammer.type.includes('打开') && other.waterHammer.valveNodeName">
                  <span v-if="openingValveDrop != null && openingValveDrop >= 0">
                    静压压降 ΔP {{ openingValveDrop }} Pa（{{ viewingHistory ? "本次计算快照" : "阀门信息库" }}）
                  </span>
                  <span v-else-if="viewingHistory">该历史版本未记录有效的静压压降。</span>
                  <span v-else>请在阀门信息库核对 {{ other.waterHammer.valveNodeName }} 的静压压降（Pa）。</span>
                </div>
                <template v-if="conditionVersion">
                  <span v-if="other.waterHammer.type.includes('干气')">比热比 γ {{ fmt(other.waterHammer.heatCapacityRatio, 4) }}　通用气体常数 R {{ fmt(other.waterHammer.gasConstant, 0) }} J/(kmol·K)</span>
                  <span v-else-if="other.waterHammer.type.includes('关闭')">阀型 {{ other.waterHammer.valveType || "—" }}　上游长度 {{ fmt(other.waterHammer.upstreamLength, 3) }} m　关闭时间 {{ fmt(other.waterHammer.closureTime, 3) }} s　母管弹性模量 {{ fmtExp(other.waterHammer.youngModulus) }} Pa　体积模量 {{ fmtExp(other.waterHammer.bulkModulus) }} Pa</span>
                </template>
              </div>
              <div class="section-title">空化闪蒸</div>
              <div class="form-row form-row-2">
                <div class="form-group"><label>压降是否由阀门引起</label><select v-model="other.cavitation.pressureDropByValve" @change="scheduleRecalc"><option :value="null">请选择</option><option :value="1">是</option><option :value="0">否</option></select></div>
                <div class="form-group" v-if="other.cavitation.pressureDropByValve !== 0"><label>阀门类型</label><select v-model="other.cavitation.valveType" @change="scheduleRecalc"><option value="">请选择</option><option value="球阀">球阀</option><option value="蝶阀">蝶阀</option><option value="截止阀">截止阀</option><option value="闸阀">闸阀</option></select></div>
              </div>
              <div class="form-row form-row-equal-4">
                <div class="form-group"><label>节流件上游压力 P1 (Pa)</label><input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="other.cavitation.upstreamPressure" @input="scheduleRecalc" maxlength="32"></div>
                <div class="form-group"><label>节流件下游压力 P2 (Pa)</label><input v-input-check="{ maxLength: 32, kind: 'number' }" type="number" v-model.number="other.cavitation.downstreamPressure" @input="scheduleRecalc" maxlength="32"></div>
                <div class="form-group"><label>上游温度下液体蒸汽压 Pv (Pa)（按温度自动）</label><input type="number" :value="other.cavitation.vaporPressure" readonly></div>
                <div class="form-group"><label>液体压力恢复系数 FL（按阀门类型自动）</label><input type="number" step="0.001" :value="other.cavitation.pressureRecoveryFactor" readonly></div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">激励分项 LOF</div>
          </div>
          <div class="card-body">
            <div class="grid grid-4">
              <div
                class="score-card"
                v-for="(item, index) in factors"
                :key="item.id"
                :style="factorCardStyle(item)"
                @click="openFactor(item)"
              >
                <div class="score-header">
                  <span class="score-name">{{ item.name }}LOF</span>
                  <span v-if="item.isMax" class="badge badge-high">最大贡献</span>
                </div>
                <div class="result-item">
                  <div class="label">LOF</div>
                  <div
                    class="value"
                    :style="{ color: item.isMax ? 'var(--danger)' : 'var(--text)', fontSize: '20px' }"
                  >{{ fmt(item.LOF, 2) }}</div>
                </div>
                <div class="score-reason">{{ item.note }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">管段综合LOF与管控建议</div>
          </div>
          <div class="card-body">
            <div class="result-box">
              <div class="result-item" @click="openOverallTrace">
                <div class="label">管段综合LOF（Main_LOF）</div>
                <div class="value">{{ hasEvaluationResult ? fmt(mainLof, 2) : "-" }}</div>
              </div>
              <div class="result-item" @click="openOverallTrace">
                <div class="label">失效可能性分级</div>
                <div class="value">
                  <span class="badge" :class="riskBadgeClass(mainLevel)">{{ mainLevel }}</span>
                </div>
              </div>
              <div class="result-item" style="min-width: 360px">
                <div class="label">主管LOF管控阈值与行动项</div>
                <div class="value" style="font-size: 14px; font-weight: 500">{{ advice }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">正式评估与版本保存</div>
          </div>
          <div class="card-body">
            <div class="form-row form-row-2">
              <div class="form-group">
                <label>关联定性评估版本</label>
                <input type="text" :value="tm01AssessmentId || '未保存定性评估版本'" readonly>
              </div>
              <div class="form-group">
                <label>评估备注</label>
                <input v-input-check="{ maxLength: 1000, maxBytes: 1000, kind: 'multiline' }" type="text" v-model="remarks" placeholder="可填写本次定量评估说明" maxlength="1000">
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
                    <th>管段综合LOF（Main_LOF）</th>
                    <th>失效可能性分级</th>
                    <th>创建时间</th>
                    <th>备注</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!history.length">
                    <td colspan="5" class="text-muted" style="text-align:center">暂无保存记录</td>
                  </tr>
                  <tr
                    v-for="row in history"
                    :key="row.id"
                    style="cursor: pointer"
                    @click="loadHistoryDetail(row)"
                  >
                    <td>V{{ row.versionNo }}</td>
                    <td>{{ fmt(row.maxLof, 4) }}</td>
                    <td>{{ riskText(row.riskLevel) }}</td>
                    <td>{{ row.createDate || '-' }}</td>
                    <td>{{ row.remarks || '-' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="mt-12" style="text-align: right" v-if="historyTotal > historySize">
              <el-pagination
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

      <lof-trace-drawer
        :visible.sync="drawerVisible"
        :trace="drawerTrace"
      ></lof-trace-drawer>
    </div>
  </div>
</template>

<script>
import { detailSbc, detailThermowell } from "./detailParameters";
import LofTraceDrawer from "./components/LofTraceDrawer";
import LofSegmentSelect from "./components/LofSegmentSelect";

import directoryMixin from "./directoryMixin";
import api from "./api";
import conditionResultsMixin from "./conditionResultsMixin";
import {
  num,
  pickNum,
  fmt,
  fmtExp,
  riskLevel,
  riskBadgeClass,
  controlAdvice,
  calculateSupportType
} from "./utils";
import "./lof.css";

// 兼容历史结果保存的工况类型，切换工况时只更新水锤分项的显示名称。
const HAMMER_NAMES = {
  "干气阀门快速打开": "水锤(干气快开)",
  "液体或多相阀关闭": "水锤(关阀)",
  "液体或多相阀打开": "水锤(开阀)"
};

const FACTOR_DEFINITIONS = [
  { id: "f1", name: "流动诱导湍流", note: "按管段工况参数计算" },
  { id: "f2", name: "高频声激励", note: "按声源和不连续点参数计算" },
  { id: "f3", name: "机械激励", note: "按连接设备类型查表" },
  { id: "f4", name: "往复脉动", note: "按设备信息、功率、压力和分析结论计算" },
  { id: "f5", name: "旋转失速", note: "按失速特性和低流量工况计算" },
  { id: "f6", name: "侧支管脉动", note: "先比较支管内径与特征长度，再判断 Fe/Fs" },
  { id: "f7", name: "阀门水锤", note: "按工况判断，通常取 Fmax / Flim" },
  { id: "f8", name: "空化闪蒸", note: "由压降和蒸汽压判断是否发生及机理" },
  { id: "f9", name: "段塞流", note: "由管段基础数据或关联定性评估确定，存在段塞流时 LOF=1" }
];

const FACTOR_TRACE = {
  f1: { meaning: "流动介质湍流脉动对管道产生的振动失效可能性。", formula: "LOF = ρ × v² × FVF / Fv" },
  f2: { meaning: "节流、压降和音速流形成的高频声激励能量对不连续点的影响。", formula: "按各声源PWL、沿程衰减、不连续点修正和材料修正计算LOF。" },
  f3: { meaning: "配套旋转或往复设备传递到管道的机械振动风险。", formula: "根据设备类型对应的机械激励LOF表取值。" },
  f4: { meaning: "往复泵或压缩机产生的压力脉动风险。", formula: "设备信息未知取1；已知且功率小于112kW、压力小于35bar，或分析通过时取0.4；其余取1。" },
  f9: { meaning: "段塞流造成的瞬态冲击风险。", formula: "优先使用关联定性评估s8：中或高取1，低则排除；无该评分时按基础数据段塞流标识判断。" },
  f5: { meaning: "离心设备在低流量或失速工况下产生的激励风险。", formula: "特性未知取1.0；已知且无失速取0.2；已知有失速时，低流量取1.0，否则取0.4。" },
  f6: { meaning: "封闭死支管内声学驻波与主管激励耦合产生的风险。", formula: "支管内径小于特征长度取0.2；否则Fe/Fs≥1取1.0，低于1取0.29。" },
  f7: { meaning: "快动阀动作造成瞬态压力冲击的风险。", formula: "通常 LOF = Fmax / Flim。液体或多相阀打开时，Fmax = 质量流量 × √(静压压降 / 介质密度) / 1.58，静压压降直接取所选阀门的维护值（Pa）。关阀另按关阀工况判定。Ψ 已用于 Flim。" },
  f8: { meaning: "阀后压力低于饱和蒸汽压时产生空化或闪蒸的风险。", formula: "压降/判定阈值＜1取0；否则下游压力≥饱和蒸汽压为空化取0.7，低于饱和蒸汽压为闪蒸取1.0。" }
};

const HFA_METRICS = {
  Dint: { name: "内径 Dint", meaning: "主管的有效流通内径。", formula: "Dint = Dext - 2 × T" },
  A: { name: "流通面积 A", meaning: "介质流经主管内孔的截面积。", formula: "A = π × Dint² / 4" },
  v: { name: "运行流速 v", meaning: "由质量流量、密度和流通面积换算得到的介质速度。", formula: "v = Q / (ρ × A)" },
  sources: { name: "声源数量", meaning: "参与本次高频声激励计算的独立声源数量。", formula: "读取高频声激励配置中的有效声源列表并计数。" },
  discontinuities: { name: "不连续点数量", meaning: "接受声学能量并参与风险判定的管道不连续点数量。", formula: "读取高频声激励配置中的有效不连续点列表并计数。" },
  LOF: { name: "高频声激励LOF", meaning: "多声源在管道不连续点形成的高频声激励失效可能性。", formula: "由PWL、距离衰减、几何与材料修正后的最大不连续点结果确定。" }
};

/** 高频声激励配置数量上限，避免一次生成过多表单和距离组合。 */
const HFA_COUNT_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const SBC_METRICS = {
  lofGeom: { name: "几何评分LOF_GEOM", meaning: "按结构类型及接头、壁厚、跨距等求得的几何风险。", formula: "Type 1 五项评分均值；Type 2 两侧取较大值；Type 3/4 按跨距曲线和端部评分取较大值。" },
  lofLoc: { name: "位置评分LOF_LOC", meaning: "主管位置与壁厚对应的位置风险。", formula: "主管LOF 达到 1 时取 1，否则取位置评分和主管 Sch 评分的平均值。" },
  base: { name: "基准值 Base", meaning: "小支管评估的主管风险基准值。", formula: "基准值 = 主管LOF × 1.42" },
  modifier: { name: "SBC Modifier", meaning: "用于修正主管LOF 的小管系数。", formula: "min(LOF_GEOM, LOF_LOC)" },
  modifierFirst: { name: "第一跨 SBC Modifier", meaning: "Type 3 第一跨的独立修正因子。", formula: "min(LOF_GEOM(first span), LOF_LOC)" },
  modifierSub: { name: "后续跨 SBC Modifier", meaning: "Type 3 后续跨的独立修正因子。", formula: "min(LOF_GEOM(subsequent spans), LOF_LOC)" },
  mainLof: { name: "主管LOF", meaning: "本次 SBC 评估输入的主管失效可能性。", formula: "由主管评估结果填写；不得使用包含 SBC 的综合结果循环代入。" },
  LOF: { name: "SBC_LOF", meaning: "小管连接的失效可能性。", formula: "SBC_LOF = min(SBC Modifier, 基准值)" },
  level: { name: "SBC风险等级", meaning: "根据SBC_LOF映射得到的风险等级。", formula: "LOF≥0.8为High；0.5≤LOF＜0.8为Medium；LOF＜0.5为Low。" }
};

const SBC_FITTINGS = [
  ["short_contoured_body", "短轮廓体三通"], ["contoured_body", "标准轮廓体三通"],
  ["forged_reducing_tee", "锻制异径三通"], ["welded_tee", "对焊三通"],
  ["weldolet", "对焊支管台"], ["threadolet_fbw", "螺纹支管台（全背焊）"],
  ["screwed_fbw", "螺纹接头（全背焊）"], ["threadolet", "螺纹支管台"],
  ["screwed", "螺纹接头"], ["sockolet", "承插支管台"],
  ["threadolet_pbw", "螺纹支管台（部分背焊）"], ["screwed_pbw", "螺纹接头（部分背焊）"],
  ["set_on", "安置式支管台"], ["set_in", "嵌入式支管台"], ["set_thru", "贯穿式支管台"]
].map(([value, label]) => ({ value, label }));

function defaultSbc() {
  return {
    type: null, od: null, l: null, fitting: "", sbcSchedule: "", valveCount: null,
    mainOd: null, mainSchedule: "", mainLof: null, location: "", ansi900plus: null,
    firstSpanLength: null, subSpanLength: null, sideBValveCount: null,
    hasMass: null, hasMassSub: null, endALength: null, endBLength: null
  };
}

const THERMO_METRICS = {
  FM: { name: "母管壁厚修正系数 FM", meaning: "按壁厚等级与开孔补强情况查表，单独列示。", formula: "Sch < 40、40～不足80、80～不足160、≥160 时，不带补强依次取 0.42、0.85、0.93、0.96，带90°间隔补强依次取 0.85、0.93、0.96、0.98。" },
  Dint: { name: "内径 Dint", meaning: "热电偶套管安装位置处的主管流通内径。", formula: "Dint = Dext - 2 × T" },
  Re: { name: "雷诺数 Re", meaning: "表征套管位置流体流动状态的无量纲参数。", formula: "Re = ρf × v × (Dint / 1000) / μ，Dint输入单位为mm，μ为Pa·s。" },
  fn: { name: "套管固有频率 fn", meaning: "热电偶套管悬臂结构的固有频率。", formula: "根据套管类型、几何尺寸、弹性模量和材料密度计算。" },
  FeFn: { name: "频率比 Fe/fn", meaning: "涡流激励频率与套管固有频率之比。", formula: "Fe/fn" },
  LOF: { name: "热电偶套管LOF", meaning: "套管发生涡激共振的失效可能性。", formula: "Fe/fn>0.8时LOF=1.0，否则LOF=0.29。" },
  level: { name: "热电偶套管风险等级", meaning: "根据涡激LOF映射得到的风险等级。", formula: "LOF≥0.8为High；0.5≤LOF＜0.8为Medium；LOF＜0.5为Low。" }
};

function defaultHfa() {
  return {
    P: null,
    TP: null,
    c: null,
    Mw: null,
    Dext: null,
    T: null,
    Q: null,
    rho: null,
    sourceCount: 1,
    discontinuityCount: 1,
    sources: [defaultHfaSource()],
    discontinuities: [defaultHfaDiscontinuity(1)]
  };
}

function defaultHfaSource() {
  return {
    name: "",
    hasSilencer: null,
    reduction: null,
    sonic: null,
    upstreamPressure: null,
    downstreamPressure: null,
    upstreamTemperature: null
  };
}

function defaultHfaDiscontinuity(sourceCount) {
  return {
    name: "",
    branchOuterDiameter: null,
    branchThickness: null,
    distance: null,
    sourceDistances: Array(Number(sourceCount) || 1).fill(null),
    weldedBoss: null,
    duplexSteel: null
  };
}

function defaultOtherMechanisms() {
  return {
    reciprocating: {
      power: null,
      pressure: null,
      hasReport: null,
      equipmentKnown: null,
      passApi618: null
    },
    rotatingStall: {
      known: null,
      hasStall: null,
      lowFlow: null
    },
    deadBranch: {
      branchDiameter: null,
      branchLength: null,
      reynolds: null,
      criticalDiameter: null,
      frequencyRatio: null
    },
    waterHammer: {
      type: "",
      valveNodeName: "",
      pressureDrop: null,
      upstreamPressure: null,
      maxImpactForce: null,
      nominalThickness: null,
      loadLimit: null
    },
    cavitation: {
      pressureDropByValve: null,
      upstreamPressure: null,
      downstreamPressure: null,
      pressureDrop: null,
      vaporPressure: null,
      valveType: "",
      pressureRecoveryFactor: null,
      delta: null,
      mechanism: ""
    }
  };
}

function defaultThermo() {
  return {
    P: null,
    TP: null,
    Dext: null,
    T: null,
    Sch: null,
    reinforcement: "",
    rhoF: null,
    v: null,
    mu: null,
    twType: "",
    Ltw: null,
    dtw: null,
    Etw: null,
    rhoTw: null,
    Dtw: null,
    D1: null,
    D2: null,
    L1: null,
    L2: null
  };
}

function defaultParams() {
  return {
    kks: "",
    od: null,
    thickness: null,
    span: null,
    support: "",
    supportOverride: "",
    fn: null,
    rho: null,
    v: null,
    pressure: null,
    temperature: null,
    massFlow: null,
    viscosity: null,
    fluid: "",
    equipmentType: ""
  };
}

// 同一跨距内支管没有主路顺序，以节点名称隔离各自的编辑值和历史结果。
function spanBranches(detail) {
  if (!detail) return [];
  const candidates = Array.isArray(detail.components) && detail.components.length ? detail.components : [detail];
  return candidates.filter(item => [22, 23].includes(Number(item.componentType)));
}

function sbcPayload(form) {
  return {
    type: form.type,
    outerDiameter: form.od,
    thickness: form.thickness,
    cantileverLength: form.l,
    supportSpacing: form.supportSpacing,
    fitting: form.fitting,
    sbcSchedule: form.sbcSchedule,
    mainSchedule: form.mainSchedule,
    valveCount: form.valveCount,
    mainOuterDiameter: form.mainOd,
    mainLof: form.mainLof,
    location: form.location,
    ansi900plus: form.ansi900plus,
    firstSpanLength: form.firstSpanLength,
    subSpanLength: form.subSpanLength,
    sideBValveCount: form.sideBValveCount,
    hasMass: form.hasMass,
    hasMassSub: form.hasMassSub,
    endALength: form.endALength,
    endBLength: form.endBLength
  };
}

function sbcForm(sbc) {
  return Object.assign(defaultSbc(), sbc, {
    type: sbc.type,
    od: sbc.outerDiameter,
    l: sbc.cantileverLength,
    fitting: sbc.fitting || "",
    sbcSchedule: sbc.sbcSchedule || "",
    valveCount: sbc.valveCount,
    mainOd: sbc.mainOuterDiameter,
    mainSchedule: sbc.mainSchedule || "",
    mainLof: sbc.mainLof,
    location: sbc.location || "",
    ansi900plus: sbc.ansi900plus,
    firstSpanLength: sbc.firstSpanLength,
    subSpanLength: sbc.subSpanLength,
    sideBValveCount: sbc.sideBValveCount,
    hasMass: sbc.hasMass,
    hasMassSub: sbc.hasMassSub,
    endALength: sbc.endALength,
    endBLength: sbc.endBLength
  });
}

export default {
  mixins: [conditionResultsMixin, directoryMixin],
  components: { LofTraceDrawer, LofSegmentSelect },
  data() {
    return {
      assessmentPage: "quantitativeAssessment",
      paramTab: "pipe",
      params: defaultParams(),
      hfa: defaultHfa(),
      other: defaultOtherMechanisms(),
      thermo: defaultThermo(),
      thermoMaterial: "",
      sbc: defaultSbc(),
      hfaCountOptions: HFA_COUNT_OPTIONS,
      sbcFittings: SBC_FITTINGS,
      sbcSchedules: ["10S", "20", "30", "40", "60", "80", "120", "160", ">160", "STD", "XS", "XXS"],
      factors: [],
      hfaResult: null,
      thermoResult: null,
      equipmentRows: [],
      branchForms: [],
      selectedBranch: "",
      branchResults: {},
      sbcResult: { lof: null, level: "-" },
      mainLof: 0,
      hasEvaluationResult: false,
      drawerVisible: false,
      drawerTrace: { title: "计算追溯详情", sections: [] },
      tm01AssessmentId: "",
      remarks: "",
      evaluating: false,
      saving: false,
      history: [],
      historyCurrent: 1,
      historySize: 10,
      historyTotal: 0
    };
  },
  computed: {
    // 历史按该版实际设备展示，当前输入只认跨距成员中已归类的大设备。
    equipmentGroups() {
      const groups = { f4: [], f5: [], tm04: [] };
      if (this.conditionVersion) {
        this.equipmentRows.forEach(row => {
          if (groups[row.key]) groups[row.key].push(row.nodeName);
        });
      } else {
        ((this.currentSegment && this.currentSegment.components) || []).forEach(item => {
          if (Number(item.componentType) === 13 && item.nodeName && !groups.tm04.includes(item.nodeName)) {
            groups.tm04.push(item.nodeName);
          }
          const fields = (item.componentFields || {}).equipment;
          if (Number(item.componentType) !== 26 || !fields) return;
          const key = fields.equipmentCategory === 1 ? "f4" : fields.equipmentCategory === 0 ? "f5" : "";
          if (key && !groups[key].includes(item.nodeName)) groups[key].push(item.nodeName);
        });
      }
      return groups;
    },
    // 工况列表及结果快照都已使用 Pa。旧版本未保存 P1 时禁止从当前工况回填。
    valveStaticPressure() {
      if (this.conditionVersion) return this.other.waterHammer.upstreamPressure;
      return this.activeCondition && this.activeCondition.upstreamStaticPressurePa;
    },
    // 预览只读当前所选阀门的单值。计算后及历史回放只取版本输入，避免串用当前阀门库。
    openingValveDrop() {
      const hammer = this.other.waterHammer;
      if (this.conditionVersion) return hammer.pressureDrop;
      const components = (this.currentSegment && this.currentSegment.components) || [];
      const valve = components.find(item => item.nodeName === hammer.valveNodeName &&
        [5, 6, 7, 8, 9, 10, 24].includes(Number(item.componentType)));
      const fields = valve && (valve.componentFields || {}).valve;
      return fields && fields.staticPressureDropPa != null ? fields.staticPressureDropPa : null;
    },
    hammerValves() {
      const components = (this.currentSegment && this.currentSegment.components) || [];
      const valves = components.filter(item => [5, 6, 7, 8, 9, 10, 24].includes(Number(item.componentType)));
      return Array.from(new Set(valves.map(item => item.nodeName).filter(Boolean)));
    },
    smallBranch() {
      const branches = spanBranches(this.currentSegment);
      return branches.length === 1 ? branches[0] : null;
    },
    branchGeometry() {
      const branch = this.smallBranch;
      if (!branch || Number(branch.sbcClosed) !== 1) return { inner: null };
      const outer = pickNum(branch.sbcOuterDiameter, null);
      const wall = pickNum(branch.sbcWallThickness, null);
      const missing = [];
      if (outer == null) missing.push("支管外径");
      if (wall == null) missing.push("支管壁厚");
      if (missing.length) return { inner: null, warning: "缺失基础数据：" + missing.join("、") };
      if (wall <= 0 || outer <= 2 * wall) {
        return { inner: null, warning: "请核对支管外径和支管壁厚，壁厚应大于零且外径应大于两倍壁厚" };
      }
      // 消除小数相减的浮点尾差，后端按库内原始精度复算。
      return { inner: Number((outer - 2 * wall).toPrecision(15)) };
    },
    legacyDiameter() {
      return this.viewingHistory && this.other.deadBranch.diameterIsInner !== true;
    },
    branchDiameterLabel() {
      return this.legacyDiameter ? "支管直径（历史输入）" : "支管内径";
    },
    xValue() {
      const outerDiameter = num(this.params.od);
      const span = num(this.params.span);
      if (outerDiameter <= 0 || span <= 0) return "-";
      return (span / (outerDiameter / 1000)).toFixed(2);
    },
    xThresholds() {
      const od = num(this.params.od);
      if (od <= 0) return [];
      if (od >= 400) return [20, 40, 60];
      if (od >= 200) return [16, 32, 48];
      return [12, 24, 36];
    },
    xThresholdsText() {
      return this.xThresholds.length ? this.xThresholds.join(" / ") : "-";
    },
    mainLevel() {
      return this.hasEvaluationResult ? riskLevel(this.mainLof) : "-";
    },
    thermoLevel() {
      return this.thermoResult && this.thermoResult.LOF != null ? riskLevel(this.thermoResult.LOF) : "-";
    },
    advice() {
      return this.hasEvaluationResult ? controlAdvice(this.mainLof) : "请先执行定量评估";
    }
  },
  methods: {
    fmt: fmt,
    fmtExp: fmtExp,
    riskBadgeClass: riskBadgeClass,
    onSegmentChange(id) {
      this.invalidateSegmentRequests();
      this.thermoMaterial = "";
      this._tubeViscosity = null;
      this.tm01AssessmentId = "";
      this.history = [];
      this.historyCurrent = 1;
      this.historyTotal = 0;
      this.params = defaultParams();
      this.hfa = defaultHfa();
      this.other = defaultOtherMechanisms();
      this.thermo = defaultThermo();
      this.equipmentRows = [];
      this.branchForms = [];
      this.selectedBranch = "";
      this.branchResults = {};
      this.sbc = defaultSbc();
      this.hfaResult = null;
      this.thermoResult = null;
      this.sbcResult = { lof: null, level: "-" };
      this.mainLof = 0;
      this.hasEvaluationResult = false;
      this._segmentDetailPromise = this.loadSegmentDetail(id);
      if (id) {
        this.loadLatestTm01();
        this.loadHistoryPage();
      }
    },
    onSegmentLoaded(detail) {
      this.applySegment(detail);
      this.syncLiveCondition();
    },
    changeTubeViscosity() {
      this._tubeViscosity = this.thermo.mu;
      this.scheduleRecalc();
    },
    applyOperatingCondition(row) {
      const pressure = row.operatingPressureMpa;
      const temperature = row.operatingTemperatureC;
      const rho = row.mediumDensityKgM3;
      const v = row.operatingVelocityMS;
      // 同一跨距切换工况时整组替换，缺值也要清掉上一条的数值。
      const viscosity = row.dynamicViscosityPaS;
      Object.assign(this.params, { pressure, temperature, rho, v, viscosity, massFlow: row.massFlowKgS });
      Object.assign(this.hfa, {
        P: pressure, TP: temperature, rho, Q: row.massFlowKgS, Mw: row.gasMolecularWeightGMol
      });
      Object.assign(this.thermo, { P: pressure, TP: temperature, rhoF: rho, v });
      // 工况没有粘度时恢复本跨距套管值，避免切换后残留上一工况的动力粘度。
      this.thermo.mu = viscosity == null ? this._tubeViscosity : viscosity;
    },
    applySegment(detail) {
      if (!detail) return;
      this.params.kks = detail.nodeName || "";
      this.params.od = pickNum(detail.outerDiameter, null);
      this.params.thickness = pickNum(detail.wallThickness, null);
      this.params.span = pickNum(detail.spanReference, null);
      this.params.supportOverride = detail.supportTypeValue || detail.supportType || "";
      this.refreshSupportType();
      this.params.fn = pickNum(detail.naturalFrequency, null);
      this.params.fluid = detail.fluidMedium || detail.mediumName || detail.fluid || "";
      this.params.fluid = detail.workingMedium || this.params.fluid;
      this.params.equipmentType = detail.equipmentType || "";
      this.hfa.Dext = this.params.od;
      this.hfa.T = this.params.thickness;
      this.hfa.c = pickNum(detail.soundSpeed, null);
      this.thermoMaterial = detail.material || "";
      this.other.waterHammer.valveNodeName = this.hammerValves.length === 1 ? this.hammerValves[0] : "";
      this.applyMaintainedSpecialFields(detail);
    },
    /** 只刷新移入详情的只读输入，保留当前其他机制配置；新评估不能沿用历史维护值。 */
    applyMaintainedSpecialFields(detail) {
      detail = detail || {};
      const components = Array.isArray(detail.components) ? detail.components : [];
      const branches = spanBranches(detail);
      const branch = branches.length === 1 ? branches[0] : null;
      this.branchForms = branches.length > 1 ? branches.map(item => ({
        name: item.nodeName, form: sbcForm(detailSbc(item)), dead: {}
      })) : [];
      this.selectedBranch = this.branchForms.length ? this.branchForms[0].name : "";
      if (branch) {
        this.hfa.Dext = pickNum(branch.parentOuterDiameter, null);
        this.hfa.T = pickNum(branch.parentWallThickness, null);
        if (this.hfa.discontinuities.length) {
          this.hfa.discontinuities[0].branchOuterDiameter = pickNum(branch.sbcDiscontinuityDiameter, null);
          this.hfa.discontinuities[0].branchThickness = pickNum(branch.sbcDiscontinuityThickness, null);
        }
        this.other.deadBranch.branchLength = Number(branch.sbcClosed) === 1 ? pickNum(branch.sbcLength, null) : null;
      }
      this.sbc = this.branchForms.length ? this.branchForms[0].form : sbcForm(detailSbc(branch || detail));
      const wells = components.filter(item => Number(item.componentType) === 13);
      const thermowell = wells.length === 1 ? wells[0] : detail;
      const tube = detailThermowell(thermowell);
      this._tubeViscosity = tube.viscosity;
      this.thermo = {
        P: null, TP: null, Dext: tube.outerDiameter, T: tube.thickness,
        Sch: tube.schedule, reinforcement: tube.reinforcement || "", rhoF: null,
        v: null, mu: tube.viscosity, twType: tube.type || "", Ltw: tube.length,
        dtw: tube.boreDiameter, Etw: tube.youngModulus, rhoTw: tube.materialDensity,
        Dtw: tube.outerDiameterStraight, D1: tube.baseDiameter, D2: tube.tipDiameter,
        L1: tube.largeSectionLength, L2: tube.smallSectionLength
      };
    },
    /**
     * 用户修改输入后清除上一次后端评估结果，避免旧结果被误认为是当前参数的计算结果。
     */
    branchScoreText(name, factor) {
      const score = (this.branchResults[name] || {})[factor] || {};
      return score.LOF == null ? score.note || "未计算" : this.fmt(score.LOF, 3);
    },
    selectBranch(name) {
      const active = this.branchForms.find(row => row.name === name) || this.branchForms[0];
      if (!active) return;
      this.selectedBranch = active.name;
      this.sbc = active.form;
      const result = this.branchResults[active.name] || {};
      const score = result.tm03 || {};
      const lof = score.LOF == null ? null : Number(score.LOF);
      this.sbcResult = Object.assign({}, score, { lof, level: lof == null ? "-" : riskLevel(lof) });
    },
    scheduleRecalc() {
      this.equipmentRows = [];
      this.branchResults = {};
      this.clearConditionResults();
      this.other.waterHammer.maxImpactForce = null;
      this.other.waterHammer.loadLimit = null;
      this.refreshSupportType();
      this.factors = [];
      this.hfaResult = null;
      this.thermoResult = null;
      this.sbcResult = { lof: null, level: "-" };
      this.mainLof = 0;
      this.hasEvaluationResult = false;
    },
    /**
     * 优先保留基础数据或历史记录明确指定的管道支撑类型，未指定时按跨距和外径推导。
     * 自动推导遇到无效尺寸时清空，防止沿用上一管段的类型。
     */
    refreshSupportType() {
      this.params.support = this.params.supportOverride || calculateSupportType(this.params.span, this.params.od);
    },
    /**
     * 按声源数调整声源表单和每个不连续点的距离数组，缩减时保留前面的已填数据。
     */
    syncHfaSourceCount() {
      const targetCount = Number(this.hfa.sourceCount) || 1;
      while (this.hfa.sources.length < targetCount) {
        this.hfa.sources.push(defaultHfaSource());
      }
      if (this.hfa.sources.length > targetCount) {
        this.hfa.sources.splice(targetCount);
      }
      this.hfa.discontinuities.forEach(point => {
        const legacyDistance = point.distance;
        const distances = Array.isArray(point.sourceDistances)
          ? point.sourceDistances.slice(0, targetCount)
          : [];
        while (distances.length < targetCount) {
          distances.push(legacyDistance == null ? null : legacyDistance);
        }
        this.$set(point, "sourceDistances", distances);
      });
      this.scheduleRecalc();
    },
    /**
     * 按不连续点数调整配置块，新增点同时创建与当前声源数一致的距离数组。
     */
    syncHfaDiscontinuityCount() {
      const targetCount = Number(this.hfa.discontinuityCount) || 1;
      while (this.hfa.discontinuities.length < targetCount) {
        this.hfa.discontinuities.push(defaultHfaDiscontinuity(this.hfa.sourceCount));
      }
      if (this.hfa.discontinuities.length > targetCount) {
        this.hfa.discontinuities.splice(targetCount);
      }
      this.scheduleRecalc();
    },
    errorMessage(error, fallback) {
      const data = error && error.response && error.response.data;
      return (data && data.msg) || (error && error.msg) || fallback;
    },
    riskText(level) {
      const labels = ["Low", "Medium", "High"];
      return labels[Number(level)] || "-";
    },
    buildPayload() {
      const payload = {
        segmentId: this.segmentId,
        tm01AssessmentId: this.tm01AssessmentId || null,
        segmentParameters: {
          span: this.params.span,
          naturalFrequency: this.params.fn,
          supportType: this.params.support,
          outerDiameter: this.params.od,
          thickness: this.params.thickness,
          fluidDensity: this.params.rho,
          velocity: this.params.v,
          viscosity: this.params.viscosity,
          massFlow: this.params.massFlow,
          pressure: this.params.pressure,
          temperature: this.params.temperature,
          workingMedium: this.params.fluid,
          equipmentType: this.params.equipmentType
        },
        highFrequencyAcoustic: {
          pressure: this.hfa.P,
          temperature: this.hfa.TP,
          soundSpeed: this.hfa.c,
          molecularWeight: this.hfa.Mw,
          outerDiameter: this.hfa.Dext,
          thickness: this.hfa.T,
          massFlow: this.hfa.Q,
          fluidDensity: this.hfa.rho,
          sources: this.hfa.sources,
          discontinuities: this.hfa.discontinuities.map(point => Object.assign({}, point, {
            // 旧版后端和历史快照仍可读取首个距离；新算法使用完整距离数组。
            distance: point.sourceDistances && point.sourceDistances.length
              ? point.sourceDistances[0]
              : point.distance
          }))
        },
        sbc: this.branchForms.length > 1 ? null : sbcPayload(this.sbc),
        sbcByNode: this.branchForms.length > 1 ? this.branchForms.reduce((values, row) => {
          values[row.name] = sbcPayload(row.form);
          return values;
        }, Object.create(null)) : null,
        thermowell: this.equipmentGroups.tm04.length > 1 ? null : {
          pressure: this.thermo.P,
          temperature: this.thermo.TP,
          outerDiameter: this.thermo.Dext,
          thickness: this.thermo.T,
          schedule: this.thermo.Sch,
          reinforcement: this.thermo.reinforcement,
          fluidDensity: this.thermo.rhoF,
          velocity: this.thermo.v,
          viscosity: this.thermo.mu,
          type: this.thermo.twType,
          length: this.thermo.Ltw,
          boreDiameter: this.thermo.dtw,
          youngModulus: this.thermo.Etw,
          materialDensity: this.thermo.rhoTw,
          outerDiameterStraight: this.thermo.Dtw,
          baseDiameter: this.thermo.D1,
          tipDiameter: this.thermo.D2,
          largeSectionLength: this.thermo.L1,
          smallSectionLength: this.thermo.L2
        },
        reciprocating: this.equipmentGroups.f4.length ? null : Object.assign({}, this.other.reciprocating),
        rotatingStall: this.equipmentGroups.f5.length ? null : Object.assign({}, this.other.rotatingStall),
        deadBranch: Object.assign({}, this.other.deadBranch, {
          reynolds: null,
          criticalDiameter: null,
          frequencyRatio: null,
          soundSpeed: this.hfa.c,
          mainInnerDiameter: this.params.od != null && this.params.thickness != null
            ? Number(this.params.od) - 2 * Number(this.params.thickness)
            : null,
          velocity: this.params.v,
          fluidDensity: this.params.rho,
          viscosity: this.params.viscosity
        }),
        // 只提交用户选择；工况、阀门属性和计算结果不能从回显快照回传。
        waterHammer: {
          type: this.other.waterHammer.type,
          valveNodeName: this.other.waterHammer.valveNodeName || null,
          nominalThickness: this.other.waterHammer.nominalThickness
        },
        cavitation: Object.assign({}, this.other.cavitation, {
          temperature: this.params.temperature,
          // 派生值只展示，每次按当前输入重算，避免上一次结果覆盖本次工况。
          pressureDrop: null,
          delta: null,
          pressureRecoveryFactor: null,
          vaporPressure: null
        }),
        remarks: this.remarks || null
      };
      // 历史标记仅用于回放。每次执行或保存均按当前支管库尺寸传入内径。
      delete payload.deadBranch.diameterIsInner;
      payload.deadBranch.branchDiameter = this.branchGeometry.inner;
      if (this.smallBranch) {
        const d = this.smallBranch;
        Object.assign(payload.highFrequencyAcoustic, {
          outerDiameter: pickNum(d.parentOuterDiameter, null), thickness: pickNum(d.parentWallThickness, null)
        });
        if (payload.highFrequencyAcoustic.discontinuities.length) {
          Object.assign(payload.highFrequencyAcoustic.discontinuities[0], {
            branchOuterDiameter: pickNum(d.sbcDiscontinuityDiameter, null),
            branchThickness: pickNum(d.sbcDiscontinuityThickness, null)
          });
        }
        payload.deadBranch.branchLength = Number(d.sbcClosed) === 1 ? pickNum(d.sbcLength, null) : null;
      }
      return payload;
    },
    openEquipmentResult(row) {
      const input = this.traceRows(row.input, row.key).filter(field => field.value != null);
      if (row.key === "f5" && row.stallLevel != null) {
        input.unshift({ label: "失速等级", value: ["低（无失速特性）", "中（有失速特性）", "高（条件未知）"][row.stallLevel] });
      }
      const result = this.traceRows(row.result, row.key).filter(field => field.value != null);
      if (row.key === "f4") {
        [input, result].forEach(rows => rows.forEach(field => {
          if (field.label === "运行压力") field.label = "排放压力 (bar)";
        }));
      }
      this.drawerTrace = {
        title: row.nodeName + " · " + row.mechanism,
        sections: [
          { title: "本次设备输入", rows: input, text: input.length ? "" : "设备库尚未维护本项参数" },
          { title: "单台结果", rows: result, text: row.excluded ? "定性评分为低，未计入综合 LOF" :
            row.result.LOF == null ? "参数不完整，本项未评估" : "" }
        ]
      };
      this.drawerVisible = true;
    },
    applyBackendResult(data) {
      if (!data) return;
      const factorResults = data.factorResults || {};
      const equipment = (data.inputs || {}).equipment || {};
      this.equipmentRows = [];
      // 只使用选中工况的输入和结果快照，避免用当前设备库覆盖旧版数据。
      ["f3", "f4", "f5", "f7", "tm04"].forEach(key => {
        const factor = factorResults[key] || {};
        const rows = factor.equipmentResults || {};
        Object.keys(rows).forEach(nodeName => {
          const device = equipment[nodeName] || {};
          this.equipmentRows.push({
            key, nodeName, mechanism: key.toUpperCase() + " " + factor.factorName,
            deviceType: device.deviceType || (key === "tm04" ? "热电偶套管" : "—"),
            input: device[key] || {}, result: rows[nodeName], stallLevel: device.compressorSurgeLevel,
            excluded: !!factor.excluded, controlling: !factor.excluded && factor.controllingEquipment === nodeName
          });
        });
      });
      const maxLof = num(data.maxLof);
      this.factors = FACTOR_DEFINITIONS.map(definition => {
        const backend = factorResults[definition.id] || {};
        return Object.assign({}, definition, backend, {
          name: definition.id === "f7"
            ? HAMMER_NAMES[String(backend.type || "").replace(/^水锤\s*/, "")] || definition.name
            : definition.name,
          LOF: backend.LOF != null ? Number(backend.LOF) : null,
          note: backend.note || definition.note,
          isMax: backend.LOF != null && Number(backend.LOF) === maxLof
        });
      });
      if (factorResults.f2) this.hfaResult = factorResults.f2;
      if (factorResults.tm03) {
        const lof = factorResults.tm03.LOF != null
          ? Number(factorResults.tm03.LOF)
          : null;
        this.sbcResult = {
          lof: lof,
          lofGeom: factorResults.tm03.lofGeom,
          lofLoc: factorResults.tm03.lofLoc,
          modifierFirst: factorResults.tm03.modifierFirst,
          modifierSub: factorResults.tm03.modifierSub,
          modifier: factorResults.tm03.modifier,
          base: factorResults.tm03.base,
          mainLof: factorResults.tm03.mainLof,
          level: lof != null ? riskLevel(lof) : "-"
        };
      }
      this.branchResults = (factorResults.tm03 && factorResults.tm03.branchResults) || {};
      if (this.branchForms.length) this.selectBranch(this.selectedBranch);
      if (factorResults.tm04) this.thermoResult = factorResults.tm04;
      const f6 = factorResults.f6 || {};
      Object.assign(this.other.deadBranch, {
        reynolds: f6.reynolds,
        criticalDiameter: f6.criticalDiameter,
        frequencyRatio: f6.frequencyRatio
      });
      const f7 = factorResults.f7 || {};
      Object.assign(this.other.waterHammer, {
        maxImpactForce: f7.maxImpactForce,
        loadLimit: f7.loadLimit
      });
      const f8 = factorResults.f8 || {};
      Object.assign(this.other.cavitation, {
        pressureDrop: f8.pressureDrop,
        vaporPressure: f8.vaporPressure,
        pressureRecoveryFactor: f8.pressureRecoveryFactor,
        delta: f8.delta,
        mechanism: f8.mechanism
      });
      this.mainLof = maxLof;
      this.hasEvaluationResult = true;
      this.remarks = data.remarks || "";
    },
    evaluateTm02() {
      if (!this.segmentId) {
        this.$message.warning("请选择管段");
        return;
      }
      const isCurrent = this.captureSegmentRequest("evaluation");
      const payload = JSON.parse(JSON.stringify(this.buildPayload()));
      this.evaluating = true;
      api.evaluateTm02(payload).then(res => {
        if (!isCurrent()) return;
        this.evaluating = false;
        if (JSON.stringify(this.buildPayload()) !== JSON.stringify(payload)) return;
        if (!this.isSuccessCode(res && res.code)) {
          this.$message.error((res && res.msg) || "定量评估失败");
          return;
        }
        this.showConditionResults(res.data);
        this.$message.success((res && res.msg) || "定量评估完成");
      }).catch(error => {
        if (!isCurrent()) return;
        this.evaluating = false;
        this.$message.error(this.errorMessage(error, "定量评估失败"));
      });
    },
    saveTm02() {
      if (!this.segmentId) {
        this.$message.warning("请选择管段");
        return;
      }
      if (this.saving) return;
      const isCurrent = this.captureSegmentRequest("save");
      const payload = JSON.parse(JSON.stringify(this.buildPayload()));
      this.saving = true;
      this.$confirm("保存后将生成新的定量评估版本，是否继续？", "保存确认", {
        type: "warning"
      }).then(() => {
        if (!isCurrent()) return;
        return api.saveTm02(payload);
      }).then(res => {
        if (!isCurrent()) return;
        this.saving = false;
        if (!this.isSuccessCode(res && res.code)) {
          this.$message.error((res && res.msg) || "保存失败");
          return;
        }
        if (JSON.stringify(this.buildPayload()) === JSON.stringify(payload)) this.showConditionResults(res.data);
        this.$message.success((res && res.msg) || "保存成功");
        this.historyCurrent = 1;
        this.loadHistoryPage();
      }).catch(error => {
        if (!isCurrent()) return;
        this.saving = false;
        if (error !== "cancel" && error !== "close") {
          this.$message.error(this.errorMessage(error, "保存失败"));
        }
      });
    },
    loadLatestTm01() {
      const isCurrent = this.captureSegmentRequest("latestTm01");
      api.pageHistory({
        segmentId: this.segmentId,
        current: 1,
        size: 1
      }).then(res => {
        if (!isCurrent()) return;
        if (!this.isSuccessCode(res && res.code)) return;
        const records = this.unwrapList(res.data);
        this.tm01AssessmentId = records.length ? records[0].id : "";
      }).catch(() => {
        if (!isCurrent()) return;
        this.tm01AssessmentId = "";
      });
    },
    loadHistoryPage() {
      if (!this.segmentId) return;
      const isCurrent = this.captureSegmentRequest("historyPage");
      api.pageTm02History({
        segmentId: this.segmentId,
        current: this.historyCurrent,
        size: this.historySize
      }).then(res => {
        if (!isCurrent()) return;
        if (!this.isSuccessCode(res && res.code)) return;
        const data = res.data || {};
        this.history = this.unwrapList(data);
        this.historyTotal = Number(data.total || this.history.length || 0);
      }).catch(error => {
        if (!isCurrent()) return;
        this.$message.error(this.errorMessage(error, "版本历史加载失败"));
      });
    },
    onHistoryPageChange(page) {
      this.historyCurrent = page;
      this.loadHistoryPage();
    },
    loadHistoryDetail(row) {
      if (!row || !row.id) return;
      const isCurrent = this.captureSegmentRequest("historyDetail");
      // 先等本管段详情回填结束，避免慢详情覆盖刚选择的历史工况和材料输入。
      Promise.resolve(this._segmentDetailPromise).then(() => {
        if (!isCurrent()) return null;
        return api.getTm02Detail(row.id);
      }).then(res => {
        if (!isCurrent() || !res) return;
        if (!this.isSuccessCode(res && res.code)) {
          this.$message.error((res && res.msg) || "历史详情加载失败");
          return;
        }
        this.showConditionResults(res.data, true);
      }).catch(error => {
        if (!isCurrent()) return;
        this.$message.error(this.errorMessage(error, "历史详情加载失败"));
      });
    },
    applyHistoryInputs(inputs) {
      if (!inputs) return;
      // 历史值是当时的计算输入，不允许未结束的材料查询或温度监听重新覆盖。
      if (this.$refs.thermoModulus) this.$refs.thermoModulus.restoreHistory();
      const segment = inputs.segmentParameters || {};
      const hfa = inputs.highFrequencyAcoustic || {};
      const sbc = inputs.sbc || {};
      const thermo = inputs.thermowell || {};
      const sourceList = Array.isArray(hfa.sources) && hfa.sources.length
        ? hfa.sources.map(source => Object.assign(defaultHfaSource(), source))
        : [defaultHfaSource()];
      const discontinuityList = Array.isArray(hfa.discontinuities) && hfa.discontinuities.length
        ? hfa.discontinuities.map(point => {
          const normalized = Object.assign(defaultHfaDiscontinuity(sourceList.length), point);
          const configuredDistances = Array.isArray(point.sourceDistances)
            ? point.sourceDistances.slice(0, sourceList.length)
            : [];
          while (configuredDistances.length < sourceList.length) {
            configuredDistances.push(point.distance == null ? null : point.distance);
          }
          normalized.sourceDistances = configuredDistances;
          return normalized;
        })
        : [defaultHfaDiscontinuity(sourceList.length)];
      Object.assign(this.params, {
        span: segment.span,
        fn: segment.naturalFrequency,
        support: segment.supportType,
        supportOverride: segment.supportType || "",
        od: segment.outerDiameter,
        thickness: segment.thickness,
        rho: segment.fluidDensity,
        v: segment.velocity,
        viscosity: segment.viscosity,
        massFlow: segment.massFlow,
        pressure: segment.pressure,
        temperature: segment.temperature,
        fluid: segment.workingMedium,
        equipmentType: segment.equipmentType
      });
      this.refreshSupportType();
      Object.assign(this.hfa, {
        P: hfa.pressure,
        TP: hfa.temperature,
        c: hfa.soundSpeed,
        Mw: hfa.molecularWeight,
        Dext: hfa.outerDiameter,
        T: hfa.thickness,
        Q: hfa.massFlow,
        rho: hfa.fluidDensity,
        sourceCount: sourceList.length,
        discontinuityCount: discontinuityList.length,
        sources: sourceList,
        discontinuities: discontinuityList
      });
      this.branchForms = Object.keys(inputs.branches || {}).map(name => ({
        name, form: sbcForm(inputs.branches[name].sbc || {}), dead: inputs.branches[name].deadBranch || {}
      }));
      this.sbc = sbcForm(sbc);
      Object.assign(this.thermo, {
        P: thermo.pressure,
        TP: thermo.temperature,
        Dext: thermo.outerDiameter,
        T: thermo.thickness,
        Sch: thermo.schedule,
        reinforcement: thermo.reinforcement,
        rhoF: thermo.fluidDensity,
        v: thermo.velocity,
        mu: thermo.viscosity,
        twType: thermo.type,
        Ltw: thermo.length,
        dtw: thermo.boreDiameter,
        Etw: thermo.youngModulus,
        rhoTw: thermo.materialDensity,
        Dtw: thermo.outerDiameterStraight,
        D1: thermo.baseDiameter,
        D2: thermo.tipDiameter,
        L1: thermo.largeSectionLength,
        L2: thermo.smallSectionLength
      });
      this.other = {
        reciprocating: Object.assign({}, defaultOtherMechanisms().reciprocating, inputs.reciprocating || {}),
        rotatingStall: Object.assign({}, defaultOtherMechanisms().rotatingStall, inputs.rotatingStall || {}),
        deadBranch: Object.assign({}, defaultOtherMechanisms().deadBranch, inputs.deadBranch || {}),
        waterHammer: Object.assign({}, defaultOtherMechanisms().waterHammer, inputs.waterHammer || {}),
        cavitation: Object.assign({}, defaultOtherMechanisms().cavitation, inputs.cavitation || {})
      };
      // 历史快照只有hasReport，回显时保持原决策值；新请求使用语义准确的字段。
      if (this.other.reciprocating.equipmentKnown == null && this.other.reciprocating.hasReport != null) {
        this.other.reciprocating.equipmentKnown = this.other.reciprocating.hasReport ? 1 : 0;
      }
    },
    factorCardStyle(item) {
      if (item.isMax) return { borderLeft: "4px solid var(--danger)", cursor: "pointer" };
      return { cursor: "pointer" };
    },
    traceRows(detail, factorKey) {
      const labels = {
        controllingEquipment: "最大值对应设备", shutoffPressure: "零流量泵压头 (Pa)", factorName: "机理名称",
        length: "支撑点到套管尖端长度 (m)", boreDiameter: "内孔直径 (mm)", youngModulus: "弹性模量",
        baseDiameter: "锥形底座外径", tipDiameter: "锥形尖端外径", materialDensity: "材料密度",
        largeSectionLength: "大直径段长度", smallSectionLength: "小直径段长度", outerDiameterStraight: "直型外径",
        LOF: "当前LOF", rawLof: "原始LOF", rhoV2: "流体动能 ρv²", fluidDensity: "介质密度",
        outerDiameter: "外径", thickness: "壁厚", span: "有效支撑跨距", supportType: "管道支撑类型",
        velocity: "运行流速", v: "运行流速", FVF: "流体粘度因子", flowVibrationFactor: "流体粘度因子",
        Fv: "流致振动系数", fv: "流致振动系数", Dint: "内径 Dint", A: "流通面积 A", Re: "雷诺数 Re",
        innerDiameter: "内径", area: "流通面积", pressure: "运行压力", temperature: "运行温度",
        soundSpeed: "流体中的声速", molecularWeight: "气体分子量", massFlow: "质量流量",
        sources: "声源", discontinuities: "焊接不连续点", equipmentType: "相邻机械或管道类型",
        adjacentPipeLof: "相邻管道LOF", power: "容积式机器功率", hasReport: "是否有详细脉动分析报告",
        equipmentKnown: "设备具体信息是否已知", passApi618: "脉动报告是否满足API618/674要求",
        known: "压缩机具体信息是否已知", hasStall: "压缩机是否显示旋转失速特性",
        lowFlow: "是否在低流量（失速）条件运行", branchDiameter: this.branchDiameterLabel, reynolds: "雷诺数 Re",
        dcrit: "特征长度 dcrit", criticalDiameter: "特征长度 dcrit", s1: "S1", s: "S",
        fy: "流致振动频率系数", fs: "支管声学固有频率系数", frequencyRatio: "频率比",
        maxImpactForce: "最大冲击力", dynamicFactor: "壁厚比 Ψ=T/Ts", supportCorrection: "支撑情况修正系数 θ",
        loadLimit: "荷载限值", liquidClosure: "液体关阀", maxPressure: "最大压力波动", type: "水锤工况类型",
        upstreamPressure: factorKey === "f7" ? "上游静压（阀前静压）P1 (Pa)" : "节流件上游压力",
        ratedPressure: "管道额定压力 Pe (Pa)", downstreamPressure: "节流件下游压力", valveNodeName: "水锤目标阀门",
        pressureDrop: factorKey === "f7" ? "静压压降 ΔP (Pa)" : "压降",
        vaporPressure: "上游温度下液体蒸汽压", valveType: "阀门类型", pressureRecoveryFactor: "液体压力恢复系数FL",
        delta: "理论参考压降", pressureDropByValve: "压降是否由阀门引起", pressureDropRatio: "压降比", mechanism: "机理",
        fn: "套管固有频率 fn", naturalFrequency: "套管固有频率", excitationFrequency: "涡流激励频率",
        Fe: "涡流激励频率 Fe", FeFn: "频率比 Fe/fn", ratio: "计算倍率", excluded: "是否被定性评估排除",
        tm01Key: "对应定性评估激励", note: "计算说明", level: "失效可能性分级", typeFactor: "类型系数",
        base: "基准值Base", K: "修正系数K", FM: "母管壁厚修正系数FM"
      };
      const hidden = { equipmentResults: true, factorId: true, id: true, name: true, meaning: true, formula: true, isMax: true };
      return Object.keys(detail || {})
        .filter(key => !hidden[key])
        .map(key => ({ label: labels[key] || key, value: detail[key] }));
    },
    openFactor(item) {
      const meta = FACTOR_TRACE[item.id] || {};
      this.drawerTrace = {
        title: item.name + "LOF 计算详情",
        sections: [
          { title: "指标含义", text: meta.meaning || item.note },
          { title: "计算公式 / 判定依据", type: "formula", text: meta.formula || item.note },
          { title: "本次输入与中间量", rows: this.traceRows(item, item.id) },
          {
            title: "当前结果",
            rows: [
              { label: "LOF", value: item.LOF == null ? "/" : this.fmt(item.LOF, 4) },
              { label: "是否最大贡献", value: item.isMax ? "是" : "否" },
              { label: "说明", value: item.note }
            ]
          }
        ]
      };
      this.drawerVisible = true;
    },
    openMetric(name, value) {
      const meta = HFA_METRICS[name] || { name: name, meaning: "高频声激励计算中间指标。", formula: "按高频声激励公式链计算。" };
      this.drawerTrace = {
        title: "高频声激励 · " + meta.name,
        sections: [
          { title: "指标含义", text: meta.meaning },
          { title: "计算公式 / 取值依据", type: "formula", text: meta.formula },
          { title: "本次计算参数", rows: this.traceRows(this.hfaResult || {}) },
          { title: "当前结果", rows: [{ label: meta.name, value: value }] }
        ]
      };
      this.drawerVisible = true;
    },
    openSbcMetric(name) {
      const meta = SBC_METRICS[name];
      const legacy = name === "LOF" && this.sbcResult.lof != null && this.sbcResult.base == null;
      const selected = this.branchResults[this.selectedBranch];
      const result = selected ? selected.tm03 : (this.factors || []).find(item => item.id === "tm03") || {};
      this.drawerTrace = {
        title: meta.name,
        sections: [
          { title: "指标含义", text: meta.meaning },
          { title: "计算公式 / 分级依据", type: "formula", text: legacy ? "历史版本未记录基准值，按原结果展示" : meta.formula },
          { title: "本次输入与中间量", rows: this.traceRows(result) },
          { title: "当前结果", rows: [
            { label: "SBC_LOF", value: this.sbcResult.lof },
            { label: "SBC风险等级", value: this.sbcResult.level }
          ] }
        ]
      };
      this.drawerVisible = true;
    },
    openThermoMetric(name) {
      const meta = THERMO_METRICS[name];
      const value = name === "level" ? this.thermoLevel : (this.thermoResult || {})[name];
      this.drawerTrace = {
        title: meta.name,
        sections: [
          { title: "指标含义", text: meta.meaning },
          { title: "计算公式 / 分级依据", type: "formula", text: meta.formula },
          { title: "本次输入与中间量", rows: this.traceRows(this.thermoResult || {}) },
          { title: "当前结果", rows: [{ label: meta.name, value: value }] }
        ]
      };
      this.drawerVisible = true;
    },
    openOverallTrace() {
      this.drawerTrace = {
        title: "管段综合LOF（Main_LOF）计算详情",
        sections: [
          {
            title: "综合规则",
            text: "仅参与本次定量评估的激励进入比较，管段综合LOF（Main_LOF）取各分项LOF的最大值。定性评估评分为低的关联机理不参与计算。"
          },
          {
            title: "各分项结果",
            rows: (this.factors || []).map(item => ({
              label: item.name + "LOF",
              value: item.LOF == null ? "/（未参与）" : this.fmt(item.LOF, 4)
            }))
          },
          {
            title: "当前结果",
            rows: [
              { label: "管段综合LOF（Main_LOF）", value: this.hasEvaluationResult ? this.fmt(this.mainLof, 4) : "-" },
              { label: "失效可能性分级", value: this.mainLevel },
              { label: "主管LOF管控阈值与行动项", value: this.advice }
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
/* 限定在定量评估页，避免输入框的内边距撑出网格并遮住相邻字段。 */
.lof-quantitative-page .form-row-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.lof-quantitative-page .form-group { min-width: 0; }
.lof-quantitative-page .form-group input,
.lof-quantitative-page .form-group select,
.lof-quantitative-page .form-group textarea { box-sizing: border-box; max-width: 100%; }
@media (max-width: 800px) {
  .lof-quantitative-page .form-row-2 { grid-template-columns: 1fr; }
}
</style>
