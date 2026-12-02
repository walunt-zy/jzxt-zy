<template>
  <div class="page-container categories">
    <el-row :gutter="20">
      <!-- 支出分类 -->
      <el-col :xs="24" :md="12">
        <div class="card">
          <div class="card-title">
            <span>支出分类 ({{ expenseCategories.length }})</span>
            <el-button type="primary" size="small" @click="openAdd('expense')">
              <el-icon><Plus /></el-icon>&nbsp;新增
            </el-button>
          </div>
          <div class="category-list">
            <div v-for="cat in expenseCategories" :key="cat.id" class="category-row">
              <div class="cat-icon" :style="{ backgroundColor: cat.color }">
                <el-icon :size="18"><component :is="cat.icon || 'More'" /></el-icon>
              </div>
              <span class="cat-name">{{ cat.name }}</span>
              <span class="cat-usage text-muted">用于 {{ getUsage(cat.id) }} 笔</span>
              <el-button link type="primary" size="small" @click="openEdit(cat)">编辑</el-button>
              <el-button link type="danger" size="small" @click="removeCat(cat)">删除</el-button>
            </div>
          </div>
        </div>
      </el-col>

      <!-- 收入分类 -->
      <el-col :xs="24" :md="12">
        <div class="card">
          <div class="card-title">
            <span>收入分类 ({{ incomeCategories.length }})</span>
            <el-button type="primary" size="small" @click="openAdd('income')">
              <el-icon><Plus /></el-icon>&nbsp;新增
            </el-button>
          </div>
          <div class="category-list">
            <div v-for="cat in incomeCategories" :key="cat.id" class="category-row">
              <div class="cat-icon" :style="{ backgroundColor: cat.color }">
                <el-icon :size="18"><component :is="cat.icon || 'More'" /></el-icon>
              </div>
              <span class="cat-name">{{ cat.name }}</span>
              <span class="cat-usage text-muted">用于 {{ getUsage(cat.id) }} 笔</span>
              <el-button link type="primary" size="small" @click="openEdit(cat)">编辑</el-button>
              <el-button link type="danger" size="small" @click="removeCat(cat)">删除</el-button>
            </div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="440px" destroy-on-close>
      <el-form :model="form" label-width="70px" ref="formRef" :rules="rules">
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入分类名称" maxlength="10" />
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-radio-group v-model="form.type" :disabled="isEdit">
            <el-radio value="expense">支出</el-radio>
            <el-radio value="income">收入</el-radio>
          </el-radio-group>
          <span v-if="isEdit" class="type-tip">分类类型创建后不可修改</span>
        </el-form-item>
        <el-form-item label="图标" prop="icon">
          <el-select v-model="form.icon" placeholder="选择图标" style="width: 100%">
            <el-option v-for="icon in iconOptions" :key="icon" :label="icon" :value="icon">
              <div class="icon-option">
                <el-icon><component :is="icon" /></el-icon>&nbsp;{{ icon }}
              </div>
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="颜色" prop="color">
          <el-color-picker v-model="form.color" :predefine="predefineColors" />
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
import state, { addCategory, updateCategory, deleteCategory } from '@/data/store'

const expenseCategories = computed(() => state.categories.filter((c) => c.type === 'expense'))
const incomeCategories = computed(() => state.categories.filter((c) => c.type === 'income'))

const dialogVisible = ref(false)
const dialogTitle = ref('')
const isEdit = ref(false)
const formRef = ref(null)

const form = reactive({ id: '', name: '', type: 'expense', icon: 'More', color: '#409eff' })
const rules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }]
}

const iconOptions = [
  'House', 'ForkSpoon', 'Bus', 'ShoppingBag', 'VideoCamera', 'Plus', 'Reading',
  'Money', 'Wallet', 'Briefcase', 'TrendCharts', 'Tickets', 'Gift', 'Star',
  'Coffee', 'Apple', 'Shopping', 'Bicycle', 'Suitcase', 'More'
]

const predefineColors = [
  '#f56c6c', '#e6a23c', '#67c23a', '#409eff', '#909399', '#9b59b6',
  '#1abc9c', '#e91e63', '#00bcd4', '#8bc34a', '#ff9800', '#3f51b5'
]

/**
 * 统计某个分类被多少条记录使用
 * @param {string} id 分类 ID
 * @returns {number} 使用次数
 */
function getUsage(id) {
  return state.records.filter((r) => r.categoryId === id).length
}

/**
 * 打开发新增分类弹窗
 * @param {string} type 分类类型：expense（支出）/ income（收入）
 */
function openAdd(type) {
  isEdit.value = false
  dialogTitle.value = `新增${type === 'expense' ? '支出' : '收入'}分类`
  Object.assign(form, { id: '', name: '', type, icon: 'More', color: '#409eff' })
  dialogVisible.value = true
}

/**
 * 打开编辑分类弹窗（类型在编辑时锁定，避免已有记录的分类类型错配）
 * @param {object} cat 待编辑的分类对象
 */
function openEdit(cat) {
  isEdit.value = true
  dialogTitle.value = '编辑分类'
  Object.assign(form, cat)
  dialogVisible.value = true
}

/**
 * 保存分类（新增或编辑）
 * 编辑时一并提交 type 字段，保证数据完整
 */
async function save() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  if (isEdit.value) {
    updateCategory(form.id, {
      name: form.name,
      type: form.type,
      icon: form.icon,
      color: form.color
    })
    ElMessage.success('修改成功')
  } else {
    addCategory({ name: form.name, type: form.type, icon: form.icon, color: form.color })
    ElMessage.success('添加成功')
  }
  dialogVisible.value = false
}

/**
 * 删除分类，删除前提示该分类下的记录数量
 * @param {object} cat 待删除的分类对象
 */
async function removeCat(cat) {
  const usage = getUsage(cat.id)
  let confirmMsg = `确定删除分类「${cat.name}」吗？`
  if (usage > 0) {
    confirmMsg += `该分类下已有 ${usage} 条记录，删除后这些记录的分类将显示为空。`
  }
  try {
    await ElMessageBox.confirm(confirmMsg, '提示', { type: 'warning' })
    deleteCategory(cat.id)
    ElMessage.success('删除成功')
  } catch {
    // 用户取消删除
  }
}
</script>

<style scoped>
.category-list {
  display: flex;
  flex-direction: column;
}

.category-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 4px;
  border-bottom: 1px solid #ebeef5;
}

.category-row:last-child {
  border-bottom: none;
}

.cat-icon {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  flex-shrink: 0;
}

.cat-name {
  font-size: 14px;
  font-weight: 500;
  flex: 1;
}

.cat-usage {
  font-size: 12px;
}

.icon-option {
  display: flex;
  align-items: center;
}

.type-tip {
  font-size: 12px;
  color: #909399;
  margin-left: 12px;
}
</style>
