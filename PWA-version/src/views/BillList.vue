<template>
  <div class="bill-list-page">
    <div class="page-header">
      <h2>账单列表</h2>
      <p class="page-subtitle">查看和管理所有收支记录</p>
    </div>

    <!-- 筛选 & 操作栏 -->
    <div class="toolbar card-box">
      <div class="toolbar-left">
        <el-select v-model="filterMonth" placeholder="全部月份" clearable style="width: 140px" @change="loadRecords">
          <el-option v-for="m in months" :key="m" :label="formatMonth(m)" :value="m" />
        </el-select>
        <el-select v-model="filterType" placeholder="全部类型" clearable style="width: 120px" @change="loadRecords">
          <el-option label="全部" value="" />
          <el-option label="📤 支出" value="expense" />
          <el-option label="📥 收入" value="income" />
        </el-select>
      </div>
      <div class="toolbar-right">
        <el-button @click="handleExport">
          <el-icon><Download /></el-icon>
          导出 CSV
        </el-button>
      </div>
    </div>

    <!-- 汇总条 -->
    <div class="summary-bar" v-if="records.length > 0">
      <div class="summary-item expense">
        <span class="summary-label">支出</span>
        <span class="summary-value">¥ {{ formatFen(totalExpense) }}</span>
      </div>
      <div class="summary-item income">
        <span class="summary-label">收入</span>
        <span class="summary-value">¥ {{ formatFen(totalIncome) }}</span>
      </div>
      <div class="summary-item" :class="netAmount >= 0 ? 'income' : 'expense'">
        <span class="summary-label">结余</span>
        <span class="summary-value">{{ netAmount >= 0 ? '+' : '' }}¥ {{ formatFen(Math.abs(netAmount)) }}</span>
      </div>
    </div>

    <!-- 账单列表 -->
    <div class="card-box" v-if="records.length > 0">
      <div class="record-list">
        <div v-for="record in records" :key="record.id" class="record-item">
          <div class="record-left">
            <div class="record-category">{{ record.category_l1 }} / {{ record.category_l2 }}</div>
            <div class="record-meta">
              <span class="record-date">{{ record.date }}</span>
              <span v-if="record.note" class="record-note">{{ record.note }}</span>
            </div>
          </div>
          <div class="record-right">
            <span class="amount-text" :class="record.type">
              {{ record.type === 'expense' ? '-' : '+' }}¥{{ formatFen(record.amount) }}
            </span>
            <el-button type="danger" link size="small" @click="handleDelete(record.id!)" class="delete-btn">
              <el-icon><Delete /></el-icon>
            </el-button>
          </div>
        </div>
      </div>
      <div class="pagination-wrap" v-if="total > pageSize">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next"
          @current-change="loadRecords"
        />
      </div>
    </div>

    <!-- 空状态 -->
    <div class="empty-state" v-else>
      <div class="empty-icon">📋</div>
      <p>还没有任何记录</p>
      <el-button type="primary" @click="$router.push('/add')">去记一笔</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Download } from '@element-plus/icons-vue'
import { getRecords, deleteRecord, getMonths, exportCsv } from '../database/db'
import type { RecordItem } from '../database/db'

// ----- 筛选 -----
const filterMonth = ref('')
const filterType = ref('')
const currentPage = ref(1)
const pageSize = 20

// ----- 数据 -----
const records = ref<RecordItem[]>([])
const total = ref(0)
const months = ref<string[]>([])

// ----- 计算汇总 -----
const totalExpense = computed(() =>
  records.value.filter((r) => r.type === 'expense').reduce((sum, r) => sum + r.amount, 0)
)
const totalIncome = computed(() =>
  records.value.filter((r) => r.type === 'income').reduce((sum, r) => sum + r.amount, 0)
)
const netAmount = computed(() => totalIncome.value - totalExpense.value)

// ----- 格式化 -----
function formatFen(fen: number): string {
  return (fen / 100).toFixed(2)
}

function formatMonth(month: string): string {
  const [y, m] = month.split('-')
  return `${y}年${parseInt(m)}月`
}

// ----- 加载数据 -----
async function loadRecords() {
  const params: { month?: string; type?: 'expense' | 'income'; page: number; pageSize: number } = {
    page: currentPage.value,
    pageSize
  }
  if (filterMonth.value) params.month = filterMonth.value
  if (filterType.value) params.type = filterType.value as 'expense' | 'income'

  const result = await getRecords(params)
  records.value = result.list
  total.value = result.total
}

// ----- 删除 -----
async function handleDelete(id: number) {
  try {
    await ElMessageBox.confirm('确定要删除这条记录吗？', '确认删除', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await deleteRecord(id)
    ElMessage.success('已删除')
    await loadRecords()
  } catch {
    // 用户取消
  }
}

// ----- 导出 CSV -----
async function handleExport() {
  const result = await exportCsv(filterMonth.value || undefined)
  if (result.success) {
    const blob = new Blob([result.content], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `黑马记账_${filterMonth.value || '全部'}.csv`
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  }
}

// ----- 初始化 -----
onMounted(async () => {
  months.value = await getMonths()
  await loadRecords()
})
</script>

<style lang="scss" scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding: 16px 24px;
}
.toolbar-left {
  display: flex;
  gap: 12px;
}
.summary-bar {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}
.summary-item {
  flex: 1;
  background: #fff;
  border-radius: 12px;
  padding: 16px 20px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04);
  text-align: center;
  &.expense .summary-value { color: #e74c3c; }
  &.income .summary-value { color: #27ae60; }
}
.summary-label { font-size: 13px; color: #999; display: block; }
.summary-value { font-size: 22px; font-weight: 700; margin-top: 4px; display: block; }
.record-list { display: flex; flex-direction: column; }
.record-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 0;
  border-bottom: 1px solid #f0f0f0;
  &:last-child { border-bottom: none; }
  &:hover .delete-btn { opacity: 1; }
}
.record-category { font-size: 15px; font-weight: 500; color: #333; }
.record-meta { display: flex; gap: 12px; margin-top: 4px; font-size: 13px; color: #aaa; }
.record-note { max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.record-right { display: flex; align-items: center; gap: 12px; }
.delete-btn { opacity: 0; transition: opacity 0.2s; font-size: 16px; }
.pagination-wrap { margin-top: 16px; display: flex; justify-content: center; }
.empty-state {
  text-align: center; padding: 80px 20px; color: #999;
  .empty-icon { font-size: 64px; margin-bottom: 16px; }
  p { margin-bottom: 20px; font-size: 16px; }
}
</style>
