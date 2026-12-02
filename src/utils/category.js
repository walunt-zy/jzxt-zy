/**
 * 分类相关公共工具
 * 集中处理分类的颜色/名称查找，避免多个视图重复实现
 */

/**
 * 根据分类 ID 查找分类对象
 * @param {Array} categories 分类列表
 * @param {string} id 分类 ID
 * @returns {object|undefined} 分类对象
 */
export function findCategoryById(categories, id) {
  return categories.find((c) => c.id === id)
}

/**
 * 根据分类名称查找分类对象
 * @param {Array} categories 分类列表
 * @param {string} name 分类名称
 * @returns {object|undefined} 分类对象
 */
export function findCategoryByName(categories, name) {
  return categories.find((c) => c.name === name)
}

/**
 * 根据分类 ID 获取分类颜色
 * @param {Array} categories 分类列表
 * @param {string} id 分类 ID
 * @param {string} fallback 未找到时的默认颜色
 * @returns {string} 分类颜色
 */
export function getCategoryColorById(categories, id, fallback = '#dcdfe6') {
  return findCategoryById(categories, id)?.color || fallback
}

/**
 * 根据分类名称获取分类颜色
 * @param {Array} categories 分类列表
 * @param {string} name 分类名称
 * @param {string} fallback 未找到时的默认颜色
 * @returns {string} 分类颜色
 */
export function getCategoryColorByName(categories, name, fallback = '#409eff') {
  return findCategoryByName(categories, name)?.color || fallback
}

/**
 * 根据分类 ID 获取分类名称
 * @param {Array} categories 分类列表
 * @param {string} id 分类 ID
 * @returns {string} 分类名称，未找到返回「未知分类」
 */
export function getCategoryNameById(categories, id) {
  return findCategoryById(categories, id)?.name || '未知分类'
}
