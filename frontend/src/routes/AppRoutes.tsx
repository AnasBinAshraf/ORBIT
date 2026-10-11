import { Routes, Route } from 'react-router-dom'
import Home from '../pages/Home'
import Login from '../pages/Login'
import Register from '../pages/Register'
import Dashboard from '../pages/Dashboard'
import NotFound from '../pages/NotFound'
import ProtectedRoute from './ProtectedRoute'
import GuestRoute from './GuestRoute'
import CommunityPage from '../pages/CommunityPage'

export default function AppRoutes() {
  return (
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
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}