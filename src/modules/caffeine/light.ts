import { lazy } from 'react'
import { db } from '../../core/db/db'
import { dayKeysWithRows, getSettings } from '../../core/db/repo'
import { formatTime } from '../../core/i18n/format'
import type { ModuleLight } from '../../core/modules/types'
import { addCaffeine, dayLogs, ensureDrinks, listDrinks, removeCaffeine } from './data/repo'
import { dayTotalMg } from './domain/caffeine'
import { tw as t } from './i18n'
import { drinkCache, matchCaffeine } from './nlp'

/** Keeps the synchronous matcher and quick-action labels in step with the stored drinks and limit. */
export async function refreshDrinkCache(): Promise<void> {
  await ensureDrinks(db)
  const [drinks, settings] = await Promise.all([listDrinks(db), getSettings(db)])
  drinkCache.drinks = drinks
  drinkCache.dailyLimitMg = settings.caffeine.dailyLimitMg
}
void refreshDrinkCache()

const QUICK = ['turkishCoffee', 'blackTea', 'filterCoffee'] as const
const sheets = () => import('./ui/sheets')

export const light: ModuleLight = {
  widgets: [{ type: 'caffeine.today', sizes: ['S', 'M'], defaultSize: 'S', component: lazy(() => import('./ui/CaffeineWidget')) }],
  quickActions: QUICK.map((id) => ({
    id: `caffeine.${id}`,
    label: () => drinkCache.drinks.find((d) => d.id === id)?.name ?? t(`drinks.${id}`),
    run: async () => {
      await refreshDrinkCache()
      const drink = drinkCache.drinks.find((d) => d.id === id)
      if (!drink) return
      const r = await addCaffeine(db, drink, { source: 'quickAdd', dailyLimitMg: drinkCache.dailyLimitMg })
      const note = r.notes[0]
      return { message: note ? t(`notes.${note}`) : t('added', { name: drink.name, mg: r.mg }), undo: r.undo }
    },
  })),
  nlpMatchers: [matchCaffeine],
  dial: async (ctx) => {
    const logs = await dayLogs(ctx.db, ctx.dayKey)
    const mg = dayTotalMg(logs)
    return { markers: logs.map((l) => ({ at: l.at, kind: 'caffeine' as const })), summary: mg ? t('dial', { mg }) : undefined }
  },
  timeline: async (ctx) =>
    (await dayLogs(ctx.db, ctx.dayKey)).map((l) => ({
      id: `caffeine:${l.id}`,
      moduleId: 'caffeine' as const,
      at: l.at,
      title: l.name,
      detail: `${t('mg', { value: l.mg })} · ${formatTime(l.at)}`,
      remove: () => removeCaffeine(db, l.id),
      edit: { sheet: 'edit', props: { id: l.id } },
    })),
  calendarDays: (ctx, from, to) => dayKeysWithRows(ctx.db.caffeineLogs, from, to),
  sheets: {
    log: lazy(() => sheets().then((m) => ({ default: m.LogCaffeineSheet }))),
    edit: lazy(() => sheets().then((m) => ({ default: m.EditCaffeineSheet }))),
    drinks: lazy(() => sheets().then((m) => ({ default: m.DrinksSheet }))),
  },
  insights: lazy(() => import('./ui/CaffeineCharts')),
  setup: lazy(() => import('./ui/CaffeineSetup')),
}
