import { useLiveQuery } from 'dexie-react-hooks'
import { Bell, BookOpen, ChevronRight, Database, Info, LayoutGrid, SunMoon, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { db } from '../../core/db/db'
import { getMeta } from '../../core/db/repo'
import { formatDateTime } from '../../core/i18n/format'
import { trUpper } from '../../core/i18n/text'
import { getEnabledModuleIds } from '../../core/modules/repo'
import { Bloom } from '../../design/components/Bloom'
import { ListGroup, ListRow } from '../../design/components/ListGroup'
import { Page } from '../../design/components/Page'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'

export function ProfileScreen() {
  const { t } = useTranslation()
  const data = useLiveQuery(async () => {
    const [profile, enabled, lastBackupAt] = await Promise.all([
      db.profile.get('profile'),
      getEnabledModuleIds(db),
      getMeta(db, 'lastBackupAt'),
    ])
    return { name: profile?.displayName?.trim(), modules: enabled.size, lastBackupAt }
  }, [])

  const initial = data?.name ? trUpper(data.name.charAt(0)) : null

  return (
    <Page title={t('profile.title')}>
      <Link to="/profile/me" className="flex items-center gap-4 rounded-lg bg-lavender-fill p-4 transition-transform duration-base ease-spring active:scale-98">
        <Bloom className="size-18" fillClass="fill-accent">
          {initial ? (
            <span aria-hidden className="font-display text-title-1 text-on-accent">
              {initial}
            </span>
          ) : (
            <UserRound aria-hidden size={ICON_SIZE.xl} strokeWidth={ICON_STROKE} className="text-on-accent" />
          )}
        </Bloom>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="truncate font-display text-title-2 text-ink">{data?.name ?? t('profile.guest')}</h2>
          <p className="text-footnote text-ink-2">{data?.name ? t('me.edit') : t('profile.guestHint')}</p>
        </div>
        <ChevronRight aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="ms-auto shrink-0 text-lavender-ink" />
      </Link>

      <ListGroup header={t('profile.sections.app')}>
        <ListRow
          to="/profile/modules"
          icon={LayoutGrid}
          family="lavender"
          title={t('profile.items.modules')}
          subtitle={data?.modules ? t('profile.modulesOn', { count: data.modules }) : t('profile.modulesNone')}
        />
        <ListRow to="/profile/appearance" icon={SunMoon} family="sun" title={t('profile.items.appearance')} />
        <ListRow to="/profile/reminders" icon={Bell} family="sage" title={t('profile.items.reminders')} />
      </ListGroup>
      <ListGroup header={t('profile.sections.data')}>
        <ListRow
          to="/profile/data"
          icon={Database}
          family="sky"
          title={t('profile.items.data')}
          subtitle={
            typeof data?.lastBackupAt === 'number'
              ? t('profile.backupAt', { date: formatDateTime(data.lastBackupAt) })
              : t('profile.backupNever')
          }
        />
      </ListGroup>
      <ListGroup header={t('profile.sections.info')}>
        <ListRow to="/profile/sources" icon={BookOpen} family="sand" title={t('profile.items.sources')} />
        <ListRow to="/profile/about" icon={Info} family="rose" title={t('profile.items.about')} />
      </ListGroup>
    </Page>
  )
}
