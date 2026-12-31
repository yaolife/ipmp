import axios from '@/api/http';
import draftsApi from '@/modules/drafts/api';

const tm01BaseUrl = '/tm01-assessments';
const tm02BaseUrl = '/tm02-assessments';
const tm05BaseUrl = '/tm05-assessments';
const lofLedgerBaseUrl = '/lof-ledger';
const lofOperatingConditionBaseUrl = '/lof-operating-conditions';

function unwrap(res) {
    return res && res.data;
}

const PIPE_DIRECTORY_TYPE = 0;

export default {
    pageLofSegmentOptions: function(params) {
        return axios.post('/model-resource-directories/lof-segments/page', params, {
            apiTitle: '分页搜索LOF跨距选项'
        }).then(unwrap);
    },
    getCalculationInputs: function(segmentId) {
        return axios.get(lofLedgerBaseUrl + '/' + encodeURIComponent(segmentId) + '/calculation-inputs', {
            apiTitle: '按跨距读取评估基础数据'
        }).then(unwrap);
    },
    pageLedger: function(params) {
        return axios.post(lofLedgerBaseUrl + '/page', params, {
            apiTitle: '分页查询 LOF 三维台账'
        }).then(unwrap);
    },
    getLedgerComponents: function(segmentId) {
        return axios.get(lofLedgerBaseUrl + '/' + encodeURIComponent(segmentId) + '/components', {
            apiTitle: '查询跨距沿程元件详情'
        }).then(unwrap);
    },
    getLofOperatingConditions: function(basicInfoId) {
        return axios.get(lofOperatingConditionBaseUrl + '/by-basic-info/' + encodeURIComponent(basicInfoId), {
            apiTitle: '按跨距查询LOF工况'
        }).then(unwrap);
    },
    createLofOperatingCondition: function(params) {
        return axios.post(lofOperatingConditionBaseUrl + '/create', params, {
            apiTitle: '新增跨距LOF工况'
        }).then(unwrap);
    },
    updateLofOperatingCondition: function(params) {
        return axios.post(lofOperatingConditionBaseUrl + '/update', params, {
            apiTitle: '修改跨距LOF工况'
        }).then(unwrap);
    },
    deleteLofOperatingConditions: function(params) {
        return axios.post(lofOperatingConditionBaseUrl + '/delete', params, {
            apiTitle: '删除跨距LOF工况'
        }).then(unwrap);
    },
    importLofOperatingConditions: function(formData) {
        return axios.post(lofOperatingConditionBaseUrl + '/import', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 30 * 60 * 1000,
            apiTitle: '导入跨距LOF工况'
        }).then(unwrap);
    },
    downloadLofOperatingConditionTemplate: function() {
        return axios.get(lofOperatingConditionBaseUrl + '/export-template', {
            params: { layout: 'multi-span' },
            responseType: 'blob',
            apiTitle: '下载LOF工况模板'
        });
    },
    autoAnalyzeLedger: function(params) {
        return axios.post(lofLedgerBaseUrl + '/auto-analyze', params, {
            apiTitle: '一键自动分析 LOF 三维台账'
        }).then(unwrap);
    },
    exportSingleLedgerReport: function(params) {
        return axios.post(lofLedgerBaseUrl + '/export-single-report', params, {
            responseType: 'blob',
            apiTitle: '导出单管段 LOF 报告'
        });
    },
    exportBatchLedgerReport: function(params) {
        return axios.post(lofLedgerBaseUrl + '/export-batch-report', params, {
            responseType: 'blob',
            apiTitle: '批量导出 LOF 报告'
        });
    },
    getResourceDirectoryTree: function(params) {
        return draftsApi.getLofSegmentTree(
            Object.assign({
                moduleType: PIPE_DIRECTORY_TYPE
            }, params || {})
        );
    },
    getLatestEnabledModelTree: function() {
        return draftsApi.getLatestEnabledModelTree();
    },
    getLatestEnabledModelTreeRoots: draftsApi.getLatestEnabledModelTreeRoots,
    getLatestEnabledModelTreeChildren: draftsApi.getLatestEnabledModelTreeChildren,
    getResourceDirectoryDetail: draftsApi.getResourceDirectoryDetail,
    matchMaterialLibrary: draftsApi.matchMaterialLibrary,
    getMaterialElasticModulus: function(id, temperature) {
        return axios.get('/data-material-libraries/' + encodeURIComponent(id) + '/elastic-modulus', {
            params: { temperature: temperature },
            apiTitle: '按运行温度查询已选材料弹性模量(Pa)'
        }).then(unwrap);
    },
    checkTm01Inputs: function(params) {
        return axios.post(tm01BaseUrl + '/check-inputs', params, {
            apiTitle: '检查定性评估全部工况的输入'
        }).then(unwrap);
    },
    evaluate: function(params) {
        return axios.post(tm01BaseUrl + '/evaluate', params, {
            apiTitle: '执行定性评估'
        }).then(unwrap);
    },
    save: function(params) {
        return axios.post(tm01BaseUrl + '/save', params, {
            apiTitle: '保存定性评估结果'
        }).then(unwrap);
    },
    getDetail: function(id) {
        return axios.get(tm01BaseUrl + '/' + id, {
            apiTitle: '查询定性评估详情'
        }).then(unwrap);
    },
    pageHistory: function(params) {
        return axios.post(tm01BaseUrl + '/history/page', params, {
            apiTitle: '查询定性评估版本历史'
        }).then(unwrap);
    },
    pageTm02History: function(params) {
        return axios.post(tm02BaseUrl + '/history/page', params, {
            apiTitle: '查询定量评估版本历史'
        }).then(unwrap);
    },
    evaluateTm02: function(params) {
        return axios.post(tm02BaseUrl + '/evaluate', params, {
            apiTitle: '执行定量评估'
        }).then(unwrap);
    },
    saveTm02: function(params) {
        return axios.post(tm02BaseUrl + '/save', params, {
            apiTitle: '保存定量评估结果'
        }).then(unwrap);
    },
    getTm02Detail: function(id) {
        return axios.get(tm02BaseUrl + '/' + id, {
            apiTitle: '查询定量评估详情'
        }).then(unwrap);
    },
    evaluateTm05: function(params) {
        return axios.post(tm05BaseUrl + '/evaluate', params, {
            apiTitle: '执行振动校核'
        }).then(unwrap);
    },
    saveTm05: function(params) {
        return axios.post(tm05BaseUrl + '/save', params, {
            apiTitle: '保存振动校核结果'
        }).then(unwrap);
    },
    getTm05Detail: function(id) {
        return axios.get(tm05BaseUrl + '/' + id, {
            apiTitle: '查询振动校核详情'
        }).then(unwrap);
    },
    pageTm05History: function(params) {
        return axios.post(tm05BaseUrl + '/history/page', params, {
            apiTitle: '查询振动校核版本历史'
        }).then(unwrap);
    }
};
