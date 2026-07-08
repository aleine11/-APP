<template>
  <div class="category-page">
    <div class="page-header">
      <h2>分类管理</h2>
      <p class="page-subtitle">管理收支分类，预设分类不可修改或删除</p>
    </div>

    <!-- 类型切换 -->
    <div class="type-switch">
      <el-radio-group v-model="currentType" size="large">
        <el-radio-button value="expense">📤 支出分类</el-radio-button>
        <el-radio-button value="income">📥 收入分类</el-radio-button>
      </el-radio-group>
    </div>

    <!-- ========== 操作按钮行 ========== -->
    <div class="action-bar">
      <el-button type="success" @click="showCreateL1Dialog = true">
        🆕 创建一级分类
      </el-button>
    </div>

    <!-- ========== 在已有分类下添加二级 ========== -->
    <div class="card-box add-section">
      <div class="section-title">➕ 添加二级分类</div>
      <p class="section-desc">选择一个已有的一级分类，在其下新增一个二级子分类。</p>
      <div class="add-form">
        <el-select v-model="newL1" placeholder="选择一级分类" style="width: 220px">
          <el-option
            v-for="cat in level1List"
            :key="cat"
            :label="cat"
            :value="cat"
          />
        </el-select>
        <el-input
          v-model="newL2"
          placeholder="输入二级分类名称（如：奶茶）"
          style="width: 220px"
          maxlength="10"
          @keyup.enter="handleAdd"
        />
        <el-button type="primary" :disabled="!newL1 || !newL2.trim()" @click="handleAdd">
          添加二级
        </el-button>
      </div>
    </div>

    <!-- ========== 分类列表 ========== -->
    <div
      class="card-box"
      v-for="group in categoryGroups"
      :key="group.level1"
    >
      <!-- 一级分类头部 -->
      <div class="group-header">
        <template v-if="renamingL1 === group.level1">
          <el-input
            v-model="renameL1Text"
            size="default"
            style="width: 200px"
            maxlength="14"
            @blur="confirmRenameL1(group.level1)"
            @keyup.enter="confirmRenameL1(group.level1)"
            @keyup.escape="cancelRenameL1"
            @click.stop
          />
        </template>
        <template v-else>
          <span class="group-name">{{ group.level1 }}</span>
          <span v-if="group.isPreset" class="preset-badge">预设</span>
          <span v-if="!group.isPreset" class="group-actions">
            <el-button text size="small" type="primary" @click="startRenameL1(group.level1)">
              重命名
            </el-button>
            <el-button text size="small" type="danger" @click="handleDeleteL1(group.level1)">
              删除分组
            </el-button>
          </span>
        </template>
      </div>

      <!-- 二级分类标签 -->
      <div class="category-tags">
        <el-tag
          v-for="cat in group.children"
          :key="cat.id"
          :type="cat.is_preset ? '' : 'success'"
          :closable="cat.is_preset === 0"
          size="large"
          class="category-tag"
          @close="handleDelete(cat.id!)"
          @dblclick="cat.is_preset === 0 && startRename(cat)"
        >
          <template v-if="renamingId === cat.id">
            <el-input
              v-model="renameText"
              size="small"
              style="width: 100px"
              maxlength="10"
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
        <span v-if="group.children.length === 0" class="empty-tip">暂无二级分类</span>
      </div>
    </div>

    <!-- ========== 创建一级分类 弹窗 ========== -->
    <el-dialog
      v-model="showCreateL1Dialog"
      title="创建新的一级分类"
      width="560px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <!-- 已选图标预览 -->
      <div class="selected-icon-area">
        <span class="selected-icon-label">已选图标：</span>
        <span class="selected-icon-preview" :class="{ 'has-icon': newL1Icon }">
          {{ newL1Icon || '?' }}
        </span>
        <span v-if="newL1Icon && newL1Name" class="l1-preview">
          预览：<strong>{{ newL1Icon }} {{ newL1Name }}</strong>
        </span>
      </div>

      <!-- Emoji 图标选择器 -->
      <div class="emoji-picker">
        <div class="emoji-group" v-for="group in emojiGroups" :key="group.label">
          <div class="emoji-group-label">{{ group.label }}</div>
          <div class="emoji-group-items">
            <button
              v-for="emoji in group.emojis"
              :key="emoji"
              type="button"
              class="emoji-btn"
              :class="{ active: newL1Icon === emoji }"
              @click="selectEmoji(emoji)"
              :title="emoji"
            >{{ emoji }}</button>
          </div>
        </div>
      </div>

      <!-- 一级分类名称 -->
      <div class="dialog-form-row">
        <label class="dialog-label">一级分类名称</label>
        <el-input
          v-model="newL1Name"
          placeholder="例如：美食"
          style="width: 240px"
          maxlength="8"
        />
      </div>

      <!-- 首个二级分类 -->
      <div class="dialog-form-row">
        <label class="dialog-label">首个二级分类</label>
        <el-input
          v-model="newL1FirstL2"
          placeholder="例如：午餐（不填则默认「其他」）"
          style="width: 240px"
          maxlength="10"
        />
      </div>

      <template #footer>
        <el-button @click="showCreateL1Dialog = false">取消</el-button>
        <el-button type="primary" :disabled="!canCreateL1" @click="handleCreateL1">
          确认创建
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getCategories,
  addCategory,
  deleteCategory,
  deleteLevel1Group,
  renameCategory,
  renameLevel1
} from '../database/db'
import type { CategoryItem } from '../database/db'

// ---- Emoji 图标分组 ----
const emojiGroups = [
  { label: '🍽️ 餐饮', emojis: ['🍽️', '🍕', '🍔', '🌭', '🍜', '🍰', '🍺', '☕', '🍞', '🥗', '🍱', '🧋'] },
  { label: '🚗 交通', emojis: ['🚗', '✈️', '🚌', '🚲', '🚢', '🚕', '🛵', '🚄', '⛽', '🅿️'] },
  { label: '🛒 购物', emojis: ['🛒', '👗', '👟', '💄', '👕', '📱', '💻', '🛋️', '⌚', '👜'] },
  { label: '🏠 居家', emojis: ['🏠', '🛏️', '🚿', '🔧', '💡', '🪴', '🏡', '🛁', '🧹', '🧺'] },
  { label: '💊 健康', emojis: ['💊', '🏥', '💉', '🩺', '🏃', '🧘', '🦷', '👁️', '💪'] },
  { label: '📚 学习', emojis: ['📚', '✏️', '🎓', '📖', '📝', '💻', '🎒', '📐'] },
  { label: '🎮 娱乐', emojis: ['🎮', '🎬', '🎵', '🎪', '🎸', '🎤', '🎯', '🎲', '🧩', '🎳'] },
  { label: '🎁 人情', emojis: ['🎁', '💝', '🧧', '💒', '🎊', '💐', '🎂', '👶'] },
  { label: '💰 金融', emojis: ['💰', '💳', '🏦', '📊', '💹', '🪙', '📈', '💎'] },
  { label: '📦 其他', emojis: ['📦', '🔧', '⭐', '❤️', '🔥', '✨', '✅', '📌', '🏷️', '🔔'] }
]

interface CategoryGroup {
  level1: string
  isPreset: boolean
  children: CategoryItem[]
}

// ----- 数据 -----
const categories = ref<CategoryItem[]>([])
const currentType = ref<'expense' | 'income'>('expense')

// 弹窗
const showCreateL1Dialog = ref(false)

// 创建一级分类
const newL1Icon = ref('')
const newL1Name = ref('')
const newL1FirstL2 = ref('')

// 添加二级（已有分类下）
const newL1 = ref('')
const newL2 = ref('')

// 重命名二级
const renamingId = ref<number | null>(null)
const renameText = ref('')

// 重命名一级
const renamingL1 = ref<string | null>(null)
const renameL1Text = ref('')

// ----- Emoji 选择 -----
function selectEmoji(emoji: string) {
  newL1Icon.value = emoji
}

// ----- 过滤与分组 -----
const filteredCategories = computed(() => {
  return categories.value.filter((cat) => cat.type === currentType.value)
})

const level1List = computed(() => [...new Set(filteredCategories.value.map((c) => c.level1))])

const categoryGroups = computed<CategoryGroup[]>(() => {
  const map = new Map<string, CategoryItem[]>()
  filteredCategories.value.forEach((cat) => {
    if (!map.has(cat.level1)) map.set(cat.level1, [])
    map.get(cat.level1)!.push(cat)
  })
  return Array.from(map.entries()).map(([level1, children]) => ({
    level1,
    isPreset: children.every((c) => c.is_preset === 1),
    children: children.sort((a, b) => a.sort_order - b.sort_order)
  }))
})

// ----- 创建一级分类 -----
const canCreateL1 = computed(() => {
  return !!(newL1Icon.value && newL1Name.value.trim())
})

async function handleCreateL1() {
  if (!canCreateL1.value) {
    ElMessage.warning('请先选择图标并填写一级分类名称')
    return
  }

  try {
    const icon = newL1Icon.value
    const name = newL1Name.value.trim()
    const fullL1 = `${icon} ${name}`
    const l2 = newL1FirstL2.value.trim() || '其他'

    // 检查一级分类名是否已存在
    if (level1List.value.includes(fullL1)) {
      ElMessage.warning('该一级分类名称已存在')
      return
    }

    // 检查二级分类是否在该一级下已存在
    const l2Exists = filteredCategories.value.some(
      (c) => c.level1 === fullL1 && c.level2 === l2
    )
    if (l2Exists) {
      ElMessage.warning('该二级分类在该一级分类下已存在')
      return
    }

    const result = await addCategory(currentType.value, fullL1, l2)
    if (result.success) {
      ElMessage.success(`已创建一级分类「${fullL1}」，含子分类「${l2}」`)
      showCreateL1Dialog.value = false
      await loadCategories()
    } else {
      ElMessage.error(result.message || '创建失败')
    }
  } catch (err: any) {
    console.error('创建一级分类失败:', err)
    ElMessage.error('创建失败，请重试')
  }
}

// ----- 添加二级（已有分类下）-----
async function handleAdd() {
  const l2 = newL2.value.trim()
  if (!l2 || !newL1.value) {
    ElMessage.warning('请先选择一级分类并填写二级分类名称')
    return
  }

  try {
    const exists = filteredCategories.value.some(
      (c) => c.level1 === newL1.value && c.level2 === l2
    )
    if (exists) {
      ElMessage.warning('该分类已存在')
      return
    }

    const result = await addCategory(currentType.value, newL1.value, l2)
    if (result.success) {
      ElMessage.success(`已在「${newL1.value}」下添加「${l2}」`)
      newL2.value = ''
      await loadCategories()
    } else {
      ElMessage.error(result.message || '添加失败')
    }
  } catch (err: any) {
    console.error('添加二级分类失败:', err)
    ElMessage.error('添加失败，请重试')
  }
}

// ----- 删除二级 -----
async function handleDelete(id: number) {
  try {
    await ElMessageBox.confirm(
      '确定要删除该分类吗？已有记录中的分类名称不受影响。',
      '确认删除',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
    )
    const result = await deleteCategory(id)
    if (result.success) {
      ElMessage.success('已删除')
      await loadCategories()
    } else {
      ElMessage.error(result.message || '删除失败')
    }
  } catch { /* 用户取消 */ }
}

// ----- 删除一级 -----
async function handleDeleteL1(level1: string) {
  try {
    await ElMessageBox.confirm(
      `确定要删除「${level1}」及其所有二级分类吗？已有记录中的分类名称不受影响。`,
      '确认删除一级分类',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
    )
    const result = await deleteLevel1Group(currentType.value, level1)
    if (result.success) {
      ElMessage.success(`已删除「${level1}」`)
      await loadCategories()
    } else {
      ElMessage.error(result.message || '删除失败')
    }
  } catch { /* 用户取消 */ }
}

// ----- 重命名二级 -----
function startRename(cat: CategoryItem) {
  renamingId.value = cat.id!
  renameText.value = cat.level2
}

async function confirmRename(id: number) {
  const newName = renameText.value.trim()
  if (newName && renamingId.value === id) {
    const result = await renameCategory(id, newName)
    if (result.success) {
      ElMessage.success('已重命名')
      await loadCategories()
    } else {
      ElMessage.error(result.message || '重命名失败')
    }
  }
  renamingId.value = null
}

function cancelRename() {
  renamingId.value = null
}

// ----- 重命名一级 -----
function startRenameL1(name: string) {
  renamingL1.value = name
  renameL1Text.value = name
}

async function confirmRenameL1(oldName: string) {
  const newName = renameL1Text.value.trim()
  if (newName && newName !== oldName && renamingL1.value === oldName) {
    const result = await renameLevel1(currentType.value, oldName, newName)
    if (result.success) {
      ElMessage.success('已重命名')
      await loadCategories()
    } else {
      ElMessage.error(result.message || '重命名失败')
    }
  }
  renamingL1.value = null
}

function cancelRenameL1() {
  renamingL1.value = null
}

// ----- 初始化 -----
async function loadCategories() {
  categories.value = await getCategories()
}

onMounted(loadCategories)

watch(currentType, () => {
  newL1.value = ''
  newL2.value = ''
  cancelRename()
  cancelRenameL1()
})

// 弹窗关闭时清空表单
watch(showCreateL1Dialog, (val) => {
  if (!val) {
    newL1Icon.value = ''
    newL1Name.value = ''
    newL1FirstL2.value = ''
  }
})
</script>

<style lang="scss" scoped>
.type-switch { margin-bottom: 16px; text-align: center; }

/* ---- 操作按钮行 ---- */
.action-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

/* ---- 添加二级区域 ---- */
.add-section { margin-bottom: 16px; }
.section-title { font-size: 15px; font-weight: 600; color: #333; margin-bottom: 4px; }
.section-desc { font-size: 12px; color: #999; margin: 0 0 12px 0; }

.add-form {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

/* ---- 弹窗内样式 ---- */
.selected-icon-area {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.selected-icon-label {
  font-size: 14px;
  color: #666;
  flex-shrink: 0;
}

.selected-icon-preview {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 50px;
  height: 50px;
  font-size: 30px;
  background: #fff;
  border: 2px dashed #d0d0d0;
  border-radius: 8px;
  transition: all 0.2s;

  &.has-icon {
    border-color: #27ae60;
    border-style: solid;
  }
}

.l1-preview {
  font-size: 14px;
  color: #666;
  strong { color: #1a1a2e; font-size: 16px; }
}

.emoji-picker {
  max-height: 260px;
  overflow-y: auto;
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 16px;
}

.emoji-group {
  margin-bottom: 8px;
  &:last-child { margin-bottom: 0; }
}

.emoji-group-label {
  font-size: 11px;
  color: #999;
  margin-bottom: 4px;
}

.emoji-group-items {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.emoji-btn {
  width: 36px;
  height: 36px;
  border: 2px solid transparent;
  border-radius: 6px;
  background: #f5f6fa;
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
  padding: 0;

  &:hover {
    background: #e8f4fd;
    border-color: #a0c4ff;
    transform: scale(1.15);
  }

  &.active {
    background: #d4edda;
    border-color: #27ae60;
    transform: scale(1.2);
    box-shadow: 0 2px 8px rgba(39, 174, 96, 0.25);
  }
}

.dialog-form-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.dialog-label {
  width: 100px;
  font-size: 14px;
  color: #333;
  text-align: right;
  flex-shrink: 0;
}

/* ---- 分类列表 ---- */
.group-header {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  font-weight: 600;
  color: #1a1a2e;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f0;
}

.group-name { flex-shrink: 0; }

.preset-badge {
  font-size: 11px;
  font-weight: 400;
  color: #fff;
  background: #a0a0b8;
  padding: 2px 8px;
  border-radius: 10px;
}

.group-actions {
  margin-left: auto;
  display: flex;
  gap: 4px;
}

.card-box:has(.group-header) { margin-bottom: 12px; }

.category-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.category-tag {
  user-select: none;
  &[closable="true"] { cursor: pointer; }
}

.preset-dot { font-size: 11px; color: #999; }
.empty-tip { font-size: 13px; color: #ccc; }

/* ---- 滚动条美化 ---- */
.emoji-picker::-webkit-scrollbar {
  width: 4px;
}
.emoji-picker::-webkit-scrollbar-thumb {
  background: #d0d0d0;
  border-radius: 2px;
}
</style>
