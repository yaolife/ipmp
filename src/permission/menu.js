/*
 * @Author: [P631038]杨旭
 * @Date: 2024-11-08 17:14:00
 * @LastEditors: [P631038]杨旭
 * @LastEditTime: 2025-04-29 14:00:04
 * @FilePath: \4.2.0-node16\cud4demo-ui\src\permission\menu.js
 * @Description:
 */
// 侧边栏菜单由 user/perm/getMenuPermission 决定，这里不再用本地 menu.json 拦截路由
export function hasMenuPermission() {
    return true;
}
