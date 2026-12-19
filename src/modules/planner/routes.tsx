import { Navigate } from 'react-router'
import './i18n'

/** `#/m/planner` opens the planner where it lives: the calendar's day view (PRD §5.1 "Takvim … planlayıcı"). */
export function Screen() {
  return <Navigate to="/calendar?view=day" replace />
}
