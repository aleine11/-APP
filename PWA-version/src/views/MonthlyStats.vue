<template>
  <div class="stats-page">
    <div class="page-header">
      <h2>月度统计</h2>
      <p class="page-subtitle">查看每月收支情况</p>
    </div>

    <!-- 月份选择 -->
    <div class="toolbar card-box">
      <el-select v-model="selectedMonth" placeholder="选择月份" @change="loadStats">
        <el-option v-for="m in months" :key="m" :label="formatMonth(m)" :value="m" />
      </el-select>
    </div>

    <div v-if="stats">
      <!-- 汇总卡片 -->
      <div class="summary-cards">
        <div class="stat-card expense-card">
          <div class="stat-card-label">总支出</div>
          <div class="stat-card-value">¥ {{ formatFen(stats.expenseTotal) }}</div>
        </div>
        <div class="stat-card income-card">
          <div class="stat-card-label">总收入</div>
          <div class="stat-card-value">¥ {{ formatFen(stats.incomeTotal) }}</div>
        </div>
        <div class="stat-card" :class="netAmount >= 0 ? 'income-card' : 'expense-card'">
          <div class="stat-card-label">结余</div>
          <div class="stat-card-value">
            {{ netAmount >= 0 ? '+' : '-' }}¥ {{ formatFen(Math.abs(netAmount)) }}
          </div>
        </div>
      </div>

      <!-- 图表区 -->
      <div class="charts-row">
        <!-- 支出分类饼图 -->
        <div class="chart-box card-box">
          <div class="chart-title">支出分类占比</div>
          <div v-if="stats.expenseByCategory.length > 0" ref="pieChartRef" class="chart-container"></div>
          <div v-else class="chart-empty">本月无支出记录</div>
        </div>
        <!-- 收支对比柱状图 -->
        <div class="chart-box card-box">
          <div class="chart-title">每日收支对比</div>
          <div v-if="dailyData.dates.length > 0" ref="barChartRef" class="chart-container"></div>
          <div v-else class="chart-empty">本月无记录</div>
        </div>
      </div>

      <!-- 支出分类排行 -->
      <div class="card-box" v-if="stats.expenseByCategory.length > 0">
        <div class="chart-title">支出分类排行</div>
        <div class="rank-list">
          <div v-for="(item, index) in stats.expenseByCategory" :key="index" class="rank-item">
            <span class="rank-num" :class="{ top3: index < 3 }">{{ index + 1 }}</span>
            <span class="rank-category">{{ item.category_l1 }} / {{ item.category_l2 }}</span>
            <span class="rank-bar-wrap">
              <span class="rank-bar" :style="{ width: getBarPercent(item.total) + '%' }"></span>
            </span>
            <span class="rank-amount">¥ {{ formatFen(item.total) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 无数据 -->
    <div class="empty-state" v-if="!stats && months.length === 0">
      <div class="empty-icon">📊</div>
      <p>还没有任何记录，无法生成统计</p>
      <el-button type="primary" @click="$router.push('/add')">去记一笔</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import dayjs from 'dayjs'
import { getMonths, getMonthlyStats, getRecords } from '../database/db'
import type { MonthlyStats } from '../database/db'

// ----- 数据 -----
const months = ref<string[]>([])
const selectedMonth = ref('')
const stats = ref<MonthlyStats | null>(null)
const pieChartRef = ref<HTMLElement | null>(null)
const barChartRef = ref<HTMLElement | null>(null)

let pieChart: echarts.ECharts | null = null
let barChart: echarts.ECharts | null = null

// ----- 每日数据（用于柱状图）-----
const dailyData = ref<{ dates: string[]; expenses: number[]; incomes: number[] }>({
  dates: [],
  expenses: [],
  incomes: []
})

// ----- 计算 -----
const netAmount = computed(() => {
  if (!stats.value) return 0
  return stats.value.incomeTotal - stats.value.expenseTotal
})

function formatFen(fen: number): string {
  return (fen / 100).toFixed(2)
}

function formatMonth(month: string): string {
  const [y, m] = month.split('-')
  return `${y}年${parseInt(m)}月`
}

function getBarPercent(total: number): number {
  if (!stats.value || stats.value.expenseTotal === 0) return 0
  return Math.round((total / stats.value.expenseTotal) * 100)
}

// ----- 加载数据 -----
async function loadStats() {
  if (!selectedMonth.value) return

  stats.value = await getMonthlyStats(selectedMonth.value)

  // 计算每日数据
  const records = await getRecords({ month: selectedMonth.value, pageSize: 1000 })

  const daysInMonth = dayjs(selectedMonth.value + '-01').daysInMonth()
  const dates: string[] = []
  const expenses: number[] = []
  const incomes: number[] = []

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${selectedMonth.value}-${String(d).padStart(2, '0')}`
    dates.push(`${d}日`)
    expenses.push(0)
    incomes.push(0)
    records.list
      .filter((r) => r.date === dateStr)
      .forEach((r) => {
        if (r.type === 'expense') expenses[d - 1] += r.amount
        else incomes[d - 1] += r.amount
      })
  }

  dailyData.value = {
    dates,
    expenses: expenses.map((v) => v / 100),
    incomes: incomes.map((v) => v / 100)
  }

  await nextTick()
  renderCharts()
}

// ----- 渲染图表 -----
function renderCharts() {
  // 饼图
  if (pieChartRef.value) {
    if (!pieChart) pieChart = echarts.init(pieChartRef.value)

    const pieData = stats.value!.expenseByCategory.map((item) => ({
      name: item.category_l1 + ' / ' + item.category_l2,
      value: item.total / 100
    }))

    pieChart.setOption({
      tooltip: { trigger: 'item', formatter: '{b}<br/>¥{c} ({d}%)' },
      series: [{
        type: 'pie',
        radius: ['45%', '75%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: false,
        label: { show: true, formatter: '{b}\n{d}%', fontSize: 11 },
        emphasis: { label: { fontSize: 16, fontWeight: 'bold' } },
        data: pieData
      }]
    })
  }

  // 柱状图
  if (barChartRef.value) {
    if (!barChart) barChart = echarts.init(barChartRef.value)

    barChart.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: ['支出', '收入'], bottom: 0 },
      grid: { left: 8, right: 8, top: 16, bottom: 32 },
      xAxis: {
        type: 'category',
        data: dailyData.value.dates,
        axisLabel: {
          interval: Math.max(0, Math.floor(dailyData.value.dates.length / 10) - 1),
          fontSize: 10
        }
      },
      yAxis: {
        type: 'value',
        axisLabel: { formatter: (val: number) => `¥${val}` }
      },
      series: [
        { name: '支出', type: 'bar', data: dailyData.value.expenses, itemStyle: { color: '#e74c3c' }, barMaxWidth: 12 },
        { name: '收入', type: 'bar', data: dailyData.value.incomes, itemStyle: { color: '#27ae60' }, barMaxWidth: 12 }
      ]
    })
  }
}

// ----- 初始化 -----
onMounted(async () => {
  months.value = await getMonths()
  if (months.value.length > 0) {
    selectedMonth.value = months.value[0]
    await loadStats()
  }
})
</script>

<style lang="scss" scoped>
.toolbar { margin-bottom: 16px; padding: 12px 24px; }
.summary-cards { display: flex; gap: 16px; margin-bottom: 16px; }
.stat-card {
  flex: 1; background: #fff; border-radius: 12px;
  padding: 20px 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.04);
}
.stat-card-label { font-size: 14px; color: #999; margin-bottom: 8px; }
.stat-card-value { font-size: 28px; font-weight: 700; }
.expense-card .stat-card-value { color: #e74c3c; }
.income-card .stat-card-value { color: #27ae60; }
.charts-row { display: flex; gap: 16px; margin-bottom: 16px; }
.chart-box { flex: 1; min-height: 360px; }
.chart-title { font-size: 15px; font-weight: 600; color: #333; margin-bottom: 12px; }
.chart-container { width: 100%; height: 320px; }
.chart-empty {
  height: 320px; display: flex; align-items: center;
  justify-content: center; color: #ccc; font-size: 15px;
}
.rank-list { display: flex; flex-direction: column; gap: 8px; }
.rank-item { display: flex; align-items: center; gap: 10px; }
.rank-num {
  width: 24px; height: 24px; border-radius: 6px; background: #f0f0f0;
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: 600; color: #999; flex-shrink: 0;
  &.top3 { background: #ffd700; color: #333; }
}
.rank-category { width: 160px; flex-shrink: 0; font-size: 13px; color: #666; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rank-bar-wrap { flex: 1; height: 8px; background: #f0f0f0; border-radius: 4px; overflow: hidden; }
.rank-bar { display: block; height: 100%; background: linear-gradient(90deg, #ffd700, #f39c12); border-radius: 4px; transition: width 0.5s ease; }
.rank-amount { width: 100px; text-align: right; font-size: 14px; font-weight: 600; color: #333; flex-shrink: 0; }
.empty-state {
  text-align: center; padding: 80px 20px; color: #999;
  .empty-icon { font-size: 64px; margin-bottom: 16px; }
  p { margin-bottom: 20px; font-size: 16px; }
}
</style>
