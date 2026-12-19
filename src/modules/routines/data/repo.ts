import type { AppDB } from '../../../core/db/db'
import { isLive, restoreDeleted, softDelete } from '../../../core/db/repo'
import type { ModuleActionRef, RoutineRecord, RoutineRunRecord } from '../../../core/db/types'
import type { ModuleAction } from '../../../core/modules/types'
import type { Undo } from '../../../core/nlp/types'
import type { DayKey } from '../../../core/time'

export type RoutineDraft = Pick<RoutineRecord, 'name' | 'timeOfDay' | 'time' | 'days' | 'steps' | 'reminder'>

/** Finds the module action a linked step runs (the UI passes the enabled modules' actions in). */
export type ActionResolver = (ref: ModuleActionRef) => ModuleAction | undefined

export async function listRoutines(db: AppDB): Promise<RoutineRecord[]> {
  return (await db.routines.toArray()).filter((r) => isLive(r) && !r.archived).sort((a, b) => a.order - b.order)
}

export async function getRoutine(db: AppDB, id: string): Promise<RoutineRecord | undefined> {
  const r = await db.routines.get(id)
  return isLive(r) ? r : undefined
}

export async function saveRoutine(db: AppDB, { id: existing, ...draft }: RoutineDraft & { id?: string }): Promise<string> {
  const fields = {
    ...draft,
    name: draft.name.trim(),
    steps: draft.steps.filter((s) => s.text.trim()).map((s) => ({ ...s, text: s.text.trim() })),
  }
  if (existing) {
    await db.routines.update(existing, fields)
    return existing
  }
  const id = crypto.randomUUID()
  await db.routines.add({ id, ...fields, archived: false, order: Date.now() })
  return id
}

export async function removeRoutine(db: AppDB, id: string): Promise<Undo> {
  await softDelete(db.routines, id)
  return () => restoreDeleted(db.routines, id)
}

export async function runOf(db: AppDB, routineId: string, dayKey: DayKey): Promise<RoutineRunRecord | undefined> {
  const rows = await db.routineRuns.where('[routineId+dayKey]').equals([routineId, dayKey]).toArray()
  return rows.filter(isLive).at(0)
}

export async function runsBetween(db: AppDB, from: DayKey, to: DayKey): Promise<RoutineRunRecord[]> {
  return (await db.routineRuns.where('dayKey').between(from, to, true, true).toArray()).filter(isLive)
}

/**
 * Ticks or unticks a step of a day's run (PRD M05). A step linked to a module action writes its record when ticked and
 * the reference is kept on the run, so unticking — even after a restart — reverts exactly that one record (acceptance:
 * "bağlı adım işaretlenince ilgili modülde tek bir kayıt oluşur; işaret geri alınınca kayıt da geri alınır").
 */
export async function setStepDone(
  db: AppDB,
  routine: RoutineRecord,
  stepId: string,
  dayKey: DayKey,
  done: boolean,
  resolve: ActionResolver,
  now = Date.now(),
): Promise<RoutineRunRecord> {
  const step = routine.steps.find((s) => s.id === stepId)
  const run = await runOf(db, routine.id, dayKey)
  const refs = { ...(run?.actionRefs ?? {}) }
  const doneIds = new Set(run?.doneStepIds ?? [])
  if (done && !doneIds.has(stepId)) {
    if (step?.action) {
      const ref = await resolve(step.action)?.run(step.action.payload)
      if (typeof ref === 'string') refs[stepId] = ref
    }
    doneIds.add(stepId)
  } else if (!done && doneIds.has(stepId)) {
    const ref = refs[stepId]
    if (step?.action && ref) await resolve(step.action)?.revert?.(ref)
    delete refs[stepId]
    doneIds.delete(stepId)
  }
  const doneStepIds = routine.steps.filter((s) => doneIds.has(s.id)).map((s) => s.id)
  const complete = routine.steps.length > 0 && doneStepIds.length === routine.steps.length
  const patch = { doneStepIds, actionRefs: refs, completedAt: complete ? (run?.completedAt ?? now) : undefined, skipped: false }
  if (run) {
    await db.routineRuns.update(run.id, patch)
    return { ...run, ...patch }
  }
  const id = crypto.randomUUID()
  await db.routineRuns.add({ id, routineId: routine.id, dayKey, startedAt: now, ...patch })
  const created = await db.routineRuns.get(id)
  if (!created) throw new Error('routine run not created')
  return created
}
