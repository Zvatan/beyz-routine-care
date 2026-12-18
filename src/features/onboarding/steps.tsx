import { useLiveQuery } from 'dexie-react-hooks'
import { BellOff, HardDriveDownload, ShieldCheck, type LucideIcon } from 'lucide-react'
import { Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../core/db/db'
import { MODULES } from '../../core/modules/registry'
import { getEnabledModuleIds, matchPreset, presetModules, setEnabledModules, setModuleConfig, setModuleEnabled } from '../../core/modules/repo'
import type { ModuleGroup } from '../../core/modules/types'
import { useModuleLights } from '../../core/modules/lights'
import { Field, SelectInput, TextInput } from '../../design/components/Field'
import { ListGroup, ListRow } from '../../design/components/ListGroup'
import { SegmentedControl } from '../../design/components/SegmentedControl'
import { Toggle } from '../../design/components/Toggle'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { MODULE_ICONS } from '../../design/moduleIcons'

const GROUPS: ModuleGroup[] = ['health', 'planning', 'reflection']
type Preset = 'all' | 'health' | 'planning' | 'custom'

/** Step 3: presets plus grouped switches; written at once, so later steps follow the choice. */
export function ModulesStep() {
  const { t } = useTranslation()
  const enabled = useLiveQuery(() => getEnabledModuleIds(db), [])
  const preset: Preset = enabled ? (matchPreset(enabled) ?? 'custom') : 'health'
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-footnote font-semibold text-ink-2">{t('onboarding.modules.presetLabel')}</span>
        <SegmentedControl<Preset>
          label={t('onboarding.modules.presetLabel')}
          value={preset}
          onChange={(p) => {
            if (p !== 'custom') void setEnabledModules(db, presetModules(p))
          }}
          options={(['all', 'health', 'planning', 'custom'] as const).map((p) => ({ value: p, label: t(`onboarding.modules.presets.${p}`) }))}
        />
      </div>
      {GROUPS.map((group) => (
        <ListGroup key={group} header={t(`modules.groups.${group}`)}>
          {MODULES.filter((m) => m.group === group).map((m) => (
            <ListRow
              key={m.id}
              icon={MODULE_ICONS[m.icon]}
              family={m.family}
              title={t(`modules.names.${m.id}`)}
              subtitle={t(`modules.descriptions.${m.id}`)}
              control={<Toggle checked={enabled?.has(m.id) ?? false} disabled={!enabled} onChange={(on) => void setModuleEnabled(db, m.id, on)} />}
            />
          ))}
        </ListGroup>
      ))}
    </div>
  )
}

const REGULARITIES = ['regular', 'somewhat', 'irregular', 'unknown'] as const

/** Step 7 (cycle on): what the cycle module needs to start, stored in `modules.cycle.config`, with the fixed warning. */
export function CycleStep() {
  const { t } = useTranslation()
  const config = useLiveQuery(async () => (await db.modules.get('cycle'))?.config ?? {}, [])
  const [period, setPeriod] = useState<string | null>(null)
  const [cycle, setCycle] = useState<string | null>(null)
  if (!config) return null
  const save = (patch: Record<string, unknown>) => void setModuleConfig(db, 'cycle', patch)
  const num = (v: unknown) => (typeof v === 'number' ? String(v) : '')
  const commit = (key: 'avgPeriodLength' | 'avgCycleLength', raw: string, min: number, max: number) => {
    const n = Number(raw)
    save({ [key]: Number.isInteger(n) && n >= min && n <= max ? n : undefined })
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-sm bg-rose-fill px-4 py-3 text-subhead text-rose-ink">{t('onboarding.cycle.warning')}</p>
      <div className="flex flex-col gap-4 rounded-md bg-surface p-4">
        <Field label={t('onboarding.cycle.lastStart')}>
          {(id) => <TextInput id={id} type="date" value={typeof config.lastPeriodStart === 'string' ? config.lastPeriodStart : ''} onChange={(e) => save({ lastPeriodStart: e.currentTarget.value || undefined })} />}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('onboarding.cycle.periodLength')}>
            {(id) => (
              <TextInput
                id={id}
                inputMode="numeric"
                maxLength={2}
                value={period ?? num(config.avgPeriodLength)}
                onChange={(e) => setPeriod(e.currentTarget.value.replace(/\D/g, ''))}
                onBlur={() => period !== null && commit('avgPeriodLength', period, 1, 15)}
                className="tabular"
              />
            )}
          </Field>
          <Field label={t('onboarding.cycle.cycleLength')}>
            {(id) => (
              <TextInput
                id={id}
                inputMode="numeric"
                maxLength={2}
                value={cycle ?? num(config.avgCycleLength)}
                onChange={(e) => setCycle(e.currentTarget.value.replace(/\D/g, ''))}
                onBlur={() => cycle !== null && commit('avgCycleLength', cycle, 15, 90)}
                className="tabular"
              />
            )}
          </Field>
        </div>
        <Field label={t('onboarding.cycle.regularity')}>
          {(id) => (
            <SelectInput id={id} value={typeof config.regularity === 'string' ? config.regularity : ''} onChange={(e) => save({ regularity: e.currentTarget.value || undefined })}>
              <option value="">—</option>
              {REGULARITIES.map((r) => (
                <option key={r} value={r}>
                  {t(`onboarding.cycle.regularities.${r}`)}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
      </div>
      <ul className="list-group overflow-hidden rounded-md bg-surface">
        <ListRow
          title={t('onboarding.cycle.hormonal')}
          control={<Toggle checked={config.hormonalContraception === true} onChange={(on) => save({ hormonalContraception: on })} />}
        />
      </ul>
    </div>
  )
}

/** Step 8: each enabled module's own setup section (water goal, usual drinks…). */
export function SetupStep() {
  const { lights } = useModuleLights()
  const sections = [...lights].flatMap(([id, l]) => (l.setup ? [{ id, Setup: l.setup }] : []))
  return (
    <div className="flex flex-col gap-4">
      {sections.map(({ id, Setup }) => (
        <Suspense key={id} fallback={null}>
          <Setup />
        </Suspense>
      ))}
    </div>
  )
}

function Fact({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <li className="flex gap-3 rounded-md bg-surface p-4">
      <Icon aria-hidden size={ICON_SIZE.l} strokeWidth={ICON_STROKE} className="shrink-0 text-accent" />
      <span className="text-callout text-ink">{text}</span>
    </li>
  )
}

/** Step 9: honest expectations — reminders only while open, data only on this device. */
export function ExpectationsStep() {
  const { t } = useTranslation()
  return (
    <ul className="flex flex-col gap-3">
      <Fact icon={BellOff} text={t('onboarding.expectations.reminders')} />
      <Fact icon={HardDriveDownload} text={t('onboarding.expectations.backup')} />
      <Fact icon={ShieldCheck} text={t('onboarding.expectations.storage')} />
    </ul>
  )
}
