<template>
  <div class="page-container transactions">
    <div class="card">
      <div class="card-title">
        <span>收支明细</span>
        <el-button type="primary" @click="$router.push('/bookkeeping')">
          <el-icon><Plus /></el-icon>&nbsp;新增记录
        </el-button>
      </div>

      <!-- 筛选栏 -->
      <div class="filter-bar">
        <el-select v-model="filters.type" placeholder="全部类型" clearable style="width: 120px">
          <el-option label="支出" value="expense" />
          <el-option label="收入" value="income" />
        </el-select>
        <el-select v-model="filters.categoryId" placeholder="全部分类" clearable style="width: 140px">
          <el-option
            v-for="cat in state.categories"
            :key="cat.id"
            :label="cat.name"
            :value="cat.id"
          />
        </el-select>
        <el-date-picker
          v-model="filters.dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="YYYY-MM-DD"
          style="width: 260px"
        />
        <el-input
          v-model="filters.keyword"
          placeholder="搜索备注"
          clearable
          style="width: 180px"
          :prefix-icon="Search"
        />
        <el-button @click="resetFilters">重置</el-button>
      </div>

      <!-- 统计摘要 -->
      <div class="summary-bar">
        <span>共 <strong>{{ filteredRecords.length }}</strong> 条记录</span>
        <span>收入合计：<strong class="money-income">{{ formatMoney(filteredIncome) }}</strong></span>
        <span>支出合计：<strong class="money-expense">{{ formatMoney(filteredExpense) }}</strong></span>
      </div>

      <!-- 表格 -->
      <el-table :data="pagedRecords" stripe style="width: 100%" size="default">
        <el-table-column prop="date" label="日期" width="120" sortable />
        <el-table-column label="类型" width="90">
          <template #default="{ row }">
            <el-tag :type="row.type === 'income' ? 'danger' : 'success'" size="small" effect="light">
              {{ row.type === 'income' ? '收入' : '支出' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="分类" width="120">
          <template #default="{ row }">
            <span class="cat-tag" :style="{ borderColor: getCategoryColorById(state.categories, row.categoryId) }">
              {{ row.categoryName }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="note" label="备注" min-width="150" show-overflow-tooltip />
        <el-table-column label="金额" width="130" align="right" sortable prop="amount">
          <template #default="{ row }">
            <span :class="row.type === 'income' ? 'money-income' : 'money-expense'" class="amount">
              {{ row.type === 'income' ? '+' : '-' }}{{ formatMoney(row.amount) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" align="center">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="editRecord(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="removeRecord(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="filteredRecords.length"
          layout="total, sizes, prev, pager, next, jumper"
          background
        />
      </div>
    </div>

    <!-- 编辑弹窗 -->
    <el-dialog v-model="editDialog" title="编辑记录" width="480px" destroy-on-close>
      <el-form :model="editForm" label-width="80px" ref="editFormRef" :rules="rules">
        <el-form-item label="类型">
          <el-radio-group v-model="editForm.type">
            <el-radio value="expense">支出</el-radio>
            <el-radio value="income">收入</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="金额" prop="amount">
          <el-input-number v-model="editForm.amount" :min="0" :precision="2" style="width: 100%" />
        </el-form-item>
        <el-form-item label="分类" prop="categoryId">
          <el-select v-model="editForm.categoryId" placeholder="选择分类" style="width: 100%">
            <el-option
              v-for="cat in state.categories.filter(c => c.type === editForm.type)"
              :key="cat.id"
              :label="cat.name"
              :value="cat.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="日期" prop="date">
          <el-date-picker v-model="editForm.date" type="date" value-format="YYYY-MM-DD" style="width: 100%" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="editForm.note" maxlength="50" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDialog = false">取消</el-button>
        <el-button type="primary" @click="saveEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { reactive, ref, computed, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import state, { updateRecord, deleteRecord } from '@/data/store'
import { formatMoney } from '@/utils/format'
import { getCategoryColorById } from '@/utils/category'

const filters = reactive({
  type: '',
  categoryId: '',
  dateRange: [],
  keyword: ''
})

const pagination = reactive({ page: 1, pageSize: 10 })
const editDialog = ref(false)
const editFormRef = ref(null)
const editForm = reactive({
  id: '',
  type: 'expense',
  amount: 0,
  categoryId: '',
  date: '',
  note: ''
})

/**
 * 编辑弹窗中切换收支类型时，清空已选分类
 * 否则会保留旧类型的分类 ID，导致「类型与分类错配」
 */
watch(
  () => editForm.type,
  () => {
    editForm.categoryId = ''
  }
)

const rules = {
  amount: [{ required: true, message: '请输入金额', trigger: 'blur' }],
  categoryId: [{ required: true, message: '请选择分类', trigger: 'change' }],
  date: [{ required: true, message: '请选择日期', trigger: 'change' }]
}

const filteredRecords = computed(() => {
  let list = [...state.records]
  if (filters.type) list = list.filter((r) => r.type === filters.type)
  if (filters.categoryId) list = list.filter((r) => r.categoryId === filters.categoryId)
  if (filters.dateRange && filters.dateRange.length === 2) {
    list = list.filter((r) => r.date >= filters.dateRange[0] && r.date <= filters.dateRange[1])
  }
  if (filters.keyword) {
    const kw = filters.keyword.toLowerCase()
    list = list.filter((r) => (r.note || '').toLowerCase().includes(kw))
  }
  // 导入的数据可能缺少 createTime，用 ?? 0 兜底避免 NaN 比较器
  return list.sort((a, b) =>
    a.date === b.date
      ? (b.createTime ?? 0) - (a.createTime ?? 0)
      : b.date.localeCompare(a.date)
  )
})

const filteredIncome = computed(() =>
  filteredRecords.value.filter((r) => r.type === 'income').reduce((s, r) => s + r.amount, 0)
)
const filteredExpense = computed(() =>
  filteredRecords.value.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
)

const pagedRecords = computed(() => {
  const start = (pagination.page - 1) * pagination.pageSize
  return filteredRecords.value.slice(start, start + pagination.pageSize)
})

/** 重置全部筛选条件并回到第一页 */
function resetFilters() {
  filters.type = ''
  filters.categoryId = ''
  filters.dateRange = []
  filters.keyword = ''
  pagination.page = 1
}

/**
 * 打开编辑记录弹窗，将行数据回填到表单
 * @param {object} row 待编辑的记录
 */
function editRecord(row) {
  Object.assign(editForm, {
    id: row.id,
    type: row.type,
    amount: row.amount,
    categoryId: row.categoryId,
    date: row.date,
    note: row.note || ''
  })
  editDialog.value = true
}

/** 保存编辑后的记录，同步更新分类名称 */
async function saveEdit() {
  const valid = await editFormRef.value.validate().catch(() => false)
  if (!valid) return
  const cat = state.categories.find((c) => c.id === editForm.categoryId)
  updateRecord(editForm.id, {
    type: editForm.type,
    amount: editForm.amount,
    categoryId: editForm.categoryId,
    categoryName: cat?.name || '',
    date: editForm.date,
    note: editForm.note
  })
  editDialog.value = false
  ElMessage.success('修改成功')
}

/**
 * 删除记录，删除前二次确认
 * @param {object} row 待删除的记录
 */
async function removeRecord(row) {
  try {
    await ElMessageBox.confirm(
      `确定删除「${row.note || row.categoryName}」这条记录吗？`,
      '提示',
      { type: 'warning' }
    )
    deleteRecord(row.id)
    ElMessage.success('删除成功')
  } catch {
    // 用户取消删除
  }
}
</script>

<style scoped>
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}

.summary-bar {
  display: flex;
  gap: 24px;
  padding: 12px 16px;
  background: #f5f7fa;
  border-radius: 6px;
  margin-bottom: 16px;
  font-size: 14px;
  color: #606266;
}

.amount {
  font-size: 15px;
}

.cat-tag {
  display: inline-block;
  padding: 2px 8px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 12px;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
