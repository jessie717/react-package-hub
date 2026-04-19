// npm 相关数据

// 搜索包
// GET https://registry.npmjs.org/-/v1/search?text=keywords:react&popularity=1.0&size=250
// 周下载量
// GET https://api.npmjs.org/downloads/point/last-week/{package-name}
// 月下载量
// GET https://api.npmjs.org/downloads/point/last-month/{package-name}
// 指定日期范围
// GET https://api.npmjs.org/downloads/point/2024-01-01:2024-12-31/{package-name}
// 最近一个月下载趋势
// GET https://api.npmjs.org/downloads/range/last-month/{package-name}

// 批量下载量
// POST https://api.npmjs.org/downloads/point/last-week
// Content-Type: application/json
// ["react", "vue", "zustand", "jotai"]

