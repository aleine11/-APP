<template>
  <el-container class="app-container">
    <!-- 侧边导航 -->
    <el-aside width="200px" class="app-aside">
      <div class="logo">
        <span class="logo-icon">🐴</span>
        <span class="logo-text">黑马记账</span>
      </div>
      <el-menu
        :default-active="activeMenu"
        router
        background-color="#1a1a2e"
        text-color="#a0a0b8"
        active-text-color="#ffd700"
      >
        <el-menu-item index="/add">
          <el-icon><Plus /></el-icon>
          <span>记一笔</span>
        </el-menu-item>
        <el-menu-item index="/bills">
          <el-icon><List /></el-icon>
          <span>账单列表</span>
        </el-menu-item>
        <el-menu-item index="/stats">
          <el-icon><PieChart /></el-icon>
          <span>月度统计</span>
        </el-menu-item>
        <el-menu-item index="/categories">
          <el-icon><Setting /></el-icon>
          <span>分类管理</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <!-- 主内容区 -->
    <el-main class="app-main">
      <router-view />
    </el-main>
  </el-container>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Plus, List, PieChart, Setting } from '@element-plus/icons-vue'

const route = useRoute()
const activeMenu = computed(() => route.path)
</script>

<style lang="scss" scoped>
.app-container {
  height: 100vh;
}
.app-aside {
  background-color: #1a1a2e;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.logo {
  padding: 24px 20px;
  display: flex;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.logo-icon { font-size: 28px; }
.logo-text {
  font-size: 20px;
  font-weight: 700;
  color: #ffd700;
  letter-spacing: 2px;
}
.el-menu {
  border-right: none;
  flex: 1;
  padding-top: 8px;
}
.el-menu-item {
  margin: 2px 8px;
  border-radius: 8px;
  &:hover {
    background-color: rgba(255, 255, 255, 0.06) !important;
  }
}
.app-main {
  background-color: #f5f6fa;
  padding: 24px;
  overflow-y: auto;
}
</style>
