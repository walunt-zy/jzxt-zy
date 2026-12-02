/**
 * localStorage 数据持久化工具
 * 封装收支记录、分类、预算的增删改查
 */
import { defaultCategories } from '@/data/defaultData'

const KEYS = {
  RECORDS: 'finance_records',
  CATEGORIES: 'finance_categories',
  BUDGETS: 'finance_budgets',
  INITIALIZED: 'finance_initialized'
}

/* ========== 通用读写 ========== */
function read(key, defaultValue) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : defaultValue
  } catch (e) {
    console.error(`读取 ${key} 失败:`, e)
    return defaultValue
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (e) {
    console.error(`写入 ${key} 失败:`, e)
    return false
  }
}

/* ========== 初始化 ========== */
export function initData() {
  if (!localStorage.getItem(KEYS.INITIALIZED)) {
    write(KEYS.CATEGORIES, defaultCategories)
    write(KEYS.RECORDS, [])
    write(KEYS.BUDGETS, [])
    write(KEYS.INITIALIZED, 'true')
  }
}

/* ========== 收支记录 ========== */
export function getRecords() {
  return read(KEYS.RECORDS, [])
}

export function saveRecords(records) {
  return write(KEYS.RECORDS, records)
}

export function addRecord(record) {
  const records = getRecords()
  const newRecord = {
    ...record,
    id: record.id || `r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createTime: Date.now()
  }
  records.unshift(newRecord)
  saveRecords(records)
  return newRecord
}

export function updateRecord(id, data) {
  const records = getRecords()
  const index = records.findIndex((r) => r.id === id)
  if (index !== -1) {
    records[index] = { ...records[index], ...data, updateTime: Date.now() }
    saveRecords(records)
    return true
  }
  return false
}

export function deleteRecord(id) {
  const records = getRecords().filter((r) => r.id !== id)
  return saveRecords(records)
}

/* ========== 分类 ========== */
export function getCategories() {
  const cats = read(KEYS.CATEGORIES, null)
  return Array.isArray(cats) ? cats : [...defaultCategories]
}

export function saveCategories(categories) {
  return write(KEYS.CATEGORIES, categories)
}

export function addCategory(category) {
  const categories = getCategories()
  const newCat = {
    ...category,
    id: category.id || `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  }
  categories.push(newCat)
  saveCategories(categories)
  return newCat
}

export function updateCategory(id, data) {
  const categories = getCategories()
  const index = categories.findIndex((c) => c.id === id)
  if (index !== -1) {
    categories[index] = { ...categories[index], ...data }
    saveCategories(categories)
    return true
  }
  return false
}

export function deleteCategory(id) {
  const categories = getCategories().filter((c) => c.id !== id)
  return saveCategories(categories)
}

/* ========== 预算 ========== */
export function getBudgets() {
  return read(KEYS.BUDGETS, [])
}

export function saveBudgets(budgets) {
  return write(KEYS.BUDGETS, budgets)
}

export function setBudget(budget) {
  const budgets = getBudgets()
  const index = budgets.findIndex(
    (b) => b.month === budget.month && b.categoryId === budget.categoryId
  )
  if (index !== -1) {
    budgets[index] = { ...budgets[index], ...budget }
  } else {
    budgets.push({
      ...budget,
      id: budget.id || `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    })
  }
  saveBudgets(budgets)
  return budgets
}

export function deleteBudget(id) {
  const budgets = getBudgets().filter((b) => b.id !== id)
  return saveBudgets(budgets)
}

/* ========== 数据管理 ========== */
export function exportAllData() {
  return {
    records: getRecords(),
    categories: getCategories(),
    budgets: getBudgets(),
    exportTime: new Date().toISOString(),
    version: '1.0'
  }
}

export function importAllData(data) {
  try {
    if (data.records && Array.isArray(data.records)) saveRecords(data.records)
    if (data.categories && Array.isArray(data.categories)) saveCategories(data.categories)
    if (data.budgets && Array.isArray(data.budgets)) saveBudgets(data.budgets)
    write(KEYS.INITIALIZED, 'true')
    return true
  } catch (e) {
    console.error('导入数据失败:', e)
    return false
  }
}

export function clearAllData() {
  write(KEYS.RECORDS, [])
  write(KEYS.BUDGETS, [])
  write(KEYS.CATEGORIES, defaultCategories)
}

export function loadDemoData(demoRecords) {
  write(KEYS.RECORDS, demoRecords)
  write(KEYS.INITIALIZED, 'true')
}
