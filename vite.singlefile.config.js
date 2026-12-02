import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'
import path from 'node:path'

/**
 * 后处理插件：把内联脚本改造成可在 file:// 下直接运行的普通 script
 *
 * 需要三处处理，缺一不可（否则双击打开白屏）：
 * 1. file:// 下浏览器阻止 type="module" 脚本执行 -> 移除 type 改为普通 script
 * 2. 普通 script 中 import.meta.url 是非法语法 -> 替换为 location.href
 * 3. 普通 script 在 head 中会立即执行，此时 #app 还未解析、Vue 挂载失败
 *    -> 把 script 块移到 </body> 之前
 *
 * 在 closeBundle 阶段处理，此时 singlefile 已完成内联。
 */
function convertScriptToClassic() {
  return {
    name: 'convert-script-to-classic',
    closeBundle() {
      const outDir = path.resolve(process.cwd(), 'dist')
      const htmlPath = path.join(outDir, 'index.html')
      if (!fs.existsSync(htmlPath)) return
      let html = fs.readFileSync(htmlPath, 'utf-8')

      // 1. module script -> 普通 script
      html = html.replace(/<script\s+type="module"\s+crossorigin>/g, '<script>')

      // 2. 普通脚本不支持 import.meta.url，替换为等价的 location.href
      html = html.replace(/import\.meta\.url/g, 'location.href')

      // 3. 把 script 块移到 body 末尾，确保 #app 已存在
      const scriptStart = html.indexOf('<script>')
      const scriptEnd = html.indexOf('</script>', scriptStart)
      if (scriptStart !== -1 && scriptEnd !== -1) {
        const scriptBlock = html.slice(scriptStart, scriptEnd + '</script>'.length)
        html = html.slice(0, scriptStart) + html.slice(scriptEnd + '</script>'.length)
        html = html.replace('</body>', scriptBlock + '\n  </body>')
      }

      fs.writeFileSync(htmlPath, html, 'utf-8')
    }
  }
}

/**
 * 单文件构建配置
 * 将所有 JS/CSS 内联到一个 HTML 文件中，生成可直接双击打开的版本
 * 用法：npm run build:single
 */
export default defineConfig({
  plugins: [vue(), viteSingleFile(), convertScriptToClassic()],
  base: './',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  build: {
    // 单文件模式：禁用代码分割，所有资源内联
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 100000000,
    rollupOptions: {
      output: {
        // 强制单一 chunk，避免动态 import 产生分块
        inlineDynamicImports: true,
        manualChunks: undefined
      }
    }
  }
})
