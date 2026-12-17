import axios from "@/api/http";

const BASE_URL = "/isometric-drawing-infos";

export default {
  page(data) {
    return axios.post(BASE_URL + "/page", data, { apiTitle: "分页查询等轴图图号" });
  },
  update(data) {
    return axios.post(BASE_URL + "/update", data, { apiTitle: "修改等轴图图号" });
  },
  remove(id) {
    return axios.post(BASE_URL + "/delete/" + encodeURIComponent(id), {}, { apiTitle: "删除等轴图图号" });
  },
  importExcel(data) {
    return axios.post(BASE_URL + "/import", data, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 30 * 60 * 1000,
      apiTitle: "导入等轴图图号"
    });
  },
  template() {
    return axios.get(BASE_URL + "/export-template", { responseType: "blob", apiTitle: "下载等轴图图号模板" });
  }
};
