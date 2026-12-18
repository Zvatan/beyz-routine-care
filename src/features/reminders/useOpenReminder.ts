import { useNavigate } from 'react-router'
import { db } from '../../core/db/db'
import { openModuleSheet } from '../../core/modules/lights'
import { setReminderState } from '../../core/reminders/engine'
import type { ReminderOccurrence } from '../../core/reminders/types'

/** Opening a reminder counts as acting on it. */
export function useOpenReminder() {
  const navigate = useNavigate()
  return (o: ReminderOccurrence) => {
    void setReminderState(db, o, 'done')
    if (o.sheet) openModuleSheet(o.sheet.moduleId, o.sheet.sheet, o.sheet.props)
    else if (o.route) navigate(o.route)
  }
}
