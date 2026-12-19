import Vue from "vue";
import Router from "vue-router";
import manage from "@/components/manage";

// 登录页
import login from "@/modules/login/login";

// 管道数据库
import drafts from "@/modules/drafts/drafts";
// 数字孪生可视化
import digitalTwinScreen from "@/modules/screen/index";
// 支吊架数据库
import fupportInfo from "@/modules/fupport/fupportInfo";
import fupportDetail from "@/modules/fupport/page/fupportDetail";
// 管道模型数据库
import delegation from "@/modules/delegation/delegation";
// 模型管理
import modelManage from "@/modules/modelManage/modelManage";
// 管道数据基础库：维护管道详情导入时用于匹配的参数模板。
import pipelineDataLibrary from "@/modules/dataLibrary/pipelineDataLibrary.vue";
import vibrationFailureRecords from "@/modules/dataLibrary/vibrationFailureRecords.vue";
import weldInfoLibrary from "@/modules/dataLibrary/weldInfoLibrary.vue";
import componentInfoLibrary from "@/modules/dataLibrary/componentInfoLibrary.vue";
import isometricDrawingInfoLibrary from "@/modules/dataLibrary/isometricDrawingInfoLibrary.vue";
import lofOperatingConditionLibrary from "@/modules/dataLibrary/lofOperatingConditionLibrary.vue";
// 系统管理
import logManage from "@/modules/logManage/logManage.vue";
import apiManage from "@/modules/system/apiManage/apiManage.vue";
// 复用CUD原有字典界面，维护与计算读取共用同一套原生表。
import dictManage from "@/modules/dict/dict_manage.vue";
// 分析治理 / LOF
import lofLedger from "@/modules/lof/ledger.vue";
import qualitativeAssessment from "@/modules/lof/qualitativeAssessment.vue";
import quantitativeAssessment from "@/modules/lof/quantitativeAssessment.vue";
import vibrationCheck from "@/modules/lof/vibrationCheck.vue";
import lofPipelineLibrary from "@/modules/lof/pipelineLibrary.vue";
import pipeStressAnalysis from "@/modules/pipeStressAnalysis/pipeStressAnalysis.vue";

// 用户中心
import userinfo from "@/modules/authManage/userCenter/view/userinfo";
import password from "@/modules/authManage/userCenter/view/password";
import permission from "@/modules/authManage/userCenter/view/permission";

/** ---------- 其他页面路由 ---------- */
// 404页面
import nofindurl from "@/components/common/404";
// 401页面
import nopermission from "@/components/common/401";
// 面包屑
import breadcrumb from "@/components/common/breadcrumb";

import { getPixelStreamUrl } from "@/utils/pixelStream";

Vue.use(Router);

function redirectToYj3dvp(to) {
  let path = "/YJ3DVP";
  if (to.params.modelId) path += "/" + to.params.modelId;
  if (to.params.others) path += "/" + to.params.others;
  return path;
}

const _router = new Router({
  routes: [
    {
      path: "/login",
      name: "登录页面",
      component: login
    },
    {
      name: "YJ3DVP",
      path: "/YJ3DVP/:modelId?/:others?",
      component: digitalTwinScreen,
      meta: {
        title: "阳江核电融合定位可视化平台",
        menuCode: "digitalTwin",
        pixelStreamUrl: getPixelStreamUrl()
      },
      props: route => ({ key: route.path })
    },
    {
      path: "/screen/:modelId?/:others?",
      redirect: redirectToYj3dvp
    },
    {
      path: "/",
      name: "manage",
      component: manage,
      children: [
        {
          path: "",
          redirect: "/YJ3DVP"
        },
        {
          path: "/welcome/:id?",
          redirect: "/pipeDatabase"
        },
        {
          path: "/main",
          redirect: "/pipeDatabase"
        },
        {
          path: "/breadcrumb",
          name: "面包屑",
          component: breadcrumb,
          hidden: true
        },
        {
          path: "/404",
          name: "404页面",
          component: nofindurl
        },
        {
          path: "/401",
          name: "401页面",
          component: nopermission
        },
        // 资产管理
        {
          path: "/data/vibrationFailureRecords",
          name: "历史振动失效记录",
          component: vibrationFailureRecords,
          meta: { menuCode: "dataVibrationFailureRecords" }
        },
        {
          path: "/lof/pipelines",
          name: "管道数据",
          component: lofPipelineLibrary,
          meta: { menuCode: "lofPipelineLibrary" }
        },
        {
          path: "/pipeDatabase",
          name: "管道数据库",
          component: drafts,
          meta: "pipeDatabase",
          alias: "/drafts"
        },
        {
          path: "/hangerDatabase",
          name: "支吊架数据库",
          component: fupportInfo,
          meta: "hangerDatabase",
          alias: ["/concern", "/fupportInfo"]
        },
        {
          path: "/hangerDetail",
          name: "支吊架数据详情",
          component: fupportDetail,
          meta: "hangerDatabase",
          alias: "/fupportDetail"
        },
        {
          path: "/pipeComponentDatabase",
          name: "管道模型数据库",
          component: delegation,
          meta: "pipeComponentDatabase",
          alias: "/delegation"
        },
        {
          path: "/modelManage",
          name: "模型管理",
          component: modelManage,
          meta: "modelManage"
        },
        {
          path: "/logManage",
          name: "日志管理",
          component: logManage,
          meta: "logManage",
          alias: "/operationLogManage"
        },
        {
          path: "/apiManage",
          name: "接口管理",
          component: apiManage,
          meta: "apiManage"
        },
        {
          path: "/dict",
          name: "数据字典",
          component: dictManage,
          meta: { menuCode: "dict_manage" }
        },
        {
          path: "/lof/ledger",
          name: "三维台账",
          component: lofLedger,
          meta: "lofLedger"
        },
        {
          path: "/lof/qualitativeAssessment",
          name: "定性评估",
          component: qualitativeAssessment,
          meta: "lofQualitativeAssessment"
        },
        {
          path: "/lof/quantitativeAssessment",
          name: "定量评估",
          component: quantitativeAssessment,
          meta: "lofQuantitativeAssessment"
        },
        {
          path: "/lof/vibrationCheck",
          name: "振动校核",
          component: vibrationCheck,
          meta: "lofVibrationCheck"
        },
        {
          path: "/data/materialLibrary",
          name: "材料信息库",
          component: pipelineDataLibrary,
          meta: { menuCode: "dataMaterialLibrary", libraryType: "material" }
        },
        {
          path: "/data/valveInfoLibrary",
          name: "阀门信息库",
          component: componentInfoLibrary,
          props: { kind: "valve" },
          meta: { menuCode: "dataValveInfoLibrary" }
        },
        {
          path: "/data/orificeInfoLibrary",
          name: "孔板信息库",
          component: componentInfoLibrary,
          props: { kind: "orifice" },
          meta: { menuCode: "dataOrificeInfoLibrary" }
        },
        {
          path: "/data/weldInfoLibrary",
          name: "焊缝信息库",
          component: weldInfoLibrary,
          meta: { menuCode: "dataWeldInfoLibrary" }
        },
        {
          path: "/data/equipmentInfoLibrary",
          name: "设备信息库",
          component: componentInfoLibrary,
          props: { kind: "equipment" },
          meta: { menuCode: "dataEquipmentInfoLibrary" }
        },
        {
          path: "/data/smallBranchInfoLibrary",
          name: "小支管信息库",
          component: componentInfoLibrary,
          props: { kind: "smallBranch" },
          meta: { menuCode: "dataSmallBranchInfoLibrary" }
        },
        {
          path: "/data/isometricDrawingInfoLibrary",
          name: "等轴图图号库",
          component: isometricDrawingInfoLibrary,
          meta: { menuCode: "isometricDrawingInfoLibrary" }
        },
        {
          path: "/data/operatingConditionLibrary",
          name: "运行工况库",
          component: pipelineDataLibrary,
          meta: { menuCode: "dataOperatingConditionLibrary", libraryType: "operating" }
        },
        {
          path: "/data/lofOperatingConditions",
          name: "LOF工况信息",
          component: lofOperatingConditionLibrary,
          meta: { menuCode: "lofOperatingConditionLibrary" }
        },
        {
          path: "/pipeStressAnalysis",
          name: "管网应力分析",
          component: pipeStressAnalysis,
          meta: "pipeStressAnalysis"
        },
        // 用户中心
        {
          path: "/userinfo",
          component: userinfo,
          name: "基本信息",
          meta: "user_userinfo"
        },
        {
          path: "/password",
          component: password,
          name: "修改密码",
          meta: "user_password"
        },
        {
          path: "/permission",
          component: permission,
          name: "权限查询",
          meta: "user_permission"
        },
        {
          path: "*",
          redirect: "/YJ3DVP"
        }
      ]
    }
  ]
});
//解决重复点击导航时，控制台出现报错—--亦可在跳转时做判断
const VueRouterPush = Router.prototype.push
Router.prototype.push = function push(to) {
  return VueRouterPush.call(this, to).catch(err => err)
}
export default _router
