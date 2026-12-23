import { Mail, Share2 } from 'lucide-react'
import { useState } from 'react'
import { useNotify } from '@/components/app/notifyContext'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils/cn'
import { whatsappNumber } from '@/utils/share'

const DELIVERY_MESSAGES = {
  sent: (label, to) => `${label} envoyé par e-mail à ${to}.`,
  not_configured: () => 'E-mail non envoyé : aucun serveur d’envoi n’est configuré (Paramètres › E-mails).',
  failed: () => 'L’envoi de l’e-mail a échoué. Réessayez plus tard ; le détail figure dans le journal des e-mails.',
}

/**
 * « Envoyer par e-mail » et « Partager » pour un document de l'apprenant (reçu, attestation).
 * - L'e-mail part à l'adresse du compte de l'apprenant, PDF joint : le serveur dit ce qui s'est réellement passé.
 * - « Partager » : sur téléphone, partage natif du PDF (WhatsApp, Gmail…) ; sinon, le PDF est téléchargé et
 *   WhatsApp s'ouvre avec un message prérempli vers l'apprenant, à qui il reste à joindre le fichier.
 *   Aucun lien public vers le document n'est créé.
 */
export function DocumentShare({ label, loadFile, sendEmail, shareText, phone, canEmail = true, compact = false, className }) {
  const notify = useNotify()
  const [busy, setBusy] = useState(null)

  const run = async (kind, action) => {
    setBusy(kind)
    try {
      await action()
    } catch (error) {
      if (error?.name !== 'AbortError') notify(error?.message || 'Action impossible pour le moment.')
    } finally {
      setBusy(null)
    }
  }

  const email = () =>
    run('email', async () => {
      const { delivery, to } = await sendEmail()
      notify((DELIVERY_MESSAGES[delivery] ?? DELIVERY_MESSAGES.failed)(label, to))
    })

  const share = () =>
    run('share', async () => {
      const file = await loadFile()
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: label, text: shareText })
        return
      }
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = file.name
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 30_000)
      const number = whatsappNumber(phone)
      window.open(`https://wa.me/${number}?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener')
      notify(`${label} téléchargé : joignez le fichier ${file.name} dans la conversation WhatsApp.`)
    })

  if (compact) {
    const link = 'rounded-sm text-caption font-semibold text-blue-600 hover:text-blue-800 disabled:cursor-wait disabled:opacity-60'
    return (
      <span className={cn('flex flex-wrap gap-x-3 gap-y-1', className)}>
        {canEmail && (
          <button
            type="button"
            className={link}
            onClick={email}
            disabled={busy !== null}
            aria-label={`Envoyer le ${label.toLowerCase()} par e-mail`}
          >
            {busy === 'email' ? 'Envoi…' : 'Envoyer'}
          </button>
        )}
        <button type="button" className={link} onClick={share} disabled={busy !== null} aria-label={`Partager le ${label.toLowerCase()}`}>
          {busy === 'share' ? 'Préparation…' : 'Partager'}
        </button>
      </span>
    )
  }

  return (
    <span className={cn('flex flex-wrap gap-2', className)}>
      {canEmail && (
        <Button size="sm" variant="secondary" icon={Mail} iconPosition="left" onClick={email} disabled={busy !== null}>
          {busy === 'email' ? 'Envoi…' : 'Envoyer par e-mail'}
        </Button>
      )}
      <Button size="sm" variant="ghost" icon={Share2} iconPosition="left" onClick={share} disabled={busy !== null}>
        {busy === 'share' ? 'Préparation…' : 'Partager'}
      </Button>
    </span>
  )
}
