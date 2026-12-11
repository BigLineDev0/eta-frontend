import { createContext, useContext } from 'react'

export const DemoContext = createContext(null)

/** Magasin du prototype : { state, dispatch, profile, setProfileId, notify }. */
export function useDemo() {
  const value = useContext(DemoContext)
  if (!value) throw new Error('useDemo doit être utilisé dans <DemoProvider>.')
  return value
}
