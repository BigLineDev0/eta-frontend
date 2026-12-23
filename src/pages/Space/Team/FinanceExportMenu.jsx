import { ExportMenu } from '@/components/app/ExportMenu'
import { exportInstallments, exportPayments, exportRefunds } from '@/services/teamService'

/** Exports CSV des finances, limités à la session filtrée. Chaque export est inscrit au journal. */
export function FinanceExportMenu({ cohort }) {
  const items = [
    { id: 'payments', label: 'Paiements', run: () => exportPayments({ cohort }) },
    { id: 'installments', label: 'Échéanciers', run: () => exportInstallments({ cohort }) },
    { id: 'refunds', label: 'Remboursements', run: () => exportRefunds({ cohort }) },
  ]
  return <ExportMenu items={items} />
}
