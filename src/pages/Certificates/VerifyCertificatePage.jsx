import { m } from 'framer-motion'
import { BadgeCheck, CircleSlash, FileSearch, LockKeyhole, Phone, ScanLine, SearchX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Reveal } from '@/animations/Reveal'
import { EASE_OUT } from '@/animations/variants'
import { PageHeader } from '@/components/common/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { TextField } from '@/components/ui/form/Inputs'
import { ROUTES } from '@/config/routes'
import { useSiteContent } from '@/hooks/useSiteContent'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { normalizeCertificateCode, verifyCertificate } from '@/services/certificateService'

const CODE_PATTERN = /^[A-Z0-9-]{4,40}$/

const HOW_IT_WORKS = [
  { icon: ScanLine, title: 'Repérez le code', text: 'Il figure sur l’attestation, avec son numéro unique.' },
  { icon: FileSearch, title: 'Saisissez-le ici', text: 'Le code est comparé au registre des attestations de l’académie.' },
  { icon: BadgeCheck, title: 'Lisez le résultat', text: 'Attestation authentique, révoquée ou introuvable : la réponse est claire.' },
]

function ResultPanel({ children, tone }) {
  const tones = {
    valid: 'border-success-line bg-success-bg',
    revoked: 'border-warning-line bg-warning-bg',
    missing: 'border-line bg-surface',
  }
  return (
    <m.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE_OUT }}
      className={`flex flex-col gap-5 rounded-xl border p-6 md:p-7 ${tones[tone]}`}
    >
      {children}
    </m.div>
  )
}

function CertificateDetails({ certificate }) {
  const rows = [
    ['Titulaire', certificate.holderName],
    ['Formation', certificate.courseTitle],
    ['Document', certificate.documentLabel],
    ['Période', certificate.period],
    ['Délivrée le', certificate.issuedOn],
    ['Numéro', certificate.reference],
  ].filter(([, value]) => value)

  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-lg bg-white p-5 text-small sm:grid-cols-[auto_1fr]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted">{label}</dt>
          <dd className="font-semibold break-words text-text">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function VerificationResult({ outcome }) {
  const CONTACT = useSiteContent().contact
  if (outcome.error) {
    return (
      <Alert tone="error" title="La vérification n’a pas pu aboutir.">
        {outcome.error.message ?? 'Réessayez dans un instant.'}
      </Alert>
    )
  }

  const { online, found, certificate } = outcome.result
  if (found && certificate.status === 'revoked') {
    return (
      <ResultPanel tone="revoked">
        <p className="flex items-center gap-3 text-h4 font-semibold text-warning">
          <CircleSlash className="size-6 shrink-0" aria-hidden="true" />
          Attestation révoquée
        </p>
        <p className="text-small text-text">
          Cette attestation a été délivrée par l’académie puis révoquée{certificate.revokedOn ? ` le ${certificate.revokedOn}` : ''}. Elle
          n’est plus valable.
        </p>
        <CertificateDetails certificate={certificate} />
      </ResultPanel>
    )
  }

  if (found) {
    return (
      <ResultPanel tone="valid">
        <p className="flex items-center gap-3 text-h4 font-semibold text-success">
          <BadgeCheck className="size-6 shrink-0" aria-hidden="true" />
          Attestation authentique
        </p>
        <p className="text-small text-text">Cette attestation a bien été délivrée par ELITE TECH ACADEMY.</p>
        <CertificateDetails certificate={certificate} />
      </ResultPanel>
    )
  }

  return (
    <ResultPanel tone="missing">
      <p className="flex items-center gap-3 text-h4 font-semibold text-blue-800">
        <SearchX className="size-6 shrink-0" aria-hidden="true" />
        {online ? 'Aucune attestation ne correspond à ce code.' : 'Vérification en ligne bientôt disponible.'}
      </p>
      <p className="text-small text-text">
        {online
          ? 'Vérifiez la saisie, lettre par lettre. Les attestations délivrées avant la mise en service de la vérification en ligne sont authentifiées directement par l’académie, sur simple demande.'
          : 'Le registre numérique des attestations est en cours de mise en service. En attendant, l’académie authentifie toute attestation sur simple demande, par téléphone ou par écrit.'}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button to={ROUTES.contact} variant="secondary">
          Demander une vérification
        </Button>
        {CONTACT.phone && (
          <Button href={`tel:${CONTACT.phone.replace(/\s/g, '')}`} variant="ghost" icon={Phone} iconPosition="left">
            {CONTACT.phone}
          </Button>
        )}
      </div>
    </ResultPanel>
  )
}

/**
 * Vérification publique d'une attestation (cahier des charges ATT-004).
 * Le code soumis est porté par l'URL (?code=…) : un QR code imprimé sur l'attestation
 * peut pointer directement vers le résultat, et le lien reste partageable.
 */
export default function VerifyCertificatePage() {
  useDocumentMeta({ page: 'certificate' })

  const [searchParams, setSearchParams] = useSearchParams()
  const submitted = normalizeCertificateCode(searchParams.get('code') ?? '')
  const [input, setInput] = useState(submitted)
  const [inputError, setInputError] = useState(null)
  const [outcome, setOutcome] = useState(null)

  useEffect(() => {
    if (!submitted || !CODE_PATTERN.test(submitted)) return undefined
    let cancelled = false
    verifyCertificate(submitted)
      .then((result) => !cancelled && setOutcome({ code: submitted, result }))
      .catch((error) => !cancelled && setOutcome({ code: submitted, error }))
    return () => {
      cancelled = true
    }
  }, [submitted])

  const loading = Boolean(submitted) && CODE_PATTERN.test(submitted) && outcome?.code !== submitted
  const current = outcome?.code === submitted ? outcome : null

  const onSubmit = (event) => {
    event.preventDefault()
    const code = normalizeCertificateCode(input)
    if (!code) return setInputError('Saisissez le code de vérification figurant sur l’attestation.')
    if (!CODE_PATTERN.test(code)) return setInputError('Le code ne contient que des lettres, des chiffres et des tirets.')
    setInputError(null)
    setInput(code)
    if (code === submitted) {
      // Même code : relance explicite (ex. après une erreur réseau).
      setOutcome(null)
      verifyCertificate(code)
        .then((result) => setOutcome({ code, result }))
        .catch((error) => setOutcome({ code, error }))
      return undefined
    }
    setSearchParams({ code }, { replace: true })
    return undefined
  }

  return (
    <>
      <PageHeader
        eyebrow="Vérification"
        pageLabel="Vérifier une attestation"
        title="Vérifier une attestation."
        description="Employeurs, établissements, apprenants : contrôlez en quelques secondes l’authenticité d’une attestation délivrée par ELITE TECH ACADEMY."
      />

      <section aria-label="Formulaire de vérification" className="section-y bg-white">
        <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="flex flex-col gap-6 lg:col-span-7">
            <form
              noValidate
              onSubmit={onSubmit}
              className="flex flex-col gap-5 rounded-xl border border-line bg-white p-6 shadow-lift md:p-8"
            >
              <TextField
                label="Code de vérification"
                required
                name="code"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                error={inputError}
                hint="Lettres et chiffres, tels qu’ils figurent sur l’attestation."
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                className="[&_input]:font-semibold [&_input]:tracking-[0.08em] [&_input]:uppercase"
              />
              <Button type="submit" size="lg" loading={loading} icon={FileSearch} iconPosition="left" className="self-start">
                Vérifier
              </Button>
            </form>

            <div aria-live="polite">{current && <VerificationResult outcome={current} />}</div>
          </Reveal>

          <Reveal delay={0.1} className="flex flex-col gap-8 lg:col-span-5">
            <div className="flex flex-col gap-5">
              <h2 className="font-display text-h3 font-bold text-blue-800">Comment ça marche</h2>
              <ol className="flex flex-col gap-5">
                {HOW_IT_WORKS.map(({ icon: Icon, title, text }) => (
                  <li key={title} className="flex gap-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-blue-100 text-blue-800">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div className="flex flex-col gap-1">
                      <p className="text-body font-semibold text-text">{title}</p>
                      <p className="text-small text-muted">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <p className="flex gap-3 rounded-xl border border-line bg-surface p-5 text-small text-muted">
              <LockKeyhole className="mt-0.5 size-5 shrink-0 text-blue-800" aria-hidden="true" />
              Seules les informations utiles à l’authentification sont affichées : aucune coordonnée ni autre donnée personnelle du
              titulaire.
            </p>
          </Reveal>
        </Container>
      </section>
    </>
  )
}
