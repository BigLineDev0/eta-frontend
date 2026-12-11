import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/common/Logo'
import { SocialIcon } from '@/components/common/SocialIcon'
import { Container } from '@/components/ui/Container'
import { ROUTES } from '@/config/routes'
import { CONTACT, HELP_NAV, LEGAL_NAV, MAIN_NAV, SITE, SOCIAL_LINKS } from '@/config/site'
import { useCourses } from '@/hooks/useCourses'

const CURRENT_YEAR = new Date().getFullYear()
const PUBLISHED_SOCIAL_LINKS = SOCIAL_LINKS.filter((social) => social.url)

const linkClasses = 'rounded-sm text-small text-blue-200 transition-colors hover:text-white'

function FooterColumn({ title, className, children }) {
  return (
    <div className={`flex flex-col gap-4 ${className ?? ''}`}>
      <h2 className="text-overline font-semibold tracking-[0.12em] text-white uppercase">{title}</h2>
      {children}
    </div>
  )
}

function ContactLine({ icon: Icon, label, value, href }) {
  if (!value) return null
  return (
    <li className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-orange-400" aria-hidden="true" />
      <span className="sr-only">{label} : </span>
      {href ? (
        <a href={href} className={linkClasses}>
          {value}
        </a>
      ) : (
        <span className="text-small text-blue-200">{value}</span>
      )}
    </li>
  )
}

/** Pied de page (brief) : fond bleu académique, logo blanc officiel. */
export function Footer() {
  const { data: courses } = useCourses({ featured: true })

  return (
    <footer className="on-dark bg-blue-800 text-white">
      <Container className="grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8 lg:py-20">
        <div className="flex flex-col gap-5 sm:col-span-2 lg:col-span-4 lg:pr-8">
          <Logo variant="white" />
          <p className="font-display text-h4 font-bold text-white">{SITE.tagline}</p>
          <p className="max-w-[40ch] text-small text-blue-200">{SITE.description}</p>
          {PUBLISHED_SOCIAL_LINKS.length > 0 && (
            <ul className="flex items-center gap-2" aria-label="Réseaux sociaux">
              {PUBLISHED_SOCIAL_LINKS.map((social) => (
                <li key={social.id}>
                  <a
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${social.label} (nouvel onglet)`}
                    className="grid size-10 place-items-center rounded-md border border-white/20 text-white transition-colors hover:border-white hover:bg-white/10"
                  >
                    <SocialIcon id={social.id} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <FooterColumn title="Navigation" className="lg:col-span-2">
          <ul className="flex flex-col gap-3">
            {MAIN_NAV.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className={linkClasses}>
                  {item.label}
                </Link>
              </li>
            ))}
            {HELP_NAV.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className={linkClasses}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </FooterColumn>

        <FooterColumn title="Formations" className="lg:col-span-3">
          <ul className="flex flex-col gap-3">
            {(courses ?? []).map((course) => (
              <li key={course.id}>
                <Link to={ROUTES.courseDetail(course.slug)} className={linkClasses}>
                  {course.title}
                </Link>
              </li>
            ))}
            <li>
              <Link to={ROUTES.courses} className={`${linkClasses} font-semibold text-white`}>
                Tout le catalogue
              </Link>
            </li>
          </ul>
        </FooterColumn>

        <FooterColumn title="Contact" className="lg:col-span-3">
          <ul className="flex flex-col gap-4">
            <ContactLine icon={MapPin} label="Adresse" value={CONTACT.address} />
            <ContactLine
              icon={Phone}
              label="Téléphone"
              value={CONTACT.phone}
              href={CONTACT.phone && `tel:${CONTACT.phone.replace(/\s/g, '')}`}
            />
            <ContactLine icon={Mail} label="E-mail" value={CONTACT.email} href={CONTACT.email && `mailto:${CONTACT.email}`} />
            <ContactLine icon={Clock} label="Horaires d’accueil" value={CONTACT.openingHours} />
          </ul>
        </FooterColumn>
      </Container>

      <div className="border-t border-white/12">
        <Container className="flex flex-col gap-3 py-6 text-caption text-blue-200 md:flex-row md:items-center md:justify-between">
          <p>
            © {CURRENT_YEAR} {SITE.name}. Tous droits réservés.
          </p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {LEGAL_NAV.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="rounded-sm transition-colors hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </div>
    </footer>
  )
}
