const PERMISSIONS = {
  'channel:manage': ['owner', 'admin'],
  'invite:view': ['owner', 'admin'],
  'message:delete-any': ['owner', 'admin'],
  'message:delete-member': ['owner', 'admin', 'moderator'],
  'message:post-announcement': ['owner', 'admin'],
  'member:kick': ['owner', 'admin', 'moderator'],
  'member:ban': ['owner', 'admin'],
  'request:manage': ['owner', 'admin'],
  'community:edit': ['owner', 'admin'],
  'project:manage': ['owner', 'admin'],
  'task:manage': ['owner', 'admin', 'moderator'],
  'team:manage': ['owner', 'admin'],
  'poll:manage': ['owner', 'admin', 'moderator'],
};

const ROLE_RANK = { member: 1, moderator: 2, admin: 3, owner: 4 };

export function hasPermission(role, permission) {
  return PERMISSIONS[permission]?.includes(role) ?? false;
}

export function outranks(actorRole, targetRole) {
  return (ROLE_RANK[actorRole] ?? 0) > (ROLE_RANK[targetRole] ?? 0);
}