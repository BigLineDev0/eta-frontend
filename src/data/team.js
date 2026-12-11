import aliou from '@/assets/images/equipes/aliou.webp'
import assane from '@/assets/images/equipes/assane.webp'
import mamadou from '@/assets/images/equipes/mamadou.webp'
import mohamed from '@/assets/images/equipes/mohamed.webp'

/**
 * Équipe présentée sur la page À propos.
 * Portraits recadrés en 4:5 depuis src/assets/images/equipes/ (fichiers d'origine conservés).
 */
export const TEAM = [
  {
    id: 'aliou-diallo',
    name: 'Aliou DIALLO',
    role: 'Développeur fullstack & IA',
    status: 'Membre fondateur',
    photo: aliou,
  },
  {
    id: 'assane-ka',
    name: 'Assane KA',
    role: 'Développeur fullstack',
    status: 'Membre fondateur',
    photo: assane,
  },
  {
    id: 'mamadou-faye',
    name: 'Mamadou FAYE',
    role: 'Développeur full-stack web & mobile',
    status: 'Lead Tech',
    photo: mamadou,
  },
  {
    id: 'mohamed-ndong',
    name: 'Mohamed NDONG',
    role: 'UI/UX Designer',
    status: 'Formateur',
    photo: mohamed,
  },
]
