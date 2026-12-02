/**
 * 数据导出导入工具：JSON 与 CSV
 */
import { formatDate } from './format'

/**
 * 触发浏览器下载文件
 * @param {string} content 文件内容
 * @param {string} filename 下载文件名
 * @param {string} mimeType MIME 类型
 */
function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * 导出完整数据为 JSON 备份文件
 * @param {object} data 待导出的数据对象
 */
export function exportJSON(data) {
  const content = JSON.stringify(data, null, 2)
  const filename = `记账数据_${formatDate(new Date())}.json`
  downloadFile(content, filename, 'application/json;charset=utf-8')
}

/**
 * 导出收支记录为 CSV 文件（可用 Excel 打开）
 * @param {Array} records 收支记录列表
 * @param {Array} categories 分类列表（用于将分类 ID 映射为名称）
 */
export function exportCSV(records, categories) {
  const catMap = {}
  categories.forEach((c) => (catMap[c.id] = c.name))

  const header = '日期,类型,分类,金额,备注\n'
  const rows = records
    .map((r) => {
      const type = r.type === 'income' ? '收入' : '支出'
      const category = catMap[r.categoryId] || r.categoryName || ''
      const note = (r.note || '').replace(/,/g, '，').replace(/\n/g, ' ')
      return `${r.date},${type},${category},${r.amount},${note}`
    })
    .join('\n')

  // 添加 BOM 以支持 Excel 正确识别中文
  const filename = `收支明细_${formatDate(new Date())}.csv`
  downloadFile('\ufeff' + header + rows, filename, 'text/csv;charset=utf-8')
}

/**
 * 以 UTF-8 读取文件内容为文本
 * @param {File} file 浏览器文件对象
 * @returns {Promise<string>} 文件文本内容
 */
export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => resolve(e.target.result)
    reader.onerror = (e) => reject(e)
    reader.readAsText(file, 'utf-8')
  })
}

/**
 * 解析 JSON 备份文件
 * @param {File} file 浏览器文件对象
 * @returns {Promise<object>} 解析后的数据对象
 */
export async function parseJSONFile(file) {
  const text = await readFileAsText(file)
  return JSON.parse(text)
}

/**
 * 解析 CSV 文件（简易版，处理引号和逗号）
 * @param {File} file 浏览器文件对象
 * @returns {Promise<Array>} 解析后的记录列表
 */
export async function parseCSVFile(file) {
  const text = await readFileAsText(file)
  const lines = text.replace(/^\ufeff/, '').trim().split('\n')
  if (lines.length < 2) return []

  const records = []
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    const parts = parseCSVLine(line)
    if (parts.length >= 4) {
      records.push({
        date: parts[0],
        type: parts[1] === '收入' ? 'income' : 'expense',
        categoryName: parts[2],
        amount: parseFloat(parts[3]) || 0,
        note: parts[4] || ''
      })
    }
  }
  return records
}

/**
 * 解析单行 CSV（处理引号内的逗号）
 * @param {string} line CSV 数据行
 * @returns {Array<string>} 拆分后的字段数组
 */
function parseCSVLine(line) {
  const result = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      inQuotes = !inQuotes
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}
