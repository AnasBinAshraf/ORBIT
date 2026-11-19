import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from '../pages/Home'
import Login from '../pages/Login'
import Register from '../pages/Register'
import NotFound from '../pages/NotFound'
import ProtectedRoute from './ProtectedRoute'
import GuestRoute from './GuestRoute'
import RouteFallback from '../components/RouteFallback'

const Dashboard = lazy(() => import('../pages/Dashboard'))
const CommunityPage = lazy(() => import('../pages/CommunityPage'))
const DirectMessagePage = lazy(() => import('../pages/DirectMessagePage'))
const ProfilePage = lazy(() => import('../pages/ProfilePage'))
const SettingsPage = lazy(() => import('../pages/SettingsPage'))
const NotificationsPage = lazy(() => import('../pages/NotificationsPage'))

export default function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<Home />} />

        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/communities/:communityId" element={<CommunityPage />} />
          <Route path="/communities/:communityId/channels/:channelId" element={<CommunityPage />} />
          <Route path="/communities/:communityId/activity" element={<CommunityPage />} />
          <Route path="/communities/:communityId/profile" element={<CommunityPage />} />
          <Route path="/communities/:communityId/projects" element={<CommunityPage />} />
          <Route path="/communities/:communityId/projects/:projectId" element={<CommunityPage />} />
          <Route path="/communities/:communityId/teams/:teamId" element={<CommunityPage />} />
          <Route path="/communities/:communityId/teams/:teamId/projects" element={<CommunityPage />} />
          <Route
            path="/communities/:communityId/teams/:teamId/projects/:projectId"
            element={<CommunityPage />}
          />
          <Route path="/dms/:conversationId" element={<DirectMessagePage />} />
          <Route path="/users/:userId" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}