/**
 * 默认数据定义
 * 包含默认的收入/支出分类，以及演示用的示例数据
 */
import { formatDate } from '@/utils/format'

// 默认支出分类
export const defaultExpenseCategories = [
  { id: 'exp-1', name: '餐饮', icon: 'ForkSpoon', color: '#f56c6c', type: 'expense' },
  { id: 'exp-2', name: '交通', icon: 'Bus', color: '#409eff', type: 'expense' },
  { id: 'exp-3', name: '购物', icon: 'ShoppingBag', color: '#e6a23c', type: 'expense' },
  { id: 'exp-4', name: '居住', icon: 'House', color: '#909399', type: 'expense' },
  { id: 'exp-5', name: '娱乐', icon: 'VideoCamera', color: '#9b59b6', type: 'expense' },
  { id: 'exp-6', name: '医疗', icon: 'Plus', color: '#67c23a', type: 'expense' },
  { id: 'exp-7', name: '教育', icon: 'Reading', color: '#1abc9c', type: 'expense' },
  { id: 'exp-8', name: '其他', icon: 'More', color: '#a8a8a8', type: 'expense' }
]

// 默认收入分类
export const defaultIncomeCategories = [
  { id: 'inc-1', name: '工资', icon: 'Wallet', color: '#67c23a', type: 'income' },
  { id: 'inc-2', name: '兼职', icon: 'Briefcase', color: '#409eff', type: 'income' },
  { id: 'inc-3', name: '生活费', icon: 'Money', color: '#e6a23c', type: 'income' },
  { id: 'inc-4', name: '理财收益', icon: 'TrendCharts', color: '#9b59b6', type: 'income' },
  { id: 'inc-5', name: '其他收入', icon: 'More', color: '#a8a8a8', type: 'income' }
]

// 全部默认分类
export const defaultCategories = [
  ...defaultExpenseCategories,
  ...defaultIncomeCategories
]

/**
 * 生成演示数据（最近 30 天的模拟收支记录）
 * 用于首次使用时展示系统效果
 */
export function generateDemoData() {
  const records = []
  const now = new Date()
  const expenseCats = defaultExpenseCategories
  const incomeCats = defaultIncomeCategories

  const expenseNotes = {
    餐饮: ['食堂午餐', '外卖', '早餐', '聚餐', '咖啡'],
    交通: ['地铁', '公交', '打车', '共享单车'],
    购物: ['日用品', '衣服', '数码产品', '零食'],
    居住: ['房租', '水电费', '网费'],
    娱乐: ['电影', '游戏', '会员订阅'],
    医疗: ['药品', '门诊'],
    教育: ['书籍', '课程', '考试报名'],
    其他: ['杂项']
  }

  const incomeNotes = {
    工资: ['月薪'],
    兼职: ['家教', '兼职项目'],
    生活费: ['家里汇款'],
    理财收益: ['基金收益'],
    其他收入: ['红包', '退款']
  }

  // 生成最近 30 天的记录
  for (let i = 0; i < 60; i++) {
    const date = new Date(now)
    date.setDate(now.getDate() - Math.floor(i / 2))
    const dateStr = formatDate(date)

    // 每天大约 1-2 笔支出
    const isIncome = i % 15 === 0
    if (isIncome) {
      const cat = incomeCats[Math.floor(Math.random() * incomeCats.length)]
      const notes = incomeNotes[cat.name]
      records.push({
        id: `demo-${i}`,
        type: 'income',
        amount: Math.round((500 + Math.random() * 2000) * 100) / 100,
        categoryId: cat.id,
        categoryName: cat.name,
        note: notes[Math.floor(Math.random() * notes.length)],
        date: dateStr,
        createTime: Date.now() - i * 1000
      })
    } else {
      const cat = expenseCats[Math.floor(Math.random() * expenseCats.length)]
      const notes = expenseNotes[cat.name]
      records.push({
        id: `demo-${i}`,
        type: 'expense',
        amount: Math.round((5 + Math.random() * 150) * 100) / 100,
        categoryId: cat.id,
        categoryName: cat.name,
        note: notes[Math.floor(Math.random() * notes.length)],
        date: dateStr,
        createTime: Date.now() - i * 1000
      })
    }
  }

  return records
}
