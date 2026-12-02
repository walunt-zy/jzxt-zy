/**
 * 格式化工具函数
 */

/** 格式化金额为 ¥xx.xx */
export function formatMoney(amount) {
  const num = Number(amount) || 0
  return `¥${num.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`
}

/** 格式化日期 YYYY-MM-DD */
export function formatDate(date) {
  const d = date instanceof Date ? date : new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 获取当前月份 YYYY-MM */
export function getCurrentMonth() {
  return formatDate(new Date()).slice(0, 7)
}

/** 获取今天日期 */
export function getToday() {
  return formatDate(new Date())
}

/**
 * 根据日期字符串获取星期
 * 手动拆分年月日构造本地时间，避免 new Date('YYYY-MM-DD') 按 UTC 解析导致的时区偏差
 * @param {string} dateStr YYYY-MM-DD 格式的日期
 * @returns {string} 如「周一」
 */
export function getWeekday(dateStr) {
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const [y, m, d] = dateStr.split('-').map(Number)
  return days[new Date(y, m - 1, d).getDay()]
}
