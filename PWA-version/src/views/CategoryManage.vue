<template>
  <div class="category-page">
    <div class="page-header">
      <h2>分类管理</h2>
      <p class="page-subtitle">管理收支分类，预设分类不可删除</p>
    </div>

    <!-- 类型切换 -->
    <div class="type-switch">
      <el-radio-group v-model="currentType" size="large">
        <el-radio-button value="expense">📤 支出分类</el-radio-button>
        <el-radio-button value="income">📥 收入分类</el-radio-button>
      </el-radio-group>
    </div>

    <!-- 添加新分类 -->
    <div class="card-box add-section">
      <div class="section-title">添加新分类</div>
      <div class="add-form">
        <el-select v-model="newL1" placeholder="选择一级分类" style="width: 220px">
          <el-option v-for="cat in level1List" :key="cat" :label="cat" :value="cat" />
        </el-select>
        <el-input v-model="newL2" placeholder="输入二级分类名称（如：奶茶）" style="width: 220px" maxlength="10" />
        <el-button type="primary" :disabled="!newL1 || !newL2.trim()" @click="handleAdd">添加</el-button>
      </div>
    </div>

    <!-- 分类列表 -->
    <div class="card-box" v-for="group in categoryGroups" :key="group.level1">
      <div class="group-header">{{ group.level1 }}</div>
      <div class="category-tags">
        <el-tag
          v-for="cat in group.children"
          :key="cat.id"
          :type="cat.is_preset ? '' : 'success'"
          :closable="cat.is_preset === 0"
          size="large"
          class="category-tag"
          @close="handleDelete(cat.id!)"
          @dblclick="startRename(cat)"
        >
          <template v-if="renamingId === cat.id">
            <el-input
              v-model="renameText"
              size="small"
              style="width: 100px"
              @blur="confirmRename(cat.id!)"
              @keyup.enter="confirmRename(cat.id!)"
              @keyup.escape="cancelRename"
              @click.stop
            />
          </template>
          <template v-else>
            {{ cat.level2 }}
            <span v-if="cat.is_preset" class="preset-dot">·预设</span>
          </template>
        </el-tag>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getCategories, addCategory, deleteCategory, renameCategory } from '../database/db'
import type { CategoryItem } from '../database/db'

interface CategoryGroup {
  level1: string
  children: CategoryItem[]
}

// ----- 数据 -----
const categories = ref<CategoryItem[]>([])
const currentType = ref<'expense' | 'income'>('expense')
const newL1 = ref('')
const newL2 = ref('')
const renamingId = ref<number | null>(null)
const renameText = ref('')

// ----- 按类型过滤的分类 -----
const filteredCategories = computed(() => {
  return categories.value.filter((cat) => cat.type === currentType.value)
})

// ----- 一级分类列表（去重）-----
const level1List = computed(() => [...new Set(filteredCategories.value.map((c) => c.level1))])

// ----- 按一级分类分组 -----
const categoryGroups = computed<CategoryGroup[]>(() => {
  const map = new Map<string, CategoryItem[]>()
  filteredCategories.value.forEach((cat) => {
    if (!map.has(cat.level1)) map.set(cat.level1, [])
    map.get(cat.level1)!.push(cat)
  })
  return Array.from(map.entries()).map(([level1, children]) => ({
    level1,
    children: children.sort((a, b) => a.sort_order - b.sort_order)
  }))
})

// ----- 添加分类 -----
async function handleAdd() {
  const l2 = newL2.value.trim()
  if (!l2) return
  const exists = filteredCategories.value.some((c) => c.level1 === newL1.value && c.level2 === l2)
  if (exists) {
    ElMessage.warning('该分类已存在')
    return
  }
  const result = await addCategory(currentType.value, newL1.value, l2)
  if (result.success) {
    ElMessage.success(`已添加「${l2}」`)
    newL2.value = ''
    await loadCategories()
  } else {
    ElMessage.error(result.message || '添加失败')
  }
}

// ----- 删除分类 -----
async function handleDelete(id: number) {
  try {
    await ElMessageBox.confirm('确定要删除该分类吗？', '确认删除', {
      confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning'
    })
    const result = await deleteCategory(id)
    if (result.success) {
      ElMessage.success('已删除')
      await loadCategories()
    } else {
      ElMessage.error(result.message || '删除失败')
    }
  } catch { /* 用户取消 */ }
}

// ----- 重命名 -----
function startRename(cat: CategoryItem) {
  renamingId.value = cat.id!
  renameText.value = cat.level2
}

async function confirmRename(id: number) {
  const newName = renameText.value.trim()
  if (newName && renamingId.value === id) {
    await renameCategory(id, newName)
    ElMessage.success('已重命名')
    await loadCategories()
  }
  renamingId.value = null
}

function cancelRename() {
  renamingId.value = null
}

// ----- 初始化 -----
async function loadCategories() {
  categories.value = await getCategories()
}

onMounted(loadCategories)
watch(currentType, () => {
  newL1.value = ''
  newL2.value = ''
})
</script>

<style lang="scss" scoped>
.type-switch { margin-bottom: 16px; text-align: center; }
.add-section { margin-bottom: 16px; }
.section-title { font-size: 15px; font-weight: 600; color: #333; margin-bottom: 12px; }
.add-form { display: flex; gap: 12px; align-items: center; }
.group-header {
  font-size: 16px; font-weight: 600; color: #1a1a2e;
  margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #f0f0f0;
}
.card-box:has(.group-header) { margin-bottom: 12px; }
.category-tags { display: flex; flex-wrap: wrap; gap: 10px; }
.category-tag { cursor: pointer; user-select: none; }
.preset-dot { font-size: 11px; color: #999; }
</style>
