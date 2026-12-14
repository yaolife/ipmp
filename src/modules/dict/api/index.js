import axios from "@/api/http";

// 复用CUD管理组件的字段与树结构；业务接口直接操作CUD原生表，避免依赖外网缺失的CUD运行包。
const BASE = "/data-dictionaries";

/**
 * 将项目统一响应转换为既有CUD页面使用的字符串状态码，网络失败也返回明确失败结果。
 * @param {Promise} request 本次HTTP请求
 * @return {Promise<Object>} CUD页面可识别的结果，失败绝不伪装为成功
 */
function response(request) {
  return request.then(result => {
    const body = result && result.data;
    return Object.assign({}, body, { code: body && String(body.code) === "0" ? "0" : "1" });
  }).catch(error => ({ code: "1", msg: error.message || "字典服务暂不可用" }));
}

export default {
  /**
   * 获取当前应用的未删除字典树。
   * @param {Object} params 既有组件参数，应用隔离以服务端为准
   * @return {Promise<Object>} 字典分类树
   */
  DictTreeAPI(params) { return response(axios.get(BASE + "/tree", { params, apiTitle: "查询数据字典" })); },
  /**
   * 新增字典分类。
   * @param {Object} data CUD分类表单
   * @return {Promise<Object>} 新分类主键
   */
  saveDictAPI(data) { return response(axios.post(BASE + "/groups/create", data)); },
  /**
   * 修改字典分类。
   * @param {Object} data 含主键的CUD分类表单
   * @return {Promise<Object>} 保存结果
   */
  updateDictAPI(data) { return response(axios.post(BASE + "/groups/update", data)); },
  /**
   * 查询当前选中字典项树。
   * @param {Object} params 字典主键及标签筛选
   * @return {Promise<Object>} 未删除项树
   */
  dictTreeItemAPI(params) { return response(axios.get(BASE + "/items", { params })); },
  /**
   * 新增字典项。
   * @param {Object} data CUD字典项表单
   * @return {Promise<Object>} 新项主键
   */
  saveDictItemAPI(data) { return response(axios.post(BASE + "/items/create", data)); },
  /**
   * 修改字典项。
   * @param {Object} data 含主键的CUD字典项表单
   * @return {Promise<Object>} 保存结果
   */
  updateDictItemAPI(data) { return response(axios.post(BASE + "/items/update", data)); },
  /**
   * 通过POST逻辑删除单项，避免使用GET执行写操作。
   * @param {Object} data 待删除项主键
   * @return {Promise<Object>} 删除结果
   */
  deleteDictItemAPI(data) { return response(axios.post(BASE + "/items/delete", data)); },
  /**
   * 原子删除多项，后端拒绝遗漏子项的父项删除。
   * @param {Array<string>} ids 选中字典项主键
   * @return {Promise<Object>} 批量删除结果
   */
  batchDeleteDictItemAPI(ids) { return response(axios.post(BASE + "/items/delete", { ids })); },
  /**
   * 逻辑删除分类及其项。
   * @param {Object} data 当前分类主键
   * @return {Promise<Object>} 删除结果
   */
  deleteDictAPI(data) { return response(axios.post(BASE + "/groups/delete", data)); },
  /**
   * 检查当前字典的项编码及标签冲突。
   * @param {Object} data 编码、标签、分类和可选原主键
   * @return {Promise<Object>} 冲突时data为true
   */
  checkduplicate(data) { return response(axios.post(BASE + "/items/check-duplicate", data)); },
  /**
   * 保留CUD既有远程分类协议，当前本地字典入口不调用远程服务。
   * @param {Object} params 既有CUD远程分类查询参数
   * @return {Promise<Object>} 原生远程接口响应
   */
  DictTreeRemoteAPI(params) {
    return axios.post("/dict/dictTreeRemote", params, { apiTitle: "远程字典树查询" }).then(res => res.data);
  },
  /**
   * 保留CUD既有远程项协议，避免隐藏远程页签的调用失去导出函数。
   * @param {Object} params 既有CUD远程字典项查询参数
   * @return {Promise<Object>} 原生远程接口响应
   */
  dictTreeItemRemoteAPI(params) {
    return axios.post("/dict/dictTreeItemRemote", params, { apiTitle: "远程字典项查询" }).then(res => res.data);
  }
};
