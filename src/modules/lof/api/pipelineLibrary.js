import axios from "@/api/http";

const BASE_URL = "/lof-pipelines";

export default {
  page(data) {
    return axios.post(BASE_URL + "/page", data, { apiTitle: "分页查询LOF管线数据" });
  },
  template() {
    return axios.get(BASE_URL + "/export-template", { responseType: "blob", apiTitle: "下载管道数据模板" });
  },
  importExcel(file) {
    const data = new FormData();
    data.append("file", file);
    return axios.post(BASE_URL + "/import", data, {
      headers: { "Content-Type": "multipart/form-data" }, timeout: 30 * 60 * 1000, apiTitle: "按管线编号更新管道数据"
    });
  },
  exportExcel(data) {
    return axios.post(BASE_URL + "/export", data, { responseType: "blob", apiTitle: "导出管道数据" });
  },
  find(id) {
    return axios.get(BASE_URL + "/" + encodeURIComponent(id), { apiTitle: "查询LOF管线数据详情" });
  },
  create(data) {
    return axios.post(BASE_URL + "/create", data, { apiTitle: "新增LOF管线数据" });
  },
  update(data) {
    return axios.post(BASE_URL + "/update", data, { apiTitle: "修改LOF管线数据" });
  },
  remove(ids) {
    return axios.post(BASE_URL + "/delete", { ids: ids }, { apiTitle: "逻辑删除LOF管线数据" });
  },
  dictionary(dictCode) {
    return axios.get("/data-dictionaries/items", {
      params: { dictCode: dictCode },
      apiTitle: "查询LOF管线数据字典"
    });
  },
  materials(query) {
    return axios.post("/data-material-libraries/page", query, { apiTitle: "查询材料库匹配项" });
  }
};
