import type { CommunityRole } from '../types/community'

const ROLE_RANK: Record<CommunityRole, number> = {
  member: 1,
  moderator: 2,
  admin: 3,
  owner: 4,
}

const KICK_ROLES: CommunityRole[] = ['owner', 'admin', 'moderator']
const BAN_ROLES: CommunityRole[] = ['owner', 'admin']
const REQUEST_ROLES: CommunityRole[] = ['owner', 'admin']

function outranks(actor: CommunityRole, target: CommunityRole) {
  return ROLE_RANK[actor] > ROLE_RANK[target]
}

export function canKick(actor: CommunityRole, target: CommunityRole) {
  return KICK_ROLES.includes(actor) && outranks(actor, target)
}

export function canBan(actor: CommunityRole, target: CommunityRole) {
  return BAN_ROLES.includes(actor) && outranks(actor, target)
}

export function canViewBans(role: CommunityRole) {
  return BAN_ROLES.includes(role)
}

export function canManageRequests(role: CommunityRole) {
  return REQUEST_ROLES.includes(role)
}

export function canEditCommunity(role: CommunityRole) {
  return role === 'owner' || role === 'admin'
}