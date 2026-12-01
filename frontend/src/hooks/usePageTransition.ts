import { createContext, useContext } from 'react'

/** True while a page is mounted inside the cube transition. */
export const PageTransitionContext = createContext(false)

export function useIsPageTransitioning() {
  return useContext(PageTransitionContext)
}