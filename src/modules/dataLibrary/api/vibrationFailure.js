import axios from "@/api/http";

const BASE = "/data-vibration-failures";

/** 历史振动失效记录接口，业务响应统一从data.code及data.data读取。 */
export default {
  /** @param {Object} query 列表筛选及页码 @return {Promise} 分页响应 */
  page(query) { return axios.post(BASE + "/page", query, { apiTitle: "查询历史振动失效记录" }); },
  /** @param {string} id 历史主键 @return {Promise} 未删除记录详情 */
  find(id) { return axios.get(BASE + "/" + encodeURIComponent(id), { apiTitle: "查询失效历史详情" }); },
  /** @param {Object} form 三项业务字段 @return {Promise} 新增记录 */
  create(form) { return axios.post(BASE + "/create", form, { apiTitle: "新增历史振动失效记录" }); },
  /** @param {Object} form 含主键的完整表单，null表示清空 @return {Promise} 保存结果 */
  update(form) { return axios.post(BASE + "/update", form, { apiTitle: "修改历史振动失效记录" }); },
  /** @param {Array<string>} ids 历史主键集合 @return {Promise} 逻辑删除响应 */
  remove(ids) { return axios.post(BASE + "/delete", { ids }, { apiTitle: "删除历史振动失效记录" }); },
  /** @param {FormData} data 含file的Excel本体 @return {Promise} 新增条数 */
  importExcel(data) {
    return axios.post(BASE + "/import", data, {
      headers: { "Content-Type": "multipart/form-data" }, timeout: 30 * 60 * 1000, apiTitle: "导入历史振动失效记录"
    });
  },
  /** @param {Object} query 当前已查询条件，服务端忽略分页 @return {Promise} Excel或JSON错误 */
  exportExcel(query) { return axios.post(BASE + "/export", query, { responseType: "blob", apiTitle: "导出历史振动失效记录" }); },
  /** @return {Promise} 三列空Excel模板 */
  template() { return axios.get(BASE + "/export-template", { responseType: "blob", apiTitle: "下载历史记录模板" }); },
  /** @return {Promise} 原生CUD启用的是/否标签，不在页面写死枚举显示值 */
  options() { return axios.get("/data-dictionaries/items", { params: { dictCode: "LOF_YES_NO", itemStatus: "1" } }); }
};
