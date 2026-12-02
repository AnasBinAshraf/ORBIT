import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../store/auth.store'
import { useIsPageTransitioning } from '../hooks/usePageTransition'

export default function GuestRoute() {
  const token = useAuthStore((s) => s.token)
  // While the old login page fades out during the slide-up, it must not redirect again
  const transitioning = useIsPageTransitioning()

  return token && !transitioning ? <Navigate to="/dashboard" replace /> : <Outlet />
}