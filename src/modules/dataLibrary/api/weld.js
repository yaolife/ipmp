import axios from "@/api/http";

const base = "/data-weld-infos";

export default {
  page(data) { return axios.post(base + "/page", data, { apiTitle: "查询焊缝主管段" }); },
  children(data) { return axios.post(base + "/children", data, { apiTitle: "查询主管段焊缝" }); },
  update(data) { return axios.post(base + "/update", data, { apiTitle: "保存焊缝信息" }); },
  importExcel(data) {
    return axios.post(base + "/import", data, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 30 * 60 * 1000, apiTitle: "导入焊缝信息"
    });
  },
  exportExcel(data) {
    return axios.post(base + "/export", data, { responseType: "blob", apiTitle: "导出焊缝信息" });
  },
  template() {
    return axios.get(base + "/export-template", { responseType: "blob", apiTitle: "下载焊缝信息模板" });
  }
};
