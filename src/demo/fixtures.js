/**
 * DONNÉES D'EXEMPLE du prototype des espaces privés.
 *
 * Toutes les personnes, notes, présences, paiements et demandes ci-dessous sont FICTIFS :
 * ils servent uniquement à présenter les interfaces avant le branchement du backend.
 * Les dates sont calculées à partir du jour de la démonstration (voir ./time.js).
 * Les formations et tarifs proviennent du catalogue réel (data/courses.js).
 */
import { COURSES } from '@/data/courses'
import { addDays, at, TODAY } from './time'

/* ---------- Générateur déterministe : mêmes données à chaque chargement ---------- */
function seeded(seed) {
  let hash = 2166136261
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return () => {
    hash = Math.imul(hash ^ (hash >>> 15), 2246822507)
    hash = Math.imul(hash ^ (hash >>> 13), 3266489909)
    return ((hash ^= hash >>> 16) >>> 0) / 4294967296
  }
}

const day = (offset) => addDays(TODAY, offset)
export const courseBySlug = (slug) => COURSES.find((course) => course.slug === slug)

/* ---------- Équipe ---------- */
export const STAFF = [
  { id: 'stf-dir', name: 'Ndèye Sall', title: 'Direction' },
  { id: 'stf-ped', name: 'Aminata Kébé', title: 'Responsable pédagogique' },
  { id: 'stf-fin', name: 'Oumar Diatta', title: 'Responsable administratif et financier' },
]

export const TRAINERS = [
  { id: 'trn-diagne', name: 'Ibrahima Diagne', speciality: 'Développement web' },
  { id: 'trn-toure', name: 'Serigne Touré', speciality: 'Informatique et bureautique' },
  { id: 'trn-ndiaye', name: 'Sokhna Ndiaye', speciality: 'Infographie et design' },
]

/* ---------- Sessions et promotions ---------- */
export const SESSIONS = [
  {
    id: 'ses-dw-1',
    courseSlug: 'developpement-web',
    label: 'Session de printemps',
    start: day(-190),
    end: day(-14),
    capacity: 12,
    mode: 'hybride',
    status: 'cloturee',
  },
  {
    id: 'ses-dw-2',
    courseSlug: 'developpement-web',
    label: 'Session d’automne',
    start: day(-70),
    end: day(40),
    capacity: 12,
    mode: 'hybride',
    status: 'en-cours',
  },
  {
    id: 'ses-io-1',
    courseSlug: 'informatique-outils-numeriques',
    label: 'Session d’automne',
    start: day(-42),
    end: day(60),
    capacity: 10,
    mode: 'presentiel',
    status: 'en-cours',
  },
  {
    id: 'ses-inf-1',
    courseSlug: 'infographie-design-numerique',
    label: 'Session d’automne',
    start: day(-28),
    end: day(75),
    capacity: 10,
    mode: 'hybride',
    status: 'en-cours',
  },
  {
    id: 'ses-dw-3',
    courseSlug: 'developpement-web',
    label: 'Session de début d’année',
    start: day(45),
    end: day(150),
    capacity: 12,
    mode: 'hybride',
    status: 'planifiee',
  },
]

export const PROMOTIONS = [
  {
    id: 'dw-a',
    sessionId: 'ses-dw-1',
    name: 'Développement Web · Promotion A',
    short: 'Dev Web A',
    trainerId: 'trn-diagne',
    room: 'Salle 1',
    days: [1, 3, 5],
    start: '16:30',
    end: '18:30',
    currentModule: 6,
  },
  {
    id: 'dw-b',
    sessionId: 'ses-dw-2',
    name: 'Développement Web · Promotion B',
    short: 'Dev Web B',
    trainerId: 'trn-diagne',
    room: 'Salle 1',
    days: [1, 3, 5],
    start: '16:30',
    end: '18:30',
    currentModule: 3,
  },
  {
    id: 'io-a',
    sessionId: 'ses-io-1',
    name: 'Informatique et outils numériques · Promotion A',
    short: 'Informatique A',
    trainerId: 'trn-toure',
    room: 'Salle 2',
    days: [2, 4],
    start: '16:30',
    end: '18:30',
    currentModule: 2,
  },
  {
    id: 'inf-a',
    sessionId: 'ses-inf-1',
    name: 'Infographie · Promotion A',
    short: 'Infographie A',
    trainerId: 'trn-ndiaye',
    room: 'Salle 1',
    days: [2, 6],
    start: '16:30',
    end: '18:30',
    currentModule: 1,
  },
]

/* ---------- Apprenants ---------- */
const learner = (id, firstName, lastName, promotionId, extra = {}) => ({
  id,
  firstName,
  lastName,
  name: `${firstName} ${lastName}`,
  promotionId,
  email: `${firstName}.${lastName}`.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s/g, '') + '@exemple.sn',
  phone: `+221 77 000 ${String(id.length * 7).padStart(2, '0')} ${String(firstName.length * 11).padStart(2, '0')}`,
  enrollmentStatus: 'active',
  ...extra,
})

export const LEARNERS = [
  learner('l-awa', 'Awa', 'Ndiaye', 'dw-b', { city: 'Mbour', situation: 'Étudiante' }),
  learner('l-moussa', 'Moussa', 'Sarr', 'dw-b', { city: 'Saly', situation: 'En recherche d’emploi' }),
  learner('l-fatou', 'Fatou', 'Diop', 'dw-b', { city: 'Mbour', situation: 'Étudiante' }),
  learner('l-cheikh', 'Cheikh', 'Mbaye', 'dw-b', { city: 'Mbour', situation: 'Salarié' }),
  learner('l-mariama', 'Mariama', 'Sow', 'dw-b', { city: 'Joal', situation: 'En reconversion' }),
  learner('l-ousmane', 'Ousmane', 'Gueye', 'dw-b', { city: 'Mbour', situation: 'Étudiant' }),
  learner('l-astou', 'Astou', 'Diallo', 'dw-b', { city: 'Nianing', situation: 'Salariée' }),
  learner('l-babacar', 'Babacar', 'Seck', 'dw-b', { city: 'Mbour', situation: 'Entrepreneur' }),
  learner('l-khady', 'Khady', 'Sy', 'io-a', { city: 'Mbour', situation: 'Élève' }),
  learner('l-modou', 'Modou', 'Ndour', 'io-a', { city: 'Mbour', situation: 'Commerçant' }),
  learner('l-seynabou', 'Seynabou', 'Cissé', 'io-a', { city: 'Saly', situation: 'Salariée' }),
  learner('l-abdoulaye', 'Abdoulaye', 'Kane', 'io-a', { city: 'Mbour', situation: 'Étudiant' }),
  learner('l-coumba', 'Coumba', 'Thiam', 'io-a', { city: 'Mbour', situation: 'En reconversion' }),
  learner('l-lamine', 'Lamine', 'Camara', 'io-a', { city: 'Somone', situation: 'Retraité' }),
  learner('l-pape', 'Pape', 'Diouf', 'inf-a', { city: 'Mbour', situation: 'Étudiant' }),
  learner('l-rokhaya', 'Rokhaya', 'Mbengue', 'inf-a', { city: 'Mbour', situation: 'Salariée' }),
  learner('l-binta', 'Binta', 'Sané', 'inf-a', { city: 'Saly', situation: 'Étudiante' }),
  learner('l-alioune', 'Alioune', 'Badji', 'inf-a', { city: 'Mbour', situation: 'Freelance' }),
  learner('l-marieme', 'Marième', 'Gaye', 'inf-a', { city: 'Mbour', situation: 'En reconversion' }),
  learner('l-yacine', 'Yacine', 'Ba', 'dw-a', { city: 'Mbour', situation: 'Étudiante', enrollmentStatus: 'terminee' }),
  learner('l-daouda', 'Daouda', 'Ndoye', 'dw-a', { city: 'Mbour', situation: 'Salarié', enrollmentStatus: 'terminee' }),
  learner('l-ramatoulaye', 'Ramatoulaye', 'Dia', 'dw-a', { city: 'Saly', situation: 'Étudiante', enrollmentStatus: 'terminee' }),
  learner('l-fallou', 'Fallou', 'Mboup', 'dw-a', { city: 'Mbour', situation: 'En reconversion', enrollmentStatus: 'terminee' }),
  learner('l-mamediarra', 'Mame Diarra', 'Lo', 'dw-a', { city: 'Mbour', situation: 'Étudiante', enrollmentStatus: 'terminee' }),
  learner('l-ismaila', 'Ismaïla', 'Niang', 'dw-a', { city: 'Joal', situation: 'Salarié', enrollmentStatus: 'abandon' }),
]

/** Profils de risque utilisés pour générer présences et rendus. */
const ATTENDANCE_PROFILE = { 'l-moussa': 'decrochage', 'l-khady': 'retards', 'l-pape': 'fragile' }

/* ---------- Séances (3 semaines avant et après aujourd'hui) et présences ---------- */
function buildSeances() {
  const list = []
  for (const promotion of PROMOTIONS.filter((item) => item.id !== 'dw-a')) {
    const course = courseBySlug(SESSIONS.find((session) => session.id === promotion.sessionId).courseSlug)
    const learners = LEARNERS.filter((item) => item.promotionId === promotion.id)
    let index = 0
    for (let offset = -21; offset <= 21; offset += 1) {
      const date = day(offset)
      if (!promotion.days.includes(date.getDay())) continue
      const moduleIndex = Math.min(
        course.program.length - 1,
        Math.max(0, promotion.currentModule + (offset < -9 ? -1 : 0) + (offset > 12 ? 1 : 0)),
      )
      const module = course.program[moduleIndex]
      const id = `sea-${promotion.id}-${offset + 21}`
      const random = seeded(id)
      const past = offset < 0
      const attendance = past
        ? Object.fromEntries(
            learners.map((person) => {
              const profile = ATTENDANCE_PROFILE[person.id]
              const roll = random()
              let status = roll < 0.8 ? 'present' : roll < 0.88 ? 'retard' : roll < 0.92 ? 'excuse' : 'absent'
              if (profile === 'decrochage' && offset > -14) status = roll < 0.7 ? 'absent' : 'retard'
              if (profile === 'retards') status = roll < 0.4 ? 'retard' : roll > 0.85 ? 'absent' : status
              if (profile === 'fragile' && offset > -8 && roll < 0.5) status = 'absent'
              return [person.id, status]
            }),
          )
        : null
      list.push({
        id,
        promotionId: promotion.id,
        start: at(date, promotion.start),
        end: at(date, promotion.end),
        room: promotion.room,
        moduleIndex,
        title: module.topics[index % module.topics.length],
        moduleTitle: module.title,
        status: 'planifiee',
        attendance,
      })
      index += 1
    }
  }
  // L'appel de la dernière séance passée de chaque promotion reste à saisir.
  for (const promotion of PROMOTIONS) {
    const lastPast = list.filter((item) => item.promotionId === promotion.id && item.start < TODAY).at(-1)
    if (lastPast) lastPast.attendance = null
  }
  // Une séance reportée, pour montrer la gestion des changements.
  const postponed = list.find((item) => item.promotionId === 'io-a' && item.start > addDays(TODAY, 6))
  if (postponed) postponed.status = 'annulee'
  return list.sort((a, b) => a.start - b.start)
}

/* ---------- Devoirs et évaluations ---------- */
const FEEDBACK = {
  great: 'Travail soigné et bien structuré. Pensez à commenter les parties les plus complexes de votre code.',
  good: 'Bonne maîtrise des notions. La version mobile mérite encore quelques ajustements d’espacement.',
  ok: 'Les bases sont là. Reprenez la partie mise en page et n’hésitez pas à venir en atelier de soutien.',
}

function submissionsFor(promotionId, rule) {
  return Object.fromEntries(
    LEARNERS.filter((person) => person.promotionId === promotionId).map((person, index) => [person.id, rule(person, index)]),
  )
}

const corrected = (grade, submittedOffset, feedback) => ({
  status: 'corrige',
  submittedAt: at(day(submittedOffset), '21:10'),
  grade,
  feedback: feedback ?? (grade >= 15 ? FEEDBACK.great : grade >= 12 ? FEEDBACK.good : FEEDBACK.ok),
  link: 'https://github.com/exemple/projet',
})

function buildAssignments() {
  return [
    {
      id: 'dev-dw-quiz',
      promotionId: 'dw-b',
      title: 'Quiz : HTML et CSS',
      type: 'quiz',
      moduleIndex: 0,
      due: at(day(-38), '23:59'),
      instructions: 'Vingt questions pour vérifier les fondamentaux du web.',
      submissions: submissionsFor('dw-b', (person, index) => corrected(person.id === 'l-moussa' ? 10 : 13 + ((index * 3) % 7), -38)),
    },
    {
      id: 'dev-dw-profil',
      promotionId: 'dw-b',
      title: 'Page de profil responsive',
      type: 'exercice',
      moduleIndex: 1,
      due: at(day(-20), '23:59'),
      instructions: 'Réaliser une page de profil lisible du mobile au grand écran, avec Flexbox.',
      submissions: submissionsFor('dw-b', (person, index) =>
        corrected(person.id === 'l-moussa' ? 9.5 : person.id === 'l-awa' ? 16 : 11.5 + ((index * 5) % 7), -21),
      ),
    },
    {
      id: 'dev-dw-vitrine',
      promotionId: 'dw-b',
      title: 'Projet : site vitrine d’une entreprise locale',
      type: 'projet',
      moduleIndex: 2,
      due: at(day(-5), '23:59'),
      instructions: 'Trois pages, navigation responsive, formulaire de contact accessible. Rendu : lien du dépôt GitHub.',
      criteria: ['Structure et sémantique', 'Mise en page responsive', 'Qualité du code', 'Accessibilité'],
      submissions: submissionsFor('dw-b', (person) => {
        if (person.id === 'l-moussa') return { status: 'a-rendre' }
        if (person.id === 'l-awa')
          return corrected(
            16.5,
            -6,
            'Très beau travail : navigation claire et formulaire bien étiqueté. Le contraste du pied de page est à revoir.',
          )
        if (['l-fatou', 'l-babacar'].includes(person.id)) return corrected(person.id === 'l-fatou' ? 15 : 13, -6)
        return {
          status: 'rendu',
          submittedAt: at(day(person.id === 'l-astou' ? -4 : -6), '22:40'),
          link: 'https://github.com/exemple/vitrine',
        }
      }),
    },
    {
      id: 'dev-dw-dom',
      promotionId: 'dw-b',
      title: 'Exercices JavaScript : manipuler le DOM',
      type: 'exercice',
      moduleIndex: 3,
      due: at(day(3), '23:59'),
      instructions: 'Cinq exercices progressifs : sélection d’éléments, événements, création dynamique de contenu.',
      submissions: submissionsFor('dw-b', (person) =>
        person.id === 'l-fatou'
          ? { status: 'rendu', submittedAt: at(day(-1), '20:15'), link: 'https://github.com/exemple/dom' }
          : { status: 'a-rendre' },
      ),
    },
    {
      id: 'dev-dw-todo',
      promotionId: 'dw-b',
      title: 'Projet : application de liste de tâches',
      type: 'projet',
      moduleIndex: 3,
      due: at(day(16), '23:59'),
      instructions: 'Une application complète en JavaScript : ajout, édition, filtres et sauvegarde locale.',
      submissions: submissionsFor('dw-b', () => ({ status: 'a-rendre' })),
    },
    {
      id: 'dev-io-tableur',
      promotionId: 'io-a',
      title: 'Budget prévisionnel sur tableur',
      type: 'exercice',
      moduleIndex: 2,
      due: at(day(-3), '23:59'),
      instructions: 'Construire un budget mensuel avec formules, totaux et un graphique.',
      submissions: submissionsFor('io-a', (person, index) =>
        person.id === 'l-khady'
          ? { status: 'a-rendre' }
          : index % 2
            ? { status: 'rendu', submittedAt: at(day(-3), '19:00') }
            : corrected(12 + index, -4),
      ),
    },
    {
      id: 'dev-inf-affiche',
      promotionId: 'inf-a',
      title: 'Affiche pour un événement culturel',
      type: 'projet',
      moduleIndex: 1,
      due: at(day(5), '23:59'),
      instructions: 'Une affiche A3 respectant une grille, deux typographies au maximum.',
      submissions: submissionsFor('inf-a', () => ({ status: 'a-rendre' })),
    },
  ]
}

/* ---------- Ressources pédagogiques (par module) ---------- */
export function resourcesFor(course, moduleIndex) {
  const module = course.program[moduleIndex]
  return [
    {
      id: `${course.slug}-${moduleIndex}-support`,
      type: 'pdf',
      title: `Support de cours : ${module.title}`,
      meta: `PDF · ${(1.2 + moduleIndex * 0.4).toFixed(1).replace('.', ',')} Mo`,
    },
    ...module.topics.slice(0, 2).map((topic, index) => ({
      id: `${course.slug}-${moduleIndex}-${index}`,
      type: index === 0 ? 'video' : 'exercice',
      title: index === 0 ? `Vidéo : ${topic}` : `Exercices guidés : ${topic}`,
      meta: index === 0 ? `Vidéo · ${12 + moduleIndex * 3} min` : 'Fiche d’exercices · 480 Ko',
    })),
  ]
}

/* ---------- Échéanciers et paiements ---------- */
const METHODS = ['Wave', 'Orange Money', 'Espèces']
/** Échéances volontairement en retard dans l'exemple : [apprenant, rang de l'échéance]. */
const LATE = new Set(['l-moussa:3', 'l-pape:1', 'l-coumba:2', 'l-ismaila:4'])

function buildBilling() {
  const schedules = []
  const payments = []
  let receipt = 118
  for (const person of LEARNERS) {
    const promotion = PROMOTIONS.find((item) => item.id === person.promotionId)
    const session = SESSIONS.find((item) => item.id === promotion.sessionId)
    const { pricing } = courseBySlug(session.courseSlug)
    const items = [
      { rank: 0, label: 'Frais d’inscription', amount: pricing.registrationFee, due: addDays(session.start, -7) },
      ...[1, 2, 3, 4].map((rank) => ({
        rank,
        label: `Mensualité ${rank}`,
        amount: pricing.monthlyFee,
        due: addDays(session.start, 30 * (rank - 1)),
      })),
    ]
    const random = seeded(person.id)
    for (const item of items) {
      const id = `ech-${person.id}-${item.rank}`
      schedules.push({ id, learnerId: person.id, ...item })
      const late = LATE.has(`${person.id}:${item.rank}`)
      const interrupted = person.enrollmentStatus === 'abandon' && item.rank >= 4
      if (item.due <= TODAY && !late && !interrupted) {
        receipt += 1
        payments.push({
          id: `pay-${person.id}-${item.rank}`,
          scheduleId: id,
          learnerId: person.id,
          amount: item.amount,
          paidOn: addDays(item.due, -Math.floor(random() * 4)),
          method: METHODS[Math.floor(random() * METHODS.length)],
          reference: `TX-${String(Math.floor(random() * 900000) + 100000)}`,
          receipt: `REC-${TODAY.getFullYear()}-${String(receipt).padStart(4, '0')}`,
          recordedBy: 'stf-fin',
        })
      }
    }
  }
  return { schedules, payments: payments.sort((a, b) => b.paidOn - a.paidOn) }
}

/* ---------- Demandes d'information et préinscriptions ---------- */
export const LEAD_STATUSES = [
  { id: 'nouvelle', label: 'Nouvelle', tone: 'accent' },
  { id: 'a-contacter', label: 'À contacter', tone: 'warning' },
  { id: 'en-echange', label: 'En échange', tone: 'info' },
  { id: 'preinscrite', label: 'Préinscrite', tone: 'info' },
  { id: 'acceptee', label: 'Acceptée', tone: 'success' },
  { id: 'en-attente', label: 'En attente', tone: 'neutral' },
  { id: 'refusee', label: 'Refusée', tone: 'neutral' },
  { id: 'convertie', label: 'Convertie', tone: 'success' },
]

const lead = (id, name, courseSlug, channel, createdOffset, status, notes = []) => ({
  id,
  name,
  courseSlug,
  channel,
  createdAt: at(day(createdOffset), '10:20'),
  status,
  phone: `+221 76 000 ${id.slice(-2)} ${String(name.length * 3).padStart(2, '0')}`,
  ownerId: status === 'nouvelle' ? null : 'stf-fin',
  history: [
    {
      at: at(day(createdOffset), '10:20'),
      by: null,
      text: channel === 'Site web' ? 'Préinscription reçue depuis le site.' : `Demande reçue (${channel}).`,
    },
    ...notes.map(([offset, text]) => ({ at: at(day(offset), '15:00'), by: 'stf-fin', text })),
  ],
})

const LEADS = [
  lead('ld-01', 'Saliou Ndiaye', 'developpement-web', 'Site web', 0, 'nouvelle'),
  lead('ld-02', 'Adja Diop', 'infographie-design-numerique', 'Site web', -1, 'nouvelle'),
  lead('ld-03', 'Malick Faye', 'cours-de-renforcement', 'WhatsApp', -1, 'nouvelle'),
  lead('ld-04', 'Fatoumata Bâ', 'developpement-web', 'Facebook', -3, 'a-contacter', [
    [-2, 'Appel sans réponse, rappeler en fin de journée.'],
  ]),
  lead('ld-05', 'Bamba Sène', 'informatique-outils-numeriques', 'Bouche-à-oreille', -4, 'a-contacter'),
  lead('ld-06', 'Ndeye Coumba Lo', 'developpement-web', 'Site web', -6, 'en-echange', [
    [-5, 'Échange téléphonique : souhaite le format hybride, disponible après 16 h.'],
  ]),
  lead('ld-07', 'Assane Mbodj', 'initiation-au-numerique', 'Appel', -7, 'en-echange', [
    [-6, 'Pour sa mère, 62 ans : initiation en présentiel.'],
  ]),
  lead('ld-08', 'Khadidiatou Ka', 'developpement-web', 'Site web', -9, 'preinscrite', [[-8, 'Dossier complet, en attente d’étude.']]),
  lead('ld-09', 'Omar Sy', 'infographie-design-numerique', 'Facebook', -11, 'preinscrite'),
  lead('ld-10', 'Aminata Diédhiou', 'developpement-web', 'Site web', -14, 'acceptee', [
    [-12, 'Admission acceptée pour la session de début d’année.'],
    [-11, 'Conditions financières envoyées.'],
  ]),
  lead('ld-11', 'Ibou Ndao', 'informatique-outils-numeriques', 'WhatsApp', -16, 'en-attente', [
    [-15, 'Session complète : placé en attente de la prochaine session.'],
  ]),
  lead('ld-12', 'Sophie Mendy', 'developpement-web', 'Site web', -19, 'convertie', [
    [-17, 'Inscription confirmée, frais d’inscription réglés.'],
  ]),
  lead('ld-13', 'Djibril Sarr', 'infographie-design-numerique', 'Bouche-à-oreille', -22, 'convertie'),
  lead('ld-14', 'Awa Kâ', 'cours-de-renforcement', 'Site web', -25, 'refusee', [[-24, 'Besoin hors périmètre (cours de mathématiques).']]),
  lead('ld-15', 'Mbaye Dieng', 'developpement-web', 'Facebook', -29, 'convertie'),
]

/* ---------- Alertes de décrochage (cahier des charges §8.6) ---------- */
const ALERTS = [
  {
    id: 'alt-moussa',
    learnerId: 'l-moussa',
    promotionId: 'dw-b',
    level: 'eleve',
    status: 'ouverte',
    createdAt: at(day(-2), '19:00'),
    signals: ['Absent à 4 des 6 dernières séances', 'Projet « site vitrine » non rendu', 'Mensualité 3 en retard'],
    log: [{ at: at(day(-2), '19:00'), by: 'trn-diagne', text: 'Signalé par le formateur : ne répond plus aux messages du groupe.' }],
  },
  {
    id: 'alt-khady',
    learnerId: 'l-khady',
    promotionId: 'io-a',
    level: 'modere',
    status: 'en-suivi',
    createdAt: at(day(-6), '18:40'),
    signals: ['Retards répétés', 'Exercice « budget prévisionnel » non rendu'],
    log: [
      { at: at(day(-6), '18:40'), by: 'trn-toure', text: 'Arrive souvent après le début de la séance.' },
      {
        at: at(day(-4), '12:00'),
        by: 'stf-ped',
        text: 'Échange avec Khady : horaires de cours au lycée. Proposition de rattrapage le samedi.',
      },
    ],
  },
  {
    id: 'alt-pape',
    learnerId: 'l-pape',
    promotionId: 'inf-a',
    level: 'modere',
    status: 'ouverte',
    createdAt: at(day(-1), '18:45'),
    signals: ['2 absences cette semaine', 'Mensualité 1 en retard'],
    log: [{ at: at(day(-1), '18:45'), by: 'trn-ndiaye', text: 'Absences non justifiées ; semblait démotivé la semaine dernière.' }],
  },
]

/* ---------- Attestations (promotion clôturée Dev Web A) ---------- */
const CERTIFICATES = [
  {
    learnerId: 'l-yacine',
    attendanceRate: 0.96,
    evaluationsDone: 6,
    evaluationsTotal: 6,
    programDone: true,
    status: 'delivree',
    reference: `ETA-DW-${TODAY.getFullYear()}-0007`,
    issuedOn: day(-9),
  },
  {
    learnerId: 'l-daouda',
    attendanceRate: 0.91,
    evaluationsDone: 6,
    evaluationsTotal: 6,
    programDone: true,
    status: 'delivree',
    reference: `ETA-DW-${TODAY.getFullYear()}-0008`,
    issuedOn: day(-9),
  },
  { learnerId: 'l-ramatoulaye', attendanceRate: 0.94, evaluationsDone: 6, evaluationsTotal: 6, programDone: true, status: 'eligible' },
  { learnerId: 'l-fallou', attendanceRate: 0.88, evaluationsDone: 6, evaluationsTotal: 6, programDone: true, status: 'eligible' },
  { learnerId: 'l-mamediarra', attendanceRate: 0.83, evaluationsDone: 5, evaluationsTotal: 6, programDone: true, status: 'incomplet' },
  { learnerId: 'l-ismaila', attendanceRate: 0.41, evaluationsDone: 2, evaluationsTotal: 6, programDone: false, status: 'interrompu' },
]

/* ---------- Annonces ---------- */
const ANNOUNCEMENTS = [
  {
    id: 'ann-1',
    promotionId: 'dw-b',
    authorId: 'trn-diagne',
    at: at(day(-1), '18:45'),
    title: 'Atelier de soutien JavaScript samedi',
    body: 'Un atelier facultatif est proposé samedi de 10 h à 12 h en salle 1 pour reprendre les événements et le DOM. Apportez vos questions.',
  },
  {
    id: 'ann-2',
    promotionId: null,
    authorId: 'stf-ped',
    at: at(day(-4), '09:00'),
    title: 'Horaires d’accueil pendant les fêtes',
    body: 'L’accueil reste ouvert de 16 h à 19 h. Les séances sont maintenues selon votre planning, sauf annonce contraire.',
  },
]

/** État initial complet du prototype (copié dans le magasin de démonstration). */
export function createInitialState() {
  const { schedules, payments } = buildBilling()
  return {
    seances: buildSeances(),
    assignments: buildAssignments(),
    schedules,
    payments,
    leads: LEADS,
    alerts: ALERTS,
    certificates: CERTIFICATES,
    announcements: ANNOUNCEMENTS,
  }
}

export const PAYMENT_METHODS = METHODS
