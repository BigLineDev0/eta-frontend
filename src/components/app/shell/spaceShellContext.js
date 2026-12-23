import { createContext, useContext } from 'react'

/** Accueil et entrées du menu de l'espace courant : sert au fil d'Ariane des pages. */
export const SpaceShellContext = createContext({ home: null, items: [] })

export const useSpaceShell = () => useContext(SpaceShellContext)
