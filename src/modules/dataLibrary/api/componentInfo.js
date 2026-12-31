import axios from "@/api/http";

// 只由库页面的静态配置传入资源路径，不接受用户输入作为接口地址。
export default function createApi(base, label) {
  return {
    page(data) { return axios.post(base + "/page", data, { apiTitle: "查询" + label + "主管段" }); },
    children(data) { return axios.post(base + "/children", data, { apiTitle: "查询主管段" + label }); },
    update(data) { return axios.post(base + "/update", data, { apiTitle: "保存" + label + "信息" }); },
    importExcel(data) {
      return axios.post(base + "/import", data, {
        headers: { "Content-Type": "multipart/form-data" }, timeout: 30 * 60 * 1000, apiTitle: "导入" + label + "信息"
      });
    },
    exportExcel(data) { return axios.post(base + "/export", data, { responseType: "blob", apiTitle: "导出" + label + "信息" }); },
    template(params) { return axios.get(base + "/export-template", { params, responseType: "blob", apiTitle: "下载" + label + "模板" }); }
  };
}
