<template>
  <div class="add-record-page">
    <div class="page-header">
      <h2>记一笔</h2>
      <p class="page-subtitle">记录你的每一笔收支</p>
    </div>

    <div class="card-box record-form">
      <!-- 类型切换 -->
      <div class="type-switch">
        <el-radio-group v-model="form.type" size="large">
          <el-radio-button value="expense">
            <span class="type-label">📤 支出</span>
          </el-radio-button>
          <el-radio-button value="income">
            <span class="type-label">📥 收入</span>
          </el-radio-button>
        </el-radio-group>
      </div>

      <!-- 金额输入 -->
      <div class="amount-section">
        <div class="currency-symbol">¥</div>
        <input
          ref="amountInput"
          v-model="amountStr"
          class="amount-input"
          type="text"
          inputmode="decimal"
          placeholder="0.00"
          @input="onAmountInput"
          @blur="onAmountBlur"
        />
      </div>

      <!-- 分类选择 -->
      <div class="category-section">
        <div class="section-label">选择分类</div>
        <el-cascader
          v-model="selectedCategory"
          :options="categoryOptions"
          :props="{ value: 'label', checkStrictly: false }"
          :placeholder="form.type === 'expense' ? '请选择消费分类' : '请选择收入分类'"
          style="width: 100%"
          clearable
        />
      </div>

      <!-- 日期选择 -->
      <div class="date-section">
        <div class="section-label">日期</div>
        <el-date-picker
          v-model="form.date"
          type="date"
          placeholder="选择日期"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          style="width: 100%"
        />
      </div>

      <!-- 备注 -->
      <div class="note-section">
        <div class="section-label">备注（选填）</div>
        <el-input
          v-model="form.note"
          placeholder="例如：在楼下便利店买了两瓶水"
          maxlength="100"
          show-word-limit
        />
      </div>

      <!-- 提交按钮 -->
      <el-button
        type="primary"
        size="large"
        class="submit-btn"
        :class="{ expense: form.type === 'expense', income: form.type === 'income' }"
        :disabled="!canSubmit"
        @click="handleSubmit"
      >
        {{ form.type === 'expense' ? '记一笔支出' : '记一笔收入' }}
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'
import { getCategories, addRecord } from '../database/db'
import type { CategoryItem } from '../database/db'

// ----- 表单数据 -----
const form = reactive({
  type: 'expense' as 'expense' | 'income',
  amount: 0,
  category_l1: '',
  category_l2: '',
  note: '',
  date: dayjs().format('YYYY-MM-DD')
})

const amountStr = ref('')
const selectedCategory = ref<string[]>([])
const amountInput = ref<HTMLInputElement | null>(null)

// ----- 分类数据 -----
const categories = ref<CategoryItem[]>([])

const categoryOptions = computed(() => {
  const filtered = categories.value.filter((cat) => cat.type === form.type)
  const map = new Map<string, { value: string; label: string; children: { value: string; label: string }[] }>()
  filtered.forEach((cat) => {
    if (!map.has(cat.level1)) {
      map.set(cat.level1, { value: cat.level1, label: cat.level1, children: [] })
    }
    map.get(cat.level1)!.children.push({ value: cat.level2, label: cat.level2 })
  })
  return Array.from(map.values())
})

// ----- 金额输入处理 -----
function onAmountInput(e: Event) {
  const target = e.target as HTMLInputElement
  let val = target.value.replace(/[^\d.]/g, '')
  const dotIndex = val.indexOf('.')
  if (dotIndex !== -1) {
    val = val.slice(0, dotIndex + 1) + val.slice(dotIndex + 1).replace(/\./g, '')
  }
  if (dotIndex !== -1 && val.length - dotIndex > 3) {
    val = val.slice(0, dotIndex + 3)
  }
  target.value = val
  amountStr.value = val
  form.amount = val && val !== '.' ? Math.round(parseFloat(val) * 100) : 0
}

function onAmountBlur() {
  if (amountStr.value) {
    const num = parseFloat(amountStr.value)
    if (!isNaN(num)) {
      amountStr.value = num.toFixed(2)
      form.amount = Math.round(num * 100)
    }
  }
}

// ----- 表单验证 -----
const canSubmit = computed(() => {
  return form.amount > 0 && selectedCategory.value.length === 2 && form.date !== ''
})

// ----- 监听分类选择 -----
watch(selectedCategory, (val) => {
  if (val && val.length === 2) {
    form.category_l1 = val[0]
    form.category_l2 = val[1]
  } else {
    form.category_l1 = ''
    form.category_l2 = ''
  }
})

// ----- 监听类型切换 -----
watch(() => form.type, () => {
  selectedCategory.value = []
})

// ----- 提交 -----
async function handleSubmit() {
  try {
    await addRecord({
      type: form.type,
      amount: form.amount,
      category_l1: form.category_l1,
      category_l2: form.category_l2,
      note: form.note,
      date: form.date
    })

    const typeLabel = form.type === 'expense' ? '支出' : '收入'
    const amountYuan = (form.amount / 100).toFixed(2)
    ElMessage.success(`${typeLabel} ¥${amountYuan} 记录成功！`)

    // 重置表单
    amountStr.value = ''
    form.amount = 0
    form.note = ''
    selectedCategory.value = []
    amountInput.value?.focus()
  } catch (err) {
    ElMessage.error('记录失败，请重试')
    console.error(err)
  }
}

// ----- 初始化 -----
onMounted(async () => {
  categories.value = await getCategories()
  amountInput.value?.focus()
})
</script>

<style lang="scss" scoped>
.add-record-page {
  max-width: 520px;
  margin: 0 auto;
}

.record-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.type-switch {
  text-align: center;
  .type-label {
    font-size: 16px;
    font-weight: 600;
    padding: 0 12px;
  }
}

.amount-section {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 12px 0;
}

.currency-symbol {
  font-size: 36px;
  font-weight: 300;
  color: #666;
  user-select: none;
}

.amount-input {
  border: none;
  outline: none;
  font-size: 48px;
  font-weight: 300;
  width: 220px;
  text-align: left;
  background: transparent;
  color: #1a1a2e;
  font-family: inherit;
  &::placeholder {
    color: #ccc;
  }
}

.section-label {
  font-size: 14px;
  color: #888;
  margin-bottom: 8px;
}

.submit-btn {
  height: 48px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 10px;
  border: none;
  &.expense {
    background: linear-gradient(135deg, #e74c3c, #c0392b);
  }
  &.income {
    background: linear-gradient(135deg, #27ae60, #219a52);
  }
  &:disabled {
    background: #ccc !important;
    cursor: not-allowed;
  }
}
</style>
