<template>
  <div ref="chartEl" class="chart-container" :style="{ height: height }"></div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
// 按需引入 ECharts 核心与所需图表、组件，显著减小构建体积
import * as echarts from 'echarts/core'
import { PieChart, LineChart, BarChart } from 'echarts/charts'
import {
  TooltipComponent,
  LegendComponent,
  GridComponent
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

// 注册本次项目实际使用的图表与组件
echarts.use([
  PieChart,
  LineChart,
  BarChart,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  CanvasRenderer
])

const props = defineProps({
  option: { type: Object, required: true },
  height: { type: String, default: '300px' }
})

const chartEl = ref(null)
let chart = null
let observer = null

/**
 * 初始化图表实例并渲染配置
 */
function initChart() {
  if (!chartEl.value) return
  if (chart) chart.dispose()
  chart = echarts.init(chartEl.value)
  chart.setOption(props.option)
}

/**
 * 容器尺寸变化时重绘图表（适配侧边栏折叠等不改变 window 尺寸的场景）
 */
function resize() {
  if (chart) chart.resize()
}

onMounted(() => {
  initChart()
  // 用 ResizeObserver 监听容器自身尺寸变化，比 window.resize 更可靠
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(resize)
    observer.observe(chartEl.value)
  } else {
    window.addEventListener('resize', resize)
  }
})

watch(
  () => props.option,
  () => {
    nextTick(() => {
      if (chart) chart.setOption(props.option, true)
    })
  },
  { deep: true }
)

onBeforeUnmount(() => {
  observer?.disconnect()
  window.removeEventListener('resize', resize)
  if (chart) chart.dispose()
})
</script>

<style scoped>
.chart-container {
  width: 100%;
}
</style>
