<template>
  <div class="directory-detail" v-loading="loading">
    <div class="detail-topbar">
      <div class="detail-crumb">
        <span>{{ $t("lang.pipe_data_manage") }}</span>
        <i class="el-icon-arrow-right crumb-sep"></i>
        <span>{{ $t("lang.pipe_database") }}</span>
        <i class="el-icon-arrow-right crumb-sep"></i>
        <span class="crumb-current">{{ $t("lang.add_edit_component") }}</span>
      </div>
      <div class="detail-top-actions">
        <span v-if="false" class="save-status">{{ $t("lang.pending_save") }}</span>
        <el-button size="small" @click="$emit('back')">{{
          $t("cm.cancel")
        }}</el-button>
        <el-button
          type="primary"
          size="small"
          :loading="saving"
          :disabled="saving || uploadingImages > 0"
          @click="onSaveClick"
          >{{ $t("cm.save") }}</el-button
        >
      </div>
    </div>

    <div class="detail-head-card">
      <div class="detail-head-left">
        <h2>{{ $t("lang.pipe_detail") }}</h2>
      </div>
      <div class="detail-head-actions">
        <el-button type="primary" size="small" @click="viewModel">{{
          $t("lang.view_model")
        }}</el-button>
      </div>
    </div>

    <div
      class="detail-body-card"
      :class="{ 'is-fill-tab': activeTab === 'sap' }"
    >
      <el-tabs v-model="activeTab" class="detail-tabs">
        <el-tab-pane name="detail">
          <span slot="label" class="tab-with-icon">
            <tab-svg name="file-text"></tab-svg>
            {{ $t("lang.screen_tab_basic") }}
          </span>
          <div class="section-block">
            <div class="section-title">{{ $t("lang.basic_identity") }}</div>
            <el-row :gutter="24" class="form-grid">
              <el-col
                :span="8"
                v-for="item in visibleBasicIdentityFields"
                :key="item.key"
              >
                <div class="field">
                  <label>
                    {{ $t(item.label) }}
                    <span v-if="item.required" class="req">*</span>
                  </label>
                  <el-select
                    v-if="item.type === 'select'"
                    v-model="form[item.key]"
                    size="small"
                    :clearable="!item.disabled"
                    :disabled="!!item.disabled"
                  >
                    <el-option
                      v-for="opt in getFieldOptions(item)"
                      :key="opt.key || String(opt.value)"
                      :label="opt.label"
                      :value="opt.value"
                    ></el-option>
                  </el-select>
                  <el-input v-input-check="{ maxLength: item.maxLength, maxBytes: item.maxBytes }"
                    v-else
                    v-model="form[item.key]"
                    size="small"
                    :placeholder="item.placeholder || ''"
                    :disabled="!!item.disabled"
                   :maxlength="item.maxLength"></el-input>
                </div>
              </el-col>
            </el-row>
          </div>

          <div v-if="componentLibraryFields.length" class="section-block component-library-section">
            <div class="component-library-heading">
              <div class="section-title">{{ componentLibrary.label }}基本信息</div>
              <el-button
                v-if="componentLibraryEditableFields.length"
                size="mini"
                :disabled="componentSaving"
                @click="openComponentEditor"
              >编辑可维护字段</el-button>
            </div>
            <el-row :gutter="24" class="form-grid">
              <el-col
                :span="field.wide ? 24 : 8"
                v-for="field in componentLibraryFields"
                :key="'component-' + field.prop"
              >
                <div class="field component-library-field">
                  <label>{{ field.label }}</label>
                  <span class="component-library-value">{{ formatComponentField(field) }}</span>
                </div>
              </el-col>
            </el-row>
          </div>

          <div v-if="!isSupportComponent" class="section-block">
            <div class="section-title">{{ $t("lang.location_belong") }}</div>
            <el-row :gutter="24" class="form-grid">
              <el-col
                :span="8"
                v-for="item in locationFields"
                :key="item.key"
              >
                <div class="field">
                  <label>{{ $t(item.label) }}</label>
                  <el-input v-input-check="{ maxLength: item.maxLength, maxBytes: item.maxBytes }"
                    v-model="form[item.key]"
                    size="small"
                    :placeholder="item.placeholder || ''"
                   :maxlength="item.maxLength"></el-input>
                </div>
              </el-col>
            </el-row>
          </div>

          <div class="section-block">
            <div v-if="!isSupportComponent" class="section-title">{{ $t("lang.hierarchy_locate") }}</div>
            <div v-else class="section-title">附件与私有属性</div>
            <el-row v-if="!isSupportComponent" :gutter="24" class="form-grid">
              <el-col
                :span="8"
                v-for="item in hierarchyFields"
                :key="item.key"
              >
                <div class="field">
                  <label>{{ $t(item.label) }}</label>
                  <el-input v-input-check="{ maxLength: item.maxLength, maxBytes: item.maxBytes }"
                    v-model="form[item.key]"
                    size="small"
                    :placeholder="item.placeholder || ''"
                   :maxlength="item.maxLength"></el-input>
                </div>
              </el-col>
            </el-row>

            <div class="private-panel">
              <div class="sub-label">{{ $t("lang.private_attrs") }}</div>
              <div class="private-table-wrap">
                <el-table
                  :data="privateAttrs"
                  class="private-table"
                  size="small"
                  :empty-text="$t('cm.nodata')"
                >
                  <el-table-column
                    :label="$t('lang.attr_name')"
                    min-width="200"
                  >
                    <template slot-scope="scope">
                      <el-input v-input-check="{ maxLength: 128 }"
                        v-model="scope.row.name"
                        @blur="checkPrivateAttributeNames"
                        size="small"
                        placeholder="key"
                       maxlength="128"></el-input>
                    </template>
                  </el-table-column>
                  <el-table-column
                    :label="$t('lang.attr_value')"
                    min-width="200"
                  >
                    <template slot-scope="scope">
                      <el-input v-input-check="{ maxLength: 20000, kind: 'multiline' }"
                        v-model="scope.row.value"
                        type="textarea"
                        :autosize="{ minRows: 1, maxRows: 6 }"
                        size="small"
                        placeholder="value"
                        maxlength="20000"
                        show-word-limit></el-input>
                    </template>
                  </el-table-column>
                  <el-table-column
                    :label="$t('cm.operate')"
                    width="88"
                    align="center"
                  >
                    <template slot-scope="scope">
                      <el-button
                        type="text"
                        size="small"
                        class="delete-link"
                        @click="removePrivateAttr(scope.$index)"
                        >{{ $t("cm.delete") }}</el-button
                      >
                    </template>
                  </el-table-column>
                </el-table>
              </div>
              <el-button
                size="small"
                icon="el-icon-plus"
                class="add-attr-btn"
                @click="addPrivateAttr"
                >{{ $t("lang.add_private_attr") }}</el-button
              >

              <div class="image-panel">
                <div class="sub-label">{{ $t("lang.image_upload_path") }}</div>
                <div class="image-list">
                  <div
                    class="image-thumb is-empty"
                    v-if="!imagePreviews.length"
                  >
                    <i class="el-icon-picture-outline"></i>
                    <span>{{ $t("lang.example_image") }} 1</span>
                  </div>
                  <div
                    class="image-thumb"
                    v-for="(img, idx) in imagePreviews"
                    :key="img.id || idx"
                  >
                    <img v-if="img.url" :src="img.url" alt="" />
                    <span v-else>{{ img.name }}</span>
                    <i class="el-icon-close" @click="removeImage(idx)"></i>
                  </div>
                </div>
                <div class="image-actions">
                  <input
                    ref="imageInput"
                    type="file"
                    accept="image/*"
                    multiple
                    class="hidden-file"
                    @change="onImageFiles"
                  />
                  <div class="file-picker" @click="triggerImageInput">
                    <el-button size="small" icon="el-icon-upload2">{{
                      $t("lang.select_file")
                    }}</el-button>
                    <span class="file-hint">{{ imageFileHint }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div v-if="!isSupportComponent" class="section-block">
            <div class="section-title">{{ $t("lang.run_condition") }}</div>
            <el-row :gutter="24" class="form-grid">
              <el-col
                :span="8"
                v-for="item in technicalFields"
                :key="item.key"
              >
                <div class="field">
                  <label>{{ $t(item.label) }}</label>
                  <el-input v-input-check="{ maxLength: item.maxLength, maxBytes: item.maxBytes }"
                    v-if="item.key !== 'material'"
                    v-model="form[item.key]"
                    size="small"
                   :maxlength="item.maxLength"></el-input>
                  <div v-else class="material-match-field">
                    <el-input v-input-check="{ maxLength: item.maxLength, maxBytes: item.maxBytes }"
                      v-model="form[item.key]"
                      size="small"
                      @keyup.enter.native="queryMaterialMatches"
                     :maxlength="item.maxLength"></el-input>
                    <el-button
                      type="primary"
                      size="small"
                      :loading="materialMatchLoading"
                      @click="queryMaterialMatches"
                    >匹配材料库</el-button>
                  </div>
                </div>
              </el-col>
            </el-row>
          </div>
          <div class="section-block">
            <div class="section-title">{{ $t("lang.status_source") }}</div>
            <el-row :gutter="24" class="form-grid">
              <el-col :span="8">
                <div class="field">
                  <label>{{ $t("lang.update_time") }}</label>
                  <el-input
                    :value="form.modifyDate"
                    size="small"
                    disabled
                  ></el-input>
                </div>
              </el-col>
            </el-row>
          </div>
          <div
            v-if="!isSupportComponent"
            class="section-block"
            v-for="section in lofSections"
            :key="section.title"
          >
            <div class="section-title">{{ $t(section.title) }}</div>
            <el-row :gutter="24" class="form-grid">
              <el-col
                :span="item.span || 8"
                v-for="item in section.fields"
                :key="section.title + '-' + item.key"
              >
                <div class="field">
                  <label>{{ $t(item.label) }}</label>
                  <el-select
                    v-if="item.type === 'select'"
                    v-model="form[item.key]"
                    size="small"
                    clearable
                  >
                    <el-option
                      v-for="opt in getFieldOptions(item)"
                      :key="item.key + '-' + String(opt.value)"
                      :label="opt.label"
                      :value="opt.value"
                    ></el-option>
                  </el-select>
                  <el-input v-input-check="{ maxLength: item.maxLength, maxBytes: item.maxBytes, kind: 'multiline' }"
                    v-else-if="item.type === 'textarea'"
                    type="textarea"
                    :rows="3"
                    v-model="form[item.key]"
                    :placeholder="item.placeholder || ''"
                   :maxlength="item.maxLength"></el-input>
                  <el-input v-input-check="{ maxLength: item.maxLength, maxBytes: item.maxBytes }"
                    v-else
                    v-model="form[item.key]"
                    size="small"
                    :type="item.type === 'number' ? 'number' : 'text'"
                    :placeholder="item.placeholder || ''"
                   :maxlength="item.maxLength"></el-input>
                  <div v-if="lofParameterErrors[item.key]" class="lof-parameter-error" role="alert">{{ lofParameterErrors[item.key] }}</div>
                </div>
              </el-col>
            </el-row>
          </div>
        </el-tab-pane>

        <el-tab-pane name="related">
          <span slot="label" class="tab-with-icon">
            <tab-svg name="link"></tab-svg>
            {{ usesSpanMembership ? "所属跨距" : $t("lang.tab_related_segment") }}
          </span>
          <div v-if="usesSpanMembership" class="section-block">
            <div class="section-title">所属跨距</div>
            <el-table :data="spanMembershipRows" border size="small" empty-text="暂无已确认的跨距关联">
              <el-table-column prop="segmentNo" label="跨距编号" min-width="140"></el-table-column>
              <el-table-column prop="nodeName" label="元件名称" min-width="200"></el-table-column>
            </el-table>
            <div class="relate-hint">按三维台账的跨距元件关系显示，设备和小支管信息库共用此关联。</div>
          </div>
          <div v-else class="section-block">
            <div class="section-title">{{ $t("lang.related_segment_list") }}</div>
            <div class="toolbar-row">
              <el-input v-input-check="{ maxLength: 255 }"
                v-model="segmentKeyword"
                size="small"
                clearable
                prefix-icon="el-icon-search"
                :placeholder="$t('lang.search_segment_placeholder')"
                class="toolbar-search"
               maxlength="255"></el-input>
              <el-select
                v-model="segmentTypeFilter"
                size="small"
                class="toolbar-select"
              >
                <el-option
                  :label="$t('lang.all_types')"
                  value=""
                ></el-option>
                <el-option
                  v-for="opt in relationTypeOptions"
                  :key="opt.value"
                  :label="opt.label"
                  :value="opt.value"
                ></el-option>
              </el-select>
              <el-button
                size="small"
                icon="el-icon-plus"
                class="ml-auto"
                @click="addSegment"
                >{{ $t("lang.add_segment") }}</el-button
              >
            </div>
            <el-table
              :data="filteredSegments"
              border
              size="small"
              :empty-text="$t('cm.nodata')"
              @selection-change="onSegmentSelectionChange"
            >
              <el-table-column type="selection" width="46"></el-table-column>
              <el-table-column
                :label="$t('lang.segment_no')"
                min-width="130"
              >
                <template slot-scope="scope">
                  <el-input v-input-check="{ maxLength: 255 }" v-model="scope.row.segmentNo" size="mini" maxlength="255"></el-input>
                </template>
              </el-table-column>
              <el-table-column
                :label="$t('lang.segment_name')"
                min-width="140"
              >
                <template slot-scope="scope">
                  <el-input v-input-check="{ maxLength: 255 }" v-model="scope.row.segmentName" size="mini" maxlength="255"></el-input>
                </template>
              </el-table-column>
              <el-table-column
                :label="$t('lang.segment_start')"
                min-width="120"
              >
                <template slot-scope="scope">
                  <el-input v-input-check="{ maxLength: 255, maxBytes: 255 }" v-model="scope.row.startPoint" size="mini" maxlength="255"></el-input>
                </template>
              </el-table-column>
              <el-table-column
                :label="$t('lang.segment_end')"
                min-width="120"
              >
                <template slot-scope="scope">
                  <el-input v-input-check="{ maxLength: 255, maxBytes: 255 }" v-model="scope.row.endPoint" size="mini" maxlength="255"></el-input>
                </template>
              </el-table-column>
              <el-table-column
                :label="$t('lang.relation_type')"
                min-width="120"
              >
                <template slot-scope="scope">
                  <el-select v-model="scope.row.relationType" size="mini">
                    <el-option
                      v-for="opt in relationTypeOptions"
                      :key="opt.value"
                      :label="opt.label"
                      :value="opt.value"
                    ></el-option>
                  </el-select>
                </template>
              </el-table-column>
              <el-table-column
                :label="$t('lang.data_integrity')"
                min-width="110"
              >
                <template slot-scope="scope">
                  <el-select v-model="scope.row.integrity" size="mini">
                    <el-option
                      v-for="opt in integrityOptions"
                      :key="opt.value"
                      :label="opt.label"
                      :value="opt.value"
                    ></el-option>
                  </el-select>
                </template>
              </el-table-column>
              <el-table-column
                :label="$t('lang.relation_status')"
                min-width="110"
              >
                <template slot-scope="scope">
                  <el-select v-model="scope.row.status" size="mini">
                    <el-option
                      v-for="opt in relationStatusOptions"
                      :key="opt.value"
                      :label="opt.label"
                      :value="opt.value"
                    ></el-option>
                  </el-select>
                </template>
              </el-table-column>
              <el-table-column
                :label="$t('cm.operate')"
                width="80"
                align="center"
                fixed="right"
              >
                <template slot-scope="scope">
                  <el-button
                    type="text"
                    size="small"
                    class="cud-common-operate-delete"
                    @click="removeSegment(scope.row)"
                    >{{ $t("lang.remove_item") }}</el-button
                  >
                </template>
              </el-table-column>
            </el-table>
            <div class="batch-bar">
              <span>{{ $t("lang.selected_count") }} {{ selectedSegments.length }}</span>
              <div>
                <el-button type="primary" size="small" @click="batchConfirmSegments">{{
                  $t("lang.batch_confirm")
                }}</el-button>
                <el-button size="small" @click="batchRemoveSegments">{{
                  $t("lang.batch_remove")
                }}</el-button>
              </div>
            </div>
            <div class="relate-hint">{{ $t("lang.relate_hint") }}</div>
          </div>
        </el-tab-pane>

        <el-tab-pane name="maintenance">
          <span slot="label" class="tab-with-icon">
            <tab-svg name="wrench"></tab-svg>
            {{ $t("lang.maintenance_records") }}
          </span>
          <div class="section-block">
            <div class="section-title">{{ $t("lang.maintenance_records") }}</div>
            <div class="stat-grid">
              <div class="mini-stat">
                <p>{{ $t("lang.maintenance_total") }}</p>
                <strong>{{ maintenanceStats.total }}</strong>
              </div>
              <div class="mini-stat">
                <p>{{ $t("lang.last_maintenance_date") }}</p>
                <strong>{{ maintenanceStats.lastDate }}</strong>
              </div>
              <div class="mini-stat">
                <p>{{ $t("lang.next_plan_maintenance") }}</p>
                <strong>{{ maintenanceStats.nextDate }}</strong>
              </div>
              <div class="mini-stat">
                <p>{{ $t("lang.abnormal_count") }}</p>
                <strong class="danger">{{ maintenanceStats.abnormal }}</strong>
              </div>
            </div>
            <div class="toolbar-row filter-row">
              <div class="field compact">
                <label>{{ $t("lang.start_date") }}</label>
                <el-date-picker v-input-check="{ maxLength: 32 }"
                  v-model="maintenanceQuery.startDate"
                  type="date"
                  size="small"
                  value-format="yyyy-MM-dd"
                ></el-date-picker>
              </div>
              <div class="field compact">
                <label>{{ $t("lang.end_date") }}</label>
                <el-date-picker v-input-check="{ maxLength: 32 }"
                  v-model="maintenanceQuery.endDate"
                  type="date"
                  size="small"
                  value-format="yyyy-MM-dd"
                ></el-date-picker>
              </div>
              <div class="field compact">
                <label>{{ $t("lang.maintenance_round") }}</label>
                <el-input v-input-check="{ maxLength: 128 }"
                  v-model="maintenanceQuery.round"
                  size="small"
                  :placeholder="$t('lang.round_placeholder')"
                 maxlength="128"></el-input>
              </div>
              <div class="field compact">
                <label>{{ $t("lang.status") }}</label>
                <el-select v-model="maintenanceQuery.status" size="small">
                  <el-option :label="$t('lang.all_option')" value=""></el-option>
                  <el-option
                    v-for="opt in maintenanceStatusOptions"
                    :key="opt.value"
                    :label="opt.label"
                    :value="opt.value"
                  ></el-option>
                </el-select>
              </div>
              <div class="filter-actions">
                <el-button type="primary" size="small" @click="applyMaintenanceFilter">{{
                  $t("cm.query")
                }}</el-button>
                <el-button size="small" @click="resetMaintenanceFilter">{{
                  $t("cm.reset")
                }}</el-button>
              </div>
            </div>
            <el-table
              :data="filteredMaintenance"
              border
              size="small"
              :empty-text="$t('cm.nodata')"
            >
              <el-table-column type="selection" width="46"></el-table-column>
              <el-table-column
                :label="$t('lang.maintenance_date')"
                prop="date"
                min-width="110"
              ></el-table-column>
              <el-table-column
                :label="$t('lang.maintenance_round')"
                prop="round"
                min-width="100"
              ></el-table-column>
              <el-table-column
                :label="$t('lang.inspect_content')"
                prop="content"
                min-width="140"
                show-overflow-tooltip
              ></el-table-column>
              <el-table-column
                :label="$t('lang.inspect_items')"
                prop="items"
                min-width="120"
                show-overflow-tooltip
              ></el-table-column>
              <el-table-column
                :label="$t('lang.inspect_method')"
                prop="method"
                min-width="110"
              ></el-table-column>
              <el-table-column
                :label="$t('lang.defect_desc')"
                prop="defect"
                min-width="120"
                show-overflow-tooltip
              ></el-table-column>
              <el-table-column
                :label="$t('lang.handle_status')"
                prop="handleStatus"
                min-width="110"
              ></el-table-column>
              <el-table-column
                :label="$t('lang.reinspect_after')"
                prop="reinspect"
                min-width="120"
                show-overflow-tooltip
              ></el-table-column>
              <el-table-column
                :label="$t('lang.report_no')"
                prop="reportNo"
                min-width="120"
              ></el-table-column>
              <el-table-column
                :label="$t('lang.measured_load')"
                prop="measuredLoad"
                min-width="120"
              ></el-table-column>
              <el-table-column
                :label="$t('lang.measured_scale')"
                prop="measuredScale"
                min-width="120"
              ></el-table-column>
              <el-table-column
                :label="$t('lang.status')"
                min-width="90"
              >
                <template slot-scope="scope">
                  <span :class="['status-tag', statusClass(scope.row.status)]">{{
                    scope.row.status || "/"
                  }}</span>
                </template>
              </el-table-column>
              <el-table-column
                :label="$t('lang.maintenance_unit')"
                prop="unit"
                min-width="110"
              ></el-table-column>
              <el-table-column
                :label="$t('lang.sign_name')"
                prop="sign"
                min-width="80"
              ></el-table-column>
              <el-table-column
                :label="$t('cm.operate')"
                width="120"
                align="center"
                fixed="right"
              >
                <template slot-scope="scope">
                  <el-button
                    type="text"
                    size="small"
                    class="cud-common-operate-edit"
                    @click="editMaintenance(scope.row)"
                    >{{ $t("cm.edit") }}</el-button
                  >
                  <el-button
                    type="text"
                    size="small"
                    class="cud-common-operate-delete"
                    @click="removeMaintenance(scope.row)"
                    >{{ $t("cm.delete") }}</el-button
                  >
                </template>
              </el-table-column>
            </el-table>
          </div>

          <div class="section-block">
            <div class="section-title">{{ $t("lang.add_maintenance") }}</div>
            <el-row :gutter="24" class="form-grid">
              <el-col :span="6">
                <div class="field">
                  <label>{{ $t("lang.maintenance_date") }}</label>
                  <el-date-picker v-input-check="{ maxLength: 32 }"
                    v-model="maintenanceForm.date"
                    type="date"
                    size="small"
                    value-format="yyyy-MM-dd"
                  ></el-date-picker>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="field">
                  <label>{{ $t("lang.maintenance_round") }}</label>
                  <el-input v-input-check="{ maxLength: 128 }" v-model="maintenanceForm.round" size="small" maxlength="128"></el-input>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="field">
                  <label>{{ $t("lang.report_no") }}</label>
                  <el-input v-input-check="{ maxLength: 128 }" v-model="maintenanceForm.reportNo" size="small" maxlength="128"></el-input>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="field">
                  <label>{{ $t("lang.status") }}</label>
                  <el-select v-model="maintenanceForm.status" size="small">
                    <el-option
                      v-for="opt in maintenanceStatusOptions"
                      :key="opt.value"
                      :label="opt.label"
                      :value="opt.value"
                    ></el-option>
                  </el-select>
                </div>
              </el-col>
              <el-col :span="12">
                <div class="field">
                  <label>{{ $t("lang.inspect_items_multi") }}</label>
                  <el-checkbox-group
                    v-model="maintenanceForm.itemList"
                    class="check-group"
                  >
                    <el-checkbox
                      v-for="opt in inspectItemOptions"
                      :key="opt"
                      :label="opt"
                      >{{ opt }}</el-checkbox
                    >
                  </el-checkbox-group>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="field">
                  <label>{{ $t("lang.inspect_method") }}</label>
                  <el-select v-model="maintenanceForm.method" size="small" clearable>
                    <el-option
                      v-for="opt in inspectMethodOptions"
                      :key="opt"
                      :label="opt"
                      :value="opt"
                    ></el-option>
                  </el-select>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="field">
                  <label>{{ $t("lang.handle_status") }}</label>
                  <el-select v-model="maintenanceForm.handleStatus" size="small">
                    <el-option
                      v-for="opt in handleStatusOptions"
                      :key="opt"
                      :label="opt"
                      :value="opt"
                    ></el-option>
                  </el-select>
                </div>
              </el-col>
              <el-col :span="12">
                <div class="field">
                  <label>{{ $t("lang.defect_desc") }}</label>
                  <el-input v-input-check="{ maxLength: 1000, kind: 'multiline' }"
                    v-model="maintenanceForm.defect"
                    size="small"
                    :placeholder="$t('lang.defect_placeholder')"
                   maxlength="1000"></el-input>
                </div>
              </el-col>
              <el-col :span="12">
                <div class="field">
                  <label>{{ $t("lang.reinspect_after") }}</label>
                  <el-input v-input-check="{ maxLength: 1000, kind: 'multiline' }"
                    v-model="maintenanceForm.reinspect"
                    size="small"
                    :placeholder="$t('lang.reinspect_placeholder')"
                   maxlength="1000"></el-input>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="field">
                  <label>{{ $t("lang.measured_load") }}</label>
                  <el-input v-input-check="{ maxLength: 32 }" v-model="maintenanceForm.measuredLoad" size="small" maxlength="32"></el-input>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="field">
                  <label>{{ $t("lang.measured_scale") }}</label>
                  <el-input v-input-check="{ maxLength: 32 }" v-model="maintenanceForm.measuredScale" size="small" maxlength="32"></el-input>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="field">
                  <label>{{ $t("lang.maintenance_unit") }}</label>
                  <el-input v-input-check="{ maxLength: 128 }" v-model="maintenanceForm.unit" size="small" maxlength="128"></el-input>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="field">
                  <label>{{ $t("lang.sign_name") }}</label>
                  <el-input v-input-check="{ maxLength: 128 }" v-model="maintenanceForm.sign" size="small" maxlength="128"></el-input>
                </div>
              </el-col>
              <el-col :span="24">
                <div class="field">
                  <label>{{ $t("lang.inspect_content") }}</label>
                  <el-input v-input-check="{ maxLength: 1000, kind: 'multiline' }"
                    type="textarea"
                    :rows="3"
                    v-model="maintenanceForm.content"
                    :placeholder="$t('lang.inspect_content_placeholder')"
                   maxlength="1000"></el-input>
                </div>
              </el-col>
            </el-row>
            <div class="form-actions">
              <el-button type="primary" size="small" @click="saveMaintenance">{{
                $t("lang.save_record")
              }}</el-button>
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane name="monitor" lazy>
          <span slot="label" class="tab-with-icon">
            <tab-svg name="activity"></tab-svg>
            {{ $t("lang.tab_monitor") }}
          </span>
          <online-monitor
            :key="'dir-' + directoryId"
            :active="activeTab === 'monitor'"
            :point-keyword="form.nodeName"
            :extra-keyword="form.nodeName"
          ></online-monitor>
        </el-tab-pane>
        <el-tab-pane name="sap">
          <span slot="label" class="tab-with-icon">
            <tab-svg name="related-list"></tab-svg>
            {{ $t("lang.screen_tab_related") }}
          </span>
          <sap-related-data
            v-if="activeTab === 'sap' && !loading"
            stretch
            :node-name="detail.nodeName || ''"
          ></sap-related-data>
        </el-tab-pane>
      </el-tabs>
    </div>
    <el-dialog
      title="选择材料库记录"
      :visible="materialMatchVisible"
      @update:visible="onMaterialMatchVisibilityChange"
      width="960px"
      append-to-body
    >
      <div class="material-match-tip">
        匹配关键词：{{ materialMatchKeyword }}。选择后参数会回填到当前表单，请继续点击页面顶部“保存”。
      </div>
      <el-table
        :data="materialMatchResults"
        border
        size="small"
        max-height="480"
        @row-click="applyMaterialMatch"
      >
        <el-table-column prop="materialGrade" label="材料牌号" min-width="130" show-overflow-tooltip></el-table-column>
        <el-table-column prop="subcategory" label="材料子类" min-width="130" show-overflow-tooltip></el-table-column>
        <el-table-column prop="category" label="材料大类" min-width="110" show-overflow-tooltip></el-table-column>
        <el-table-column prop="unsNo" label="UNS编号" min-width="110" show-overflow-tooltip></el-table-column>
        <el-table-column prop="productForm" label="产品形式" min-width="100" show-overflow-tooltip></el-table-column>
        <el-table-column prop="yieldStrength" label="屈服强度(MPa)" width="125"></el-table-column>
        <el-table-column prop="elasticModulus" label="弹性模量(Pa)" width="120"></el-table-column>
        <el-table-column label="操作" width="80" fixed="right" align="center">
          <template slot-scope="scope">
            <el-button type="text" size="small" @click.stop="applyMaterialMatch(scope.row)">选择</el-button>
          </template>
        </el-table-column>
      </el-table>
      <span slot="footer">
        <el-button size="small" @click="cancelMaterialMatches">取消</el-button>
      </span>
    </el-dialog>
    <el-dialog
      v-if="componentLibrary"
      :title="'编辑' + componentLibrary.label + '信息'"
      :visible.sync="componentEditorVisible"
      width="900px"
      append-to-body
      :close-on-click-modal="false"
      :close-on-press-escape="!componentSaving"
    >
      <el-form :model="componentEditForm" label-position="top" size="small">
        <el-row :gutter="22">
          <el-col
            v-for="field in componentLibraryEditableFields"
            :key="'component-edit-' + field.prop"
            :span="field.wide ? 24 : 8"
          >
            <el-form-item :label="field.label">
              <el-select
                v-if="componentFieldOptions(field).length"
                v-model="componentEditForm[field.prop]"
                clearable
                placeholder="未维护"
              >
                <el-option
                  v-for="option in componentFieldOptions(field)"
                  :key="option.value"
                  :label="option.label"
                  :value="option.value"
                ></el-option>
              </el-select>
              <el-input
                v-else
                v-model="componentEditForm[field.prop]"
                :type="field.wide ? 'textarea' : 'text'"
                :rows="field.wide ? 3 : undefined"
                :maxlength="field.maxLength || 255"
                v-input-check="componentInputRule(field)"
                :placeholder="field.placeholder || '未维护'"
              ></el-input>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <div slot="footer">
        <el-button size="small" :disabled="componentSaving" @click="componentEditorVisible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="componentSaving" @click="saveComponentFields">保存</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { componentLofSections, emptyLofDetailFields, lofDetailPayload } from "@/modules/drafts/components/lofDetailFields";
import COMPONENT_LIBRARIES, { equipmentFields } from "@/modules/dataLibrary/componentLibraryFields";
import createComponentInfoApi from "@/modules/dataLibrary/api/componentInfo";
import weldInfoApi from "@/modules/dataLibrary/api/weld";
import pipelineLibraryApi from "@/modules/lof/api/pipelineLibrary";
import supportApi from "@/modules/fupport/api";
import api from "../api";
import OnlineMonitor from "@/modules/onlineMonitor/OnlineMonitor.vue";
import SapRelatedData from "./SapRelatedData.vue";
import { authenticatedPreviewMixin } from "@/utils/directFileAccess";
import { frequencySupportOptions, readFrequencyParams, writeFrequencyParams } from "../naturalFrequency";
import { getEquipmentCodeOptions } from "@/constant/equipmentCode";
import { debounce } from "@/utils/funcUtil";
import { lofDetailValidationErrors, validateLofDetailParameters } from "@/modules/drafts/components/lofDetailValidation";
import { validateInputText } from "@/utils/inputValidation";
import {
  getComponentTypeItem,
  getComponentTypeLabel,
  getComponentTypeOptions
} from "@/constant/componentType";

const PIPE_LOF_TYPES = [0, 1, 2, 3];
const RIGID_LOF_TYPES = [5, 6, 7, 8, 9, 10, 11, 12];
const WELD_LOF_TYPE = 4;
const THERMOWELL_LOF_TYPE = 13;
const COMPONENT_LIBRARY_TYPES = {
  support: [20],
  pipeline: [0],
  weld: [4],
  valve: [5, 6, 7, 8, 9, 10, 24],
  orifice: [11],
  equipment: [13, 14, 18, 19, 25, 26],
  smallBranch: [22, 23]
};
const DIRECTORY_COMPONENT_LIBRARIES = Object.assign({}, COMPONENT_LIBRARIES, {
  pipeline: {
    label: "管道",
    editableProps: [
      "outerDiameterMm", "wallThicknessMm", "nominalWallThicknessMm", "wallScheduleCode", "materialGrade",
      "operatingTemperatureC", "operatingPressureMpa", "pressureBasisCode", "fluidPhaseCode", "workingMedium",
      "fluidDensityKgM3", "massFlowKgS", "dynamicViscosityPaS", "sourceRemark"
    ],
    fields: [
      { prop: "outerDiameterMm", label: "外径Dext(mm)", numeric: true },
      { prop: "wallThicknessMm", label: "壁厚T(mm)", numeric: true },
      { prop: "nominalWallThicknessMm", label: "公称壁厚(mm)", numeric: true },
      { prop: "wallScheduleCode", label: "壁厚等级Sch编码", options: [] },
      { prop: "materialGrade", label: "材料牌号", maxLength: 100 },
      { prop: "isDuplexSteel", label: "管道材料是否为双相钢", readonly: true, options: [
        { value: 0, label: "否" }, { value: 1, label: "是" }
      ] },
      { prop: "materialCategory", label: "材料类型", readonly: true },
      { prop: "fatigueLimitMpa", label: "材料常温疲劳极限(MPa)", readonly: true, numeric: true },
      { prop: "operatingTemperatureC", label: "运行温度TP(℃)", numeric: true },
      { prop: "operatingPressureMpa", label: "运行压力P(MPa)", numeric: true },
      { prop: "pressureBasisCode", label: "压力基准编码", options: [
        { value: 0, label: "表压" }, { value: 1, label: "绝压" }
      ] },
      { prop: "fluidPhaseCode", label: "介质相态编码", options: [
        { value: 0, label: "液体" }, { value: 1, label: "气体" }, { value: 2, label: "两相" }
      ] },
      { prop: "workingMedium", label: "工作介质或组分", maxLength: 128 },
      { prop: "fluidDensityKgM3", label: "介质密度(kg/m³)", numeric: true },
      { prop: "massFlowKgS", label: "质量流量(kg/s)", numeric: true },
      { prop: "innerDiameterMm", label: "内径Dint(mm)", readonly: true, numeric: true },
      { prop: "flowAreaMm2", label: "流通面积A(mm²)", readonly: true, numeric: true },
      { prop: "operatingVelocityMs", label: "运行流速(m/s)", readonly: true, numeric: true },
      { prop: "fluidKineticEnergy", label: "流体动能ρv²", readonly: true, numeric: true },
      { prop: "dynamicViscosityPaS", label: "动力粘度系数(Pa·s)", numeric: true },
      { prop: "sourceRemark", label: "来源与待核说明", wide: true, maxLength: 2000 }
    ]
  },
  weld: {
    label: "焊缝",
    fields: [
      { prop: "weldCode", label: "焊缝编码", maxLength: 128 },
      { prop: "discontinuityName", label: "不连续点名称", maxLength: 255 },
      { prop: "weldType", label: "焊缝类型", maxLength: 128 },
      { prop: "weldCategory", label: "焊接形式", maxLength: 128 },
      { prop: "stressConcentrationFactor", label: "应力集中系数", numeric: true },
      { prop: "fatigueLevel", label: "疲劳等级", maxLength: 128 },
      { prop: "visualDefectStandard", label: "目视巡检缺陷参考标准", wide: true, maxLength: 500 },
      { prop: "branchOuterDiameter", label: "支管外径(mm)", numeric: true },
      { prop: "branchThickness", label: "支管壁厚(mm)", numeric: true },
      { prop: "weldedBoss", label: "连接是否为对焊管座", options: [
        { value: 0, label: "否" }, { value: 1, label: "是" }
      ] },
      { prop: "duplexSteel", label: "管道材料是否为双相钢", options: [
        { value: 0, label: "否" }, { value: 1, label: "是" }
      ] },
      { prop: "sourceDistances", label: "声源至焊缝距离", wide: true, maxLength: 2000 }
    ]
  },
  support: {
    label: "支吊架",
    editableProps: [
      "systemNumber", "installationArea", "roomNumber", "supportHangerClassification",
      "hangerType", "functionalModel", "numberFunctionalParts", "manufacturerName", "isometricNumber",
      "supportHangerInstallationDrawingNumber", "supportHangerInstallationDiagramInternalCode", "pipelineNumber",
      "pipeSegmentNo", "isEffectiveSupport", "flowChartNumber", "pipelineCoordinatesFlowChart", "pipelineRccmGrade",
      "pipelineNominalDiameter", "pipeDiameter", "pipeCenterElevation", "workPressure", "operatingTemperature",
      "thermalDisplacement", "hotAndColdX", "hotAndColdY", "hotAndColdZ", "structuralLoad", "coldLoad",
      "thermalLoad", "stiffness", "itinerary", "inspectionCycle", "requiredScale", "maximumScale", "minimumScale",
      "requiredLoad", "maximumLoad", "minimumLoad", "zeroScaleLoad", "remark"
    ],
    fields: [
      { prop: "unitNumber", label: "机组", readonly: true },
      { prop: "systemNumber", label: "系统" },
      { prop: "nuclearIslandConventionalIsland", label: "核岛/常规岛", readonly: true },
      { prop: "installationArea", label: "安装区域" },
      { prop: "roomNumber", label: "房间号" },
      { prop: "supportHangerClassification", label: "支吊架类型（分类）", options: [
        { value: "支吊架", label: "支吊架" },
        { value: "弹簧支吊架", label: "弹簧支吊架" },
        { value: "阻尼器", label: "阻尼器" }
      ] },
      { prop: "hangerType", label: "支吊架类型代码" },
      { prop: "functionalModel", label: "功能件型号" },
      { prop: "rccmGradeSupportHanger", label: "支吊架RCCM等级", readonly: true },
      { prop: "numberFunctionalParts", label: "功能件数量" },
      { prop: "manufacturerName", label: "制造商名称" },
      { prop: "isometricNumber", label: "等轴图号" },
      { prop: "supportHangerInstallationDrawingNumber", label: "支吊架安装图号" },
      { prop: "supportHangerInstallationDiagramInternalCode", label: "支吊架安装图内部码" },
      { prop: "pipelineNumber", label: "所在管线编号" },
      { prop: "pipeSegmentNo", label: "管段编号" },
      { prop: "isEffectiveSupport", label: "是否有效支撑", options: [
        { value: 0, label: "否" }, { value: 1, label: "是" }
      ] },
      { prop: "flowChartNumber", label: "流程图号" },
      { prop: "pipelineCoordinatesFlowChart", label: "管线在流程图中的坐标" },
      { prop: "pipelineRccmGrade", label: "管线RCCM等级" },
      { prop: "pipelineNominalDiameter", label: "管线公称直径(英寸)" },
      { prop: "pipeDiameter", label: "外径(mm)" },
      { prop: "pipeCenterElevation", label: "管道中心标高" },
      { prop: "workPressure", label: "运行压力(bar)" },
      { prop: "operatingTemperature", label: "运行温度(℃)" },
      { prop: "thermalDisplacement", label: "热位移(mm)" },
      { prop: "hotAndColdX", label: "X方向冷态/热态位移(mm)" },
      { prop: "hotAndColdY", label: "Y方向冷态/热态位移(mm)" },
      { prop: "hotAndColdZ", label: "Z方向冷态/热态位移(mm)" },
      { prop: "structuralLoad", label: "结构载荷(kN)" },
      { prop: "coldLoad", label: "冷态载荷/安装载荷(kN)" },
      { prop: "thermalLoad", label: "热态载荷/工作载荷(kN)" },
      { prop: "stiffness", label: "刚度(N/mm)" },
      { prop: "itinerary", label: "行程(mm)" },
      { prop: "inspectionCycle", label: "检查周期" },
      { prop: "requiredScale", label: "要求刻度(mm)" },
      { prop: "maximumScale", label: "最大刻度(mm)" },
      { prop: "minimumScale", label: "最小刻度(mm)" },
      { prop: "requiredLoad", label: "要求载荷(kN)" },
      { prop: "maximumLoad", label: "最大载荷(kN)" },
      { prop: "minimumLoad", label: "最小载荷(kN)" },
      { prop: "zeroScaleLoad", label: "零刻度载荷(kN)" },
      { prop: "remark", label: "备注", wide: true },
      { prop: "isDraft", label: "数据流程状态" },
      { prop: "iwerk", label: "工厂编码" },
      { prop: "roundNumber", label: "轮次编号" }
    ]
  }
});

function resolveComponentLibraryKey(componentType, detail) {
  // 部分 LT、LP 测点没有模型类型。空值不能转成数字 0 后当作管道，按已匹配的设备库识别。
  if (componentType === "" || componentType == null) {
    return detail && detail.componentFields && detail.componentFields.equipment ? "equipment" : "";
  }
  const code = Number(componentType);
  const keys = Object.keys(COMPONENT_LIBRARY_TYPES);
  for (let i = 0; i < keys.length; i++) {
    if (COMPONENT_LIBRARY_TYPES[keys[i]].indexOf(code) !== -1) return keys[i];
  }
  return "";
}

function resolveLofLayout(componentType) {
  if (componentType === null || componentType === undefined || componentType === "") {
    return "default";
  }
  const code = Number(componentType);
  if (!Number.isFinite(code)) return "default";
  if (PIPE_LOF_TYPES.indexOf(code) !== -1) return "pipe";
  if (RIGID_LOF_TYPES.indexOf(code) !== -1) return "rigid";
  if (code === WELD_LOF_TYPE) return "weld";
  if (code === THERMOWELL_LOF_TYPE) return "thermowell";
  return "default";
}

function getDefaultLofSections() {
  return [
    {
      title: "lang.lof_pipe_params",
      fields: [
        { key: "outerDiameter", maxLength: 32, label: "lang.pipe_outer_diameter_mm", type: "number" },
        { key: "wallThickness", maxLength: 32, label: "lang.pipe_wall_thickness_mm", type: "number" },
        { key: "material", maxLength: 128, maxBytes: 128, label: "lang.standard_material", placeholder: "如 316LN / 碳钢" },
        { key: "designTemperature", maxLength: 32, label: "lang.design_temperature_c", type: "number" },
        { key: "designPressure", maxLength: 32, label: "lang.design_pressure_mpa", type: "number" },
        { key: "mediumType", maxLength: 32, label: "lang.medium_type", type: "select", options: "mediumType" },
        { key: "fluidDensity", maxLength: 32, label: "lang.fluid_density", type: "number" },
        { key: "equipmentType", maxLength: 128, maxBytes: 128, label: "lang.equipment_type", placeholder: "如 主蒸汽隔离阀 / 给水泵" },
        { key: "spanReference", maxLength: 32, label: "lang.span_reference", type: "number" }
      ]
    },
    {
      title: "lang.lof_material_info",
      fields: [
        { key: "materialGrade", maxLength: 128, maxBytes: 128, label: "lang.material_grade", placeholder: "如 316LN" },
        { key: "elasticModulus", maxLength: 32, label: "lang.elastic_modulus", type: "number" },
        { key: "poissonRatio", maxLength: 32, label: "lang.poisson_ratio", type: "number" },
        { key: "materialDensity", maxLength: 32, label: "lang.material_density", type: "number" },
        { key: "yieldStrength", maxLength: 32, label: "lang.yield_strength", type: "number" },
        { key: "fatigueLimit", maxLength: 32, label: "lang.fatigue_limit", type: "number" },
        {
          key: "naturalFrequency", maxLength: 255,
          label: "lang.natural_frequency_hz",
          type: "number",
          placeholder: "请输入典型固有频率"
        },
        { key: "frequencySupportType", maxLength: 255, label: "lang.frequency_support_type", type: "select", options: "frequencySupport" }
      ]
    },
    {
      title: "lang.lof_operate_condition",
      fields: [
        { key: "annualUnplannedStops", maxLength: 32, label: "lang.annual_unplanned_stops", type: "number" },
        { key: "annualStartStops", maxLength: 32, label: "lang.annual_start_stops", type: "number" },
        { key: "annualFastValveActions", maxLength: 32, label: "lang.annual_fast_valve_actions", type: "number" },
        { key: "periodicOperation", maxLength: 500, maxBytes: 500, label: "lang.periodic_operation", placeholder: "如 频繁间歇 / 长期稳态" },
        { key: "c1Level", maxLength: 32, label: "lang.c1_level", type: "select", options: "level" },
        { key: "c2Level", maxLength: 32, label: "lang.c2_level", type: "select", options: "level" },
        { key: "c3Level", maxLength: 32, label: "lang.c3_level", type: "select", options: "level" },
        { key: "c4Level", maxLength: 32, label: "lang.c4_level", type: "select", options: "level" }
      ]
    },
    {
      title: "lang.lof_incentive_flags",
      fields: [
        { key: "maxVelocity", maxLength: 32, label: "lang.max_velocity", type: "number", span: 6 },
        { key: "hasThrottlingElement", maxLength: 32, label: "lang.has_throttling", type: "select", options: "yesNo", span: 6 },
        { key: "isChokedFlow", maxLength: 32, label: "lang.is_choked_flow", type: "select", options: "yesNo", span: 6 },
        { key: "hasReciprocatingEquipment", maxLength: 32, label: "lang.has_reciprocating", type: "select", options: "yesNo", span: 6 },
        { key: "hasCentrifugalEquipment", maxLength: 32, label: "lang.has_centrifugal", type: "select", options: "yesNo", span: 6 },
        { key: "lowFlowRatio", maxLength: 32, label: "lang.low_flow_ratio", type: "number", span: 6 },
        { key: "fastActingValveType", maxLength: 32, label: "lang.fast_acting_valve", type: "select", options: "fastValve", span: 6 },
        { key: "hasFlashingCavitation", maxLength: 32, label: "lang.has_flashing_cavitation", type: "select", options: "yesNo", span: 6 },
        { key: "hasThermowellProbe", maxLength: 32, label: "lang.has_thermowell_probe", type: "select", options: "yesNo", span: 6 },
        { key: "hasDeadBranch", maxLength: 32, label: "lang.has_dead_branch", type: "select", options: "yesNo", span: 6 },
        { key: "hasSlugFlow", maxLength: 32, label: "lang.has_slug_flow", type: "select", options: "yesNo", span: 6 },
        { key: "vibrationFailureHistory", maxLength: 32, label: "lang.vibration_failure_history", type: "select", options: "vibration", span: 6 }
      ]
    },
    {
      title: "lang.lof_weld_info",
      fields: [
        { key: "manufacturingStandard", maxLength: 255, maxBytes: 255, label: "lang.manufacturing_standard" },
        { key: "weldCode", maxLength: 128, maxBytes: 128, label: "lang.weld_code" },
        { key: "weldType", maxLength: 128, maxBytes: 128, label: "lang.weld_type" },
        { key: "weldCategory", maxLength: 128, maxBytes: 128, label: "lang.weld_category" },
        { key: "stressConcentrationFactor", maxLength: 32, label: "lang.stress_concentration_factor", type: "number" },
        { key: "fatigueLevel", maxLength: 128, maxBytes: 128, label: "lang.fatigue_level" },
        { key: "visualDefectStandard", maxLength: 500, maxBytes: 500, label: "lang.visual_defect_standard" },
        { key: "lofRemark", maxLength: 1000, maxBytes: 1000, label: "lang.lof_remark", type: "textarea", span: 24 }
      ]
    }
  ];
}

function getPipeLofSections() {
  const sections = getDefaultLofSections();
  const first = sections[0];
  if (first && first.fields) {
    const extras = [
      { key: "length", maxLength: 32, label: "lang.lof_length", type: "number" },
      {
        key: "drawingNo", maxLength: 255, maxBytes: 255,
        label: "lang.lof_drawing_code",
        placeholder: "如 ISO-XXXX-REV-A"
      }
    ];
    const idx = first.fields.findIndex(item => item.key === "wallThickness");
    if (idx >= 0) {
      first.fields.splice(idx + 1, 0, extras[0], extras[1]);
    } else {
      first.fields.push(extras[0], extras[1]);
    }
  }
  return sections;
}

function getRigidLofSections() {
  return [
    {
      title: "lang.lof_rigid_params",
      fields: [
        { key: "functionLocation", maxLength: 255, maxBytes: 255, label: "lang.lof_function_location" },
        {
          key: "typeName", maxLength: 255, maxBytes: 255,
          label: "lang.lof_type",
          placeholder: "如 闸阀 / 法兰 / 孔板"
        },
        {
          key: "modelNo", maxLength: 255, maxBytes: 255,
          label: "lang.lof_model",
          placeholder: "如 DN100 PN16"
        },
        { key: "length", maxLength: 32, label: "lang.lof_length", type: "number" },
        { key: "mass", maxLength: 32, label: "lang.lof_mass", type: "number" },
        {
          key: "drawingNo", maxLength: 255, maxBytes: 255,
          label: "lang.lof_drawing_code",
          placeholder: "如 ISO-XXXX-REV-A"
        }
      ]
    }
  ];
}

function getWeldLofSections() {
  return [
    {
      title: "lang.lof_weld_params",
      fields: [
        {
          key: "weldCode", maxLength: 128, maxBytes: 128,
          label: "lang.lof_weld_no",
          placeholder: "如 W-001"
        },
        {
          key: "weldType", maxLength: 128, maxBytes: 128,
          label: "lang.weld_type",
          type: "select",
          options: "weldTypeLof"
        }
      ]
    }
  ];
}

function getThermowellLofSections() {
  return [
    {
      title: "lang.lof_thermowell_params",
      fields: [
        {
          key: "twType", maxLength: 255,
          label: "lang.tw_type",
          type: "select",
          options: "thermowellType"
        },
        { key: "outerDiameter", maxLength: 32, label: "lang.tw_outer_diameter", type: "number" },
        { key: "dtw", maxLength: 32, label: "lang.tw_bore_diameter", type: "number" },
        { key: "Ltw", maxLength: 255, label: "lang.tw_ltw", type: "number" },
        { key: "material", maxLength: 128, maxBytes: 128, label: "lang.tw_material", placeholder: "如 316SS" },
        { key: "elasticModulus", maxLength: 32, label: "lang.elastic_modulus", type: "number" },
        { key: "materialDensity", maxLength: 32, label: "lang.tw_material_density", type: "number" },
        { key: "fluidDensity", maxLength: 32, label: "lang.fluid_density", type: "number" },
        { key: "fluidViscosity", maxLength: 32, label: "lang.tw_fluid_viscosity", type: "number" },
        { key: "maxVelocity", maxLength: 32, label: "lang.max_velocity", type: "number" },
        { key: "schedule", maxLength: 32, label: "lang.tw_parent_sch", type: "number" },
        {
          key: "has90Reinforcement", maxLength: 32,
          label: "lang.tw_has_90_reinforcement",
          type: "select",
          options: "yesNo"
        }
      ]
    }
  ];
}

const TAB_ICONS = {
  "file-text":
    '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><line x1="10" x2="8" y1="9" y2="9"/>',
  "settings-2":
    '<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  database:
    '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
  link:
    '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  wrench:
    '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  activity:
    '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  "related-list":
    '<path d="M7.2 5.8V4.6A2 2 0 0 1 9.2 2.6h8.2a2 2 0 0 1 2 2V15.6a2 2 0 0 1-2 2H16.4"/><path d="M6.2 5.8h8a2 2 0 0 1 2 2V18.8a2 2 0 0 1-2 2H6.2a2 2 0 0 1-2-2V7.8a2 2 0 0 1 2-2z"/><path d="M7.2 13.4h5.4M7.2 16.6h5.4"/>'
};

const TabSvg = {
  name: "TabSvg",
  props: {
    name: {
      type: String,
      required: true
    }
  },
  render(h) {
    return h("svg", {
      class: "tab-svg",
      attrs: {
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round"
      },
      domProps: {
        innerHTML: TAB_ICONS[this.name] || ""
      }
    });
  }
};

function emptyForm() {
  return {
    ...emptyLofDetailFields(),
    nodeName: "",
    specCode: "",
    pipelineName: "",
    componentType: "",
    equipmentCode: "",
    name: "",
    kksCode: "",
    pipelineNo: "",
    isoCode: "",
    levelNo: "",
    drawingNo: "",
    startPoint: "",
    endPoint: "",
    operatingPressure: "",
    operatingTemperature: "",
    designPressure: "",
    designTemperature: "",
    nominalDiameter: "",
    outerDiameter: "",
    wallThickness: "",
    material: "",
    workingMedium: "",
    flowVelocity: "",
    maxVelocity: "",
    modifyDate: "",
    fluidDensity: "",
    isChokedFlow: "",
    hasSlugFlow: "",
    equipmentType: "",
    spanReference: "",
    lofRemark: "",
    mediumType: "",
    materialGrade: "",
    elasticModulus: "",
    poissonRatio: "",
    materialDensity: "",
    yieldStrength: "",
    fatigueLimit: "",
    naturalFrequencyParams: "",
    naturalFrequency: "",
    frequencySupportType: "",
    annualUnplannedStops: "",
    annualStartStops: "",
    annualFastValveActions: "",
    periodicOperation: "",
    c1Level: "",
    c2Level: "",
    c3Level: "",
    c4Level: "",
    hasThrottlingElement: "",
    hasReciprocatingEquipment: "",
    hasCentrifugalEquipment: "",
    lowFlowRatio: "",
    fastActingValveType: "",
    hasFlashingCavitation: "",
    hasThermowellProbe: "",
    hasDeadBranch: "",
    vibrationFailureHistory: "",
    manufacturingStandard: "",
    weldCode: "",
    weldType: "",
    weldCategory: "",
    stressConcentrationFactor: "",
    fatigueLevel: "",
    visualDefectStandard: "",
    length: "",
    mass: "",
    functionLocation: "",
    typeName: "",
    modelNo: "",
    twType: "",
    dtw: "",
    Ltw: "",
    fluidViscosity: "",
    schedule: "",
    has90Reinforcement: ""
  };
}

function emptyMaintenance() {
  return {
    id: "",
    date: "",
    round: "",
    reportNo: "",
    status: "正常",
    itemList: [],
    items: "",
    method: "",
    handleStatus: "无需处理",
    defect: "",
    reinspect: "",
    measuredLoad: "",
    measuredScale: "",
    unit: "",
    sign: "",
    content: ""
  };
}

let rowSeed = 1;
function nextId() {
  rowSeed += 1;
  return "row-" + Date.now() + "-" + rowSeed;
}

export default {
  mixins: [authenticatedPreviewMixin],
  name: "DirectoryDetail",
  components: {
    TabSvg,
    OnlineMonitor,
    SapRelatedData
  },
  props: {
    directoryId: {
      type: [String, Number],
      default: ""
    }
  },
  data() {
    return {
      loading: false,
      saving: false,
      materialMatchVisible: false,
      materialMatchLoading: false,
      materialMatchKeyword: "",
      materialMatchResults: [],
      // 将慢响应及候选绑定到发起查询时的管道、材质和请求序号，防止跨管道回填。
      materialMatchRequestSeq: 0,
      materialMatchContext: null,
      componentEditorVisible: false,
      componentSaving: false,
      componentEditForm: {},
      componentDictionaryOptions: { schedule: [], pressure: [], phase: [] },
      detailRequestSeq: 0,
      uploadingImages: 0,
      activeTab: "detail",
      detail: {},
      form: emptyForm(),
      privateAttrs: [{ name: "", value: "" }],
      imagePreviews: [],
      relatedSegments: [],
      selectedSegments: [],
      segmentKeyword: "",
      segmentTypeFilter: "",
      maintenanceRecords: [],
      maintenanceFilter: {
        startDate: "",
        endDate: "",
        round: "",
        status: ""
      },
      maintenanceQuery: {
        startDate: "",
        endDate: "",
        round: "",
        status: ""
      },
      maintenanceForm: emptyMaintenance(),
      basicIdentityFields: [
        { key: "nodeName", maxLength: 255, maxBytes: 255, label: "lang.component_no", disabled: true },
        { key: "pipelineName", maxLength: 255, maxBytes: 255, label: "lang.component_name", required: true },
        {
          key: "componentType", maxLength: 32,
          label: "lang.component_type",
          type: "select",
          disabled: true
        },
        { key: "equipmentCode", label: "lang.equipment_code", type: "select", disabled: true },
        { key: "specCode", maxLength: 128, maxBytes: 128, label: "lang.spec_code" }
      ],
      locationFields: [
        { key: "pipelineNo", maxLength: 128, maxBytes: 128, label: "lang.pipeline_on_line" },
        { key: "startPoint", maxLength: 255, maxBytes: 255, label: "lang.pipeline_start" },
        { key: "endPoint", maxLength: 255, maxBytes: 255, label: "lang.pipeline_end" },
        { key: "isoCode", maxLength: 128, maxBytes: 128, label: "lang.iso_drawing_no" }
      ],
      hierarchyFields: [
        {
          key: "levelNo", maxLength: 255,
          label: "lang.system_depth",
          placeholder: "层级深度"
        },
        { key: "drawingNo", maxLength: 255, maxBytes: 255, label: "lang.drawing_no" }
      ],
      technicalFields: [
        { key: "operatingPressure", maxLength: 32, label: "lang.work_pressure" },
        { key: "operatingTemperature", maxLength: 32, label: "lang.work_temperature" },
        { key: "designPressure", maxLength: 32, label: "lang.design_pressure_mpa" },
        { key: "designTemperature", maxLength: 32, label: "lang.design_temperature_c" },
        { key: "nominalDiameter", maxLength: 32, label: "lang.pipe_nominal_inch" },
        { key: "outerDiameter", maxLength: 32, label: "lang.pipe_outer_diameter_mm" },
        { key: "wallThickness", maxLength: 32, label: "lang.pipe_wall_thickness_mm" },
        { key: "material", maxLength: 128, maxBytes: 128, label: "lang.pipe_material" },
        { key: "workingMedium", maxLength: 128, maxBytes: 128, label: "lang.fluid_medium" },
        { key: "maxVelocity", maxLength: 32, label: "lang.flow_velocity" }
      ]
    };
  },
  computed: {
    visibleBasicIdentityFields() {
      return this.basicIdentityFields.filter(item => item.key !== "equipmentCode" || Number(this.form.componentType) === 26);
    },
    lofParameterErrors() {
      return lofDetailValidationErrors(this.form);
    },
    lofLayout() {
      return resolveLofLayout(this.form && this.form.componentType);
    },
    lofSections() {
      const layout = this.lofLayout;
      let sections;
      if (layout === "pipe") sections = getPipeLofSections();
      else if (layout === "rigid") sections = getRigidLofSections();
      else if (layout === "weld") sections = getWeldLofSections();
      else if (layout === "thermowell") sections = getThermowellLofSections();
      else sections = getDefaultLofSections();
      if ([22, 23].indexOf(Number(this.form.componentType)) >= 0) sections = [];
      return sections.concat(componentLofSections(this.form.componentType));
    },
    componentLibraryKey() {
      return resolveComponentLibraryKey(this.form && this.form.componentType, this.detail);
    },
    usesSpanMembership() {
      return this.componentLibraryKey === "equipment" || this.componentLibraryKey === "smallBranch";
    },
    spanMembershipRows() {
      // 与信息库共用接口回传的有效跨距，避免本地临时编辑的关联与数据库不一致。
      const values = (this.detail.componentFields || {})[this.componentLibraryKey] || {};
      const numbers = this.componentLibraryKey === "equipment" ? values.pipeSegmentNo : values.sbcParentSegment;
      return (numbers || "").split(",").map(code => code.trim()).filter(Boolean)
        .map(segmentNo => ({ segmentNo, nodeName: this.detail.nodeName }));
    },
    componentLibrary() {
      const base = DIRECTORY_COMPONENT_LIBRARIES[this.componentLibraryKey];
      if (this.componentLibraryKey !== "equipment") return base || null;
      const values = this.detail.componentFields && this.detail.componentFields.equipment;
      const group = values && base.categories.find(item => item.code === values.equipmentCategory);
      return Object.assign({}, base, { fields: equipmentFields(base, group) });
    },
    componentLibraryFields() {
      if (!this.componentLibrary) return [];
      return (this.componentLibrary.fields || []).filter(field => field.prop !== "componentType");
    },
    componentLibraryEditableFields() {
      if (!this.componentLibrary) return [];
      const editableProps = this.componentLibrary.editableProps;
      return this.componentLibraryFields.filter(field => editableProps
        ? editableProps.indexOf(field.prop) >= 0
        : !field.readonly);
    },
    isSupportComponent() {
      return Number(this.form && this.form.componentType) === 20;
    },
    yesNoOptions() {
      return [
        { label: this.$t("lang.option_no"), value: 0 },
        { label: this.$t("lang.option_yes"), value: 1 }
      ];
    },
    levelOptions() {
      return [
        { label: this.$t("lang.level_low"), value: 0 },
        { label: this.$t("lang.level_medium"), value: 1 },
        { label: this.$t("lang.level_high"), value: 2 }
      ];
    },
    mediumTypeOptions() {
      return [
        { label: this.$t("lang.medium_steam"), value: 0 },
        { label: this.$t("lang.medium_water"), value: 1 },
        { label: this.$t("lang.medium_two_phase"), value: 2 },
        { label: this.$t("lang.medium_multi_phase"), value: 3 }
      ];
    },
    fastValveOptions() {
      return [
        { label: this.$t("lang.valve_none"), value: 0 },
        { label: this.$t("lang.valve_esd"), value: 1 },
        { label: this.$t("lang.valve_safety"), value: 2 }
      ];
    },
    vibrationOptions() {
      return [
        { label: this.$t("lang.vib_none"), value: 0 },
        { label: this.$t("lang.vib_slight"), value: 1 },
        { label: this.$t("lang.vib_severe"), value: 2 }
      ];
    },
    componentTypeOptions() {
      return getComponentTypeOptions(this.$t.bind(this));
    },
    thermowellTypeOptions() {
      return [
        { label: this.$t("lang.tw_straight"), value: "直型" },
        { label: this.$t("lang.tw_tapered"), value: "锥型" },
        { label: this.$t("lang.tw_stepped"), value: "台阶型" }
      ];
    },
    weldTypeLofOptions() {
      return [
        { label: this.$t("lang.weld_butt"), value: "对接焊缝" },
        { label: this.$t("lang.weld_fillet"), value: "角焊缝" },
        { label: this.$t("lang.weld_socket"), value: "承插焊" },
        { label: this.$t("lang.weld_flange"), value: "法兰焊" },
        { label: this.$t("lang.weld_other"), value: "其他" }
      ];
    },
    relationTypeOptions() {
      return [
        { label: this.$t("lang.relation_install"), value: "安装位置" },
        { label: this.$t("lang.relation_medium"), value: "介质连通" },
        { label: this.$t("lang.relation_support"), value: "支撑关联" },
        { label: this.$t("lang.relation_measure"), value: "测量关联" }
      ];
    },
    integrityOptions() {
      return [
        { label: this.$t("lang.integrity_complete"), value: "完整" },
        { label: this.$t("lang.integrity_pending"), value: "待补" },
        { label: this.$t("lang.integrity_missing"), value: "缺失" }
      ];
    },
    relationStatusOptions() {
      return [
        { label: this.$t("lang.status_confirmed"), value: "已确认" },
        { label: this.$t("lang.status_unconfirmed"), value: "待确认" }
      ];
    },
    maintenanceStatusOptions() {
      return [
        { label: this.$t("lang.pipe_status_normal"), value: "正常" },
        { label: this.$t("lang.status_abnormal"), value: "异常" },
        { label: this.$t("lang.status_to_confirm"), value: "待确认" }
      ];
    },
    inspectItemOptions() {
      return ["超声", "硬度", "金相", "表面", "测厚", "其他"];
    },
    inspectMethodOptions() {
      return ["UT", "RT", "PT", "MT", "TOFD", "相控阵", "硬度", "金相", "测厚"];
    },
    handleStatusOptions() {
      return ["无需处理", "返修", "更换", "监控运行"];
    },
    imageFileHint() {
      if (!this.imagePreviews.length) {
        return this.$t("lang.no_file_chosen");
      }
      if (this.imagePreviews.length === 1) {
        return this.imagePreviews[0].name;
      }
      return this.imagePreviews.length + this.$t("lang.files_selected");
    },
    filteredSegments() {
      const keyword = (this.segmentKeyword || "").trim().toLowerCase();
      const type = this.segmentTypeFilter;
      return this.relatedSegments.filter(item => {
        const matchType = !type || item.relationType === type;
        if (!keyword) return matchType;
        const text = [item.segmentNo, item.segmentName].join(" ").toLowerCase();
        return matchType && text.indexOf(keyword) !== -1;
      });
    },
    filteredMaintenance() {
      const query = this.maintenanceFilter;
      return this.maintenanceRecords.filter(item => {
        if (query.startDate && item.date && item.date < query.startDate) {
          return false;
        }
        if (query.endDate && item.date && item.date > query.endDate) {
          return false;
        }
        if (
          query.round &&
          (item.round || "").toLowerCase().indexOf(query.round.toLowerCase()) === -1
        ) {
          return false;
        }
        if (query.status && item.status !== query.status) return false;
        return true;
      });
    },
    maintenanceStats() {
      const list = this.maintenanceRecords;
      const dates = list.map(item => item.date).filter(Boolean).sort();
      return {
        total: list.length,
        lastDate: dates.length ? dates[dates.length - 1] : "/",
        nextDate: "/",
        abnormal: list.filter(item => item.status === "异常").length
      };
    }
  },
  created() {
    this._debouncedSave = debounce(this.saveDetail, 400);
  },
  beforeDestroy() {
    this.detailRequestSeq++;
    this.cancelMaterialMatches();
  },
  watch: {
    directoryId: {
      immediate: true,
      handler() {
        this.loadDetail();
      }
    },
    "form.material"() {
      if (this.materialMatchContext && !this.isCurrentMaterialMatch(this.materialMatchContext)) {
        this.cancelMaterialMatches();
      }
    }
  },
  methods: {
    isSuccessCode(code) {
      return code === 0 || code === "0";
    },
    getFieldOptions(item) {
      if (item.key === "equipmentCode") return getEquipmentCodeOptions(this.$t.bind(this));
      if (item && Array.isArray(item.options)) return item.options;
      if (item.options === "frequencySupport") return frequencySupportOptions;
      if (item.key === "componentType") return this.componentTypeOptions;
      if (item.options === "yesNo") return this.yesNoOptions;
      if (item.options === "level") return this.levelOptions;
      if (item.options === "mediumType") return this.mediumTypeOptions;
      if (item.options === "fastValve") return this.fastValveOptions;
      if (item.options === "vibration") return this.vibrationOptions;
      if (item.options === "thermowellType") return this.thermowellTypeOptions;
      if (item.options === "weldTypeLof") return this.weldTypeLofOptions;
      return [];
    },
    formatComponentField(field) {
      const value = this.form && this.form[field.prop];
      if (value === null || value === undefined || value === "") return "";
      const options = this.componentFieldOptions(field);
      if (options.length) {
        const option = options.find(item => String(item.value) === String(value));
        if (option) return option.label;
      }
      return value;
    },
    componentFieldOptions(field) {
      if (Array.isArray(field.options) && field.options.length) return field.options;
      if (field.prop === "wallScheduleCode") return this.componentDictionaryOptions.schedule;
      if (field.prop === "pressureBasisCode") return this.componentDictionaryOptions.pressure;
      if (field.prop === "fluidPhaseCode") return this.componentDictionaryOptions.phase;
      return [];
    },
    componentInputRule(field) {
      return {
        maxLength: field.maxLength || (field.numeric ? 32 : 255),
        maxBytes: field.maxBytes,
        kind: field.wide ? "multiline" : field.numeric ? "number" : "text"
      };
    },
    async loadComponentDictionaries() {
      const requests = [
        ["schedule", "LOF_PIPE_SCHEDULE"],
        ["pressure", "LOF_PRESSURE_BASIS"],
        ["phase", "LOF_FLUID_PHASE"]
      ];
      await Promise.all(requests.map(async pair => {
        try {
          const response = await pipelineLibraryApi.dictionary(pair[1]);
          const body = response && response.data;
          this.componentDictionaryOptions[pair[0]] = this.flattenComponentDictionary(body && body.data || []);
        } catch (error) {
          this.componentDictionaryOptions[pair[0]] = [];
        }
      }));
    },
    flattenComponentDictionary(items) {
      const result = [];
      const visit = values => (values || []).forEach(item => {
        if (item.itemValue !== null && item.itemValue !== undefined && /^\d+$/.test(String(item.itemValue))) {
          result.push({ value: Number(item.itemValue), label: item.itemText || item.itemValue });
        }
        visit(item.children || item.childList || []);
      });
      visit(items);
      return result;
    },
    async openComponentEditor() {
      if (!this.componentLibraryEditableFields.length || this.componentSaving) return;
      const values = this.detail.componentFields && this.detail.componentFields[this.componentLibraryKey] || {};
      this.componentEditForm = {};
      this.componentLibraryEditableFields.forEach(field => {
        this.$set(this.componentEditForm, field.prop, this.normalizeText(values[field.prop]));
      });
      if (this.componentLibraryKey === "support" || this.componentLibraryKey === "pipeline") {
        this.componentEditForm.id = values.id || "";
      }
      this.componentEditorVisible = true;
      if (this.componentLibraryKey === "pipeline") await this.loadComponentDictionaries();
    },
    async saveComponentFields() {
      if (this.componentSaving || !this.componentLibraryKey) return;
      const nodeName = this.detail.nodeName || this.form.nodeName;
      const payload = this.componentLibraryKey === "support"
        ? { hangerNo: nodeName }
        : { nodeName: nodeName };
      if (this.componentLibraryKey === "support" || this.componentLibraryKey === "pipeline") {
        payload.id = this.componentEditForm.id;
      }
      if (this.componentLibraryKey === "equipment") {
        // 归类由设备库维护，保存时携带查询得到的分类以校验并发变更。
        payload.equipmentCategory = this.detail.componentFields.equipment.equipmentCategory;
      }
      this.componentLibraryEditableFields.forEach(field => {
        const value = this.componentEditForm[field.prop];
        const numericOption = Array.isArray(field.options) && field.options.some(option => typeof option.value === "number");
        if (value === "" || value === null || value === undefined) {
          payload[field.prop] = null;
        } else if (field.numeric || numericOption ||
            ["wallScheduleCode", "pressureBasisCode", "fluidPhaseCode"].indexOf(field.prop) >= 0) {
          payload[field.prop] = Number(value);
        } else {
          payload[field.prop] = value;
        }
      });
      let request;
      if (this.componentLibraryKey === "support") {
        request = supportApi.saveModifyFupportApi(payload);
      } else if (this.componentLibraryKey === "weld") {
        request = weldInfoApi.update(payload);
      } else if (this.componentLibraryKey === "pipeline") {
        request = this.componentEditForm.id
          ? pipelineLibraryApi.update(payload)
          : pipelineLibraryApi.create(payload);
      } else {
        const config = COMPONENT_LIBRARIES[this.componentLibraryKey];
        request = createComponentInfoApi(config.base, config.label).update(payload);
      }
      this.componentSaving = true;
      try {
        const response = await request;
        const body = response && response.data;
        if (!body || !this.isSuccessCode(body.code)) {
          throw new Error(body && body.msg || "保存失败");
        }
        this.$message.success("保存成功");
        this.componentEditorVisible = false;
        await this.loadDetail();
      } catch (error) {
        this.$message.error((error && error.message) || "专属信息保存失败");
      } finally {
        this.componentSaving = false;
      }
    },
    normalizeText(val) {
      if (val === 0) return 0;
      if (val === null || val === undefined) return "";
      return val;
    },
    fillForm(detail) {
      const form = emptyForm();
      Object.keys(form).forEach(key => {
        if (detail[key] !== undefined && detail[key] !== null) {
          form[key] = this.normalizeText(detail[key]);
        }
      });
      if (!form.pipelineName) form.pipelineName = detail.pipelineName || "";
      if (!form.nodeName) form.nodeName = detail.nodeName || "";
      if (!form.specCode) form.specCode = detail.specCode || "";
      if (form.maxVelocity === "" || form.maxVelocity == null) {
        form.maxVelocity = this.normalizeText(
          detail.maxVelocity != null ? detail.maxVelocity : detail.flowVelocity
        );
      }
      if (form.flowVelocity === "" || form.flowVelocity == null) {
        form.flowVelocity = form.maxVelocity;
      }
      const typeItem = getComponentTypeItem(detail.componentType);
      form.componentType = typeItem ? typeItem.code : "";
      const libraryKey = resolveComponentLibraryKey(form.componentType, detail);
      const libraryValues = detail.componentFields && detail.componentFields[libraryKey];
      if (libraryValues && typeof libraryValues === "object") {
        Object.keys(libraryValues).forEach(key => {
          form[key] = this.normalizeText(libraryValues[key]);
        });
      }
      if (form.functionLocation === "" || form.functionLocation == null) {
        form.functionLocation = this.normalizeText(
          detail.functionLocation || detail.locationNo || detail.locationName
        );
      }
      if (form.typeName === "" || form.typeName == null) {
        form.typeName = this.normalizeText(
          detail.typeName ||
            (typeItem
              ? getComponentTypeLabel(typeItem.code, this.$t.bind(this))
              : "")
        );
      }
      if (form.modelNo === "" || form.modelNo == null) {
        form.modelNo = this.normalizeText(detail.modelNo || detail.specCode);
      }
      if (form.length === "" || form.length == null) {
        form.length = this.normalizeText(detail.length);
      }
      if (form.mass === "" || form.mass == null) {
        form.mass = this.normalizeText(detail.mass);
      }
      if (form.twType === "" || form.twType == null) {
        form.twType = this.normalizeText(detail.twType || detail.thermowellType);
      }
      const twTypeMap = {
        straight: "直型",
        tapered: "锥型",
        stepped: "台阶型"
      };
      if (twTypeMap[form.twType]) {
        form.twType = twTypeMap[form.twType];
      }
      if (form.dtw === "" || form.dtw == null) {
        form.dtw = this.normalizeText(detail.dtw || detail.boreDiameter);
      }
      if (form.Ltw === "" || form.Ltw == null) {
        form.Ltw = this.normalizeText(detail.Ltw || detail.ltw);
      }
      if (form.fluidViscosity === "" || form.fluidViscosity == null) {
        form.fluidViscosity = this.normalizeText(
          detail.fluidViscosity || detail.viscosity
        );
      }
      if (form.schedule === "" || form.schedule == null) {
        form.schedule = this.normalizeText(detail.schedule || detail.Sch);
      }
      if (
        (form.has90Reinforcement === "" || form.has90Reinforcement == null) &&
        detail.reinforcement != null &&
        detail.reinforcement !== ""
      ) {
        const text = String(detail.reinforcement);
        form.has90Reinforcement = /补强|是/.test(text) ? 1 : 0;
      }
      Object.assign(form, readFrequencyParams(detail));
      this.form = form;
    },
    normalizeAttrs(list) {
      if (Array.isArray(list) && list.length) {
        return list.map(item => ({
          name: item.name || item.key || "",
          value: item.value == null ? "" : item.value
        }));
      }
      return [{ name: "", value: "" }];
    },
    resolveAttachmentUrl(item) {
      if (!item) return "";
      return item.absoluteFileUrl || item.fileUrl || item.filePath || "";
    },
    normalizeAttachments(list) {
      if (!Array.isArray(list)) return [];
      return list
        .filter(item => item && (item.id || this.resolveAttachmentUrl(item)))
        .map(item => ({
          id: item.id || "",
          name: item.originalName || item.name || "",
          url: this.resolveAttachmentUrl(item),
          uploading: false
        }));
    },
    normalizeSegments(list) {
      if (!Array.isArray(list)) return [];
      return list.map(item => ({
        id: item.id || nextId(),
        segmentNo: item.segmentNo || item.pipelineNo || "",
        segmentName: item.segmentName || item.pipelineName || item.name || "",
        startPoint: item.startPoint || "",
        endPoint: item.endPoint || "",
        relationType: item.relationType || "安装位置",
        integrity: item.integrity || "完整",
        status: item.status || "待确认"
      }));
    },
    normalizeMaintenance(list) {
      if (!Array.isArray(list)) return [];
      return list.map(item => ({
        id: item.id || nextId(),
        date: item.date || item.maintainDate || "",
        round: item.round || "",
        content: item.content || "",
        items: item.items || "",
        method: item.method || "",
        defect: item.defect || "",
        handleStatus: item.handleStatus || "",
        reinspect: item.reinspect || "",
        reportNo: item.reportNo || "",
        measuredLoad: item.measuredLoad || "",
        measuredScale: item.measuredScale || "",
        status: item.status || "正常",
        unit: item.unit || "",
        sign: item.sign || ""
      }));
    },
    resetLocalState() {
      this.cancelMaterialMatches();
      this.releaseFilePreviews();
      this.form = emptyForm();
      this.privateAttrs = [{ name: "", value: "" }];
      this.imagePreviews = [];
      this.uploadingImages = 0;
      this.relatedSegments = [];
      this.selectedSegments = [];
      this.segmentKeyword = "";
      this.segmentTypeFilter = "";
      this.maintenanceRecords = [];
      this.maintenanceForm = emptyMaintenance();
      this.resetMaintenanceFilter();
    },
    loadDetail() {
      const requestSeq = ++this.detailRequestSeq;
      const directoryId = this.directoryId;
      const isCurrent = () => requestSeq === this.detailRequestSeq && directoryId === this.directoryId;
      if (!directoryId) {
        this.loading = false;
        this.detail = {};
        this.resetLocalState();
        return;
      }
      this.loading = true;
      this.activeTab = "detail";
      this.componentEditorVisible = false;
      this.resetLocalState();
      return api
        .getResourceDirectoryDetail(directoryId)
        .then(res => {
          // 详情本身也可能乱序返回，不能让旧管道材质成为当前匹配的查询条件。
          if (!isCurrent()) return;
          this.loading = false;
          if (this.isSuccessCode(res && res.code)) {
            this.detail = res.data || {};
            this.fillForm(this.detail);
            if (this.componentLibraryKey === "pipeline") {
              this.loadComponentDictionaries();
            }
            this.privateAttrs = this.normalizeAttrs(
              this.detail.privateAttributes || this.detail.privateAttrs
            );
            this.loadAuthenticatedImages(this.normalizeAttachments(this.detail.attachments));
            this.relatedSegments = this.normalizeSegments(
              this.detail.relatedSegments
            );
            this.maintenanceRecords = this.normalizeMaintenance(
              this.detail.maintenanceRecords
            );
          } else {
            this.detail = {};
            this.resetLocalState();
            this.$message.error((res && res.msg) || this.$t("cm.fail"));
          }
        })
        .catch(() => {
          if (!isCurrent()) return;
          this.loading = false;
          this.detail = {};
          this.resetLocalState();
        });
    },
    /** 关闭候选并作废未完成查询；不改动用户已填写的材料参数。 */
    cancelMaterialMatches() {
      this.materialMatchRequestSeq++;
      this.materialMatchContext = null;
      this.materialMatchVisible = false;
      this.materialMatchLoading = false;
      this.materialMatchKeyword = "";
      this.materialMatchResults = [];
    },
    /** 用户关闭弹窗时同步作废查询，避免关闭后的响应重新弹出候选。 */
    onMaterialMatchVisibilityChange(visible) {
      if (!visible) this.cancelMaterialMatches();
    },
    /** 仅接受当前管道、当前材质及最新请求产生的结果和选择操作。 */
    isCurrentMaterialMatch(context) {
      return !!context && context.seq === this.materialMatchRequestSeq &&
        context.directoryId === this.directoryId &&
        context.keyword === String(this.form.material || "").trim();
    },
    /**
     * 按当前详情页输入的材质查询材料库候选，查询过程不保存资源详情。
     */
    queryMaterialMatches() {
      this.cancelMaterialMatches();
      const keyword = String(this.form.material || "").trim();
      if (!this.directoryId || this.loading) return;
      if (!keyword) {
        this.$message.warning("请先输入管道材质");
        return;
      }
      this.materialMatchKeyword = keyword;
      this.materialMatchLoading = true;
      const context = { seq: this.materialMatchRequestSeq, directoryId: this.directoryId, keyword };
      this.materialMatchContext = context;
      return api.matchMaterialLibrary(keyword)
        .then(res => {
          if (!this.isCurrentMaterialMatch(context)) return;
          if (!this.isSuccessCode(res && res.code)) {
            this.$message.error((res && res.msg) || "材料库匹配失败");
            return;
          }
          this.materialMatchResults = Array.isArray(res.data) ? res.data : [];
          if (!this.materialMatchResults.length) {
            this.materialMatchVisible = false;
            this.$message.info("未匹配到材料库记录");
            return;
          }
          this.materialMatchVisible = true;
        })
        .catch(error => {
          if (!this.isCurrentMaterialMatch(context)) return;
          this.$message.error((error && error.msg) || "材料库匹配失败");
        })
        .finally(() => {
          if (this.isCurrentMaterialMatch(context)) this.materialMatchLoading = false;
        });
    },
    /**
     * 将选中的材料库基础参数回填到详情表单，等待用户确认后统一保存。
     *
     * @param row 用户选择的材料库记录
     */
    applyMaterialMatch(row) {
      if (!row || !this.materialMatchVisible || !this.isCurrentMaterialMatch(this.materialMatchContext) ||
          this.materialMatchResults.indexOf(row) === -1) return;
      this.form.materialGrade = row.materialGrade || row.subcategory || this.form.materialGrade;
      this.form.elasticModulus = row.elasticModulus == null ? "" : row.elasticModulus;
      this.form.poissonRatio = row.poissonRatio == null ? "" : row.poissonRatio;
      this.form.materialDensity = row.materialDensity == null ? "" : row.materialDensity;
      this.form.yieldStrength = row.yieldStrength == null ? "" : row.yieldStrength;
      this.form.fatigueLimit = row.fatigueLimit == null ? "" : row.fatigueLimit;
      this.cancelMaterialMatches();
      this.$message.success("材料库参数已回填，请点击保存");
    },
    triggerImageInput() {
      this.$refs.imageInput && this.$refs.imageInput.click();
    },
    addPrivateAttr() {
      if (!this.checkPrivateAttributeNames()) return;
      this.privateAttrs.push({ name: "", value: "" });
    },
    /** 检查当前管道的属性名称，提示重复项并保留用户输入以便修改。 */
    checkPrivateAttributeNames() {
      try {
        this.buildPrivateAttributes();
        return true;
      } catch (error) {
        this.$message.warning(error.message);
        return false;
      }
    },
    /** 确认后删除当前表单的目标属性；取消或切换管道时保留数据，持久化仍由页面保存触发。 */
    removePrivateAttr(index) {
      const attributes = this.privateAttrs;
      const attribute = attributes[index];
      if (!attribute) return;
      return this.$confirm(this.$t("cm.is_delete"), this.$t("cm.tips"), {
        confirmButtonText: this.$t("cm.confirm"),
        cancelButtonText: this.$t("cm.cancel"),
        type: "warning"
      }).then(() => {
        // 弹窗等待期间可能切换管道或重新加载详情，不能用旧行号删除新表单中的属性。
        if (this.privateAttrs !== attributes) return;
        const currentIndex = attributes.indexOf(attribute);
        if (currentIndex === -1) return;
        attributes.splice(currentIndex, 1);
        if (!attributes.length) {
          attributes.push({ name: "", value: "" });
        }
      }).catch(() => {});
    },
    onImageFiles(event) {
      const files = event.target.files || [];
      const list = [];
      for (let i = 0; i < files.length; i++) {
        list.push(files[i]);
      }
      event.target.value = "";
      list.forEach(file => this.uploadImageFile(file));
    },
    uploadImageFile(file) {
      const tempId = nextId();
      const localUrl = window.URL.createObjectURL(file);
      this._fileBlobUrls.push(localUrl);
      this.imagePreviews.push({
        id: tempId,
        name: file.name,
        url: localUrl,
        uploading: true
      });
      this.uploadingImages += 1;
      const formData = new FormData();
      formData.append("file", file);
      formData.append("directory", "common");
      api
        .uploadSysFile(formData)
        .then(res => {
          this.uploadingImages = Math.max(0, this.uploadingImages - 1);
          const idx = this.imagePreviews.findIndex(item => item.id === tempId);
          if (idx < 0 || this._isDestroyed) {
            if (localUrl) window.URL.revokeObjectURL(localUrl);
            return;
          }
          // 公共上传接口返回列表，兼容历史环境的单对象返回。
          const payload = res && res.data;
          const data = Array.isArray(payload) ? payload[0] : payload;
          if (!this.isSuccessCode(res && res.code) || !data || !data.id) {
            this.imagePreviews.splice(idx, 1);
            if (localUrl) window.URL.revokeObjectURL(localUrl);
            this.$message.error((res && res.msg) || this.$t("cm.fail"));
            return;
          }
          this.$set(this.imagePreviews, idx, {
            id: data.id,
            name: data.originalName || file.name,
            // 本次上传继续显示已选择图片的本地Blob；重新查询时按ID认证读取。
            url: localUrl,
            uploading: false
          });
        })
        .catch(err => {
          this.uploadingImages = Math.max(0, this.uploadingImages - 1);
          const idx = this.imagePreviews.findIndex(item => item.id === tempId);
          if (idx >= 0) this.imagePreviews.splice(idx, 1);
          if (localUrl) window.URL.revokeObjectURL(localUrl);
          this.$message.error((err && err.msg) || this.$t("cm.fail"));
        });
    },
    removeImage(index) {
      const item = this.imagePreviews[index];
      if (item && item.url && item.url.indexOf("blob:") === 0) {
        window.URL.revokeObjectURL(item.url);
      }
      this.imagePreviews.splice(index, 1);
    },
    addSegment() {
      this.relatedSegments.push({
        id: nextId(),
        segmentNo: "",
        segmentName: "",
        startPoint: "",
        endPoint: "",
        relationType: "安装位置",
        integrity: "待补",
        status: "待确认"
      });
    },
    removeSegment(row) {
      this.relatedSegments = this.relatedSegments.filter(item => item.id !== row.id);
    },
    onSegmentSelectionChange(val) {
      this.selectedSegments = val || [];
    },
    batchConfirmSegments() {
      if (!this.selectedSegments.length) {
        this.$message.warning(this.$t("lang.select_delete_item"));
        return;
      }
      const ids = this.selectedSegments.map(item => item.id);
      this.relatedSegments.forEach(item => {
        if (ids.indexOf(item.id) !== -1) item.status = "已确认";
      });
    },
    batchRemoveSegments() {
      if (!this.selectedSegments.length) {
        this.$message.warning(this.$t("lang.select_delete_item"));
        return;
      }
      const ids = this.selectedSegments.map(item => item.id);
      this.relatedSegments = this.relatedSegments.filter(
        item => ids.indexOf(item.id) === -1
      );
      this.selectedSegments = [];
    },
    applyMaintenanceFilter() {
      this.maintenanceFilter = Object.assign({}, this.maintenanceQuery);
    },
    resetMaintenanceFilter() {
      this.maintenanceQuery = {
        startDate: "",
        endDate: "",
        round: "",
        status: ""
      };
      this.maintenanceFilter = Object.assign({}, this.maintenanceQuery);
    },
    editMaintenance(row) {
      this.maintenanceForm = Object.assign(emptyMaintenance(), row, {
        itemList: row.items ? String(row.items).split(/[、,，]/).filter(Boolean) : []
      });
    },
    removeMaintenance(row) {
      this.maintenanceRecords = this.maintenanceRecords.filter(
        item => item.id !== row.id
      );
      if (this.maintenanceForm.id === row.id) {
        this.maintenanceForm = emptyMaintenance();
      }
    },
    saveMaintenance() {
      const form = this.maintenanceForm;
      const record = Object.assign({}, form, {
        id: form.id || nextId(),
        items: (form.itemList || []).join("、")
      });
      const index = this.maintenanceRecords.findIndex(item => item.id === record.id);
      if (index >= 0) {
        this.$set(this.maintenanceRecords, index, record);
      } else {
        this.maintenanceRecords.unshift(record);
      }
      this.maintenanceForm = emptyMaintenance();
      this.$message.success(this.$t("cm.savesuccess"));
    },
    statusClass(status) {
      if (status === "异常") return "is-error";
      if (status === "待确认") return "is-warn";
      return "is-success";
    },
    onSaveClick() {
      if (this.saving) return;
      this._debouncedSave && this._debouncedSave();
    },
    /** 新开大屏页，按元件编号定位三维模型。 */
    viewModel() {
      const pipelineId = String(
        (this.form && this.form.nodeName) ||
          (this.detail && this.detail.nodeName) ||
          ""
      ).trim();
      if (!pipelineId) {
        this.$message.warning(this.$t("lang.component_no") + this.$t("cm.required"));
        return;
      }
      const domain = String(
        process.env.DOMAIN_PATH || this.$DomainPath || ""
      ).replace(/\/$/, "");
      const url =
        (domain || window.location.origin) +
        "/#/YJ3DVP?PipelineId=" +
        encodeURIComponent(pipelineId);
      window.open(url, "_blank");
    },
    toNumber(val) {
      if (val === "" || val === null || val === undefined) return null;
      const num = Number(val);
      return Number.isFinite(num) ? num : null;
    },
    toInteger(val) {
      if (val === "" || val === null || val === undefined) return null;
      const num = Number(val);
      if (!Number.isFinite(num)) return null;
      return Math.trunc(num);
    },
    toText(val) {
      if (val === null || val === undefined) return "";
      return val;
    },
    /** 按现有规则整理属性，并在保存前校验去除首尾空格后的非空名称。 */
    buildPrivateAttributes() {
      const attributes = (this.privateAttrs || [])
        .map(item => ({
          name: String(this.toText(item && item.name) || "").trim(),
          value: String(this.toText(item && item.value)),
        }))
        .filter(item => item.name || item.value);
      const names = new Set();
      attributes.forEach(item => {
        // 保存前检查完整回显内容，不能让超长输入直到后端才报错，也不能截断已有JSON说明。
        validateInputText(item.name, { maxLength: 128, kind: "text" }, "属性名称");
        validateInputText(item.value, { maxLength: 20000, kind: "multiline" }, "属性值");
        // 空名称保持原有可选语义，不把多个待填写行当作重复属性。
        if (!item.name) return;
        if (names.has(item.name)) {
          throw new Error("私有属性名称不能重复：" + item.name);
        }
        names.add(item.name);
      });
      return attributes;
    },
    buildAttachmentIds() {
      return (this.imagePreviews || [])
        .filter(
          item =>
            item &&
            item.id &&
            !item.uploading &&
            String(item.id).indexOf("row-") !== 0
        )
        .map(item => String(item.id));
    },
    buildUpdatePayload() {
      const form = this.form || {};
      validateLofDetailParameters(form);
      return {
        ...lofDetailPayload(form),
        id: this.detail.id || this.directoryId,
        pipelineNo: this.toText(form.pipelineNo),
        pipelineName: this.toText(form.pipelineName),
        startPoint: this.toText(form.startPoint),
        endPoint: this.toText(form.endPoint),
        workingMedium: this.toText(form.workingMedium),
        nominalDiameter: this.toNumber(form.nominalDiameter),
        outerDiameter: this.toNumber(form.outerDiameter),
        wallThickness: this.toNumber(form.wallThickness),
        material: this.toText(form.material),
        specCode: this.toText(form.specCode),
        designPressure: this.toNumber(form.designPressure),
        designTemperature: this.toNumber(form.designTemperature),
        operatingPressure: this.toNumber(form.operatingPressure),
        operatingTemperature: this.toNumber(form.operatingTemperature),
        isoCode: this.toText(form.isoCode),
        componentType: this.toInteger(form.componentType),
        fluidDensity: this.toNumber(form.fluidDensity),
        maxVelocity: this.toNumber(
          form.maxVelocity !== "" && form.maxVelocity != null
            ? form.maxVelocity
            : form.flowVelocity
        ),
        isChokedFlow: this.toInteger(form.isChokedFlow),
        hasSlugFlow: this.toInteger(form.hasSlugFlow),
        equipmentType: this.toText(form.equipmentType),
        spanReference: this.toNumber(form.spanReference),
        lofRemark: this.toText(form.lofRemark),
        mediumType: this.toInteger(form.mediumType),
        materialGrade: this.toText(form.materialGrade),
        elasticModulus: this.toNumber(form.elasticModulus),
        poissonRatio: this.toNumber(form.poissonRatio),
        materialDensity: this.toNumber(form.materialDensity),
        yieldStrength: this.toNumber(form.yieldStrength),
        fatigueLimit: this.toNumber(form.fatigueLimit),
        naturalFrequencyParams: writeFrequencyParams(form),
        annualUnplannedStops: this.toInteger(form.annualUnplannedStops),
        annualStartStops: this.toInteger(form.annualStartStops),
        annualFastValveActions: this.toInteger(form.annualFastValveActions),
        periodicOperation: this.toText(form.periodicOperation),
        c1Level: this.toInteger(form.c1Level),
        c2Level: this.toInteger(form.c2Level),
        c3Level: this.toInteger(form.c3Level),
        c4Level: this.toInteger(form.c4Level),
        hasThrottlingElement: this.toInteger(form.hasThrottlingElement),
        hasReciprocatingEquipment: this.toInteger(form.hasReciprocatingEquipment),
        hasCentrifugalEquipment: this.toInteger(form.hasCentrifugalEquipment),
        lowFlowRatio: this.toNumber(form.lowFlowRatio),
        fastActingValveType: this.toInteger(form.fastActingValveType),
        hasFlashingCavitation: this.toInteger(form.hasFlashingCavitation),
        hasThermowellProbe: this.toInteger(form.hasThermowellProbe),
        hasDeadBranch: this.toInteger(form.hasDeadBranch),
        vibrationFailureHistory: this.toInteger(form.vibrationFailureHistory),
        manufacturingStandard: this.toText(form.manufacturingStandard),
        weldCode: this.toText(form.weldCode),
        weldType: this.toText(form.weldType),
        weldCategory: this.toText(form.weldCategory),
        stressConcentrationFactor: this.toNumber(form.stressConcentrationFactor),
        fatigueLevel: this.toText(form.fatigueLevel),
        visualDefectStandard: this.toText(form.visualDefectStandard),
        length: this.toNumber(form.length),
        drawingNo: this.toText(form.drawingNo),
        functionLocation: this.toText(form.functionLocation),
        typeName: this.toText(form.typeName),
        modelNo: this.toText(form.modelNo),
        mass: this.toNumber(form.mass),
        twType: this.toText(form.twType),
        dtw: this.toNumber(form.dtw),
        Ltw: this.toNumber(form.Ltw),
        fluidViscosity: this.toNumber(form.fluidViscosity),
        schedule: this.toNumber(form.schedule),
        has90Reinforcement: this.toInteger(form.has90Reinforcement),
        privateAttributes: this.buildPrivateAttributes(),
        attachmentIds: this.buildAttachmentIds()
      };
    },
    saveDetail() {
      if (this.saving) return;
      if (this.uploadingImages > 0) {
        this.$message.warning(this.$t("lang.file_uploading"));
        return;
      }
      let payload;
      try {
        payload = this.buildUpdatePayload();
      } catch (error) {
        this.$message.warning(error.message);
        return;
      }
      if (!payload.id) return;
      this.saving = true;
      api
        .updateResourceDirectory(payload)
        .then(res => {
          this.saving = false;
          if (this.isSuccessCode(res && res.code)) {
            this.$message.success(this.$t("cm.savesuccess"));
            this.$emit("updated");
            this.loadDetail();
          } else {
            this.$message.error((res && res.msg) || this.$t("cm.fail"));
          }
        })
        .catch(() => {
          this.saving = false;
        });
    }
  }
};
</script>

<style lang="less" scoped>
.lof-parameter-error {
  color: #f56c6c;
  font-size: 12px;
  line-height: 18px;
  margin-top: 4px;
}
.directory-detail {
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: #f4f6f9;
  padding: 4px 4px 0;
  box-sizing: border-box;
}
.detail-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  margin-bottom: 12px;
}
.detail-crumb {
  font-size: 13px;
  color: #909399;
  .crumb-sep {
    margin: 0 6px;
    font-size: 12px;
  }
  .crumb-current {
    color: #1f2329;
    font-weight: 500;
  }
}
.detail-top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.material-match-field {
  display: flex;
  align-items: center;
  gap: 6px;
}
.material-match-field .el-input {
  flex: 1;
  min-width: 0;
}
.material-match-tip {
  margin-bottom: 10px;
  color: #909399;
  font-size: 12px;
  line-height: 1.6;
}
.save-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  height: 32px;
  padding: 0 15px;
  font-size: 12px;
  line-height: 1;
  color: #606266;
  background: #fff;
  border: 1px solid #dcdfe6;
  border-radius: 3px;
  cursor: pointer;
}
.save-status:hover {
  color: #409eff;
  border-color: #c6e2ff;
  background-color: #ecf5ff;
}
.detail-head-card,
.detail-body-card {
  background: #fff;
  border: 1px solid #e6e8eb;
  border-radius: 8px;
  margin-bottom: 12px;
}
.detail-head-card {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  gap: 16px;
  h2 {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
    color: #1f2329;
    line-height: 28px;
  }
}
.detail-head-actions {
  flex-shrink: 0;
}
.detail-body-card {
  flex: 1;
  min-height: 0;
  margin-bottom: 0;
  overflow: auto;
  padding: 0 20px 20px;
}
.detail-tabs {
  /deep/ .el-tabs__header {
    margin-bottom: 16px;
  }
  /deep/ .el-tabs__nav-wrap::after {
    height: 1px;
    background-color: #e6e8eb;
  }
  /deep/ .el-tabs__item {
    height: 44px;
    line-height: 44px;
    font-size: 14px;
    color: #606266;
    display: inline-flex;
    align-items: center;
    white-space: nowrap;
    flex-shrink: 0;
  }
  /deep/ .el-tabs__item.is-active {
    color: #1a6fc4;
    font-weight: 600;
  }
  /deep/ .el-tabs__active-bar {
    background-color: #1a6fc4;
    height: 2px;
  }
  .tab-with-icon {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    line-height: 1;
  }
  /deep/ .tab-svg {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }
}
.detail-body-card.is-fill-tab {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding-bottom: 8px;
}
.detail-body-card.is-fill-tab .detail-tabs {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.detail-body-card.is-fill-tab /deep/ .el-tabs__header {
  flex-shrink: 0;
}
.detail-body-card.is-fill-tab /deep/ .el-tabs__content {
  flex: 1;
  min-height: 0;
  position: relative;
}
.detail-body-card.is-fill-tab /deep/ .el-tab-pane {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  overflow: hidden;
}
.section-block {
  margin-bottom: 8px;
  padding-top: 4px;
  & + .section-block {
    margin-top: 8px;
    padding-top: 20px;
    border-top: 1px solid #e6e8eb;
  }
}
.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #1f2329;
  margin-bottom: 16px;
  padding-left: 10px;
  line-height: 16px;
  border-left: 4px solid #1a6fc4;
}
.form-grid {
  .el-col {
    margin-bottom: 16px;
  }
}
.field {
  label {
    display: block;
    font-size: 12px;
    color: #909399;
    margin-bottom: 6px;
    line-height: 18px;
  }
  /deep/ .el-select,
  /deep/ .el-date-editor {
    width: 100%;
  }
  /deep/ .el-input.is-disabled .el-input__inner {
    color: #1f2329;
    background: #fff;
  }
}
.component-library-value {
  display: block;
  min-height: 32px;
  padding: 7px 10px;
  color: #1f2329;
  background: #fff;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  line-height: 16px;
  word-break: break-word;
}
.req {
  color: #ef4444;
  margin-left: 2px;
}
.private-panel {
  margin-top: 8px;
}
.sub-label {
  font-size: 12px;
  font-weight: 500;
  color: #64748b;
  margin-bottom: 8px;
  line-height: 18px;
}
.private-table-wrap {
  overflow: hidden;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #fff;
  /deep/ .el-table {
    font-size: 13px;
  }
  /deep/ .el-table::before,
  /deep/ .el-table--group::after,
  /deep/ .el-table--border::after {
    display: none;
  }
  /deep/ .el-table th {
    background: #f1f5f9;
    color: #64748b;
    font-weight: 500;
    font-size: 13px;
    height: 40px;
    padding: 0;
    border-bottom: 1px solid #e2e8f0;
  }
  /deep/ .el-table td {
    padding: 8px 12px;
    border-bottom: 1px solid #e2e8f0;
  }
  /deep/ .el-table .cell {
    padding: 0 12px;
    overflow: visible;
  }
  /deep/ .el-input {
    width: 100%;
    display: block;
  }
  /deep/ .el-input__inner {
    width: 100%;
    height: 32px;
    line-height: 32px;
    border-radius: 4px;
    border-color: #e2e8f0;
    box-sizing: border-box;
  }
  /deep/ .el-table__row:last-child td {
    border-bottom: none;
  }
}
.delete-link {
  color: #ef4444 !important;
  padding: 0 !important;
  &:hover {
    text-decoration: underline;
  }
}
.add-attr-btn {
  margin-top: 10px;
  color: #1f2937;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  font-weight: 500;
  &:hover,
  &:focus {
    color: #1a6fc4;
    border-color: #1a6fc4;
    background: #f8fbff;
  }
}
.image-panel {
  margin-top: 20px;
}
.image-list {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 12px;
}
.image-thumb {
  position: relative;
  width: 96px;
  height: 96px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f1f5f9;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-size: 12px;
  color: #64748b;
  gap: 4px;
  i.el-icon-picture-outline {
    font-size: 22px;
    color: #94a3b8;
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .el-icon-close {
    position: absolute;
    top: 4px;
    right: 4px;
    cursor: pointer;
    background: rgba(15, 23, 42, 0.55);
    color: #fff;
    border-radius: 50%;
    font-size: 12px;
    padding: 2px;
  }
}
.image-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}
.hidden-file {
  display: none;
}
.file-picker {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  height: 36px;
  padding: 0 8px 0 4px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #fff;
  cursor: pointer;
  gap: 8px;
  &:hover {
    border-color: #1a6fc4;
  }
  /deep/ .el-button {
    border: none;
    background: transparent;
    padding: 0 8px;
    color: #334155;
    font-weight: 500;
  }
}
.file-hint {
  font-size: 12px;
  color: #94a3b8;
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.toolbar-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.toolbar-search {
  width: 240px;
}
.toolbar-select {
  width: 160px;
}
.ml-auto {
  margin-left: auto;
}
.batch-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  padding: 10px 12px;
  border: 1px solid #e6e8eb;
  border-radius: 8px;
  font-size: 12px;
  color: #909399;
}
.relate-hint {
  margin-top: 12px;
  padding: 16px;
  text-align: center;
  color: #909399;
  font-size: 13px;
  border: 1px dashed #e6e8eb;
  border-radius: 8px;
}
.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}
.mini-stat {
  border: 1px solid #e6e8eb;
  border-radius: 8px;
  padding: 12px;
  p {
    margin: 0 0 6px;
    font-size: 12px;
    color: #909399;
  }
  strong {
    font-size: 18px;
    color: #1f2329;
  }
  .danger {
    color: #ef4444;
  }
}
.filter-row {
  padding: 12px;
  border: 1px solid #e6e8eb;
  border-radius: 8px;
  align-items: flex-end;
}
.field.compact {
  min-width: 160px;
}
.filter-actions {
  margin-left: auto;
  display: flex;
  gap: 8px;
}
.status-tag {
  display: inline-flex;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  &.is-success {
    color: #10b981;
    background: rgba(16, 185, 129, 0.1);
  }
  &.is-warn {
    color: #f59e0b;
    background: rgba(245, 158, 11, 0.1);
  }
  &.is-error {
    color: #ef4444;
    background: rgba(239, 68, 68, 0.1);
  }
}
.check-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding-top: 4px;
}
.form-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}
</style>
