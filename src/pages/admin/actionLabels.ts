// Audit log `action` values are internal identifiers (e.g. "user.role_changed")
// — fine in a raw log, not fine surfaced directly in charts/badges. Shared
// between AdminOverviewTab's activity chart and AdminAuditLogTab's table so
// the same action always reads the same way everywhere.
const ACTION_LABELS: Record<string, string> = {
  "user.role_changed": "Role changed",
  "user.deactivated": "User deactivated",
  "user.reactivated": "User reactivated",
  "user.sessions_revoked": "Sessions revoked",
  "setting.updated": "Setting updated",
};

// Falls back to a generic humanization for any action not yet in the map
// above, so a newly added audit action never shows up as a raw
// dotted/underscored identifier before someone remembers to add a label.
export const humanizeAction = (action: string): string => {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  return action.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
};
