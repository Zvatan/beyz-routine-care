import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import type { TaskRecord } from '../../../core/db/types'
import type { DayKey } from '../../../core/time'
import { toast } from '../../../design/components/toast'
import { completeTask, removeTaskTree, snoozeTask } from '../data/repo'
import { NS } from '../i18n'
import { dayLabel } from './format'

/** Complete, snooze and delete with the toast and undo every list of tasks shares. */
export function useTaskActions(today: DayKey) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const undoAction = (undo: () => Promise<void>) => ({
    label: tc('common.undo'),
    onPress: () => void undo(),
  })
  return {
    complete: async (task: TaskRecord) => {
      const r = await completeTask(db, task.id)
      if (!r) return
      toast(r.nextDue ? t('toast.completedNext', { date: dayLabel(r.nextDue, today) }) : t('toast.completed'), {
        action: undoAction(r.undo),
      })
    },
    snooze: async (task: TaskRecord) => {
      const r = await snoozeTask(db, task.id, today)
      if (r)
        toast(t('toast.snoozed', { date: dayLabel(r.to, today) }), {
          action: undoAction(r.undo),
        })
    },
    remove: async (task: TaskRecord) => {
      const undo = await removeTaskTree(db, task.id)
      toast(t('toast.deleted'), { action: undoAction(undo) })
    },
  }
}
