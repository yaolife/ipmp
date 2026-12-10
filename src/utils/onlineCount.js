import { getOnlineCount, userActive } from "@/api/api.js";

/** 查询当前在线人数。顶栏和三维页共用这一处解析。 */
export function fetchOnlineCount() {
  return getOnlineCount()
    .then(result => {
      const body = result && result.data;
      if (body && String(body.code) === "0") {
        const count = Number(body.data);
        if (Number.isFinite(count)) return count;
      }
      return 1;
    })
    .catch(() => 1);
}

/** 刷新本人在线状态，并返回当前在线人数。 */
export function syncOnlineCount() {
  userActive().catch(() => {});
  return fetchOnlineCount();
}
