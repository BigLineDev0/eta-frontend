import { createContext, useContext } from 'react'

/** Confirmation éphémère des espaces réels (`notify(message)`), fournie par le cadre des espaces. */
export const NotifyContext = createContext(() => {})

export const useNotify = () => useContext(NotifyContext)
