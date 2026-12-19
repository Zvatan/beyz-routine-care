import { lazy } from 'react'
import { db } from '../../core/db/db'
import { dayKeysWithRows } from '../../core/db/repo'
import { formatDuration, formatTime } from '../../core/i18n/format'
import type { DayKey } from '../../core/time'
import type { ModuleLight } from '../../core/modules/types'
import { ongoing, removeSession, sessionsBetween, sessionsOfDay, startSleep, wakeUp } from './data/repo'
import { sleepDurationMin } from './domain/sleep'
import { tw as t } from './i18n'
import { matchSleep } from './nlp'

type SheetModule = typeof import('./ui/sheets')
const fromSheets = <K extends keyof SheetModule>(name: K) =>
  lazy(() => import('./ui/sheets').then((m) => ({ default: m[name] as SheetModule['SleepEntrySheet'] })))

/** Whether a session is running — the quick action's label must be synchronous. */
const live = { sleeping: false }
void ongoing(db).then((s) => {
  live.sleeping = !!s
})

export const light: ModuleLight = {
  widgets: [{ type: 'sleep.lastNight', sizes: ['S', 'M'], defaultSize: 'S', component: lazy(() => import('./ui/SleepWidget')) }],
  quickActions: [
    {
      id: 'sleep.toggle',
      label: () => (live.sleeping ? t('wakeUp') : t('startSleep')),
      run: async () => {
        if (await ongoing(db)) {
          const done = await wakeUp(db)
          live.sleeping = false
          return done ? { message: t('ended', { duration: formatDuration(sleepDurationMin(done.session) ?? 0) }), undo: done.undo } : undefined
        }
        const { undo } = await startSleep(db)
        live.sleeping = true
        return { message: t('started'), undo }
      },
    },
  ],
  nlpMatchers: [matchSleep],
  dial: async (ctx) => {
    const [sessions, running] = await Promise.all([sessionsOfDay(ctx.db, ctx.dayKey), ongoing(ctx.db)])
    const done = sessions.filter((s) => s.end !== null)
    const sleep = [...done, ...(running ? [running] : [])].map((s) => ({ start: s.start, end: s.end ?? ctx.now }))
    const night = done.filter((s) => s.type === 'night').at(-1)
    return {
      sleep,
      summary: night
        ? t('dial', { start: formatTime(night.start), end: formatTime(night.end ?? night.start), duration: formatDuration(sleepDurationMin(night) ?? 0) })
        : undefined,
    }
  },
  timeline: async (ctx) =>
    (await sessionsOfDay(ctx.db, ctx.dayKey)).map((s) => ({
      id: `sleep:${s.id}`,
      moduleId: 'sleep' as const,
      at: s.end ?? s.start,
      title: t(`types.${s.type}`),
      detail: s.end === null ? t('sleeping') : `${t('range', { start: formatTime(s.start), end: formatTime(s.end) })} · ${formatDuration(sleepDurationMin(s) ?? 0)}`,
      remove: () => removeSession(db, s.id),
      edit: { sheet: 'entry', props: { id: s.id } },
    })),
  checkinSteps: [
    { id: 'sleep.lastNight', kind: 'morning', order: 10, component: lazy(() => import('./ui/sheets').then((m) => ({ default: m.SleepCheckinStep }))) },
  ],
  calendarDays: (ctx, from, to) => dayKeysWithRows(ctx.db.sleepSessions, from, to),
  agenda: async (ctx, from, to) =>
    (await sessionsBetween(ctx.db, from, to)).flatMap((s) =>
      s.end === null ? [] : [{ id: `sleep:${s.id}`, moduleId: 'sleep' as const, dayKey: s.dayKey, start: s.start, end: s.end, title: t(`types.${s.type}`), kind: 'sleep' as const, edit: { sheet: 'entry', props: { id: s.id } } }],
    ),
  metrics: {
    minutes: {
      unit: 'dk',
      label: () => t('metrics.minutes'),
      daily: async (d, from, to) => {
        const out = new Map<DayKey, number>()
        for (const s of await sessionsBetween(d, from, to)) {
          const min = s.type === 'night' ? sleepDurationMin(s) : null
          if (min !== null) out.set(s.dayKey, (out.get(s.dayKey) ?? 0) + min)
        }
        return out
      },
    },
  },
  sheets: {
    entry: fromSheets('SleepEntrySheet'),
    usual: fromSheets('UsualTimesSheet'),
  },
  insights: lazy(() => import('./ui/SleepWeek')),
}
