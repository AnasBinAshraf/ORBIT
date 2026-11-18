import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Avatar from './Avatar'
import Button from './Button'
import EditTeamForm from './EditTeamForm'
import { useCommunityMembers } from '../hooks/useCommunityMembers'
import { useTeamMembers } from '../hooks/useTeamMembers'
import {
  addTeamMember,
  changeTeamMemberRole,
  leaveTeam,
  removeTeamMember,
  setTeamLeader,
} from '../services/team.service'
import { useAuthStore } from '../store/auth.store'
import { confirmAction } from '../store/confirm.store'
import { useCommunityStore } from '../store/community.store'
import { useTeamStore } from '../store/team.store'
import { getApiError } from '../utils/getApiError'
import { canEditTeam, canManageTeamMembers, canManageTeams } from '../utils/teamPermissions'
import type { EditableTeamRole, TeamMember, TeamRole } from '../types/team'
import styles from '../styles/components/TeamView.module.css'

interface TeamViewProps {
  communityId: string
  teamId: string
}

const ROLE_LABELS: Record<TeamRole, string> = {
  leader: 'Leader',
  moderator: 'Moderator',
  member: 'Member',
}

function getName(person: { displayName: string; username: string }) {
  return person.displayName || person.username
}

export default function TeamView({ communityId, teamId }: TeamViewProps) {
  const navigate = useNavigate()
  const currentUserId = useAuthStore((s) => s.user?._id)
  const communityRole = useCommunityStore(
    (s) => s.communities.find((c) => c._id === communityId)?.role,
  )
  const team = useTeamStore((s) => s.teams.find((t) => t._id === teamId))
  const teamsCommunityId = useTeamStore((s) => s.communityId)
  const teamsLoading = useTeamStore((s) => s.isLoading)
  const teamsError = useTeamStore((s) => s.error)
  const deleteTeam = useTeamStore((s) => s.deleteTeam)
  const { members, error, reload } = useTeamMembers(communityId, teamId)
  const communityMembers = useCommunityMembers(communityId)

  const [selectedUserId, setSelectedUserId] = useState('')
  const [pendingKey, setPendingKey] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [editing, setEditing] = useState(false)

  const teamsReady = teamsCommunityId === communityId && !teamsLoading && !teamsError

  useEffect(() => {
    if (teamsReady && !team) navigate(`/communities/${communityId}`, { replace: true })
  }, [teamsReady, team, communityId, navigate])

  if (!team) return <p className={styles.status}>Loading team...</p>

  const isStaff = canManageTeams(communityRole)
  const canEdit = canEditTeam(communityRole, team.myRole)
  const canManageMembers = canManageTeamMembers(communityRole, team.myRole)
  const communityRoles = new Map(communityMembers?.map((m) => [m.userId, m.role]))
  const candidates = (communityMembers ?? []).filter(
    (person) => !members?.some((member) => member.userId === person.userId),
  )

  async function run(key: string, action: () => Promise<void>) {
    setActionError('')
    setPendingKey(key)

    try {
      await action()
      await reload()
    } catch (err) {
      setActionError(getApiError(err).message)
    } finally {
      setPendingKey(null)
    }
  }

  function handleAdd() {
    if (!selectedUserId) return

    return run('add', async () => {
      await addTeamMember(communityId, teamId, selectedUserId)
      setSelectedUserId('')
    })
  }

  function handleRole(member: TeamMember, role: EditableTeamRole) {
    return run(member.userId, async () => {
      await changeTeamMemberRole(communityId, teamId, member.userId, role)
    })
  }

  async function handleRemove(member: TeamMember) {
    const confirmed = await confirmAction({
      title: 'Remove member',
      message: `Remove ${getName(member)} from ${team?.name}?`,
      confirmLabel: 'Remove',
      tone: 'danger',
    })
    if (!confirmed) return

    return run(member.userId, () => removeTeamMember(communityId, teamId, member.userId))
  }

  async function handleLeader(member: TeamMember) {
    const confirmed = await confirmAction({
      title: 'Change team leader',
      message: `Make ${getName(member)} the leader of ${team?.name}? The current leader becomes a moderator.`,
      confirmLabel: 'Make leader',
    })
    if (!confirmed) return

    return run(member.userId, () => setTeamLeader(communityId, teamId, member.userId))
  }

  async function handleLeave() {
     const confirmed = await confirmAction({
      title: 'Leave team',
      message: `Leave ${team?.name}? A leader can add you back.`,
      confirmLabel: 'Leave',
    })
    if (!confirmed) return

    setActionError('')

    try {
      await leaveTeam(communityId, teamId)
      navigate(`/communities/${communityId}`)
    } catch (err) {
      setActionError(getApiError(err).message)
    }
  }

  async function handleDelete() {
    const confirmed = await confirmAction({
      title: 'Delete team',
      message: `Delete ${team?.name}? Its channels and all their messages will be permanently deleted.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!confirmed) return

    setActionError('')

    try {
      await deleteTeam(communityId, teamId)
      navigate(`/communities/${communityId}`, { replace: true })
    } catch (err) {
      setActionError(getApiError(err).message)
    }
  }

  return (
    <section className={styles.view}>
      <header className={styles.header}>
        {editing ? (
          <EditTeamForm team={team} onClose={() => setEditing(false)} />
        ) : (
          <>
            <h2 className={styles.title}>{team.name}</h2>
            {team.description && <p className={styles.description}>{team.description}</p>}
          </>
        )}
        <div className={styles.meta}>
          <span>
            {team.memberCount} {team.memberCount === 1 ? 'member' : 'members'}
          </span>
          <Link
            to={`/communities/${communityId}/teams/${teamId}/projects`}
            className={styles.actionButton}
          >
            Projects
          </Link>
          {team.myRole && <span className={styles.badge}>You: {ROLE_LABELS[team.myRole]}</span>}
          {team.myRole && team.myRole !== 'leader' && (
            <Button type="button" variant="ghost" onClick={handleLeave}>
              Leave team
            </Button>
          )}
          {canEdit && !editing && (
            <button type="button" className={styles.actionButton} onClick={() => setEditing(true)}>
              Edit team
            </button>
          )}
          {isStaff && (
            <button
              type="button"
              className={`${styles.actionButton} ${styles.dangerAction}`}
              onClick={handleDelete}
            >
              Delete team
            </button>
          )}
        </div>
        {team.myRole === 'leader' && (
          <p className={styles.note}>
            {isStaff
              ? 'Make another admin or the owner the leader before you can leave this team.'
              : 'Ask an admin to assign a new leader before you can leave this team.'}
          </p>
        )}
      </header>

      {actionError && (
        <p className={styles.actionError} role="alert">
          {actionError}
        </p>
      )}

      {canManageMembers && (
        <div className={styles.section}>
          <h3 className={styles.sectionLabel}>Add a member</h3>
          <div className={styles.addRow}>
            <select
              className={styles.select}
              value={selectedUserId}
              onChange={(event) => setSelectedUserId(event.target.value)}
              aria-label="Community member to add"
            >
              <option value="">Choose a community member</option>
              {candidates.map((person) => (
                <option key={person.userId} value={person.userId}>
                  {getName(person)} (@{person.username})
                </option>
              ))}
            </select>
            <Button
              type="button"
              onClick={handleAdd}
              disabled={!selectedUserId}
              loading={pendingKey === 'add'}
            >
              Add
            </Button>
          </div>
        </div>
      )}

      <div className={styles.section}>
        <h3 className={styles.sectionLabel}>Members</h3>

        {error && (
          <div className={styles.error} role="alert">
            <p>{error}</p>
            <Button type="button" variant="ghost" onClick={reload}>
              Try again
            </Button>
          </div>
        )}

        {!members && !error && <p className={styles.status}>Loading members...</p>}

        {members && (
          <ul className={styles.list}>
            {members.map((member) => {
              const isSelf = member.userId === currentUserId
              const isLeader = member.role === 'leader'
              const memberCommunityRole = communityRoles.get(member.userId)
              const showManage = canManageMembers && !isLeader && !isSelf
              const canPromote =
                isStaff &&
                !isLeader &&
                (memberCommunityRole === 'owner' || memberCommunityRole === 'admin')
              const isPending = pendingKey === member.userId

              return (
                <li key={member.userId} className={styles.member}>
                  <div className={styles.row}>
                    <Avatar name={getName(member)} src={member.avatar} size="md" />
                    <div className={styles.info}>
                      <Link to={`/users/${member.userId}`} className={styles.name}>
                        {getName(member)}
                      </Link>
                      <span className={styles.username}>@{member.username}</span>
                    </div>
                    {member.role !== 'member' && (
                      <span className={styles.badge}>{ROLE_LABELS[member.role]}</span>
                    )}
                  </div>

                  {(showManage || canPromote) && (
                    <div className={styles.actions}>
                      {showManage && member.role !== 'moderator' && (
                        <button
                          type="button"
                          className={styles.actionButton}
                          disabled={isPending}
                          onClick={() => handleRole(member, 'moderator')}
                        >
                          Make moderator
                        </button>
                      )}
                      {showManage && member.role !== 'member' && (
                        <button
                          type="button"
                          className={styles.actionButton}
                          disabled={isPending}
                          onClick={() => handleRole(member, 'member')}
                        >
                          Make member
                        </button>
                      )}
                      {canPromote && (
                        <button
                          type="button"
                          className={styles.actionButton}
                          disabled={isPending}
                          onClick={() => handleLeader(member)}
                        >
                          Make leader
                        </button>
                      )}
                      {showManage && (
                        <button
                          type="button"
                          className={`${styles.actionButton} ${styles.dangerAction}`}
                          disabled={isPending}
                          onClick={() => handleRemove(member)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}