import { describe, expect, it } from 'vitest'
import { pickFeatured } from './featured'

const base = { dayStart: 240, windows: { morningEnd: '12:00', eveningStart: '18:00' }, sleeping: false }
const h = (hour: number, minute = 0) => hour * 60 + minute

describe('pickFeatured', () => {
  it('offers the check-in of the time of day until it is completed', () => {
    expect(pickFeatured({ ...base, clock: h(8) })).toEqual({ kind: 'checkin', checkin: 'morning', started: false })
    expect(pickFeatured({ ...base, clock: h(8), morning: { passedSteps: ['sleep'] } })).toEqual({ kind: 'checkin', checkin: 'morning', started: true })
    expect(pickFeatured({ ...base, clock: h(8), morning: { completedAt: 1 } })).toBeNull()
    expect(pickFeatured({ ...base, clock: h(14) })).toBeNull()
    expect(pickFeatured({ ...base, clock: h(19) })).toEqual({ kind: 'checkin', checkin: 'evening', started: false })
  })

  it('shows getting ready for bed in the last hour before the usual bedtime', () => {
    const done = { completedAt: 1 }
    expect(pickFeatured({ ...base, clock: h(22, 30), evening: done, bedtime: '23:00' })).toEqual({ kind: 'bedtime', minutesLeft: 30 })
    expect(pickFeatured({ ...base, clock: h(23, 40), evening: done, bedtime: '00:30' })).toEqual({ kind: 'bedtime', minutesLeft: 50 })
    expect(pickFeatured({ ...base, clock: h(21), evening: done, bedtime: '23:00' })).toBeNull()
    expect(pickFeatured({ ...base, clock: h(22, 30), evening: done, bedtime: '23:00', sleeping: true })).toBeNull()
    // without the sleep module there is no bedtime card
    expect(pickFeatured({ ...base, clock: h(22, 30), evening: done })).toBeNull()
  })
})
