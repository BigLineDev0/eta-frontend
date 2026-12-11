/** Profil de démonstration mémorisé pour l'onglet (lu par DemoProvider au montage). */
export const DEMO_PROFILE_KEY = 'eta-demo-profile'

export function storeDemoProfile(id) {
  try {
    if (id) window.sessionStorage.setItem(DEMO_PROFILE_KEY, id)
    else window.sessionStorage.removeItem(DEMO_PROFILE_KEY)
  } catch {
    // Stockage indisponible (navigation privée stricte) : le profil reste en mémoire.
  }
}

export function readDemoProfile() {
  try {
    return window.sessionStorage.getItem(DEMO_PROFILE_KEY)
  } catch {
    return null
  }
}
