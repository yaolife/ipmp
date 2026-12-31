import axios from "@/api/http";

const base = "/lof-operating-conditions";

/** LOF跨距工况管理接口。 */
export default {
  page(data) { return axios.post(base + "/page", data, { apiTitle: "分页查询LOF工况" }); },
  basicOptions(keyword) { return axios.get(base + "/basic-options", { params: { keyword }, apiTitle: "查询LOF跨距选项" }); },
  create(data) { return axios.post(base + "/create", data, { apiTitle: "新增LOF工况" }); },
  update(data) { return axios.post(base + "/update", data, { apiTitle: "修改LOF工况" }); },
  remove(data) { return axios.post(base + "/delete", data, { apiTitle: "删除LOF工况" }); },
  importExcel(data) { return axios.post(base + "/import", data, { headers: { "Content-Type": "multipart/form-data" }, timeout: 30 * 60 * 1000, apiTitle: "导入LOF工况" }); },
  exportExcel(data) { return axios.post(base + "/export", data, { responseType: "blob", apiTitle: "导出LOF工况" }); },
  template() { return axios.get(base + "/export-template", { params: { layout: "multi-span" }, responseType: "blob", apiTitle: "下载LOF工况模板" }); }
};
