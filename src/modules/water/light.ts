import { lazy } from 'react'
import { db } from '../../core/db/db'
import { dayKeysWithRows } from '../../core/db/repo'
import { formatVolume } from '../../core/i18n/format'
import type { ModuleContext, ModuleLight } from '../../core/modules/types'
import { occurrenceId, type ReminderOccurrence } from '../../core/reminders/types'
import { dayKeyToDate, parseClock } from '../../core/time'
import { addWater, dailyTotals, dayLogs, defaultContainer, ensureContainers, goalFor, listContainers, removeWater } from './data/repo'
import { tw as t } from './i18n'
import { containerSizes, matchWater } from './nlp'


/** Keeps the synchronous NLP matcher and quick-action label in step with the stored containers. */
export async function refreshContainerCache(): Promise<void> {
  await ensureContainers(db)
  const all = await listContainers(db)
  const def = all.find((c) => c.isDefault) ?? all[0]
  containerSizes.glass = def?.amountMl ?? 200
  containerSizes.bottle = all.find((c) => c.amountMl >= 500)?.amountMl ?? 500
}
void refreshContainerCache()

type SheetModule = typeof import('./ui/sheets')
const sheet = (name: keyof SheetModule) => lazy(() => import('./ui/sheets').then((m) => ({ default: m[name] })))

async function reminders(ctx: ModuleContext): Promise<ReminderOccurrence[]> {
  const every = ctx.settings.water.reminderIntervalMin
  if (!every) return []
  const [profile, goal, logs] = await Promise.all([db.profile.get('profile'), goalFor(ctx.db, ctx.dayKey), dayLogs(ctx.db, ctx.dayKey)])
  if (logs.reduce((s, l) => s + l.amountMl, 0) >= goal.goalMl) return []
  const wake = parseClock(profile?.usualSleep?.wake ?? '08:00')
  const bed = parseClock(profile?.usualSleep?.bedtime ?? '22:00')
  const end = bed > wake ? bed : bed + 1440
  const day = dayKeyToDate(ctx.dayKey)
  const out: ReminderOccurrence[] = []
  for (let m = wake + every; m < end; m += every) {
    const scheduledAt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, m).getTime()
    out.push({
      id: occurrenceId('water', 'interval', scheduledAt),
      moduleId: 'water',
      refId: 'interval',
      scheduledAt,
      category: 'water',
      title: t('reminder'),
      sheet: { moduleId: 'water', sheet: 'add' },
    })
  }
  return out
}

export const light: ModuleLight = {
  widgets: [
    {
      type: 'water.today',
      sizes: ['S', 'M'],
      defaultSize: 'S',
      component: lazy(() => import('./ui/WaterWidget')),
    },
  ],
  quickActions: [
    {
      id: 'water.default',
      label: () => t('quick', { amount: formatVolume(containerSizes.glass) }),
      run: async () => {
        const c = await defaultContainer(db)
        const amount = c?.amountMl ?? containerSizes.glass
        const { undo } = await addWater(db, amount, { source: 'quickAdd', containerId: c?.id })
        return { message: t('added', { amount: formatVolume(amount) }), undo }
      },
    },
  ],
  nlpMatchers: [matchWater],
  dial: async (ctx) => {
    const [logs, goal] = await Promise.all([dayLogs(ctx.db, ctx.dayKey), goalFor(ctx.db, ctx.dayKey)])
    const ml = logs.reduce((s, l) => s + l.amountMl, 0)
    return { water: { ml, goalMl: goal.goalMl }, summary: t('dial', { amount: formatVolume(ml), goal: formatVolume(goal.goalMl) }) }
  },
  timeline: async (ctx) =>
    (await dayLogs(ctx.db, ctx.dayKey)).map((l) => ({
      id: `water:${l.id}`,
      moduleId: 'water' as const,
      at: l.at,
      title: t('title'),
      detail: formatVolume(l.amountMl),
      remove: () => removeWater(db, l.id),
      edit: { sheet: 'edit', props: { id: l.id } },
    })),
  reminders,
  setup: lazy(() => import('./ui/WaterSetup')),
  sheets: {
    add: sheet('AddWaterSheet'),
    edit: sheet('EditWaterSheet'),
    goal: sheet('GoalSheet'),
    containers: sheet('ContainersSheet'),
  },
  insights: lazy(() => import('./ui/WaterWeek')),
  calendarDays: (ctx, from, to) => dayKeysWithRows(ctx.db.waterLogs, from, to),
  metrics: {
    ml: {
      unit: 'ml',
      label: () => t('metrics.ml'),
      daily: async (d, from, to) => new Map((await dailyTotals(d, from, to)).flatMap((r) => (r.ml === null ? [] : [[r.dayKey, r.ml] as const]))),
    },
    goalPercent: {
      unit: '%',
      label: () => t('metrics.goalPercent'),
      daily: async (d, from, to) =>
        new Map((await dailyTotals(d, from, to)).flatMap((r) => (r.ml === null ? [] : [[r.dayKey, Math.round((r.ml / r.goalMl) * 100)] as const]))),
    },
  },
  actions: {
    // A routine step "1 bardak su" (PRD M05): returns the log id so unticking the step removes exactly this log
    addLog: {
      run: async (payload) => {
        const amount = typeof payload.amountMl === 'number' ? payload.amountMl : containerSizes.glass
        return (await addWater(db, amount, { source: 'routine' })).id
      },
      revert: async (id) => {
        await removeWater(db, id)
      },
    },
  },
}
