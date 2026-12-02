/**
 * 全局响应式数据仓库
 * 所有模块共享同一份数据状态，修改后自动同步到 localStorage
 */
import { reactive, computed } from 'vue'
import * as storage from '@/utils/storage'
import { getCurrentMonth } from '@/utils/format'

const state = reactive({
  records: [],
  categories: [],
  budgets: []
})

/** 初始化仓库数据 */
export function initStore() {
  storage.initData()
  refreshStore()
}

/** 从 localStorage 刷新到内存 */
export function refreshStore() {
  state.records = storage.getRecords()
  state.categories = storage.getCategories()
  state.budgets = storage.getBudgets()
}

/** 本月记录 */
export const monthRecords = computed(() => {
  const month = getCurrentMonth()
  return state.records.filter((r) => r.date.startsWith(month))
})

/** 本月收入 */
export const monthIncome = computed(() =>
  monthRecords.value.filter((r) => r.type === 'income').reduce((s, r) => s + r.amount, 0)
)

/** 本月支出 */
export const monthExpense = computed(() =>
  monthRecords.value.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
)

/** 本月结余 */
export const monthBalance = computed(() => monthIncome.value - monthExpense.value)

/* ========== 操作方法 ========== */
export function addRecord(record) {
  const result = storage.addRecord(record)
  refreshStore()
  return result
}

export function updateRecord(id, data) {
  const result = storage.updateRecord(id, data)
  refreshStore()
  return result
}

export function deleteRecord(id) {
  const result = storage.deleteRecord(id)
  refreshStore()
  return result
}

export function addCategory(category) {
  const result = storage.addCategory(category)
  refreshStore()
  return result
}

export function updateCategory(id, data) {
  const result = storage.updateCategory(id, data)
  refreshStore()
  return result
}

export function deleteCategory(id) {
  const result = storage.deleteCategory(id)
  refreshStore()
  return result
}

export function setBudget(budget) {
  const result = storage.setBudget(budget)
  refreshStore()
  return result
}

export function deleteBudget(id) {
  const result = storage.deleteBudget(id)
  refreshStore()
  return result
}

export function clearAll() {
  storage.clearAllData()
  refreshStore()
}

export function importData(data) {
  const result = storage.importAllData(data)
  refreshStore()
  return result
}

export function loadDemo(demoRecords) {
  storage.loadDemoData(demoRecords)
  refreshStore()
}

export default state
