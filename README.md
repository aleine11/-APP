# 黑马记账 APP

> 个人桌面记账应用，支持 PWA 和 Electron 双版本

---

## 📌 项目概述

| 项目 | 说明 |
|------|------|
| **APP 名称** | 黑马记账 |
| **定位** | 个人记账应用，支持 PWA（浏览器）和 Electron（桌面）双版本 |
| **核心功能** | 记录每一笔收支、二级分类管理、月度统计、数据导出 |
| **版本** | V1.0 |
| **创建日期** | 2026-07-07 |

---

## 🛠️ 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| **应用类型** | PWA + Electron | 浏览器运行 / 桌面原生应用 |
| **前端框架** | Vue 3 (Composition API) | 界面构建 |
| **编程语言** | TypeScript | 类型安全 |
| **构建工具** | Vite | 极速开发服务器 & 打包 |
| **UI 组件库** | Element Plus | 按钮、表单、表格、弹窗等 |
| **数据库** | IndexedDB（Dexie.js） | 本地数据存储 |
| **图表库** | ECharts | 饼图、柱状图 |
| **日期处理** | dayjs | 轻量日期库 |
| **PWA 支持** | vite-plugin-pwa | Service Worker 和安装清单 |

---

## 📁 项目结构

```
黑马记账APP/
├── index.html                    # HTML 入口
├── vite.config.ts                # Vite 构建配置
├── tsconfig.json                 # TypeScript 配置
├── package.json                  # 项目依赖和脚本
├── README.md                     # 本文档
├── CLAUDE.md                     # 项目详细文档
├── src/                          # 共享源码
│   ├── main.ts                   # Vue 应用入口
│   ├── App.vue                   # 根组件（侧边导航 + 路由视图）
│   ├── database/
│   │   └── db.ts                 # Dexie.js 数据库
│   ├── router/
│   │   └── index.ts              # 前端路由配置
│   ├── views/
│   │   ├── AddRecord.vue         # 记一笔（支出/收入）
│   │   ├── BillList.vue          # 账单列表
│   │   ├── CategoryManage.vue    # 分类管理
│   │   └── MonthlyStats.vue      # 月度统计
│   └── assets/
│       └── styles/
│           └── global.scss       # 全局样式
├── dist/                         # PWA 构建产物
├── electron-app/                 # 旧版 Electron 配置
└── electron-version/             # Electron 桌面版（新版）
    ├── electron.exe              # Electron 运行程序
    ├── resources/
    │   └── app/
    │       ├── main.cjs          # Electron 主进程
    │       ├── package.json      # 应用配置
    │       └── dist/             # Electron 构建产物
    └── ...（其他 Electron 文件）
```

---

## 🎨 预设分类

### 支出分类
| 一级分类 | 二级分类 |
|----------|----------|
| 🍽️ 餐饮饮食 | 早餐、午餐、晚餐、零食饮料、外卖、外出聚餐 |
| 🚗 交通出行 | 公交地铁、出租车/网约车、加油充电、停车费、火车/飞机 |
| 🛒 购物消费 | 服装鞋帽、日用百货、数码电子、家居家具、个护美妆 |
| 🏠 住房居家 | 房租/房贷、水电气费、物业费、维修维护、家居用品 |
| 💊 医疗健康 | 看病买药、体检保健、运动健身、保健品 |
| 📚 教育学习 | 课程培训、书籍资料、文具用品、考试报名 |
| 🎮 休闲娱乐 | 电影演出、游戏充值、旅游度假、宠物花费、订阅会员 |
| 🎁 人情往来 | 礼金红包、孝敬长辈、请客招待、份子钱 |
| 💰 金融保险 | 保险费、贷款还款、利息支出、手续费 |
| 📦 其他杂项 | 快递物流、维修服务、捐赠、其他 |

### 收入分类
| 一级分类 | 二级分类 |
|----------|----------|
| 💼 工资收入 | 基本工资、奖金、绩效工资、加班费、补贴 |
| 💰 理财收益 | 利息收入、股票收益、基金收益、理财利息、投资分红 |
| 🎁 礼金收入 | 红包收入、礼金、礼物折现 |
| 👔 兼职收入 | 兼职工作、自由职业、项目收入、咨询服务 |
| 📦 其他收入 | 退款、奖金、报销、其他 |

---

## 🗺️ 功能清单

| 序号 | 功能 | 状态 | 说明 |
|------|------|------|------|
| 1 | 记一笔（支出/收入） | ✅ 已实现 | 金额 + 二级分类 + 备注 + 日期 |
| 2 | 账单列表 | ✅ 已实现 | 时间倒序，按月份/类型筛选，支持删除 |
| 3 | 分类管理 | ✅ 已实现 | 增删改二级分类，预设分类不可删除 |
| 4 | 月度统计 | ✅ 已实现 | 饼图（分类占比）+ 柱状图（每日对比）+ 排行 |
| 5 | 数据导出 CSV | ✅ 已实现 | 浏览器直接下载 CSV 文件 |

---

## 🚀 开发命令

### 通用命令
| 命令 | 说明 |
|------|------|
| `npm install` | 安装依赖 |

### PWA 版本
| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发模式（浏览器自动打开，热更新） |
| `npm run build` | 打包为静态网站（输出到 dist/） |
| `npm run preview` | 预览打包后的网站 |

### Electron 版本
| 命令 | 说明 |
|------|------|
| `$env:ELEC='1'; npx vue-tsc; npx vite build` | 构建 Electron 版本（PowerShell） |
| 双击 `electron-version/electron.exe` | 启动 Electron 桌面应用 |

---

## 🏠 使用方式

### PWA 版本（浏览器）
1. 启动开发模式：`npm run dev`
2. 用 Chrome 或 Edge 浏览器打开 `http://localhost:5173`
3. 浏览器地址栏右侧会出现「安装」图标 📥
4. 点击安装 → APP 会以独立窗口出现在桌面上
5. 即使断网也能正常使用（PWA 离线功能）

### Electron 版本（桌面）
1. 构建 Electron 版本：`$env:ELEC='1'; npx vue-tsc; npx vite build`
2. 双击 `electron-version/electron.exe` 启动应用
3. 数据存储在 `%APPDATA%\hei-ma-accounting-electron` 目录

---

## 📊 数据库设计

### records（收支记录表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | number (自增) | 主键 |
| type | 'expense' / 'income' | 支出或收入 |
| amount | number | 金额，单位：分 |
| category_l1 | string | 一级分类名称 |
| category_l2 | string | 二级分类名称 |
| note | string | 备注 |
| date | string | 日期 YYYY-MM-DD |
| created_at | string | 创建时间 ISO 8601 |

### categories（分类表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | number (自增) | 主键 |
| type | 'expense' / 'income' | 分类所属类型 |
| level1 | string | 一级分类名称 |
| level2 | string | 二级分类名称 |
| is_preset | number (0/1) | 预设=1 不可删除 |
| sort_order | number | 排序序号 |

---

## 📝 注意事项

1. **数据存储**：PWA 版本数据存储在浏览器 IndexedDB 中，Electron 版本数据存储在用户本地应用数据目录
2. **构建差异**：Electron 版本构建时会禁用 PWA 插件，避免 Service Worker 干扰
3. **路径配置**：Electron 版本使用相对路径 `./` 构建，确保本地文件能正确加载
4. **路由模式**：使用 Hash 模式（`createWebHashHistory`），兼容 file:// 协议

---

## 📄 许可证

MIT License
