import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  // 使用相对路径，便于部署到任意静态托管目录
  base: './',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    // '::' 为双栈监听，同时支持 IPv4(127.0.0.1) 和 IPv6(::1)
    // 避免浏览器优先解析 localhost 到 IPv6 时连接失败
    host: '::',
    port: 5173
  },
  build: {
    // 第三方依赖体量较大，适当放宽警告阈值
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // 按依赖拆分 chunk，避免单个文件过大，提升缓存命中率
        manualChunks: {
          vue: ['vue', 'vue-router'],
          element: ['element-plus', '@element-plus/icons-vue'],
          echarts: ['echarts/core', 'echarts/charts', 'echarts/components', 'echarts/renderers']
        }
      }
    }
  }
})
