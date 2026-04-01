// 预约状态徽章组件

const statusConfig: Record<string, { label: string; className: string }> = {
  PENDING: {
    label: '待审批',
    className: 'bg-yellow-100 text-yellow-700 border border-yellow-200',
  },
  APPROVED: {
    label: '已通过',
    className: 'bg-green-100 text-green-700 border border-green-200',
  },
  REJECTED: {
    label: '已驳回',
    className: 'bg-red-100 text-red-700 border border-red-200',
  },
  CANCELLED: {
    label: '已取消',
    className: 'bg-gray-100 text-gray-600 border border-gray-200',
  },
  CHECKED_IN: {
    label: '已签到',
    className: 'bg-blue-100 text-blue-700 border border-blue-200',
  },
  NO_SHOW: {
    label: '爽约',
    className: 'bg-red-100 text-red-800 border border-red-300',
  },
}

interface Props {
  status: string
  size?: 'sm' | 'md'
}

export default function BookingStatusBadge({ status, size = 'md' }: Props) {
  const config = statusConfig[status] || {
    label: status,
    className: 'bg-gray-100 text-gray-600 border border-gray-200',
  }

  const sizeClass = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-2.5 py-1'

  return (
    <span className={`inline-flex items-center rounded-full font-medium ${sizeClass} ${config.className}`}>
      {config.label}
    </span>
  )
}
