import { lazy } from 'react'
import { db } from '../../core/db/db'
import { getSettings } from '../../core/db/repo'
import { formatDayMonth } from '../../core/i18n/format'
import { openModuleSheet } from '../../core/modules/lights'
import type { DayMark, ModuleContext, ModuleLight, TimelineItem } from '../../core/modules/types'
import { clockMoment, dayKeyToDate, eachDayKey, toDayKey, type DayKey } from '../../core/time'
import { cycleDaysBetween, endPeriod, getCycleDay, loadCycle, removePeriod, saveCycleDay, startPeriod } from './data/repo'
import { dayMark } from './domain/cycle'
import { tw as t } from './i18n'
import { matchCycle } from './nlp'
import { symptomLabel } from './symptoms'
import { cycleBand, markLabel } from './view'

const sheets = () => import('./ui/sheets')
const NOON = 12 * 60

const realToday = (ctx: ModuleContext) => toDayKey(ctx.now, ctx.settings.dayStartMinutes)

async function today(): Promise<DayKey> {
  const { dayStartMinutes } = await getSettings(db)
  return toDayKey(Date.now(), dayStartMinutes)
}

/** When a cycle record shows in the day's timeline: its real moment if made that day, else noon. */
const momentOf = (day: DayKey, created: number, dayStart: number) =>
  toDayKey(created, dayStart) === day ? created : clockMoment(day, NOON, dayStart)

export const light: ModuleLight = {
  widgets: [{ type: 'cycle.today', sizes: ['S', 'M'], defaultSize: 'M', component: lazy(() => import('./ui/CycleWidget')) }],
  quickActions: [
    {
      id: 'cycle.start',
      label: () => t('quick.start'),
      run: async () => {
        const day = await today()
        const r = await startPeriod(db, day)
        return r ? { message: t('started', { date: formatDayMonth(dayKeyToDate(day)) }), undo: r.undo } : { message: t('already') }
      },
    },
    {
      id: 'cycle.end',
      label: () => t('quick.end'),
      run: async () => {
        const day = await today()
        const r = await endPeriod(db, day)
        return r ? { message: t('ended', { date: formatDayMonth(dayKeyToDate(day)) }), undo: r.undo } : { message: t('noRunning') }
      },
    },
    { id: 'cycle.day', label: () => t('quick.day'), run: async () => openModuleSheet('cycle', 'day', {}) },
  ],
  nlpMatchers: [matchCycle],
  dial: async (ctx) => {
    const { prediction: p } = await loadCycle(ctx.db, realToday(ctx))
    const cycle = cycleBand(p)
    if (!cycle || !p.cycleDay) return {}
    return { cycle, summary: p.phase ? t('dialPhase', { day: p.cycleDay, phase: t(`phases.${p.phase}`) }) : t('dial', { day: p.cycleDay }) }
  },
  timeline: async (ctx) => {
    const { periods } = await loadCycle(ctx.db, ctx.dayKey)
    const dayStart = ctx.settings.dayStartMinutes
    const items: TimelineItem[] = []
    for (const p of periods) {
      if (p.startDayKey === ctx.dayKey)
        items.push({
          id: `cycle:start:${p.id}`,
          moduleId: 'cycle',
          at: momentOf(ctx.dayKey, p.createdAt, dayStart),
          title: t('timeline.start'),
          remove: () => removePeriod(db, p.id),
          edit: { sheet: 'period', props: { id: p.id } },
        })
      if (p.endDayKey === ctx.dayKey)
        items.push({
          id: `cycle:end:${p.id}`,
          moduleId: 'cycle',
          at: momentOf(ctx.dayKey, p.updatedAt, dayStart),
          title: t('timeline.end'),
          edit: { sheet: 'period', props: { id: p.id } },
        })
    }
    const day = await getCycleDay(ctx.db, ctx.dayKey)
    if (day) {
      const detail = [day.flow ? t(`flows.${day.flow}`) : null, ...day.symptoms.map(symptomLabel)].filter(Boolean).join(' · ')
      items.push({
        id: `cycle:day:${day.id}`,
        moduleId: 'cycle',
        at: momentOf(ctx.dayKey, day.updatedAt, dayStart),
        title: t('timeline.day'),
        detail,
        remove: () => saveCycleDay(db, ctx.dayKey, { symptoms: [] }),
        edit: { sheet: 'day', props: { dayKey: ctx.dayKey } },
      })
    }
    return items
  },
  dayMarks: async (ctx, from, to) => {
    const now = realToday(ctx)
    const [{ prediction, periods }, days] = await Promise.all([loadCycle(ctx.db, now), cycleDaysBetween(ctx.db, from, to)])
    const spotting = new Set(days.filter((d) => d.flow === 'spotting').map((d) => d.dayKey))
    const out = new Map<DayKey, DayMark>()
    for (const day of eachDayKey(from, to)) {
      const mark = dayMark(prediction, periods, spotting, day, now)
      if (mark.tone || mark.marker) out.set(day, { ...mark, label: markLabel(mark) })
    }
    return out
  },
  sheets: {
    day: lazy(() => sheets().then((m) => ({ default: m.CycleDaySheet }))),
    period: lazy(() => sheets().then((m) => ({ default: m.PeriodSheet }))),
    settings: lazy(() => sheets().then((m) => ({ default: m.CycleSettingsSheet }))),
  },
  insights: lazy(() => import('./ui/CycleInsights')),
}
