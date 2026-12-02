<template>
  <div class="page-container statistics">
    <div class="card">
      <div class="card-title">
        <span>统计分析</span>
        <div class="chart-controls">
          <el-select v-model="chartMonth" placeholder="选择月份" size="small" style="width: 140px">
            <el-option v-for="m in availableMonths" :key="m" :label="m" :value="m" />
          </el-select>
        </div>
      </div>

      <!-- 统计摘要 -->
      <el-row :gutter="16" class="summary-row">
        <el-col :xs="12" :sm="6">
          <div class="mini-stat">
            <div class="mini-label">总收入</div>
            <div class="mini-value money-income">{{ formatMoney(monthIncome) }}</div>
          </div>
        </el-col>
        <el-col :xs="12" :sm="6">
          <div class="mini-stat">
            <div class="mini-label">总支出</div>
            <div class="mini-value money-expense">{{ formatMoney(monthExpense) }}</div>
          </div>
        </el-col>
        <el-col :xs="12" :sm="6">
          <div class="mini-stat">
            <div class="mini-label">结余</div>
            <div class="mini-value">{{ formatMoney(monthIncome - monthExpense) }}</div>
          </div>
        </el-col>
        <el-col :xs="12" :sm="6">
          <div class="mini-stat">
            <div class="mini-label">储蓄率</div>
            <div class="mini-value">{{ savingsRate }}%</div>
          </div>
        </el-col>
      </el-row>

      <!-- 支出分类饼图 -->
      <div class="chart-section">
        <h4>支出结构（按分类）</h4>
        <Chart :option="expensePieOption" height="320px" />
      </div>

      <!-- 每日收支趋势 -->
      <div class="chart-section">
        <h4>每日收支趋势</h4>
        <Chart :option="dailyTrendOption" height="320px" />
      </div>

      <!-- 分类支出柱状图 -->
      <div class="chart-section">
        <h4>各分类支出对比</h4>
        <Chart :option="categoryBarOption" height="320px" />
      </div>

      <!-- 收入来源饼图 -->
      <div class="chart-section">
        <h4>收入来源分布</h4>
        <Chart :option="incomePieOption" height="320px" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Chart from '@/components/Chart.vue'
import state from '@/data/store'
import { formatMoney, getCurrentMonth } from '@/utils/format'
import { getCategoryColorByName } from '@/utils/category'

const chartMonth = ref(getCurrentMonth())

const availableMonths = computed(() => {
  // 与预算模块保持一致：兼容异常数据，纳入记录月份、预算月份和当前月
  const months = new Set(state.records.map((r) => r.date?.slice(0, 7)).filter(Boolean))
  months.add(getCurrentMonth())
  state.budgets.forEach((b) => months.add(b.month))
  return Array.from(months).sort().reverse()
})

const monthRecords = computed(() =>
  state.records.filter((r) => r.date?.startsWith(chartMonth.value))
)
const monthIncome = computed(() =>
  monthRecords.value.filter((r) => r.type === 'income').reduce((s, r) => s + r.amount, 0)
)
const monthExpense = computed(() =>
  monthRecords.value.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
)
const savingsRate = computed(() =>
  monthIncome.value > 0
    ? Math.round(((monthIncome.value - monthExpense.value) / monthIncome.value) * 100)
    : 0
)

/**
 * 支出结构饼图配置：按分类聚合本月支出，颜色取自分类自定义色
 */
const expensePieOption = computed(() => {
  const catMap = {}
  monthRecords.value
    .filter((r) => r.type === 'expense')
    .forEach((r) => {
      catMap[r.categoryName] = (catMap[r.categoryName] || 0) + r.amount
    })
  const data = Object.entries(catMap)
    .map(([name, value]) => ({
      name,
      value: Math.round(value * 100) / 100,
      itemStyle: { color: getCategoryColorByName(state.categories, name) }
    }))
    .sort((a, b) => b.value - a.value)

  return {
    color: data.map((d) => d.itemStyle.color),
    tooltip: { trigger: 'item', formatter: '{b}<br/>¥{c} ({d}%)' },
    legend: { orient: 'vertical', left: 10, top: 'center' },
    series: [
      {
        type: 'pie',
        radius: ['35%', '65%'],
        center: ['55%', '50%'],
        data: data.length ? data : [{ name: '暂无数据', value: 1, itemStyle: { color: '#e4e7ed' } }],
        label: {
          formatter: '{b}\n{d}%',
          fontSize: 11
        },
        emphasis: {
          label: { show: true, fontSize: 14, fontWeight: 'bold' }
        }
      }
    ]
  }
})

// 每日收支趋势
const dailyTrendOption = computed(() => {
  const [year, month] = chartMonth.value.split('-').map(Number)
  const daysInMonth = new Date(year, month, 0).getDate()
  const days = []
  const incomeData = []
  const expenseData = []

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${chartMonth.value}-${String(d).padStart(2, '0')}`
    days.push(String(d))
    const dayRecords = monthRecords.value.filter((r) => r.date === dateStr)
    incomeData.push(
      Math.round(dayRecords.filter((r) => r.type === 'income').reduce((s, r) => s + r.amount, 0) * 100) / 100
    )
    expenseData.push(
      Math.round(dayRecords.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amount, 0) * 100) / 100
    )
  }

  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
    legend: { data: ['收入', '支出'], top: 0 },
    grid: { left: 10, right: 20, bottom: 10, top: 40, containLabel: true },
    xAxis: { type: 'category', data: days, boundaryGap: false, name: '日' },
    yAxis: { type: 'value', name: '金额 (¥)' },
    series: [
      {
        name: '收入', type: 'line', data: incomeData, smooth: true, showSymbol: false,
        lineStyle: { color: '#f56c6c', width: 2 },
        areaStyle: { color: 'rgba(245,108,108,0.15)' }
      },
      {
        name: '支出', type: 'line', data: expenseData, smooth: true, showSymbol: false,
        lineStyle: { color: '#67c23a', width: 2 },
        areaStyle: { color: 'rgba(103,194,58,0.15)' }
      }
    ]
  }
})

// 分类支出柱状图
const categoryBarOption = computed(() => {
  const catMap = {}
  monthRecords.value
    .filter((r) => r.type === 'expense')
    .forEach((r) => {
      catMap[r.categoryName] = (catMap[r.categoryName] || 0) + r.amount
    })
  const sorted = Object.entries(catMap).sort((a, b) => b[1] - a[1])
  const categories = sorted.map((item) => item[0])
  const values = sorted.map((item) => Math.round(item[1] * 100) / 100)

  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: '{b}<br/>¥{c}' },
    grid: { left: 10, right: 20, bottom: 10, top: 20, containLabel: true },
    xAxis: { type: 'category', data: categories, axisLabel: { rotate: 30 } },
    yAxis: { type: 'value', name: '金额 (¥)' },
    series: [
      {
        type: 'bar',
        data: values.map((v, i) => ({
          value: v,
          itemStyle: {
            color: getCategoryColorByName(state.categories, categories[i]),
            borderRadius: [4, 4, 0, 0]
          }
        })),
        barMaxWidth: 50,
        label: { show: true, position: 'top', formatter: '¥{c}', fontSize: 11 }
      }
    ]
  }
})

// 收入来源饼图
const incomePieOption = computed(() => {
  const catMap = {}
  monthRecords.value
    .filter((r) => r.type === 'income')
    .forEach((r) => {
      catMap[r.categoryName] = (catMap[r.categoryName] || 0) + r.amount
    })
  const data = Object.entries(catMap)
    .map(([name, value]) => ({
      name,
      value: Math.round(value * 100) / 100,
      itemStyle: { color: getCategoryColorByName(state.categories, name) }
    }))
    .sort((a, b) => b.value - a.value)

  return {
    color: data.map((d) => d.itemStyle.color),
    tooltip: { trigger: 'item', formatter: '{b}<br/>¥{c} ({d}%)' },
    legend: { orient: 'vertical', right: 10, top: 'center' },
    series: [
      {
        type: 'pie',
        radius: '60%',
        center: ['40%', '50%'],
        data: data.length ? data : [{ name: '暂无数据', value: 1, itemStyle: { color: '#e4e7ed' } }],
        label: { formatter: '{b}\n{d}%', fontSize: 11 }
      }
    ]
  }
})
</script>

<style scoped>
.chart-controls {
  display: flex;
  gap: 10px;
}

.summary-row {
  margin-bottom: 20px;
}

.mini-stat {
  background: #f8f9fb;
  border-radius: 8px;
  padding: 16px;
  text-align: center;
}

.mini-label {
  font-size: 13px;
  color: #909399;
  margin-bottom: 8px;
}

.mini-value {
  font-size: 20px;
  font-weight: 600;
}

.chart-section {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #ebeef5;
}

.chart-section h4 {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
}
</style>
