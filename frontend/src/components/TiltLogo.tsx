import { useRef } from 'react'
import OrbitLogo from './OrbitLogo'
import { useLogoTilt } from '../hooks/useLogoTilt'
import styles from '../styles/components/TiltLogo.module.css'

interface TiltLogoProps {
  animated?: boolean
}

/** The big 3D logo used on the landing page and the login/register pages. */
export default function TiltLogo({ animated = false }: TiltLogoProps) {
  const ref = useRef<HTMLDivElement>(null)
  useLogoTilt(ref)

  return (
    <div ref={ref} className={styles.tilt}>
      <OrbitLogo size="lg" animated={animated} dimensional />
    </div>
  )
}