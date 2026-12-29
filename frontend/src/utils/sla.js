export const SLA_HOURS = {
  critical: 4,
  high: 24,
  medium: 48,
  low: 168, // 7 days
};

export const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
];

export function getSlaInfo(complaint) {
  const limitHours = SLA_HOURS[complaint?.priority] || SLA_HOURS.medium;
  const createdMs = complaint?.createdAt ? new Date(complaint.createdAt).getTime() : NaN;

  if (Number.isNaN(createdMs)) {
    return { limitHours, isResolved: false, isOverdue: false, hoursLeft: null, label: `SLA ${limitHours}h` };
  }

  const deadlineMs = createdMs + limitHours * 3600 * 1000;

  if (complaint.status === 'resolved') {
    const resolvedMs = complaint.resolutionDetails?.resolvedAt
      ? new Date(complaint.resolutionDetails.resolvedAt).getTime()
      : Date.now();
    const metSla = resolvedMs <= deadlineMs;
    return {
      limitHours,
      isResolved: true,
      isOverdue: !metSla,
      hoursLeft: 0,
      label: metSla ? 'SLA Met' : 'Resolved Late',
    };
  }

  const diffHours = (deadlineMs - Date.now()) / (3600 * 1000);
  if (diffHours <= 0) {
    const over = Math.abs(diffHours);
    const label = over >= 24 ? `Overdue ${Math.floor(over / 24)}d` : `Overdue ${Math.max(1, Math.round(over))}h`;
    return { limitHours, isResolved: false, isOverdue: true, hoursLeft: diffHours, label };
  }

  const label = diffHours >= 24 ? `${Math.ceil(diffHours / 24)}d left` : `${Math.max(1, Math.ceil(diffHours))}h left`;
  return { limitHours, isResolved: false, isOverdue: false, hoursLeft: diffHours, label };
}
