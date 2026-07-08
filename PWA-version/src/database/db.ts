import Dexie, { type Table } from 'dexie'

// ---- 类型定义 ----

export interface RecordItem {
  id?: number
  type: 'expense' | 'income'
  amount: number // 单位：分
  category_l1: string
  category_l2: string
  note: string
  date: string // YYYY-MM-DD
  created_at: string
}

export interface CategoryItem {
  id?: number
  type: 'expense' | 'income'
  level1: string
  level2: string
  is_preset: number
  sort_order: number
}

export interface CategoryStat {
  category_l1: string
  category_l2: string
  total: number
}

export interface MonthlyStats {
  month: string
  expenseByCategory: CategoryStat[]
  incomeByCategory: CategoryStat[]
  expenseTotal: number
  incomeTotal: number
}

// ---- 预设分类 ----

const PRESET_CATEGORIES: { type: 'expense' | 'income'; level1: string; level2: string[] }[] = [
  { type: 'expense', level1: '🍽️ 餐饮饮食', level2: ['早餐', '午餐', '晚餐', '零食饮料', '外卖', '外出聚餐'] },
  { type: 'expense', level1: '🚗 交通出行', level2: ['公交地铁', '出租车/网约车', '加油充电', '停车费', '火车/飞机'] },
  { type: 'expense', level1: '🛒 购物消费', level2: ['服装鞋帽', '日用百货', '数码电子', '家居家具', '个护美妆'] },
  { type: 'expense', level1: '🏠 住房居家', level2: ['房租/房贷', '水电气费', '物业费', '维修维护', '家居用品'] },
  { type: 'expense', level1: '💊 医疗健康', level2: ['看病买药', '体检保健', '运动健身', '保健品'] },
  { type: 'expense', level1: '📚 教育学习', level2: ['课程培训', '书籍资料', '文具用品', '考试报名'] },
  { type: 'expense', level1: '🎮 休闲娱乐', level2: ['电影演出', '游戏充值', '旅游度假', '宠物花费', '订阅会员'] },
  { type: 'expense', level1: '🎁 人情往来', level2: ['礼金红包', '孝敬长辈', '请客招待', '份子钱'] },
  { type: 'expense', level1: '💰 金融保险', level2: ['保险费', '贷款还款', '利息支出', '手续费'] },
  { type: 'expense', level1: '📦 其他杂项', level2: ['快递物流', '维修服务', '捐赠', '其他'] },
  { type: 'income', level1: '💼 工资收入', level2: ['基本工资', '奖金', '绩效工资', '加班费', '补贴'] },
  { type: 'income', level1: '💰 理财收益', level2: ['利息收入', '股票收益', '基金收益', '理财利息', '投资分红'] },
  { type: 'income', level1: '🎁 礼金收入', level2: ['红包收入', '礼金', '礼物折现'] },
  { type: 'income', level1: '👔 兼职收入', level2: ['兼职工作', '自由职业', '项目收入', '咨询服务'] },
  { type: 'income', level1: '📦 其他收入', level2: ['退款', '奖金', '报销', '其他'] }
]

// ---- 数据库类 ----

class AccountingDB extends Dexie {
  records!: Table<RecordItem, number>
  categories!: Table<CategoryItem, number>

  constructor() {
    super('HeiMaAccounting')
    this.version(1).stores({
      records: '++id, type, category_l1, category_l2, date, created_at',
      categories: '++id, level1, level2, is_preset, sort_order'
    })
    // V2: 给 categories 表补上 type 索引，否则 where({ type }) 查询会失败
    this.version(2).stores({
      records: '++id, type, category_l1, category_l2, date, created_at',
      categories: '++id, type, level1, level2, is_preset, sort_order'
    })
  }

  async initPresetCategories(): Promise<void> {
    const allExisting = await this.categories.toArray()
    for (const cat of allExisting) {
      if (!cat.type) {
        await this.categories.update(cat.id!, { type: 'expense' })
      }
    }
    const existing = await this.categories.where({ is_preset: 1 }).toArray()
    const existingSet = new Set(existing.map(c => `${c.type}|${c.level1}|${c.level2}`))
    let order = existing.length > 0 ? Math.max(...existing.map(c => c.sort_order)) + 1 : 0
    for (const cat of PRESET_CATEGORIES) {
      for (const l2 of cat.level2) {
        const key = `${cat.type}|${cat.level1}|${l2}`
        if (!existingSet.has(key)) {
          await this.categories.add({
            type: cat.type,
            level1: cat.level1,
            level2: l2,
            is_preset: 1,
            sort_order: order++
          })
        }
      }
    }
  }
}

export const db = new AccountingDB()

// ---- 数据库初始化 ----

let initialized = false

export async function initDB(): Promise<void> {
  if (initialized) return
  await db.initPresetCategories()
  initialized = true
}

// ---- 记录操作 ----

export async function addRecord(data: {
  type: 'expense' | 'income'
  amount: number
  category_l1: string
  category_l2: string
  note: string
  date: string
}): Promise<{ success: boolean; id: number }> {
  const id = await db.records.add({
    ...data,
    created_at: new Date().toISOString()
  })
  return { success: true, id: id as number }
}

export async function getRecords(params?: {
  month?: string
  type?: 'expense' | 'income'
  page?: number
  pageSize?: number
}): Promise<{
  total: number
  page: number
  pageSize: number
  list: RecordItem[]
}> {
  const { month, type, page = 1, pageSize = 50 } = params || {}

  let collection = db.records.orderBy('date').reverse()

  const all = await collection.toArray()

  // 筛选
  let filtered = all
  if (month) {
    filtered = filtered.filter((r) => r.date.startsWith(month))
  }
  if (type) {
    filtered = filtered.filter((r) => r.type === type)
  }

  // 按日期和创建时间倒序排列
  filtered.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date)
    return b.created_at.localeCompare(a.created_at)
  })

  const total = filtered.length
  const start = (page - 1) * pageSize
  const list = filtered.slice(start, start + pageSize)

  return { total, page, pageSize, list }
}

export async function deleteRecord(id: number): Promise<{ success: boolean }> {
  await db.records.delete(id)
  return { success: true }
}

export async function getMonthlyStats(month: string): Promise<MonthlyStats> {
  const all = await db.records.toArray()
  const monthRecords = all.filter((r) => r.date.startsWith(month))

  // 支出分类统计
  const expenseMap = new Map<string, CategoryStat>()
  let expenseTotal = 0
  monthRecords
    .filter((r) => r.type === 'expense')
    .forEach((r) => {
      const key = `${r.category_l1}|${r.category_l2}`
      if (!expenseMap.has(key)) {
        expenseMap.set(key, {
          category_l1: r.category_l1,
          category_l2: r.category_l2,
          total: 0
        })
      }
      expenseMap.get(key)!.total += r.amount
      expenseTotal += r.amount
    })

  // 收入分类统计
  const incomeMap = new Map<string, CategoryStat>()
  let incomeTotal = 0
  monthRecords
    .filter((r) => r.type === 'income')
    .forEach((r) => {
      const key = `${r.category_l1}|${r.category_l2}`
      if (!incomeMap.has(key)) {
        incomeMap.set(key, {
          category_l1: r.category_l1,
          category_l2: r.category_l2,
          total: 0
        })
      }
      incomeMap.get(key)!.total += r.amount
      incomeTotal += r.amount
    })

  return {
    month,
    expenseByCategory: [...expenseMap.values()].sort((a, b) => b.total - a.total),
    incomeByCategory: [...incomeMap.values()].sort((a, b) => b.total - a.total),
    expenseTotal,
    incomeTotal
  }
}

export async function getMonths(): Promise<string[]> {
  const all = await db.records.toArray()
  const months = new Set<string>()
  all.forEach((r) => {
    months.add(r.date.substring(0, 7))
  })
  return [...months].sort().reverse()
}

export async function exportCsv(month?: string): Promise<{ success: boolean; content: string }> {
  const all = await db.records.toArray()
  let rows = all
  if (month) {
    rows = all.filter((r) => r.date.startsWith(month))
  }
  rows.sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))

  const headers = ['ID', '类型', '金额(元)', '一级分类', '二级分类', '备注', '日期', '创建时间']
  const csvLines = [headers.join(',')]

  rows.forEach((row) => {
    const type = row.type === 'expense' ? '支出' : '收入'
    const amountYuan = (row.amount / 100).toFixed(2)
    const catL1 = row.category_l1.replace(/^[^\s]+\s/, '')
    csvLines.push(
      [
        row.id,
        type,
        amountYuan,
        catL1,
        row.category_l2,
        `"${(row.note || '').replace(/"/g, '""')}"`,
        row.date,
        row.created_at
      ].join(',')
    )
  })

  return {
    success: true,
    content: '﻿' + csvLines.join('\n')
  }
}

// ---- 分类操作 ----

export async function getCategories(type?: 'expense' | 'income'): Promise<CategoryItem[]> {
  if (type) {
    const result = await db.categories.where({ type }).toArray()
    return result.sort((a, b) => a.sort_order - b.sort_order)
  }
  return await db.categories.orderBy('sort_order').toArray()
}

export async function addCategory(
  type: 'expense' | 'income',
  level1: string,
  level2: string
): Promise<{ success: boolean; message?: string }> {
  // 获取该 type 下所有分类，同时做重复检查 + 算 sort_order
  const allType = await db.categories.where({ type }).toArray()

  const duplicate = allType.find((c) => c.level1 === level1 && c.level2 === level2)
  if (duplicate) {
    return { success: false, message: '该分类已存在' }
  }

  const maxOrder = allType.length > 0 ? Math.max(...allType.map((c) => c.sort_order)) : 0

  await db.categories.add({
    type,
    level1,
    level2,
    is_preset: 0,
    sort_order: maxOrder + 1
  })
  return { success: true }
}

export async function deleteCategory(
  id: number
): Promise<{ success: boolean; message?: string }> {
  const cat = await db.categories.get(id)
  if (!cat) return { success: false, message: '分类不存在' }
  if (cat.is_preset === 1) return { success: false, message: '预设分类不可删除' }
  await db.categories.delete(id)
  return { success: true }
}

export async function renameCategory(
  id: number,
  newName: string
): Promise<{ success: boolean; message?: string }> {
  const cat = await db.categories.get(id)
  if (!cat) return { success: false, message: '分类不存在' }
  if (cat.is_preset === 1) return { success: false, message: '预设分类不可修改' }

  const oldL1 = cat.level1
  const oldL2 = cat.level2

  // 检查新名称在该 level1 下是否已存在
  const allSameType = await db.categories.where({ type: cat.type }).toArray()
  const duplicate = allSameType.find(
    (c) => c.level1 === oldL1 && c.level2 === newName && c.id !== id
  )
  if (duplicate) {
    return { success: false, message: '该分类名称已存在' }
  }

  // 更新分类表
  await db.categories.update(id, { level2: newName })

  // 同步更新已有记录
  const records = await db.records
    .where({ category_l1: oldL1, category_l2: oldL2 })
    .toArray()
  for (const r of records) {
    if (r.id) {
      await db.records.update(r.id, { category_l2: newName })
    }
  }

  return { success: true }
}

// ---- 一级分类操作 ----

/** 重命名一级分类（仅限用户自建的整个 group） */
export async function renameLevel1(
  type: 'expense' | 'income',
  oldName: string,
  newName: string
): Promise<{ success: boolean; message?: string }> {
  // 查找该 type + level1 下的所有行
  const rows = await db.categories.where({ type, level1: oldName }).toArray()
  if (rows.length === 0) return { success: false, message: '分类不存在' }

  // 如果有任何一行是预设的，禁止重命名
  if (rows.some((r) => r.is_preset === 1)) {
    return { success: false, message: '预设分类不可修改' }
  }

  // 检查新名称是否已存在
  const dupCheck = await db.categories.where({ type, level1: newName }).first()
  if (dupCheck) return { success: false, message: '该一级分类名称已存在' }

  // 更新 categories 表中所有相关行
  for (const row of rows) {
    if (row.id) {
      await db.categories.update(row.id, { level1: newName })
    }
  }

  // 同步更新 records 表
  const records = await db.records.where({ category_l1: oldName }).toArray()
  for (const r of records) {
    if (r.id) {
      await db.records.update(r.id, { category_l1: newName })
    }
  }

  return { success: true }
}

/** 删除整个一级分类组（仅限全部是用户自建的） */
export async function deleteLevel1Group(
  type: 'expense' | 'income',
  level1: string
): Promise<{ success: boolean; message?: string }> {
  const rows = await db.categories.where({ type, level1 }).toArray()
  if (rows.length === 0) return { success: false, message: '分类不存在' }

  // 如果有任何一行是预设的，禁止删除
  if (rows.some((r) => r.is_preset === 1)) {
    return { success: false, message: '预设分类不可删除' }
  }

  // 删除所有行
  for (const row of rows) {
    if (row.id) {
      await db.categories.delete(row.id)
    }
  }

  return { success: true }
}
