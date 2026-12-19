import { lazy } from 'react'
import { db } from '../../core/db/db'
import { dayKeysWithRows } from '../../core/db/repo'
import { formatNumber } from '../../core/i18n/format'
import { openModuleSheet } from '../../core/modules/lights'
import type { ModuleLight } from '../../core/modules/types'
import { dayAverages, dayEntries, removeMood } from './data/repo'
import { tw as t } from './i18n'
import { matchMood } from './nlp'
import { level } from './ui/options'

const sheets = () => import('./ui/sheets')

export const light: ModuleLight = {
  widgets: [{ type: 'mood.today', sizes: ['S', 'M'], defaultSize: 'M', component: lazy(() => import('./ui/MoodWidget')) }],
  quickActions: [
    {
      id: 'mood.entry',
      label: () => t('quick'),
      run: async () => {
        openModuleSheet('mood', 'entry')
      },
    },
  ],
  nlpMatchers: [matchMood],
  dial: async (ctx) => {
    const avg = dayAverages(await dayEntries(ctx.db, ctx.dayKey))
    return { summary: avg.mood === null ? undefined : t('dial', { value: formatNumber(avg.mood) }) }
  },
  timeline: async (ctx) =>
    (await dayEntries(ctx.db, ctx.dayKey)).map((e) => ({
      id: `mood:${e.id}`,
      moduleId: 'mood' as const,
      at: e.at,
      title: t('short'),
      detail: [e.mood != null ? t(`moods.${level(e.mood)}`) : null, e.energy != null ? `${t('energy')}: ${t(`energies.${level(e.energy)}`)}` : null]
        .filter(Boolean)
        .join(' · '),
      remove: () => removeMood(db, e.id),
      edit: { sheet: 'entry', props: { id: e.id } },
    })),
  checkinSteps: [
    { id: 'mood.morningEnergy', kind: 'morning', order: 20, component: lazy(() => sheets().then((m) => ({ default: m.MorningEnergyStep }))) },
    { id: 'mood.morningMood', kind: 'morning', order: 30, component: lazy(() => sheets().then((m) => ({ default: m.MorningMoodStep }))) },
    { id: 'mood.evening', kind: 'evening', order: 10, component: lazy(() => sheets().then((m) => ({ default: m.EveningMoodStep }))) },
  ],
  calendarDays: (ctx, from, to) => dayKeysWithRows(ctx.db.moodEntries, from, to),
  sheets: { entry: lazy(() => sheets().then((m) => ({ default: m.MoodEntrySheet }))) },
  insights: lazy(() => import('./ui/MoodWeek')),
}
