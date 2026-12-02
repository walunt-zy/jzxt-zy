<template>
  <div class="page-container data-manage">
    <el-row :gutter="20">
      <!-- 数据导出 -->
      <el-col :xs="24" :md="12">
        <div class="card">
          <div class="card-title">
            <el-icon><Download /></el-icon>&nbsp;数据导出
          </div>
          <p class="desc">将系统中的数据导出为文件，方便备份或在其他设备上恢复。</p>

          <div class="export-stats">
            <div class="export-stat">
              <div class="es-value">{{ state.records.length }}</div>
              <div class="es-label">收支记录</div>
            </div>
            <div class="export-stat">
              <div class="es-value">{{ state.categories.length }}</div>
              <div class="es-label">分类</div>
            </div>
            <div class="export-stat">
              <div class="es-value">{{ state.budgets.length }}</div>
              <div class="es-label">预算</div>
            </div>
          </div>

          <div class="export-actions">
            <el-button type="primary" @click="doExportJSON">
              <el-icon><Document /></el-icon>&nbsp;导出 JSON（完整备份）
            </el-button>
            <el-button type="success" @click="doExportCSV">
              <el-icon><Document /></el-icon>&nbsp;导出 CSV（收支明细）
            </el-button>
          </div>
          <p class="hint">JSON 包含全部数据（记录、分类、预算），CSV 仅包含收支明细，可用 Excel 打开。</p>
        </div>
      </el-col>

      <!-- 数据导入 -->
      <el-col :xs="24" :md="12">
        <div class="card">
          <div class="card-title">
            <el-icon><Upload /></el-icon>&nbsp;数据导入
          </div>
          <p class="desc">从备份文件恢复数据。导入将覆盖当前所有数据，请谨慎操作。</p>

          <el-upload
            class="upload-area"
            drag
            :auto-upload="false"
            :on-change="handleFileChange"
            accept=".json,.csv"
            :limit="1"
          >
            <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
            <div class="el-upload__text">将文件拖到此处，或<em>点击选择</em></div>
            <template #tip>
              <div class="el-upload__tip">支持 .json 和 .csv 格式</div>
            </template>
          </el-upload>

          <div v-if="selectedFile" class="file-info">
            <span>已选择：<strong>{{ selectedFile.name }}</strong></span>
          </div>

          <el-button
            type="primary"
            @click="doImport"
            :disabled="!selectedFile || importing"
            :loading="importing"
            style="margin-top: 16px; width: 100%"
          >
            开始导入
          </el-button>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <!-- 演示数据 -->
      <el-col :xs="24" :md="12">
        <div class="card">
          <div class="card-title">
            <el-icon><DataLine /></el-icon>&nbsp;演示数据
          </div>
          <p class="desc">首次使用或需要展示时，可加载一组模拟的收支数据，方便体验系统功能。</p>
          <el-button type="warning" @click="loadDemo">
            <el-icon><MagicStick /></el-icon>&nbsp;加载演示数据
          </el-button>
          <p class="hint">加载后将替换当前所有收支记录（不影响分类和预算）。</p>
        </div>
      </el-col>

      <!-- 清空数据 -->
      <el-col :xs="24" :md="12">
        <div class="card danger-card">
          <div class="card-title">
            <el-icon><Delete /></el-icon>&nbsp;危险操作
          </div>
          <p class="desc">清空所有收支记录、预算，并将分类恢复为默认值。此操作不可撤销。</p>
          <el-button type="danger" @click="clearData">
            <el-icon><Delete /></el-icon>&nbsp;清空所有数据
          </el-button>
          <p class="hint">建议先导出备份，再执行清空操作。</p>
        </div>
      </el-col>
    </el-row>

    <!-- 存储信息 -->
    <div class="card" style="margin-top: 20px">
      <div class="card-title">存储信息</div>
      <el-descriptions :column="2" border size="small">
        <el-descriptions-item label="存储方式">浏览器本地存储 (localStorage)</el-descriptions-item>
        <el-descriptions-item label="存储容量">约 5MB</el-descriptions-item>
        <el-descriptions-item label="当前占用">{{ storageUsage }} KB</el-descriptions-item>
        <el-descriptions-item label="数据版本">1.0</el-descriptions-item>
      </el-descriptions>
      <p class="hint">数据保存在当前浏览器中，清除浏览器数据会导致记录丢失，请定期导出备份。</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import state, { importData, clearAll, loadDemo as storeLoadDemo } from '@/data/store'
import { exportJSON, exportCSV, parseJSONFile, parseCSVFile } from '@/utils/export'
import { generateDemoData } from '@/data/defaultData'
import * as storage from '@/utils/storage'

const selectedFile = ref(null)
const importing = ref(false)

/**
 * 计算当前应用占用的本地存储字节数
 * 使用 Blob 按 UTF-8 计算，避免中文字符按 UTF-16 字符数统计导致偏小
 * @returns {string} 占用空间（KB，保留两位小数）
 */
const storageUsage = computed(() => {
  try {
    let bytes = 0
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key.startsWith('finance_')) {
        // encodeURIComponent 可将中文转为 UTF-8 百分号编码，长度近似字节数
        bytes += encodeURIComponent(localStorage.getItem(key) || '').length
      }
    }
    return (bytes / 1024).toFixed(2)
  } catch {
    return '0'
  }
})

/**
 * 文件选择回调，保存选中的原始文件
 * @param {object} file el-upload 的文件对象
 */
function handleFileChange(file) {
  selectedFile.value = file.raw
}

/** 导出全部数据的 JSON 完整备份 */
function doExportJSON() {
  const data = storage.exportAllData()
  exportJSON(data)
  ElMessage.success('JSON 备份已导出')
}

/** 导出收支明细的 CSV 文件 */
function doExportCSV() {
  exportCSV(state.records, state.categories)
  ElMessage.success('CSV 明细已导出')
}

/**
 * 导入备份文件：解析 JSON/CSV，二次确认后覆盖当前数据
 * CSV 导入时会按分类名称匹配现有分类 ID
 */
async function doImport() {
  if (!selectedFile.value) return
  importing.value = true

  try {
    const file = selectedFile.value
    let data

    if (file.name.endsWith('.json')) {
      data = await parseJSONFile(file)
      if (!data.records || !Array.isArray(data.records)) {
        throw new Error('JSON 文件格式不正确')
      }
    } else if (file.name.endsWith('.csv')) {
      const csvRecords = await parseCSVFile(file)
      // 将 CSV 记录映射到分类 ID
      const records = csvRecords.map((r, i) => {
        const cat = state.categories.find((c) => c.name === r.categoryName)
        return {
          id: `import-${Date.now()}-${i}`,
          type: r.type,
          amount: r.amount,
          categoryId: cat?.id || '',
          categoryName: r.categoryName,
          note: r.note,
          date: r.date,
          createTime: Date.now() - i
        }
      })
      data = {
        records,
        categories: state.categories,
        budgets: state.budgets
      }
    } else {
      throw new Error('不支持的文件格式')
    }

    await ElMessageBox.confirm(
      `即将导入 ${data.records.length} 条记录，覆盖当前所有数据。确定继续吗？`,
      '导入确认',
      { type: 'warning' }
    )

    importData(data)
    ElMessage.success(`成功导入 ${data.records.length} 条记录`)
    selectedFile.value = null
  } catch (e) {
    if (e !== 'cancel' && e?.message !== 'cancel') {
      ElMessage.error(e.message || '导入失败，请检查文件格式')
    }
  } finally {
    importing.value = false
  }
}

/** 加载演示数据，替换当前全部收支记录 */
async function loadDemo() {
  try {
    await ElMessageBox.confirm(
      '加载演示数据将替换当前所有收支记录，确定继续吗？',
      '提示',
      { type: 'warning' }
    )
    const demo = generateDemoData()
    storeLoadDemo(demo)
    ElMessage.success(`已加载 ${demo.length} 条演示数据`)
  } catch {
    // 用户取消
  }
}

/** 清空所有数据（危险操作，需二次确认且不可撤销） */
async function clearData() {
  try {
    await ElMessageBox.confirm(
      '此操作将清空所有收支记录、预算，并恢复默认分类，且不可撤销。确定继续吗？',
      '危险操作',
      { type: 'error', confirmButtonText: '确认清空' }
    )
    clearAll()
    ElMessage.success('数据已清空')
  } catch {
    // 用户取消
  }
}
</script>

<style scoped>
.desc {
  color: #606266;
  font-size: 14px;
  line-height: 1.6;
  margin-bottom: 20px;
}

.hint {
  color: #909399;
  font-size: 12px;
  margin-top: 12px;
  line-height: 1.5;
}

.export-stats {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.export-stat {
  flex: 1;
  background: #f5f7fa;
  border-radius: 8px;
  padding: 16px;
  text-align: center;
}

.es-value {
  font-size: 28px;
  font-weight: 700;
  color: #409eff;
}

.es-label {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.export-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.upload-area {
  width: 100%;
}

.file-info {
  margin-top: 12px;
  padding: 10px 12px;
  background: #ecf5ff;
  border-radius: 6px;
  font-size: 13px;
  color: #606266;
}

.danger-card {
  border: 1px solid #fbc4c4;
}
</style>
