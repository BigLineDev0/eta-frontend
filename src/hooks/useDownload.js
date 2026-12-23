import { useCallback, useState } from 'react'
import { useNotify } from '@/components/app/notifyContext'

/**
 * Téléchargement d'un document protégé : `download(clé, () => service())`. `pending` vaut la clé du
 * document en cours (bouton désactivé) ; un échec est annoncé par la confirmation éphémère de l'espace.
 */
export function useDownload() {
  const notify = useNotify()
  const [pending, setPending] = useState(null)
  const download = useCallback(
    async (key, run) => {
      setPending(key)
      try {
        await run()
      } catch (error) {
        notify(`Téléchargement impossible : ${error.message}`)
      } finally {
        setPending(null)
      }
    },
    [notify],
  )
  return { download, pending }
}
