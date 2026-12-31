<template>
  <div class="cud-commom-form-style">
    <div class="cud__scroll--div">
      <div class="lof-page lof-ledger">
        <div class="ledger-layout">
          <div class="card ledger-table-card">
            <div class="card-header ledger-toolbar">
              <div class="card-title">跨距台账</div>
              <div class="ledger-actions">
                <el-button size="small" icon="el-icon-download" @click="downloadOperatingConditionTemplate">下载工况模板</el-button>
                <el-button
                  size="small"
                  icon="el-icon-upload2"
                  :loading="importingConditions"
                  title="按跨距编号批量导入，同一文件可填写多个跨距，每行一种工况"
                  @click="openOperatingConditionImport"
                >批量导入工况</el-button>
                <input ref="operatingConditionFile" type="file" accept=".xls,.xlsx" hidden @change="importOperatingConditions">
                <el-button
                  size="small"
                  :loading="batchAnalyzing"
                  :disabled="batchAnalyzing || pageLoading || !selectedRows.length"
                  @click="startBatchAnalysis"
                >一键自动分析</el-button>
                <el-button size="small" @click="syncLedger">批量同步</el-button>
                <el-button
                  type="primary"
                  size="small"
                  :disabled="!selectedRows.length || exporting"
                  :loading="exporting"
                  @click="exportLedger"
                >批量导出报告</el-button>
              </div>
            </div>
            <div class="ledger-query-bar">
              <div class="ledger-query-item">
                <span class="ledger-query-label">关键词</span>
                <el-input v-input-check="{ maxLength: 255 }"
                  v-model.trim="query.keyword"
                  size="small"
                  clearable
                  placeholder="跨距编号 / 参考管线 / 起止接口 / 介质"
                  @keyup.enter.native="search"
                  @clear="search"
                  class="ledger-query-control"
                 maxlength="255"></el-input>
              </div>
              <div class="ledger-query-item">
                <span class="ledger-query-label">失效可能性分级</span>
                <el-select v-model="query.riskLevel" size="small" clearable placeholder="请选择" @change="search" class="ledger-query-control">
                  <el-option label="High" :value="2"></el-option>
                  <el-option label="Medium" :value="1"></el-option>
                  <el-option label="Low" :value="0"></el-option>
                  <el-option label="NA（未完成定量评估）" :value="-1"></el-option>
                </el-select>
              </div>
              <div class="ledger-query-item">
                <span class="ledger-query-label">数据完整性</span>
                <el-select v-model="query.completeness" size="small" clearable placeholder="请选择" @change="search" class="ledger-query-control">
                  <el-option label="完整" :value="1"></el-option>
                  <el-option label="缺失" :value="0"></el-option>
                </el-select>
              </div>
              <div class="ledger-query-item">
                <span class="ledger-query-label">分析状态</span>
                <el-select v-model="query.analysisStatus" size="small" clearable placeholder="请选择" @change="search" class="ledger-query-control">
                  <el-option label="待分析" :value="0"></el-option>
                  <el-option label="已完成定性评估" :value="1"></el-option>
                  <el-option label="已完成定量评估" :value="2"></el-option>
                  <el-option label="已完成振动校核" :value="3"></el-option>
                </el-select>
              </div>
              <div class="ledger-query-actions">
                <el-button type="primary" size="small" @click="search">查询</el-button>
                <el-button size="small" @click="resetSearch">重置</el-button>
              </div>
            </div>
            <div class="card-body ledger-table-body" v-loading="pageLoading">
              <el-table
                ref="ledgerTable"
                row-key="id"
                :data="records"
                height="100%"
                border
                stripe
                @selection-change="onSelectionChange"
                @sort-change="onSortChange"
              >
                <el-table-column type="selection" width="45" align="center"></el-table-column>
                <el-table-column prop="segmentNo" label="跨距编号" min-width="110" align="center" header-align="center"></el-table-column>
                <el-table-column prop="unitNo" label="机组" width="70" align="center" header-align="center"></el-table-column>
                <el-table-column prop="systemCode" label="系统" width="85" align="center" header-align="center"></el-table-column>
                <el-table-column prop="referencePipeName" label="参考管线" min-width="240" align="center" header-align="center" show-overflow-tooltip></el-table-column>
                <el-table-column label="起止支撑/接口" min-width="210" align="center" header-align="center">
                  <template slot-scope="scope">{{ supportRange(scope.row) }}</template>
                </el-table-column>
                <el-table-column prop="spanLengthM" label="有效支撑跨距(m)" width="136" align="center" header-align="center"></el-table-column>
                <el-table-column label="典型固有频率(Hz)" width="144" align="center" header-align="center">
                  <template slot-scope="scope">{{ frequencyText(scope.row) }}</template>
                </el-table-column>
                <el-table-column prop="outerDiameter" label="外径(mm)" width="98" align="center" header-align="center"></el-table-column>
                <el-table-column prop="wallThickness" label="壁厚(mm)" width="98" align="center" header-align="center"></el-table-column>
                <el-table-column label="运行工况" width="108" align="center" header-align="center">
                  <template slot-scope="scope">{{ operatingConditionOptions[scope.row.displayConditionType] || "-" }}</template>
                </el-table-column>
                <el-table-column prop="workingMedium" label="工作介质" min-width="110" align="center" header-align="center"></el-table-column>
                <el-table-column label="介质类型" min-width="110" align="center" header-align="center">
                  <template slot-scope="scope">{{ mediumTypeText(scope.row.mediumType) }}</template>
                </el-table-column>
                <el-table-column prop="operatingPressure" label="运行压力(MPa)" width="124" align="center" header-align="center"></el-table-column>
                <el-table-column prop="operatingTemperature" label="运行温度(℃)" width="114" align="center" header-align="center"></el-table-column>
                <el-table-column label="质量流量(kg/s)" width="132" align="center" header-align="center">
                  <template slot-scope="scope">{{ numberText(scope.row.massFlow, 4) }}</template>
                </el-table-column>
                <el-table-column prop="supportType" label="管道支撑类型" width="112" align="center" header-align="center"></el-table-column>
                <el-table-column prop="mainLof" label="管段综合LOF（Main_LOF）" width="200" align="center" header-align="center" sortable="custom">
                  <template slot-scope="scope">{{ numberText(scope.row.mainLof, 4) }}</template>
                </el-table-column>
                <el-table-column label="失效可能性分级" width="126" align="center" header-align="center">
                  <template slot-scope="scope">
                    <span class="badge" :class="riskMeta(scope.row.riskLevel).className">
                      {{ riskMeta(scope.row.riskLevel).text }}
                    </span>
                  </template>
                </el-table-column>
                <el-table-column label="数据完整性" width="110" align="center" header-align="center">
                  <template slot-scope="scope">
                    <el-tooltip
                      :disabled="scope.row.completeness === 1"
                      :content="scope.row.missingFields ? '缺失基础数据：' + scope.row.missingFields : '基础数据不完整'"
                      placement="top"
                    >
                      <span class="badge" :class="scope.row.completeness === 1 ? 'badge-low' : 'badge-na'">
                        {{ scope.row.completeness === 1 ? '完整' : '缺失' }}
                      </span>
                    </el-tooltip>
                  </template>
                </el-table-column>
                <el-table-column label="分析状态" min-width="125" align="center" header-align="center">
                  <template slot-scope="scope">{{ analysisStatusText(scope.row.analysisStatus) }}</template>
                </el-table-column>
                <el-table-column label="操作" width="500" class-name="ledger-operations" align="center" header-align="center">
                  <template slot-scope="scope">
                    <el-button type="text" size="mini" @click="openDetail(scope.row)">查看</el-button>
                    <el-button v-if="scope.row.directoryNodeId" type="text" size="mini" @click="openEdit(scope.row)">编辑参数</el-button>
                    <el-button type="text" size="mini" @click="openHistory(scope.row)">分析历史</el-button>
                    <el-button type="text" size="mini" @click="openOperatingConditions(scope.row)">跨距工况</el-button>
                    <el-button type="text" size="mini" @click="goAssessment('qualitativeAssessment', scope.row)">定性评估</el-button>
                    <el-button type="text" size="mini" @click="goAssessment('quantitativeAssessment', scope.row)">定量评估</el-button>
                    <el-button type="text" size="mini" @click="goAssessment('vibrationCheck', scope.row)">振动校核</el-button>
                    <el-button type="text" size="mini" @click="exportSingleReport(scope.row)">导出报告</el-button>
                  </template>
                </el-table-column>
              </el-table>
              <div class="ledger-pagination">
                <el-pagination
                  background
                  layout="total, sizes, prev, pager, next, jumper"
                  :current-page="query.current"
                  :page-size="query.size"
                  :page-sizes="[10, 20, 50, 100]"
                  :total="total"
                  @current-change="onCurrentChange"
                  @size-change="onSizeChange"
                ></el-pagination>
              </div>
            </div>
          </div>
        </div>
      </div>

      <el-drawer
        title="管段详情"
        :visible.sync="detailVisible"
        size="620px"
        append-to-body
      >
        <div class="ledger-drawer-body" v-loading="detailLoading">
          <template v-if="detail">
            <section v-for="section in detailSections" :key="section.title" class="ledger-detail-section">
              <h3 class="ledger-detail-section-title">{{ section.title }}</h3>
              <div class="ledger-detail-grid">
                <div v-for="item in section.items" :key="item.label" class="ledger-detail-item">
                  <div class="ledger-detail-label">{{ item.label }}</div>
                  <div class="ledger-detail-value">{{ item.value }}</div>
                </div>
              </div>
            </section>
            <section class="ledger-detail-section">
              <h3 class="ledger-detail-section-title">经过的元件</h3>
              <div v-if="!detailLoading && !detailComponents.length" class="ledger-empty-state">
                暂未维护跨距元件关系
              </div>
              <div v-for="group in componentGroups" :key="group.key" class="ledger-component-group">
                <h4 class="ledger-component-group-title">{{ group.title }}</h4>
                <el-table :data="group.items" border stripe size="mini" max-height="280">
                  <el-table-column v-if="['branch', 'temperaturePoint', 'pressurePoint'].includes(group.key)" prop="attachNodeName" label="接入元件" min-width="190" show-overflow-tooltip></el-table-column>
                  <el-table-column v-else-if="group.key !== 'support'" prop="routeOrder" label="顺序" width="66" align="center"></el-table-column>
                  <el-table-column prop="nodeName" label="元件名称" min-width="190" show-overflow-tooltip></el-table-column>
                  <el-table-column label="详细信息" min-width="260">
                    <template slot-scope="scope">{{ componentSummary(scope.row, group.key) }}</template>
                  </el-table-column>
                </el-table>
              </div>
            </section>
            <div v-if="detail.missingFields" class="help-text mt-12 ledger-missing">
              缺失基础数据：{{ detail.missingFields }}
            </div>
          </template>
        </div>
      </el-drawer>

      <el-drawer
        title="分析历史"
        :visible.sync="historyVisible"
        size="720px"
        append-to-body
      >
        <div class="ledger-drawer-body" v-loading="historyLoading">
          <div class="section-title">定性评估历史</div>
          <el-table :data="history.tm01" border size="mini">
            <el-table-column prop="versionNo" label="版本" width="75"></el-table-column>
            <el-table-column label="定性评估等级" width="126">
              <template slot-scope="scope">{{ riskMeta(scope.row.riskLevel).text }}</template>
            </el-table-column>
            <el-table-column prop="assessmentType" label="评估类型"></el-table-column>
            <el-table-column prop="createDate" label="创建时间" width="160"></el-table-column>
            <el-table-column label="操作" width="90">
              <template slot-scope="{ row }">
                <el-button type="text" size="mini" @click="openVersion('qualitativeAssessment', row)">查看详情</el-button>
              </template>
            </el-table-column>
          </el-table>
          <div class="section-title">定量评估历史</div>
          <el-table :data="history.tm02" border size="mini">
            <el-table-column prop="versionNo" label="版本" width="75"></el-table-column>
            <el-table-column prop="maxLof" label="管段综合LOF（Main_LOF）"></el-table-column>
            <el-table-column label="失效可能性分级" width="126">
              <template slot-scope="scope">{{ riskMeta(scope.row.riskLevel).text }}</template>
            </el-table-column>
            <el-table-column prop="createDate" label="创建时间" width="160"></el-table-column>
            <el-table-column label="操作" width="90">
              <template slot-scope="{ row }">
                <el-button type="text" size="mini" @click="openVersion('quantitativeAssessment', row)">查看详情</el-button>
              </template>
            </el-table-column>
          </el-table>
          <div class="section-title">振动校核历史</div>
          <el-table :data="history.tm05" border size="mini">
            <el-table-column prop="versionNo" label="版本" width="75"></el-table-column>
            <el-table-column label="峰值速度限值">
              <template slot-scope="{ row }">{{ row.vpeakAllow == null ? row.vPeakAllow : row.vpeakAllow }}</template>
            </el-table-column>
            <el-table-column prop="overLimit" label="是否超限"></el-table-column>
            <el-table-column label="振动校核风险等级" width="126">
              <template slot-scope="scope">{{ riskMeta(scope.row.riskLevel).text }}</template>
            </el-table-column>
            <el-table-column prop="createDate" label="创建时间" width="160"></el-table-column>
            <el-table-column label="操作" width="90">
              <template slot-scope="{ row }">
                <el-button type="text" size="mini" @click="openVersion('vibrationCheck', row)">查看详情</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-drawer>

      <el-dialog
        title="编辑管段参数"
        :visible.sync="editVisible"
        width="960px"
        custom-class="ledger-edit-dialog"
        append-to-body
        :close-on-click-modal="false"
      >
        <el-form class="ledger-edit-form" :model="editForm" label-width="132px" size="small">
          <div class="ledger-edit-grid">
            <el-form-item class="col-2" label="管线号"><el-input v-input-check="{ maxLength: 128 }" v-model="editForm.pipelineNo" maxlength="128"></el-input></el-form-item>
            <el-form-item class="col-2" label="管道名称"><el-input v-input-check="{ maxLength: 255 }" v-model="editForm.pipelineName" maxlength="255"></el-input></el-form-item>
            <el-form-item class="col-2" label="管道起始点"><el-input v-input-check="{ maxLength: 255 }" v-model="editForm.startPoint" maxlength="255"></el-input></el-form-item>
            <el-form-item class="col-2" label="管道终止点"><el-input v-input-check="{ maxLength: 255 }" v-model="editForm.endPoint" maxlength="255"></el-input></el-form-item>
            <el-form-item class="col-2" label="工作介质"><el-input v-input-check="{ maxLength: 128 }" v-model="editForm.workingMedium" maxlength="128"></el-input></el-form-item>
            <el-form-item class="col-2" label="介质类型">
              <el-select v-model="editForm.mediumType" clearable>
                <el-option label="单相蒸汽" :value="0"></el-option>
                <el-option label="单相水" :value="1"></el-option>
                <el-option label="气液两相" :value="2"></el-option>
                <el-option label="多相流" :value="3"></el-option>
              </el-select>
            </el-form-item>
            <el-form-item class="col-3" label="有效支撑跨距(m)"><el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" v-model="editForm.spanReference" :controls="false" maxlength="32"></el-input-number></el-form-item>
            <el-form-item class="col-3" label="外径(mm)"><el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" v-model="editForm.outerDiameter" :controls="false" maxlength="32"></el-input-number></el-form-item>
            <el-form-item class="col-3" label="壁厚(mm)"><el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" v-model="editForm.wallThickness" :controls="false" maxlength="32"></el-input-number></el-form-item>
            <el-form-item class="col-3" label="运行压力(MPa)"><el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" v-model="editForm.operatingPressure" :controls="false" maxlength="32"></el-input-number></el-form-item>
            <el-form-item class="col-3" label="运行温度(℃)"><el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" v-model="editForm.operatingTemperature" :controls="false" maxlength="32"></el-input-number></el-form-item>
            <el-form-item class="col-3" label="介质密度(kg/m³)"><el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" v-model="editForm.fluidDensity" :controls="false" maxlength="32"></el-input-number></el-form-item>
            <el-form-item class="col-3" label="运行流速(m/s)"><el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" v-model="editForm.maxVelocity" :controls="false" maxlength="32"></el-input-number></el-form-item>
            <el-form-item class="col-3" label="低流量占比(%)"><el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" v-model="editForm.lowFlowRatio" :controls="false" maxlength="32"></el-input-number></el-form-item>
            <el-form-item class="col-3" label="年启停次数"><el-input-number v-input-check="{ maxLength: 32, kind: 'number' }" v-model="editForm.annualStartStops" :controls="false" maxlength="32"></el-input-number></el-form-item>
            <el-form-item v-for="field in booleanFields" :key="field.key" class="col-3" :label="field.label">
              <el-select v-model="editForm[field.key]" clearable>
                <el-option label="否" :value="0"></el-option>
                <el-option label="是" :value="1"></el-option>
              </el-select>
            </el-form-item>
          </div>
        </el-form>
        <span slot="footer">
          <el-button @click="editVisible = false">取消</el-button>
          <el-button type="primary" :loading="saving" @click="saveEdit">保存</el-button>
        </span>
      </el-dialog>

      <el-dialog
        title="跨距工况信息"
        :visible.sync="operatingConditionVisible"
        width="1050px"
        append-to-body
        :close-on-click-modal="false"
      >
        <div class="ledger-condition-heading">
          <span>{{ operatingConditionSpan ? operatingConditionSpan.segmentNo : "" }}</span>
          <span v-if="operatingConditionSpan">{{ operatingConditionSpan.unitNo == null ? "-" : operatingConditionSpan.unitNo + "号机" }} / {{ operatingConditionSpan.systemCode || "-" }}</span>
          <el-button type="primary" size="mini" icon="el-icon-plus" :disabled="operatingConditionLoading || operatingConditionOptions.every((item, code) => isConditionTaken(code))" @click="openOperatingConditionForm()">新增工况</el-button>
        </div>
        <el-table class="ledger-conditions-table" row-key="id" :data="operatingConditions" v-loading="operatingConditionLoading" border stripe size="small" max-height="460">
          <el-table-column prop="operatingCondition" label="运行工况" min-width="150" show-overflow-tooltip>
            <template slot-scope="{ row }">{{ operatingConditionOptions[row.operatingCondition] || row.legacyCondition || "待确认" }}</template>
          </el-table-column>
          <el-table-column prop="operatingTemperatureC" label="运行温度（℃）" width="126" align="center"></el-table-column>
          <el-table-column prop="operatingPressureMpa" label="运行压力（MPa）" width="136" align="center"></el-table-column>
          <el-table-column prop="upstreamStaticPressurePa" label="上游静压（阀前静压，Pa，自动）" width="238" align="center"></el-table-column>
          <el-table-column prop="massFlowKgS" label="质量流量（kg/s）" width="144" align="center"></el-table-column>
          <el-table-column prop="gasMolecularWeightGMol" label="气体分子量（g/mol）" width="166" align="center"></el-table-column>
          <el-table-column prop="mediumType" label="介质类型（自动）" width="140" align="center"></el-table-column>
          <el-table-column prop="mediumDensityKgM3" label="介质密度（kg/m³，自动）" width="200" align="center"></el-table-column>
          <el-table-column prop="operatingVelocityMS" label="运行流速（m/s，自动）" width="178" align="center"></el-table-column>
          <el-table-column prop="fluidKineticEnergy" label="流体动能ρv²（自动）" width="176" align="center"></el-table-column>
          <el-table-column prop="dynamicViscosityPaS" label="动力粘度系数（Pa·s）" width="178" align="center"></el-table-column>
          <el-table-column prop="maxFluidKineticEnergy" label="工艺流体最大动能（自动）" width="196" align="center"></el-table-column>
          <el-table-column prop="historicalVibrationFeedback" label="类似管道振动经验反馈" min-width="180" show-overflow-tooltip></el-table-column>
          <el-table-column prop="specificHeatRatio" label="比热容γ（自动）" width="140" align="center"></el-table-column>
          <el-table-column prop="fluidBulkModulusPa" label="流体体积模量（Pa，自动）" width="198" align="center"></el-table-column>
          <el-table-column label="操作" width="110" class-name="ledger-operations" align="center">
            <template slot-scope="scope">
              <el-button type="text" size="mini" @click="openOperatingConditionForm(scope.row)">编辑</el-button>
              <el-button type="text" size="mini" class="cud-common-operate-delete" @click="removeOperatingCondition(scope.row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <div v-if="!operatingConditionLoading && !operatingConditions.length" class="ledger-empty-state">
          该跨距还没有工况记录
        </div>
      </el-dialog>

      <el-dialog
        :title="(operatingConditionForm.id ? '编辑跨距工况 · ' : '新增跨距工况 · ') + operatingConditionForm.segmentNo"
        :visible.sync="operatingConditionFormVisible"
        width="680px"
        append-to-body
        :close-on-click-modal="false"
      >
        <el-form :model="operatingConditionForm" label-width="145px" size="small">
          <el-form-item label="所属跨距">
            <strong>{{ operatingConditionForm.segmentNo }}</strong>
            <span v-if="operatingConditionSpan">（{{ operatingConditionSpan.unitNo == null ? "-" : operatingConditionSpan.unitNo + "号机" }} / {{ operatingConditionSpan.systemCode || "-" }}）</span>
          </el-form-item>
          <el-form-item label="运行工况" required>
            <el-select v-model="operatingConditionForm.operatingCondition" placeholder="请选择运行工况" style="width:100%">
              <el-option v-for="(item, code) in operatingConditionOptions" :key="code" :label="item" :value="code" :disabled="isConditionTaken(code, operatingConditionForm.id)"></el-option>
            </el-select>
          </el-form-item>
          <el-form-item label="运行温度（℃）">
            <el-input v-model="operatingConditionForm.operatingTemperatureC" v-input-check="{ maxLength: 32, kind: 'number' }" maxlength="32"></el-input>
          </el-form-item>
          <el-form-item label="运行压力（MPa）">
            <el-input v-model="operatingConditionForm.operatingPressureMpa" v-input-check="{ maxLength: 32, kind: 'number' }" maxlength="32"></el-input>
          </el-form-item>
          <el-form-item label="质量流量（kg/s）">
            <el-input v-model="operatingConditionForm.massFlowKgS" v-input-check="{ maxLength: 32, kind: 'number' }" maxlength="32"></el-input>
          </el-form-item>
          <el-form-item label="气体分子量（g/mol）">
            <el-input v-model="operatingConditionForm.gasMolecularWeightGMol" v-input-check="{ maxLength: 32, kind: 'number' }" maxlength="32"></el-input>
          </el-form-item>
          <el-alert title="介质物性和计算结果由系统带出或计算，保存时不可手动修改。" type="info" :closable="false" show-icon></el-alert>
        </el-form>
        <span slot="footer">
          <el-button size="small" @click="operatingConditionFormVisible = false">取消</el-button>
          <el-button size="small" type="primary" :loading="operatingConditionSaving" @click="saveOperatingCondition">保存</el-button>
        </span>
      </el-dialog>
    </div>
  </div>
</template>

<script>
import draftsApi from "@/modules/drafts/api";
import api from "./api";
import { isSuccessCode, unwrapList } from "./utils";
import { saveAs } from "file-saver";
import "./lof.css";

function emptyEditForm() {
  return {
    id: "",
    pipelineNo: "",
    pipelineName: "",
    startPoint: "",
    endPoint: "",
    workingMedium: "",
    mediumType: null,
    spanReference: null,
    outerDiameter: null,
    wallThickness: null,
    operatingPressure: null,
    operatingTemperature: null,
    fluidDensity: null,
    maxVelocity: null,
    lowFlowRatio: null,
    annualStartStops: null,
    isChokedFlow: null,
    hasSlugFlow: null,
    hasThrottlingElement: null,
    hasReciprocatingEquipment: null,
    hasCentrifugalEquipment: null,
    hasFlashingCavitation: null,
    hasThermowellProbe: null,
    hasDeadBranch: null,
    naturalFrequencyParams: null
  };
}

export default {
  data() {
    return {
      pageLoading: false,
      batchAnalyzing: false,
      exporting: false,
      selectedRows: [],
      records: [],
      total: 0,
      query: {
        current: 1,
        size: 20,
        directoryNodeId: null,
        segmentIds: null,
        keyword: "",
        riskLevel: null,
        completeness: null,
        analysisStatus: null,
        mainLofSort: ""
      },
      detailVisible: false,
      detailLoading: false,
      detail: null,
      detailComponents: [],
      historyVisible: false,
      historySpanId: "",
      historyLoading: false,
      history: { tm01: [], tm02: [], tm05: [] },
      editVisible: false,
      saving: false,
      editForm: emptyEditForm(),
      operatingConditionVisible: false,
      operatingConditionLoading: false,
      importingConditions: false,
      operatingConditionSpan: null,
      operatingConditions: [],
      operatingConditionFormVisible: false,
      operatingConditionSaving: false,
      operatingConditionForm: {},
      operatingConditionOptions: ["正常运行", "特殊瞬态", "B-105%"],
      booleanFields: [
        { key: "hasThrottlingElement", label: "含节流件" },
        { key: "isChokedFlow", label: "阻塞/音速流" },
        { key: "hasReciprocatingEquipment", label: "配套往复设备" },
        { key: "hasCentrifugalEquipment", label: "配套离心设备" },
        { key: "hasFlashingCavitation", label: "闪蒸/空化" },
        { key: "hasThermowellProbe", label: "热电偶/取样探头" },
        { key: "hasDeadBranch", label: "封闭死盲支管" },
        { key: "hasSlugFlow", label: "段塞两相流" }
      ]
    };
  },
  computed: {
    detailSections() {
      const row = this.detail || {};
      const componentCount = this.detailComponents.length;
      return [
        {
          title: "基础信息",
          items: [
            { label: "跨距编号", value: row.segmentNo || this.kksText(row) },
            { label: "机组", value: row.unitNo == null ? "-" : row.unitNo },
            { label: "系统", value: row.systemCode || "-" },
            { label: "起止支撑", value: this.supportRange(row) },
            { label: "有效支撑跨距", value: this.unitText(row.spanLengthM || row.spanReference, "m") },
            { label: "管道支撑类型", value: row.supportType || "-" },
            { label: "典型固有频率", value: this.frequencyText(row) }
          ]
        },
        {
          title: "管道信息",
          items: [
            { label: "参考管线", value: row.referencePipeName || row.pipelineName || "-" },
            { label: "运行工况", value: this.operatingConditionOptions[row.displayConditionType] || "-" },
            { label: "工作介质", value: row.workingMedium || "-" },
            { label: "介质类型", value: this.mediumTypeText(row.mediumType) },
            { label: "外径", value: this.unitText(row.outerDiameter, "mm") },
            { label: "壁厚", value: this.unitText(row.wallThickness, "mm") },
            { label: "运行压力", value: this.unitText(row.operatingPressure, "MPa") },
            { label: "压力基准", value: row.pressureBasisCode === 0 ? "表压" : row.pressureBasisCode === 1 ? "绝压" : "-" },
            { label: "运行温度", value: this.unitText(row.operatingTemperature, "℃") },
            { label: "介质密度", value: this.unitText(row.fluidDensity, "kg/m³") },
            { label: "运行流速", value: this.unitText(row.maxVelocity, "m/s") },
            { label: "质量流量", value: this.unitText(row.massFlow, "kg/s") },
            { label: "典型固有频率（管道单值）", value: this.unitText(row.naturalFrequency, "Hz") }
          ]
        },
        {
          title: "分析信息",
          items: [
            { label: "管段综合LOF（Main_LOF）", value: this.numberText(row.mainLof, 4) },
            { label: "失效可能性分级", value: this.riskMeta(row.riskLevel).text },
            { label: "分析状态", value: this.analysisStatusText(row.analysisStatus) },
            { label: "沿程元件数量", value: componentCount }
          ]
        }
      ];
    },
    componentGroups() {
      const groups = {};
      (this.detailComponents || []).forEach(item => {
        const type = Number(item.componentType);
        const key = type === 20 ? "support" : type === 0 ? "pipe" :
          [1, 2, 3].indexOf(type) >= 0 ? "fittings" : type === 4 ? "weld" :
          [5, 6, 7, 8, 9, 10, 24].indexOf(type) >= 0 ? "valve" : type === 11 ? "orifice" :
          type === 19 ? "temperaturePoint" : [14, 25].indexOf(type) >= 0 ? "pressurePoint" :
          type === 13 || type === 26 ? "equipment" : [22, 23].indexOf(type) >= 0 ? "branch" : "other";
        if (!groups[key]) groups[key] = { key, title: this.componentGroupTitle(key), items: [] };
        groups[key].items.push(item);
      });
      return ["support", "pipe", "fittings", "valve", "orifice", "equipment", "temperaturePoint", "pressurePoint", "branch", "weld", "other"]
        .filter(key => groups[key])
        .map(key => groups[key]);
    }
  },
  created() {
    this.loadPage();
  },
  beforeDestroy() {
    // 页面离开后使未完成的请求失效，避免旧数据或提示回填到下次页面。
    this._ledgerDestroyed = true;
    this._pageRequestId = (this._pageRequestId || 0) + 1;
  },
  methods: {
    isSuccessCode: isSuccessCode,
    unwrapList: unwrapList,
    loadPage() {
      const requestId = (this._pageRequestId || 0) + 1;
      this._pageRequestId = requestId;
      this.selectedRows = [];
      if (this.$refs.ledgerTable) this.$refs.ledgerTable.clearSelection();
      this.pageLoading = true;
      // 固定本次筛选快照，快速切换节点或重置后仅允许最后一次请求更新列表。
      return api.pageLedger(Object.assign({}, this.query)).then(res => {
        if (this._ledgerDestroyed || requestId !== this._pageRequestId) return;
        this.pageLoading = false;
        if (!this.isSuccessCode(res && res.code)) {
          this.$message.error((res && res.msg) || "三维台账加载失败");
          return;
        }
        const data = res.data || {};
        this.records = this.unwrapList(data);
        this.total = Number(data.total || this.records.length || 0);
      }).catch(error => {
        if (this._ledgerDestroyed || requestId !== this._pageRequestId) return;
        this.pageLoading = false;
        this.$message.error(this.errorMessage(error, "三维台账加载失败"));
      });
    },
    search() {
      this.query.current = 1;
      this.loadPage();
    },
    onCurrentChange(current) {
      this.query.current = current;
      this.loadPage();
    },
    onSizeChange(size) {
      this.query.current = 1;
      this.query.size = size;
      this.loadPage();
    },
    onSortChange(sort) {
      if (this._resettingSort) return;
      this.query.mainLofSort = sort.order === "ascending"
        ? "asc"
        : (sort.order === "descending" ? "desc" : "");
      this.search();
    },
    onSelectionChange(rows) {
      this.selectedRows = rows || [];
    },
    openOperatingConditions(row) {
      this.operatingConditions = [];
      // 台账刷新、排序后仍以打开弹窗时的跨距为准，避免复用表格行引用。
      const { id, segmentNo, unitNo, systemCode } = row;
      this.operatingConditionSpan = { id, segmentNo, unitNo, systemCode };
      this.operatingConditionVisible = true;
      this.loadOperatingConditions();
    },
    loadOperatingConditions() {
      if (!this.operatingConditionSpan) return Promise.resolve();
      this.operatingConditionLoading = true;
      const span = this.operatingConditionSpan;
      const requestId = (this._conditionRequestId || 0) + 1;
      this._conditionRequestId = requestId;
      const current = () => !this._ledgerDestroyed && span === this.operatingConditionSpan && requestId === this._conditionRequestId;
      return api.getLofOperatingConditions(span.id).then(res => {
        if (!current()) return;
        if (!this.isSuccessCode(res && res.code)) {
          this.$message.error((res && res.msg) || "跨距工况加载失败");
          return;
        }
        const data = res.data || [];
        this.operatingConditions = Array.isArray(data) ? data : (data.records || []);
      }).catch(error => {
        if (current()) this.$message.error(this.errorMessage(error, "跨距工况加载失败"));
      }).finally(() => {
        if (current()) this.operatingConditionLoading = false;
      });
    },
    isConditionTaken(code, editingId) {
      return this.operatingConditions.some(row => row.id !== editingId && row.operatingCondition === code);
    },
    openOperatingConditionForm(row) {
      const span = this.operatingConditionSpan;
      if (!span || (row && row.basicInfoId !== span.id)) {
        this.$message.error("工况与当前跨距不一致，请重新打开跨距工况");
        return;
      }
      this.operatingConditionForm = Object.assign({
        operatingCondition: null, operatingTemperatureC: null, operatingPressureMpa: null,
        massFlowKgS: null, gasMolecularWeightGMol: null
      }, row, { basicInfoId: span.id, segmentNo: span.segmentNo });
      this.operatingConditionFormVisible = true;
    },
    saveOperatingCondition() {
      if (this.operatingConditionSaving) return;
      const form = this.operatingConditionForm;
      const span = this.operatingConditionSpan;
      if (!span || form.basicInfoId !== span.id || form.segmentNo !== span.segmentNo) {
        this.$message.error("当前跨距已切换，请重新打开工况表单");
        return;
      }
      if (form.operatingCondition == null || this.isConditionTaken(form.operatingCondition, form.id)) {
        this.$message.warning("请选择未使用的运行工况");
        return;
      }
      const { id, basicInfoId, operatingCondition, operatingTemperatureC, operatingPressureMpa, massFlowKgS, gasMolecularWeightGMol } = form;
      const payload = { id, basicInfoId, operatingCondition, operatingTemperatureC, operatingPressureMpa, massFlowKgS, gasMolecularWeightGMol };
      this.operatingConditionSaving = true;
      const request = form.id ? api.updateLofOperatingCondition(payload) : api.createLofOperatingCondition(payload);
      return request.then(res => {
        if (!this.isSuccessCode(res && res.code)) {
          this.$message.error((res && res.msg) || "工况保存失败");
          return;
        }
        // 保存接口返回持久化后的工况。核对归属后才提示成功，晚到的响应不能关闭其他跨距的表单。
        const saved = res.data;
        if (form === this.operatingConditionForm) this.operatingConditionFormVisible = false;
        if (span === this.operatingConditionSpan) this.loadOperatingConditions();
        this.loadPage();
        if (!saved || saved.basicInfoId !== basicInfoId || saved.segmentNo !== span.segmentNo ||
            saved.operatingCondition !== operatingCondition) {
          this.$message.error("保存返回的跨距或工况与表单不一致，请核对台账，勿重复提交");
          return;
        }
        this.$message.success(saved.segmentNo + " · " + this.operatingConditionOptions[operatingCondition] + " 已保存");
      }).catch(error => {
        this.$message.error(this.errorMessage(error, "工况保存失败"));
      }).finally(() => {
        this.operatingConditionSaving = false;
      });
    },
    removeOperatingCondition(row) {
      this.$confirm("确定删除这条跨距工况记录吗？", "提示", { type: "warning" }).then(() => {
        return api.deleteLofOperatingConditions({ ids: [row.id] });
      }).then(res => {
        if (!this.isSuccessCode(res && res.code)) {
          this.$message.error((res && res.msg) || "工况删除失败");
          return;
        }
        this.$message.success("工况记录已删除");
        this.loadOperatingConditions();
        this.loadPage();
      }).catch(error => {
        if (error !== "cancel") this.$message.error(this.errorMessage(error, "工况删除失败"));
      });
    },
    openOperatingConditionImport() {
      if (this.$refs.operatingConditionFile) this.$refs.operatingConditionFile.value = "";
      this.$refs.operatingConditionFile.click();
    },
    importOperatingConditions(event) {
      const file = event.target.files && event.target.files[0];
      if (!file || this.importingConditions) return;
      const formData = new FormData();
      formData.append("file", file);
      this.importingConditions = true;
      api.importLofOperatingConditions(formData).then(res => {
        if (!this.isSuccessCode(res && res.code)) {
          this.$message.error((res && res.msg) || "工况导入失败");
          return;
        }
        const result = res.data || {};
        const unmatched = Array.from(new Set(result.unmatchedSegments || []));
        this.$alert(`新增 ${result.successCount || 0} 条工况记录。${unmatched.length ? `未匹配跨距：${unmatched.join("、")}` : "所有跨距均已匹配。"}`, "导入结果", { type: unmatched.length ? "warning" : "success" });
        // 文件可包含多条跨距，不依赖上一次打开的工况弹窗。
        if (this.operatingConditionVisible) this.loadOperatingConditions();
        this.loadPage();
      }).catch(error => {
        this.$message.error(this.errorMessage(error, "工况导入失败"));
      }).finally(() => {
        this.importingConditions = false;
        event.target.value = "";
      });
    },
    downloadOperatingConditionTemplate() {
      api.downloadLofOperatingConditionTemplate()
        .then(res => saveAs(res.data, "跨距工况批量导入模板.xlsx"))
        .catch(error => this.$message.error(this.errorMessage(error, "工况模板下载失败")));
    },
    resetSearch() {
      this.query.keyword = "";
      this.query.riskLevel = null;
      this.query.completeness = null;
      this.query.analysisStatus = null;
      this.query.mainLofSort = "";
      this._resettingSort = true;
      if (this.$refs.ledgerTable) this.$refs.ledgerTable.clearSort();
      this._resettingSort = false;
      this.query.directoryNodeId = null;
      this.query.segmentIds = null;
      this.search();
    },
    openDetail(row) {
      const requestId = (this._detailRequestId || 0) + 1;
      this._detailRequestId = requestId;
      const isCurrent = () => !this._ledgerDestroyed && this.detailVisible && requestId === this._detailRequestId;
      this.detailVisible = true;
      this.detailLoading = true;
      this.detail = null;
      this.detailComponents = [];
      // 台账标签页可能保留上次查询的缺项。查看时按跨距主键重查，不沿用旧行或同名目录的基础数据。
      return Promise.all([
        api.pageLedger({ current: 1, size: 1, segmentIds: [row.id] }),
        api.getLedgerComponents(row.id).catch(error => ({ msg: this.errorMessage(error, "跨距元件加载失败") }))
      ]).then(([ledgerResponse, componentResponse]) => {
        if (!isCurrent()) return;
        this.detailLoading = false;
        if (!this.isSuccessCode(ledgerResponse && ledgerResponse.code)) {
          this.detailVisible = false;
          this.$message.error((ledgerResponse && ledgerResponse.msg) || "跨距台账加载失败");
          return;
        }
        const current = this.unwrapList(ledgerResponse.data).find(item => item.id === row.id);
        if (!current) {
          this.detailVisible = false;
          this.$message.warning("该跨距已不存在或已删除，请重新查询台账");
          this.loadPage();
          return;
        }
        // 保持表格行引用和原有勾选状态，避免列表提示与详情使用不同的完整性判断。
        Object.assign(row, current);
        this.detail = current;
        if (this.isSuccessCode(componentResponse && componentResponse.code)) {
          this.detailComponents = Array.isArray(componentResponse.data) ? componentResponse.data : [];
        } else if (componentResponse && componentResponse.code !== 400) {
          this.$message.error(componentResponse.msg || "跨距元件加载失败");
        }
      }).catch(error => {
        if (!isCurrent()) return;
        this.detailLoading = false;
        this.detailVisible = false;
        this.$message.error(this.errorMessage(error, "跨距详情加载失败"));
      });
    },
    componentGroupTitle(key) {
      return {
        support: "支吊架",
        pipe: "管道",
        fittings: "管件",
        valve: "阀门",
        orifice: "孔板",
        equipment: "设备与热电偶套管",
        temperaturePoint: "温度测点",
        pressurePoint: "压力测点",
        branch: "小支管",
        weld: "焊缝与不连续点",
        other: "其他元件"
      }[key] || "其他元件";
    },
    componentSummary(item, groupKey) {
      const groups = item.componentFields || {};
      if (groupKey === "temperaturePoint" || groupKey === "pressurePoint") {
        const deviceType = (groups.equipment || {}).deviceType;
        return deviceType ? "测点类型：" + deviceType : "—";
      }
      const values = groups[groupKey] || (groupKey === "pipe" ? groups.pipeline :
        groupKey === "fittings" ? groups.pipeline : groupKey === "equipment" ? groups.equipment :
        groupKey === "branch" ? groups.smallBranch : groups[groupKey]) || {};
      const fields = groupKey === "support"
        ? [["supportHangerClassification", "支吊架类型（分类）"], ["hangerType", "支吊架类型代码"], ["isEffectiveSupport", "是否有效支撑"]]
        : groupKey === "pipe"
          ? [["outerDiameterMm", "外径(mm)"], ["wallThicknessMm", "壁厚(mm)"], ["materialGrade", "材料牌号"]]
          : groupKey === "valve"
            ? [["valveType", "阀门类型"], ["nominalDiameter", "公称通径(mm)"], ["upstreamPipeLengthM", "上游管道长度(m)"]]
            : groupKey === "orifice"
              ? [["orificeCode", "孔板编码"], ["orificeName", "名称"], ["soundName", "声源名称"]]
              : groupKey === "equipment"
                ? [["deviceType", "连接设备类型"], ["thermowellType", "热套管类型"], ["thermowellMaterialType", "套管材料类型"]]
                : groupKey === "branch"
                  ? [["sbcCode", "支管编号"], ["sbcOuterDiameter", "支管外径(mm)"], ["sbcWallThickness", "支管壁厚(mm)"], ["sbcLength", "支管长度(m)"]]
                  : groupKey === "weld"
                    ? [["weldCode", "焊缝编码"], ["discontinuityName", "焊接不连续名称"], ["weldType", "焊缝类型"]]
                    : [];
      return fields.map(field => {
        const value = values[field[0]];
        return value === null || value === undefined || value === "" ? "" : field[1] + "：" + value;
      }).filter(Boolean).join("；") || item.pipelineName || "";
    },
    openEdit(row) {
      this.editVisible = true;
      this.editForm = emptyEditForm();
      if (!row.directoryNodeId) {
        this.$message.warning("当前跨距没有对应的资源目录节点，无法编辑详情参数");
        this.editVisible = false;
        return;
      }
      draftsApi.getResourceDirectoryDetail(row.directoryNodeId).then(res => {
        if (!this.isSuccessCode(res && res.code) || !res.data) {
          this.$message.error((res && res.msg) || "管段详情加载失败");
          return;
        }
        Object.keys(this.editForm).forEach(key => {
          if (Object.prototype.hasOwnProperty.call(res.data, key)) {
            this.$set(this.editForm, key, res.data[key]);
          }
        });
      }).catch(error => {
        this.$message.error(this.errorMessage(error, "管段详情加载失败"));
      });
    },
    saveEdit() {
      this.saving = true;
      draftsApi.updateResourceDirectory(this.editForm).then(res => {
        this.saving = false;
        if (!this.isSuccessCode(res && res.code)) {
          this.$message.error((res && res.msg) || "管段参数保存失败");
          return;
        }
        this.editVisible = false;
        this.$message.success((res && res.msg) || "管段参数保存成功");
        this.loadPage();
      }).catch(error => {
        this.saving = false;
        this.$message.error(this.errorMessage(error, "管段参数保存失败"));
      });
    },
    /**
     * 仅对勾选的管段执行自动分析：先保存 TM01，再使用管段台账参数保存 TM02。
     * TM05 依赖小支管结构、实测振动和动应力参数，当前台账不包含这些数据，
     * 因此不能为了显示“已完成”而伪造 TM05 结果，后续由用户在 TM05 页面补充后保存。
     */
    startBatchAnalysis() {
      if (this.batchAnalyzing || this.pageLoading) return;
      if (!this.selectedRows.length) {
        this.$message.warning("请先勾选需要分析的管段");
        return;
      }
      // 确认前固定勾选范围，避免弹窗打开后列表或筛选变化影响本次分析。
      const segmentIds = this.selectedRows.map(row => row.id);
      this.$confirm(
        "将对勾选的 " + segmentIds.length + " 条管段执行定性评估和定量评估并保存版本，是否继续？",
        "一键自动分析",
        { type: "warning" }
      ).then(() => {
        this.batchAnalyzing = true;
        return api.autoAnalyzeLedger({ segmentIds });
      }).then(response => {
        this.batchAnalyzing = false;
        if (!this.isSuccessCode(response && response.code)) {
          throw new Error((response && response.msg) || "一键自动分析失败");
        }
        const summary = response.data || {};
        this.loadPage();
        this.$message({
          type: summary.skipped ? "warning" : "success",
          message: "自动分析完成：" + summary.success
            + " 条成功，" + summary.skipped + " 条因数据缺失或计算失败跳过"
        });
      }).catch(error => {
        this.batchAnalyzing = false;
        if (error !== "cancel" && error !== "close") {
          this.$message.error(this.errorMessage(error, "一键自动分析失败"));
        }
      });
    },
    syncLedger() {
      this.loadPage();
      this.$message.success("台账数据已重新同步");
    },
    exportLedger() {
      if (!this.selectedRows.length) {
        this.$message.warning("请先选择要导出的管段");
        return;
      }
      this.exporting = true;
      api.exportBatchLedgerReport({
        segmentIds: this.selectedRows.map(row => row.id)
      }).then(response => {
        this.downloadBlob(response, "LOF-批量评估报告.docx");
      }).catch(error => {
        this.$message.error(this.errorMessage(error, "批量报告导出失败"));
      }).finally(() => {
        this.exporting = false;
      });
    },
    exportSingleReport(row) {
      if (!row || !row.id) {
        this.$message.warning("当前管段缺少主键，无法导出");
        return;
      }
      this.exporting = true;
      api.exportSingleLedgerReport({ segmentId: row.id }).then(response => {
        const name = "LOF-单管段-" + (row.nodeName || row.pipelineNo || row.id) + ".docx";
        this.downloadBlob(response, name);
      }).catch(error => {
        this.$message.error(this.errorMessage(error, "单管段报告导出失败"));
      }).finally(() => {
        this.exporting = false;
      });
    },
    downloadBlob(response, fileName) {
      const blob = response && response.data instanceof Blob
        ? response.data
        : new Blob([response && response.data ? response.data : response]);
      if (blob.type && blob.type.indexOf("application/json") !== -1) {
        this.$message.error("报告导出失败，请检查后端返回信息");
        return;
      }
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.style.display = "none";
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    },
    openHistory(row) {
      this.historySpanId = row.id;
      this.historyVisible = true;
      this.historyLoading = true;
      this.history = { tm01: [], tm02: [], tm05: [] };
      const params = { segmentId: row.id, current: 1, size: 100 };
      Promise.all([
        api.pageHistory(params),
        api.pageTm02History(params),
        api.pageTm05History(params)
      ]).then(results => {
        this.historyLoading = false;
        this.history = {
          tm01: this.historyRecords(results[0]),
          tm02: this.historyRecords(results[1]),
          tm05: this.historyRecords(results[2])
        };
      }).catch(error => {
        this.historyLoading = false;
        this.$message.error(this.errorMessage(error, "分析历史加载失败"));
      });
    },
    historyRecords(res) {
      return this.isSuccessCode(res && res.code) ? this.unwrapList(res.data) : [];
    },
    openVersion(moduleName, row) {
      this.historyVisible = false;
      this.$router.push({
        path: "/lof/" + moduleName,
        query: { segmentId: this.historySpanId, historyId: row.id }
      });
    },
    goAssessment(moduleName, row) {
      this.$router.push({
        path: "/lof/" + moduleName,
        query: { segmentId: row.id }
      });
    },
    kksText(row) {
      return row.segmentNo || row.nodeName || row.pipelineNo || "-";
    },
    supportRange(row) {
      const start = row.startPointName || row.startPoint || "-";
      const end = row.endPointName || row.endPoint || "-";
      return start + " → " + end;
    },
    frequencyText(row) {
      const min = row.typicalFrequencyMinHz;
      const max = row.typicalFrequencyMaxHz;
      if (min == null && max == null) return "-";
      if (min == null) return this.numberText(max, 2);
      if (max == null || Number(min) === Number(max)) return this.numberText(min, 2);
      return this.numberText(min, 2) + " ~ " + this.numberText(max, 2);
    },
    mediumTypeText(value) {
      const labels = ["单相蒸汽", "单相水", "气液两相", "多相流"];
      return value == null ? "-" : (labels[Number(value)] || "-");
    },
    analysisStatusText(value) {
      const labels = ["待分析", "已完成定性评估", "已完成定量评估", "已完成振动校核"];
      return labels[Number(value)] || "待分析";
    },
    riskMeta(level) {
      if (level == null || level === "") {
        return { text: "NA", className: "badge-na" };
      }
      const map = {
        0: { text: "Low", className: "badge-low" },
        1: { text: "Medium", className: "badge-medium" },
        2: { text: "High", className: "badge-high" }
      };
      return map[Number(level)] || { text: "NA", className: "badge-na" };
    },
    numberText(value, digits) {
      if (value == null || value === "") return "-";
      const number = Number(value);
      return isFinite(number) ? number.toFixed(digits == null ? 2 : digits) : "-";
    },
    unitText(value, unit) {
      return value == null || value === "" ? "-" : value + " " + unit;
    },
    errorMessage(error, fallback) {
      const data = error && error.response && error.response.data;
      return (data && data.msg) || (error && error.msg) || fallback;
    }
  }
};
</script>

<style scoped>
.ledger-condition-heading {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 12px;
}

.ledger-condition-heading .el-button {
  margin-left: auto;
}

.lof-ledger {
  height: calc(100vh - 90px);
  min-height: 560px;
}

.ledger-layout {
  display: flex;
  height: 100%;
  width: 100%;
}

.ledger-table-card {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.ledger-toolbar {
  gap: 12px;
  flex-wrap: wrap;
}

.ledger-actions {
  display: flex;
  gap: 6px;
}

.ledger-query-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 20px;
  padding: 12px;
  margin: 0 0 10px;
  border: 1px solid #e8edf4;
  border-radius: 8px;
  background: #fff;
}

.ledger-query-item {
  display: flex;
  align-items: center;
}

.ledger-query-label {
  flex: 0 0 auto;
  min-width: 72px;
  padding-right: 8px;
  text-align: left;
  font-size: 13px;
  color: #606266;
  white-space: nowrap;
}

.ledger-query-control {
  width: 160px;
}

.ledger-query-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.ledger-table-body {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.ledger-table-body .el-table {
  flex: 1;
}

.ledger-table-body /deep/ .el-table th,
.ledger-table-body /deep/ .el-table td {
  text-align: center;
}

/* 操作按钮与跨距共用同一行，避免独立固定列在换行、缩放和滚动后错位。
   工况弹窗挂在 body 下，单独限定其表格范围。 */
.ledger-table-body /deep/ .el-table .ledger-operations,
.ledger-conditions-table /deep/ .ledger-operations {
  position: sticky;
  right: 0;
  z-index: 2;
  background-color: #fff;
  box-shadow: -4px 0 8px -4px rgba(30, 55, 83, 0.22);
}

.ledger-table-body /deep/ .el-table th.ledger-operations,
.ledger-conditions-table /deep/ th.ledger-operations {
  background-color: #f5f7fa;
}

.ledger-table-body /deep/ .el-table th.is-sortable > .cell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  word-break: keep-all;
}

.ledger-table-body /deep/ .el-table th.is-sortable .caret-wrapper {
  flex: 0 0 auto;
  height: 24px;
}

.ledger-pagination {
  padding-top: 14px;
  text-align: right;
}

.ledger-drawer-body {
  padding: 0 20px 24px;
}

.ledger-detail-section + .ledger-detail-section {
  margin-top: 20px;
}

.ledger-detail-section-title,
.ledger-component-group-title {
  margin: 0 0 10px;
  color: #26384a;
  font-size: 15px;
  font-weight: 600;
}

.ledger-component-group + .ledger-component-group {
  margin-top: 14px;
}

.ledger-empty-state {
  min-height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  border: 1px dashed #d9e0e8;
  border-radius: 6px;
  color: #8a96a3;
  font-size: 13px;
  background: #fafbfd;
}

.ledger-component-group-title {
  font-size: 13px;
  color: #536579;
}

.ledger-detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.ledger-detail-item {
  padding: 10px 12px;
  border: 1px solid #e0e4ea;
  border-radius: 6px;
}

.ledger-detail-label {
  color: #5f6b7a;
  font-size: 12px;
}

.ledger-detail-value {
  margin-top: 4px;
  color: #1a202c;
  font-size: 14px;
  word-break: break-word;
}

.ledger-missing {
  color: #d32f2f;
  border-left-color: #d32f2f;
  background: #ffebee;
}

/* 查询栏按可用宽度换行，给表体保留可滚动的高度，避免小窗口裁掉底部行。 */
@media (max-width: 1200px) {
  .ledger-actions {
    flex-wrap: wrap;
  }

  .ledger-pagination {
    overflow-x: auto;
  }
}

@media (max-width: 760px) {
  .ledger-table-body /deep/ .el-table .ledger-operations {
    position: static;
    box-shadow: none;
  }
}
</style>

<style>
.ledger-edit-dialog {
  border-radius: 8px;
}

.ledger-edit-dialog .el-dialog__header {
  padding: 0 28px;
}

.ledger-edit-dialog .el-dialog__body {
  padding: 18px 28px 4px;
  overflow-x: hidden;
}

.ledger-edit-dialog .el-dialog__footer {
  padding: 8px 28px 18px;
}

.ledger-edit-form .ledger-edit-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  column-gap: 28px;
}

.ledger-edit-form .col-2 {
  grid-column: span 3;
}

.ledger-edit-form .col-3 {
  grid-column: span 2;
}

.ledger-edit-form .el-form-item {
  margin-bottom: 14px;
}

.ledger-edit-form .el-form-item__label {
  white-space: nowrap;
}

.ledger-edit-form .el-form-item__content {
  min-width: 0;
}

.ledger-edit-form .el-input,
.ledger-edit-form .el-select,
.ledger-edit-form .el-input-number {
  width: 100%;
}

.ledger-edit-form .el-input-number .el-input__inner {
  padding-right: 12px;
  padding-left: 12px;
  text-align: left;
}
</style>
