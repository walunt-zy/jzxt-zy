<template>
  <div class="page-container dashboard">
    <!-- 欢迎横幅 -->
    <div class="welcome-banner">
      <div>
        <h2>你好，欢迎回来 👋</h2>
        <p>坚持记账，让每一分钱都有迹可循</p>
      </div>
      <el-button type="primary" size="large" @click="$router.push('/bookkeeping')">
        <el-icon><EditPen /></el-icon>&nbsp;记一笔
      </el-button>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="16" class="stat-row">
      <el-col :xs="24" :sm="12" :md="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #67c23a, #529b2e)">
            <el-icon><Bottom /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-label">本月支出</div>
            <div class="stat-value money-expense">{{ formatMoney(monthExpense) }}</div>
          </div>
        </div>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #f56c6c, #e64242)">
            <el-icon><Top /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-label">本月收入</div>
            <div class="stat-value money-income">{{ formatMoney(monthIncome) }}</div>
          </div>
        </div>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #409eff, #337ecc)">
            <el-icon><Wallet /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-label">本月结余</div>
            <div class="stat-value">{{ formatMoney(monthBalance) }}</div>
          </div>
        </div>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #e6a23c, #b88230)">
            <el-icon><Tickets /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-label">本月笔数</div>
            <div class="stat-value">{{ monthRecords.length }} 笔</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="16" class="chart-row">
      <el-col :xs="24" :md="14">
        <div class="card">
          <div class="card-title">近 7 天收支趋势</div>
          <Chart :option="trendOption" height="280px" />
        </div>
      </el-col>
      <el-col :xs="24" :md="10">
        <div class="card">
          <div class="card-title">本月支出构成</div>
          <Chart :option="pieOption" height="280px" />
        </div>
      </el-col>
    </el-row>

    <!-- 最近记录 + 预算提醒 -->
    <el-row :gutter="16">
      <el-col :xs="24" :md="14">
        <div class="card">
          <div class="card-title">
            最近记录
            <el-button link type="primary" @click="$router.push('/transactions')">
              查看全部 &gt;&gt;
            </el-button>
          </div>
          <el-table :data="recentRecords" size="small" v-if="recentRecords.length">
            <el-table-column prop="date" label="日期" width="110" />
            <el-table-column label="类型" width="80">
              <template #default="{ row }">
                <el-tag :type="row.type === 'income' ? 'danger' : 'success'" size="small">
                  {{ row.type === 'income' ? '收入' : '支出' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="categoryName" label="分类" width="100" />
            <el-table-column prop="note" label="备注" min-width="120" show-overflow-tooltip />
            <el-table-column label="金额" width="110" align="right">
              <template #default="{ row }">
                <span :class="row.type === 'income' ? 'money-income' : 'money-expense'">
                  {{ row.type === 'income' ? '+' : '-' }}{{ formatMoney(row.amount) }}
                </span>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-else description="暂无记录，快去记一笔吧" :image-size="80" />
        </div>
      </el-col>
      <el-col :xs="24" :md="10">
        <div class="card">
          <div class="card-title">预算提醒</div>
          <div v-if="budgetAlerts.length" class="budget-alerts">
            <div v-for="alert in budgetAlerts" :key="alert.id" class="alert-item">
              <div class="alert-header">
                <span>{{ alert.name }}</span>
                <span :style="{ color: alert.percent >= 100 ? '#f56c6c' : '#e6a23c' }">
                  {{ alert.percent }}%
                </span>
              </div>
              <el-progress
                :percentage="Math.min(alert.percent, 100)"
                :color="alert.percent >= 100 ? '#f56c6c' : alert.percent >= 80 ? '#e6a23c' : '#409eff'"
                :stroke-width="8"
              />
              <div class="alert-detail text-muted">
                已用 {{ formatMoney(alert.spent) }} / 预算 {{ formatMoney(alert.amount) }}
              </div>
            </div>
          </div>
          <el-empty v-else description="本月暂无预算提醒" :image-size="80" />
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import Chart from '@/components/Chart.vue'
import state, { monthRecords, monthIncome, monthExpense, monthBalance } from '@/data/store'
import { formatMoney, getCurrentMonth, formatDate } from '@/utils/format'
import { getCategoryColorByName, getCategoryNameById } from '@/utils/category'

const recentRecords = computed(() => state.records.slice(0, 6))

/**
 * 本月支出分类饼图配置：按分类聚合支出金额并映射到分类颜色
 */
const pieOption = computed(() => {
  const expenseRecords = monthRecords.value.filter((r) => r.type === 'expense')
  const categoryMap = {}
  expenseRecords.forEach((r) => {
    categoryMap[r.categoryName] = (categoryMap[r.categoryName] || 0) + r.amount
  })
  const data = Object.entries(categoryMap)
    .map(([name, value]) => ({
      name,
      value: Math.round(value * 100) / 100,
      itemStyle: { color: getCategoryColorByName(state.categories, name) }
    }))
    .sort((a, b) => b.value - a.value)

  return {
    color: data.map((d) => d.itemStyle.color),
    tooltip: { trigger: 'item', formatter: '{b}: ¥{c} ({d}%)' },
    legend: { orient: 'vertical', right: 0, top: 'center', textStyle: { fontSize: 11 } },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
        data: data.length
          ? data
          : [{ name: '暂无数据', value: 1, itemStyle: { color: '#e4e7ed' } }]
      }
    ]
  }
})

/**
 * 近 7 天收支趋势折线图配置
 */
const trendOption = computed(() => {
  const days = []
  const incomeData = []
  const expenseData = []
  const today = new Date()

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const dateStr = formatDate(d)
    days.push(`${d.getMonth() + 1}/${d.getDate()}`)

    const dayRecords = state.records.filter((r) => r.date === dateStr)
    incomeData.push(
      Math.round(
        dayRecords.filter((r) => r.type === 'income').reduce((s, r) => s + r.amount, 0) * 100
      ) / 100
    )
    expenseData.push(
      Math.round(
        dayRecords.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amount, 0) * 100
      ) / 100
    )
  }

  return {
    tooltip: { trigger: 'axis' },
    legend: { data: ['收入', '支出'], right: 0 },
    grid: { left: 10, right: 10, bottom: 10, top: 40, containLabel: true },
    xAxis: { type: 'category', data: days, boundaryGap: false },
    yAxis: { type: 'value', name: '¥' },
    series: [
      {
        name: '收入',
        type: 'line',
        data: incomeData,
        smooth: true,
        symbol: 'circle',
        lineStyle: { color: '#f56c6c', width: 3 },
        itemStyle: { color: '#f56c6c' },
        areaStyle: { color: 'rgba(245,108,108,0.1)' }
      },
      {
        name: '支出',
        type: 'line',
        data: expenseData,
        smooth: true,
        symbol: 'circle',
        lineStyle: { color: '#67c23a', width: 3 },
        itemStyle: { color: '#67c23a' },
        areaStyle: { color: 'rgba(103,194,58,0.1)' }
      }
    ]
  }
})

/**
 * 预算提醒列表：筛选本月使用率达到 70% 的预算，按使用率降序展示前 4 条
 */
const budgetAlerts = computed(() => {
  const month = getCurrentMonth()
  const monthBudgets = state.budgets.filter((b) => b.month === month)

  return monthBudgets
    .map((b) => {
      const expenseRecords = monthRecords.value.filter(
        (r) => r.type === 'expense' && (b.categoryId === 'all' || r.categoryId === b.categoryId)
      )
      const spent = expenseRecords.reduce((s, r) => s + r.amount, 0)
      return {
        ...b,
        name: b.categoryId === 'all' ? '总预算' : getCategoryNameById(state.categories, b.categoryId),
        spent: Math.round(spent * 100) / 100,
        percent: b.amount > 0 ? Math.round((spent / b.amount) * 100) : 0
      }
    })
    .filter((b) => b.percent >= 70)
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 4)
})
</script>

<style scoped>
.welcome-banner {
  background: linear-gradient(135deg, #409eff 0%, #66b1ff 100%);
  border-radius: 10px;
  padding: 24px 28px;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.welcome-banner h2 {
  font-size: 22px;
  margin-bottom: 8px;
}

.welcome-banner p {
  font-size: 14px;
  opacity: 0.9;
}

.stat-row {
  margin-bottom: 16px;
}

.stat-row .el-col {
  margin-bottom: 12px;
}

.chart-row {
  margin-bottom: 16px;
}

.card-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.budget-alerts .alert-item {
  padding: 10px 0;
  border-bottom: 1px solid #ebeef5;
}

.budget-alerts .alert-item:last-child {
  border-bottom: none;
}

.alert-header {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  margin-bottom: 8px;
  font-weight: 500;
}

.alert-detail {
  font-size: 12px;
  margin-top: 6px;
}
</style>
