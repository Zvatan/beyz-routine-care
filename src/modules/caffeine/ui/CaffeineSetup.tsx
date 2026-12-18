import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { openModuleSheet } from '../../../core/modules/lights'
import { Button } from '../../../design/components/Button'
import { ensureDrinks, listDrinks } from '../data/repo'
import { NS } from '../i18n'

/** Onboarding: the usual drinks (PRD M01 step 8), with sourced caffeine values the user may change. */
export default function CaffeineSetup() {
  const { t } = useTranslation(NS)
  useEffect(() => {
    void ensureDrinks(db)
  }, [])
  const drinks = useLiveQuery(() => listDrinks(db), [])
  return (
    <section aria-label={t('setup.title')} className="flex flex-col gap-3 rounded-md bg-sand-fill p-4">
      <span className="text-headline text-ink">{t('setup.title')}</span>
      <p className="text-subhead text-ink-2">{t('setup.body')}</p>
      <ul className="flex flex-wrap gap-2">
        {drinks?.map((d) => (
          <li key={d.id} className="rounded-full bg-surface px-3 py-1.5 text-subhead text-sand-ink">
            {d.name} · {t('mg', { value: d.mgPerServing })}
          </li>
        ))}
      </ul>
      <Button variant="secondary" className="self-start" onClick={() => openModuleSheet('caffeine', 'drinks')}>
        {t('setup.edit')}
      </Button>
    </section>
  )
}
