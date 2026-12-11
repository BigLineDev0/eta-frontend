import { Link } from 'react-router-dom'
import { ROUTES } from '@/config/routes'

/** Libellé du consentement au traitement des données (cahier des charges ADM-001, loi n° 2008-12). */
export function ConsentLabel({ purpose = 'traiter ma demande et me recontacter' }) {
  return (
    <>
      J’accepte que ELITE TECH ACADEMY utilise ces informations pour {purpose}, conformément à la{' '}
      <Link to={ROUTES.privacy} className="font-medium text-blue-600 underline underline-offset-2 hover:text-blue-800">
        politique de confidentialité
      </Link>
      .
    </>
  )
}
