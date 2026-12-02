<template>
  <div class="page-container budgets">
    <div class="card">
      <div class="card-title">
        <span>预算管理</span>
        <div>
          <el-select v-model="selectedMonth" placeholder="选择月份" style="width: 140px; margin-right: 10px">
            <el-option v-for="m in monthOptions" :key="m" :label="m" :value="m" />
          </el-select>
          <el-button type="primary" @click="openAdd">
            <el-icon><Plus /></el-icon>&nbsp;设置预算
          </el-button>
        </div>
      </div>

      <!-- 总预算概览 -->
      <div v-if="totalBudget" class="total-budget-card">
        <div class="tb-header">
          <div>
            <div class="tb-label">本月总预算</div>
            <div class="tb-amount">{{ formatMoney(totalBudget.amount) }}</div>
          </div>
          <div class="tb-right">
            <div class="tb-label">剩余可用</div>
            <div class="tb-remaining" :style="{ color: totalRemaining < 0 ? '#f56c6c' : '#67c23a' }">
              {{ formatMoney(totalRemaining) }}
            </div>
          </div>
        </div>
        <el-progress
          :percentage="Math.min(totalPercent, 100)"
          :color="totalPercent >= 100 ? '#f56c6c' : totalPercent >= 80 ? '#e6a23c' : '#409eff'"
          :stroke-width="12"
          :format="() => `已用 ${totalPercent}%`"
        />
        <div class="tb-footer text-muted">
          已支出 {{ formatMoney(totalSpent) }} · 预算 {{ formatMoney(totalBudget.amount) }}
        </div>
      </div>

      <!-- 预算列表 -->
      <el-table :data="budgetList" stripe style="width: 100%">
        <el-table-column label="预算类型" min-width="140">
          <template #default="{ row }">
            <el-tag v-if="row.categoryId === 'all'" type="primary">总预算</el-tag>
            <span
              v-else
              class="cat-tag"
              :style="{ borderColor: getCategoryColorById(state.categories, row.categoryId) }"
            >
              {{ getCategoryNameById(state.categories, row.categoryId) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="预算金额" width="140">
          <template #default="{ row }">
            <strong>{{ formatMoney(row.amount) }}</strong>
          </template>
        </el-table-column>
        <el-table-column label="已支出" width="140">
          <template #default="{ row }">
            <span class="money-expense">{{ formatMoney(row.spent) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="使用进度" min-width="220">
          <template #default="{ row }">
            <div class="progress-cell">
              <el-progress
                :percentage="Math.min(row.percent, 100)"
                :color="row.percent >= 100 ? '#f56c6c' : row.percent >= 80 ? '#e6a23c' : '#409eff'"
                :stroke-width="8"
              />
              <span class="percent-text" :style="{ color: row.percent >= 100 ? '#f56c6c' : '' }">
                {{ row.percent }}%
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.percent >= 100" type="danger" size="small">已超支</el-tag>
            <el-tag v-else-if="row.percent >= 80" type="warning" size="small">接近上限</el-tag>
            <el-tag v-else type="success" size="small">正常</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" align="center">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="removeBudget(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-if="!budgetList.length" description="暂无预算，点击右上方按钮设置" :image-size="100" />
    </div>

    <!-- 弹窗 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑预算' : '设置预算'" width="440px" destroy-on-close>
      <el-form :model="form" label-width="90px" ref="formRef" :rules="rules">
        <el-form-item label="预算月份">
          <el-date-picker
            v-model="form.month"
            type="month"
            placeholder="选择月份"
            value-format="YYYY-MM"
            style="width: 100%"
            :disabled="isEdit"
          />
        </el-form-item>
        <el-form-item label="预算类型" prop="categoryId">
          <el-select v-model="form.categoryId" placeholder="选择类型" style="width: 100%" :disabled="isEdit">
            <el-option label="总预算（全部支出）" value="all" />
            <el-option
              v-for="cat in state.categories.filter(c => c.type === 'expense')"
              :key="cat.id"
              :label="cat.name"
              :value="cat.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="预算金额" prop="amount">
          <el-input-number v-model="form.amount" :min="1" :precision="2" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { reactive, ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import state, { setBudget, deleteBudget } from '@/data/store'
import { formatMoney, getCurrentMonth } from '@/utils/format'
import { getCategoryColorById, getCategoryNameById } from '@/utils/category'

const selectedMonth = ref(getCurrentMonth())
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref(null)

const form = reactive({ id: '', month: getCurrentMonth(), categoryId: 'all', amount: 1000 })
const rules = {
  categoryId: [{ required: true, message: '请选择预算类型', trigger: 'change' }],
  amount: [{ required: true, message: '请输入预算金额', trigger: 'blur' }]
}

const monthOptions = computed(() => {
  // 兼容缺少 date 字段的异常导入数据，用可选链兜底
  const months = new Set(state.records.map((r) => r.date?.slice(0, 7)).filter(Boolean))
  months.add(getCurrentMonth())
  state.budgets.forEach((b) => months.add(b.month))
  return Array.from(months).sort().reverse()
})

const monthBudgets = computed(() => state.budgets.filter((b) => b.month === selectedMonth.value))

const budgetList = computed(() =>
  monthBudgets.value
    .map((b) => {
      const spent = getSpent(b.categoryId)
      return {
        ...b,
        spent: Math.round(spent * 100) / 100,
        percent: b.amount > 0 ? Math.round((spent / b.amount) * 100) : 0
      }
    })
    .sort((a, b) => b.percent - a.percent)
)

const totalBudget = computed(() => monthBudgets.value.find((b) => b.categoryId === 'all'))
const totalSpent = computed(() => getSpent('all'))
const totalRemaining = computed(() =>
  totalBudget.value ? Math.round((totalBudget.value.amount - totalSpent.value) * 100) / 100 : 0
)
const totalPercent = computed(() =>
  totalBudget.value && totalBudget.value.amount > 0
    ? Math.round((totalSpent.value / totalBudget.value.amount) * 100)
    : 0
)

/**
 * 统计指定月份、指定分类（或全部）的支出金额
 * @param {string} categoryId 分类 ID，'all' 表示全部支出
 * @returns {number} 该范围内的支出总额
 */
function getSpent(categoryId) {
  return state.records
    .filter(
      (r) =>
        r.type === 'expense' &&
        r.date?.startsWith(selectedMonth.value) &&
        (categoryId === 'all' || r.categoryId === categoryId)
    )
    .reduce((s, r) => s + r.amount, 0)
}

/** 打开新增预算弹窗 */
function openAdd() {
  isEdit.value = false
  Object.assign(form, { id: '', month: selectedMonth.value, categoryId: 'all', amount: 1000 })
  dialogVisible.value = true
}

/**
 * 打开编辑预算弹窗
 * @param {object} row 待编辑的预算
 */
function openEdit(row) {
  isEdit.value = true
  Object.assign(form, {
    id: row.id,
    month: row.month,
    categoryId: row.categoryId,
    amount: row.amount
  })
  dialogVisible.value = true
}

/** 保存预算（新增或编辑），新增时校验同月份同类型是否重复 */
async function save() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  // 检查重复（仅新增时）
  if (!isEdit.value) {
    const exists = monthBudgets.value.find((b) => b.categoryId === form.categoryId)
    if (exists) {
      ElMessage.warning('该类型的预算已存在，请直接编辑')
      return
    }
  }

  setBudget({ id: form.id, month: form.month, categoryId: form.categoryId, amount: form.amount })
  ElMessage.success(isEdit.value ? '修改成功' : '设置成功')
  dialogVisible.value = false
  selectedMonth.value = form.month
}

/**
 * 删除预算，删除前二次确认
 * @param {object} row 待删除的预算
 */
async function removeBudget(row) {
  try {
    await ElMessageBox.confirm('确定删除这条预算吗？', '提示', { type: 'warning' })
    deleteBudget(row.id)
    ElMessage.success('删除成功')
  } catch {
    // 用户取消删除
  }
}
</script>

<style scoped>
.total-budget-card {
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
  border: 1px solid #bae6fd;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
}

.tb-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 16px;
}

.tb-label {
  font-size: 13px;
  color: #606266;
  margin-bottom: 6px;
}

.tb-amount {
  font-size: 28px;
  font-weight: 700;
  color: #303133;
}

.tb-right {
  text-align: right;
}

.tb-remaining {
  font-size: 28px;
  font-weight: 700;
}

.tb-footer {
  font-size: 12px;
  margin-top: 10px;
}

.progress-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.progress-cell .el-progress {
  flex: 1;
}

.percent-text {
  font-size: 12px;
  width: 40px;
  text-align: right;
}

.cat-tag {
  display: inline-block;
  padding: 2px 8px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 12px;
}
</style>
