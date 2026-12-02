<template>
  <div class="page-container bookkeeping">
    <el-row :gutter="20">
      <!-- 记账表单 -->
      <el-col :xs="24" :md="14">
        <div class="card">
          <div class="card-title">
            <el-icon><EditPen /></el-icon>&nbsp;记一笔
          </div>

          <!-- 类型切换 -->
          <div class="type-switch">
            <el-button
              :type="form.type === 'expense' ? 'primary' : 'default'"
              @click="form.type = 'expense'"
              size="large"
              class="switch-btn"
            >
              <el-icon><Bottom /></el-icon>&nbsp;支出
            </el-button>
            <el-button
              :type="form.type === 'income' ? 'danger' : 'default'"
              @click="form.type = 'income'"
              size="large"
              class="switch-btn"
            >
              <el-icon><Top /></el-icon>&nbsp;收入
            </el-button>
          </div>

          <!-- 金额输入 -->
          <div class="amount-input">
            <span class="currency">¥</span>
            <input
              v-model="form.amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              @input="onAmountInput"
            />
          </div>

          <el-form :model="form" :rules="rules" ref="formRef" label-width="80px" class="form">
            <el-form-item label="分类" prop="categoryId">
              <div class="category-grid">
                <div
                  v-for="cat in filteredCategories"
                  :key="cat.id"
                  class="category-item"
                  :class="{ active: form.categoryId === cat.id }"
                  @click="form.categoryId = cat.id"
                >
                  <div class="cat-icon" :style="{ backgroundColor: cat.color }">
                    <el-icon :size="20"><component :is="cat.icon || 'More'" /></el-icon>
                  </div>
                  <span>{{ cat.name }}</span>
                </div>
              </div>
            </el-form-item>

            <el-form-item label="日期" prop="date">
              <el-date-picker
                v-model="form.date"
                type="date"
                placeholder="选择日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>

            <el-form-item label="备注">
              <el-input
                v-model="form.note"
                placeholder="写点什么备注吧（可选）"
                maxlength="50"
                show-word-limit
              />
            </el-form-item>

            <el-form-item>
              <el-button type="primary" size="large" @click="submit" class="submit-btn">
                <el-icon><Check /></el-icon>&nbsp;保存记录
              </el-button>
              <el-button size="large" @click="resetForm">重置</el-button>
            </el-form-item>
          </el-form>
        </div>
      </el-col>

      <!-- 快速统计 -->
      <el-col :xs="24" :md="10">
        <div class="card quick-stats">
          <div class="card-title">今日概览</div>
          <div class="quick-stat-item">
            <span>今日支出</span>
            <strong class="money-expense">{{ formatMoney(todayExpense) }}</strong>
          </div>
          <div class="quick-stat-item">
            <span>今日收入</span>
            <strong class="money-income">{{ formatMoney(todayIncome) }}</strong>
          </div>
          <div class="quick-stat-item">
            <span>今日笔数</span>
            <strong>{{ todayRecords.length }} 笔</strong>
          </div>
        </div>

        <div class="card tips-card">
          <div class="card-title">💡 记账小贴士</div>
          <ul>
            <li>坚持每天记账，月底不再困惑"钱花哪了"</li>
            <li>设置预算提醒，合理控制消费</li>
            <li>定期查看统计分析，了解消费结构</li>
            <li>数据保存在本地浏览器，注意定期备份</li>
          </ul>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { reactive, ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import state, { addRecord } from '@/data/store'
import { formatMoney, getToday } from '@/utils/format'

const formRef = ref(null)

const form = reactive({
  type: 'expense',
  amount: '',
  categoryId: '',
  date: getToday(),
  note: ''
})

const rules = {
  categoryId: [{ required: true, message: '请选择分类', trigger: 'change' }],
  date: [{ required: true, message: '请选择日期', trigger: 'change' }]
}

const filteredCategories = computed(() =>
  state.categories.filter((c) => c.type === form.type)
)

// 切换类型时重置分类
watch(
  () => form.type,
  () => {
    form.categoryId = ''
  }
)

const todayRecords = computed(() => state.records.filter((r) => r.date === getToday()))
const todayExpense = computed(() =>
  todayRecords.value.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
)
const todayIncome = computed(() =>
  todayRecords.value.filter((r) => r.type === 'income').reduce((s, r) => s + r.amount, 0)
)

/**
 * 限制金额输入最多保留两位小数
 */
function onAmountInput() {
  const val = String(form.amount)
  if (val.includes('.') && val.split('.')[1].length > 2) {
    form.amount = val.slice(0, val.indexOf('.') + 3)
  }
}

/**
 * 提交记账：校验表单后写入本地存储
 * 成功后保留收支类型与日期，清空金额和备注，方便连续记账
 */
async function submit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  const amount = parseFloat(form.amount)
  if (!amount || amount <= 0) {
    ElMessage.warning('请输入有效金额')
    return
  }

  const cat = state.categories.find((c) => c.id === form.categoryId)

  addRecord({
    type: form.type,
    amount: Math.round(amount * 100) / 100,
    categoryId: form.categoryId,
    categoryName: cat?.name || '',
    note: form.note.trim(),
    date: form.date
  })

  ElMessage.success('记账成功！')

  // 保留类型和日期，清空金额和备注，方便连续记账
  form.amount = ''
  form.note = ''
}

/** 重置记账表单到初始状态 */
function resetForm() {
  form.amount = ''
  form.categoryId = ''
  form.note = ''
  form.date = getToday()
  formRef.value?.resetFields()
}
</script>

<style scoped>
.type-switch {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.switch-btn {
  flex: 1;
  height: 44px;
  font-size: 15px;
}

.amount-input {
  display: flex;
  align-items: center;
  border-bottom: 2px solid #e4e7ed;
  padding: 10px 0;
  margin-bottom: 20px;
}

.amount-input .currency {
  font-size: 28px;
  font-weight: 300;
  color: #606266;
  margin-right: 8px;
}

.amount-input input {
  flex: 1;
  border: none;
  outline: none;
  font-size: 36px;
  font-weight: 600;
  color: #303133;
  background: transparent;
  width: 100%;
}

.amount-input input::placeholder {
  color: #c0c4cc;
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: 10px;
  width: 100%;
}

.category-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 4px;
  border: 2px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 12px;
}

.category-item:hover {
  background-color: #f5f7fa;
}

.category-item.active {
  border-color: #409eff;
  background-color: #ecf5ff;
}

.cat-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}

.submit-btn {
  width: 200px;
}

.quick-stats .quick-stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #ebeef5;
  font-size: 14px;
}

.quick-stats .quick-stat-item:last-child {
  border-bottom: none;
}

.quick-stats .quick-stat-item strong {
  font-size: 16px;
}

.tips-card {
  margin-top: 16px;
}

.tips-card ul {
  padding-left: 20px;
  color: #606266;
  font-size: 13px;
  line-height: 2;
}
</style>
