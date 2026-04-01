/**
 * 工作日计算工具函数
 * 注意：此处简化处理，不考虑法定节假日，仅排除周六周日
 */

/**
 * 判断某天是否为工作日（非周末）
 */
export function isWorkingDay(date: Date): boolean {
  const day = date.getDay()
  return day !== 0 && day !== 6 // 0=周日, 6=周六
}

/**
 * 在指定日期基础上增加N个工作日
 */
export function addWorkingDays(date: Date, days: number): Date {
  const result = new Date(date)
  let added = 0

  while (added < days) {
    result.setDate(result.getDate() + 1)
    if (isWorkingDay(result)) {
      added++
    }
  }

  return result
}

/**
 * 获取最早可预约日期（今天 + 7个工作日）
 */
export function getEarliestBookableDate(): Date {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return addWorkingDays(today, 7)
}

/**
 * 获取最晚可预约日期（今天 + 30自然日）
 */
export function getLatestBookableDate(): Date {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const latest = new Date(today)
  latest.setDate(latest.getDate() + 30)
  return latest
}

/**
 * 格式化日期为 YYYY-MM-DD
 */
export function formatDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * 格式化日期时间为可读格式
 */
export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}
