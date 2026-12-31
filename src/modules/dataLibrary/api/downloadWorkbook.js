// 先识别后端返回的业务异常，避免把 JSON 错误响应下载成无法打开的工作簿。
export async function downloadBlob(response, name) {
  const contentType = response.headers && response.headers["content-type"] || "";
  if (contentType.indexOf("json") >= 0) {
    const text = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsText(response.data); });
    const error = JSON.parse(text); throw new Error(error.msg || error.message || "下载失败");
  }
  const href = URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a"); link.href = href; link.download = name;
  document.body.appendChild(link); link.click(); document.body.removeChild(link); URL.revokeObjectURL(href);
}
