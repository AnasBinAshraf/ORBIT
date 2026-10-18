const PERMISSIONS = {
  'channel:manage': ['owner', 'admin'],
  'invite:view': ['owner', 'admin'],
  'message:delete-any': ['owner', 'admin'],
  'message:delete-member': ['owner', 'admin', 'moderator'],
};

export function hasPermission(role, permission) {
  return PERMISSIONS[permission]?.includes(role) ?? false;
}