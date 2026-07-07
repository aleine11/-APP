import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      redirect: '/add'
    },
    {
      path: '/add',
      name: 'add-record',
      component: () => import('../views/AddRecord.vue'),
      meta: { title: '记一笔' }
    },
    {
      path: '/bills',
      name: 'bill-list',
      component: () => import('../views/BillList.vue'),
      meta: { title: '账单列表' }
    },
    {
      path: '/categories',
      name: 'category-manage',
      component: () => import('../views/CategoryManage.vue'),
      meta: { title: '分类管理' }
    },
    {
      path: '/stats',
      name: 'monthly-stats',
      component: () => import('../views/MonthlyStats.vue'),
      meta: { title: '月度统计' }
    }
  ]
})

export default router
