import { useTranslation } from 'react-i18next'
import { Page } from '../../design/components/Page'
import { SectionTitle } from '../../design/components/SectionTitle'
import { Skeleton } from '../../design/components/Skeleton'
import { BasicsFields, GoalsField, NameField, RhythmFields } from './ProfileFields'
import { useProfile } from './profileData'

/** Bilgilerim (PRD M01 acceptance): every onboarding answer stays editable here; every field optional. */
export function ProfileEditScreen() {
  const { t } = useTranslation()
  const profile = useProfile()
  return (
    <Page title={t('me.title')} variant="sub" backLabel={t('profile.title')} backTo="/profile">
      <p className="rounded-sm bg-lavender-fill px-4 py-3 text-subhead text-lavender-ink">{t('me.privacy')}</p>
      {!profile ? (
        <Skeleton />
      ) : (
        <>
          <div className="rounded-md bg-surface p-4">
            <NameField profile={profile} />
          </div>
          <section aria-labelledby="me-basics" className="flex flex-col gap-2">
            <SectionTitle id="me-basics">{t('me.basics')}</SectionTitle>
            <BasicsFields profile={profile} />
          </section>
          <section aria-labelledby="me-rhythm" className="flex flex-col gap-2">
            <SectionTitle id="me-rhythm">{t('me.rhythm')}</SectionTitle>
            <RhythmFields profile={profile} />
          </section>
          <section aria-labelledby="me-goals" className="flex flex-col gap-2">
            <SectionTitle id="me-goals">{t('me.goals')}</SectionTitle>
            <GoalsField profile={profile} />
          </section>
        </>
      )}
    </Page>
  )
}
