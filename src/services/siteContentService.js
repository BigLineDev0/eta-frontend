import { env } from '@/config/env'
import { CONTACT, SOCIAL_LINKS } from '@/config/site'
import { FAQ, FAQ_CATEGORIES, FAQ_HOME } from '@/data/faq'
import { ABOUT_PREVIEW, APPROACH, ENGAGEMENT, HISTORY, MISSION, VISION } from '@/data/institution'
import { ADMISSION_FAQ_IDS } from '@/data/admissions'
import { TESTIMONIALS } from '@/data/testimonials'
import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'

/**
 * Contenus éditoriaux du site public (WEB-001, WEB-005, WEB-006).
 *
 * Avec l'API, l'administration les modifie dans « Contenus du site » et `GET site/content/` les sert en une
 * requête. Les textes de `src/data` et `config/site` restent la valeur par défaut : affichés avant la
 * réponse, en mode données locales et si l'API ne répond pas. Ce sont les mêmes que le contenu initial
 * chargé côté serveur (migration `content.0002`).
 */
const homeIds = new Set(FAQ_HOME.map((item) => item.id))
const admissionIds = new Set(ADMISSION_FAQ_IDS)

export const DEFAULT_SITE_CONTENT = Object.freeze({
  contact: {
    address: CONTACT.address,
    phone: CONTACT.phone,
    secondaryPhone: CONTACT.secondaryPhone ?? '',
    email: CONTACT.email,
    openingHours: CONTACT.openingHours,
  },
  social: SOCIAL_LINKS.filter((link) => link.url).map(({ id, url }) => ({ id, url })),
  presentationVideoId: ABOUT_PREVIEW.video.youtubeId ?? '',
  texts: {
    aboutPreview: { title: ABOUT_PREVIEW.title, paragraphs: [ABOUT_PREVIEW.intro] },
    mission: { title: MISSION.title, paragraphs: [MISSION.text] },
    vision: { title: VISION.title, paragraphs: [VISION.text] },
    approach: { title: APPROACH.title, paragraphs: [APPROACH.text] },
    history: { title: HISTORY.title, paragraphs: HISTORY.paragraphs },
    engagement: { title: ENGAGEMENT.title, paragraphs: ENGAGEMENT.paragraphs },
  },
  faqCategories: FAQ_CATEGORIES,
  faq: FAQ.map((item) => ({ ...item, onHome: homeIds.has(item.id), onAdmissions: admissionIds.has(item.id) })),
  testimonials: TESTIMONIALS,
  seo: {},
  newsCount: 0,
  // Diaporama : vide → diapositives par défaut (data/heroSlides). Candidatures : `null` tant que l'état est inconnu.
  slides: [],
  applications: null,
})

/** Réponse de l'API → même forme que les valeurs par défaut. Un texte absent garde sa valeur par défaut. */
function fromApi(data) {
  return {
    ...DEFAULT_SITE_CONTENT,
    contact: data.contact,
    social: data.social,
    presentationVideoId: data.presentationVideoId,
    texts: { ...DEFAULT_SITE_CONTENT.texts, ...data.texts },
    faqCategories: data.faqCategories,
    faq: data.faq,
    testimonials: data.testimonials.map((item) => ({ ...item, avatar: item.photo })),
    seo: data.seo,
    newsCount: data.newsCount,
    slides: data.slides ?? [],
    applications: data.applications ?? null,
  }
}

let state = { content: DEFAULT_SITE_CONTENT, status: env.useMockData ? 'ready' : 'idle' }
const listeners = new Set()

const emit = () => listeners.forEach((listener) => listener())

export function subscribeSiteContent(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const siteContentSnapshot = () => state.content

/** Charge les contenus une fois par visite ; `force` après une modification dans l'espace équipe. */
export function loadSiteContent({ force = false } = {}) {
  if (env.useMockData || (!force && state.status !== 'idle')) return
  state = { ...state, status: 'loading' }
  apiClient
    .get(ENDPOINTS.site.content, { skipAuthRefresh: true })
    .then(({ data }) => {
      state = { content: fromApi(data), status: 'ready' }
      emit()
    })
    .catch(() => {
      state = { ...state, status: 'error' }
    })
}

/** Actualités et événements publiés (`kind` : `news` ou `event`). */
export async function listNews({ kind, upcoming, page = 1 } = {}) {
  if (env.useMockData) return { count: 0, results: [] }
  const params = { page, ...(kind ? { kind } : {}), ...(upcoming ? { upcoming: true } : {}) }
  const { data } = await apiClient.get(ENDPOINTS.site.news, { params, skipAuthRefresh: true })
  return data
}

export async function getNewsItem(slug) {
  const { data } = await apiClient.get(ENDPOINTS.site.newsItem(slug), { skipAuthRefresh: true })
  return data
}

/** Texte court d'un bloc (mission, vision…) : ses paragraphes à la suite. */
export const textOf = (block) => block.paragraphs.join(' ')
