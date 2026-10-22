import {
  describeTeam,
  listTeams,
  createTeam,
  updateTeam,
  deleteTeam,
  listTeamMembers,
  addTeamMember,
  changeTeamMemberRole,
  removeTeamMember,
  setTeamLeader,
  createTeamChannel,
  deleteTeamChannel,
} from '../services/team.service.js';
import { closeVoiceChannel } from '../sockets/voice.events.js';
import {
  emitTeamCreated,
  emitTeamUpdated,
  emitTeamDeleted,
  emitTeamMembersChanged,
  emitTeamChannelsChanged,
  getTeamAudience,
  refreshUserAccess,
} from '../sockets/team.events.js';

export async function list(req, res) {
  const teams = await listTeams(req.params.communityId, req.membership);

  res.json({ teams });
}

export async function create(req, res) {
  const team = await createTeam(req.params.communityId, req.body, req.user.id);

  await emitTeamCreated(team);

  res.status(201).json({ team: await describeTeam(team, req.user.id) });
}

export async function show(req, res) {
  res.json({ team: await describeTeam(req.team, req.user.id) });
}

export async function update(req, res) {
  const team = await updateTeam(req.team, req.body);

  await emitTeamUpdated(team);

  res.json({ team: await describeTeam(team, req.user.id) });
}

export async function remove(req, res) {
  const { team } = req;
  const audience = await getTeamAudience(team._id, team.community);
  const channelIds = await deleteTeam(team);

  channelIds.forEach((channelId) => closeVoiceChannel(channelId));
  emitTeamDeleted(team, audience, channelIds);

  res.status(204).send();
}

export async function listMembers(req, res) {
  const members = await listTeamMembers(req.team._id);

  res.json({ members });
}

export async function addMember(req, res) {
  const { team } = req;
  const member = await addTeamMember(team, req.body.userId);

  await emitTeamMembersChanged(team._id, team.community);
  await refreshUserAccess(team.community, req.body.userId);

  res.status(201).json({ member });
}

export async function leave(req, res) {
  const { team } = req;

  await removeTeamMember(team, req.user.id);
  await emitTeamMembersChanged(team._id, team.community, [req.user.id]);
  await refreshUserAccess(team.community, req.user.id);

  res.status(204).send();
}

export async function changeRole(req, res) {
  const { team } = req;
  const member = await changeTeamMemberRole(team, req.params.userId, req.body.role);

  await emitTeamMembersChanged(team._id, team.community);

  res.json({ member });
}

export async function removeMember(req, res) {
  const { team } = req;
  const { userId } = req.params;

  await removeTeamMember(team, userId);
  await emitTeamMembersChanged(team._id, team.community, [userId]);
  await refreshUserAccess(team.community, userId);

  res.status(204).send();
}

export async function setLeader(req, res) {
  const { team } = req;

  await setTeamLeader(team, req.body.userId);
  await emitTeamMembersChanged(team._id, team.community);

  res.status(204).send();
}

export async function addChannel(req, res) {
  const { team } = req;
  const channel = await createTeamChannel(team, req.body, req.user.id);

  await emitTeamChannelsChanged(team._id, team.community);

  res.status(201).json({ channel });
}

export async function removeChannel(req, res) {
  const { team } = req;
  const channel = await deleteTeamChannel(team, req.params.channelId);

  closeVoiceChannel(channel._id);
  await emitTeamChannelsChanged(team._id, team.community, channel._id);

  res.status(204).send();
}