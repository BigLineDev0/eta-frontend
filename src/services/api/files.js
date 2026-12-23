import { apiClient } from './client'

/**
 * Télécharge un document protégé (reçu, attestation en PDF) par le client de l'API : les cookies de
 * session sont envoyés et une session expirée est renouvelée, ce qu'un simple lien ne ferait pas.
 * Le fichier est proposé à l'enregistrement sous `filename`.
 */
export async function downloadFile(path, filename) {
  const { data } = await apiClient.get(path, { responseType: 'blob', rawResponse: true })
  const url = URL.createObjectURL(data)
  try {
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.rel = 'noopener'
    document.body.append(link)
    link.click()
    link.remove()
  } finally {
    // Laisse au navigateur le temps de lancer l'enregistrement avant de libérer le fichier.
    setTimeout(() => URL.revokeObjectURL(url), 30_000)
  }
}

/** Document protégé sous forme de fichier, pour le partage natif (`navigator.share`) sur mobile. */
export async function fetchFile(path, filename) {
  const { data } = await apiClient.get(path, { responseType: 'blob', rawResponse: true })
  return new File([data], filename, { type: data.type || 'application/pdf' })
}
