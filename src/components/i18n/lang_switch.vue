<!-- 多语言切换组件-->
<template>
  <el-select v-model="localLang" size="small" :popper-append-to-body="false" popper-class="cud-lang-dropdown">
    <el-option
      v-for="item in languages"
      :key="item.code"
      :value="item.code"
      :label="$i18nn(item.name)"
    />
  </el-select>
</template>

<script>
import { mapMutations, mapState } from "vuex";

const localLanguages = [
  { code: "pt", name: "葡萄牙语" },
  { code: "en", name: "English" },
  { code: "cn", name: "中文" },
];

export default {
  name: "langSwitch",
  created() {
    this.setLanguages(localLanguages);
  },
  computed: {
    ...mapState({ languages: (state) => state.i18n.languages }),
    localLang: {
      get() {
        return this.i18nLang;
      },
      set(val) {
        this.setLanguage(val);
        if ("en" === val) {
          this.$i18n.locale = "en-US";
          localStorage.setItem("language", "en");
        } else if ("pt" === val) {
          this.$i18n.locale = "pt";
          localStorage.setItem("language", "pt");
        } else {
          this.$i18n.locale = "zh-CN";
          localStorage.setItem("language", "cn");
        }
      },
    },
  },

  mounted() {
    //console.log(this.$store.state);
    let val = localStorage.getItem("language");
    if (val == null) {
      //默认中文
      val = "cn";
    }
    this.setLanguage(val);
    if ("en" === val) {
      this.$i18n.locale = "en-US";
      localStorage.setItem("language", "en");
    } else if ("pt" === val) {
      this.$i18n.locale = "pt";
      localStorage.setItem("language", "pt");
    } else {
      this.$i18n.locale = "zh-CN";
      localStorage.setItem("language", "cn");
    }
  },
  methods: {
    ...mapMutations(["setLanguage", "setLanguages"]),
  },
};
</script>

<style scoped></style>
