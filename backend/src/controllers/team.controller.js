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
} from '../services/team.service.js';
import { closeVoiceChannel } from '../sockets/voice.events.js';

export async function list(req, res) {
  const teams = await listTeams(req.params.communityId, req.membership);

  res.json({ teams });
}

export async function create(req, res) {
  const team = await createTeam(req.params.communityId, req.body, req.user.id);

  res.status(201).json({ team: await describeTeam(team, req.user.id) });
}

export async function show(req, res) {
  res.json({ team: await describeTeam(req.team, req.user.id) });
}

export async function update(req, res) {
  const team = await updateTeam(req.team, req.body);

  res.json({ team: await describeTeam(team, req.user.id) });
}

export async function remove(req, res) {
  const channelIds = await deleteTeam(req.team);

  channelIds.forEach((channelId) => closeVoiceChannel(channelId));

  res.status(204).send();
}

export async function listMembers(req, res) {
  const members = await listTeamMembers(req.team._id);

  res.json({ members });
}

export async function addMember(req, res) {
  const member = await addTeamMember(req.team, req.body.userId);

  res.status(201).json({ member });
}

export async function leave(req, res) {
  await removeTeamMember(req.team, req.user.id);

  res.status(204).send();
}

export async function changeRole(req, res) {
  const member = await changeTeamMemberRole(req.team, req.params.userId, req.body.role);

  res.json({ member });
}

export async function removeMember(req, res) {
  await removeTeamMember(req.team, req.params.userId);

  res.status(204).send();
}

export async function setLeader(req, res) {
  await setTeamLeader(req.team, req.body.userId);

  res.status(204).send();
}