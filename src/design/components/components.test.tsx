import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import '../../core/i18n/i18n'
import { ConfirmSheet } from './ConfirmSheet'
import { SegmentedControl } from './SegmentedControl'
import { Sheet } from './Sheet'
import { useSheetStack } from './sheetStack'
import { Toggle } from './Toggle'

beforeEach(() => {
  document.body.innerHTML = '<div id="root"></div>'
  useSheetStack.setState({ stack: [] })
})

function SheetHarness() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>open</button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Panel">
        <input aria-label="field" />
      </Sheet>
    </>
  )
}

describe('Sheet', () => {
  it('opens as a labelled modal dialog, makes the app inert and closes on Escape', async () => {
    render(<SheetHarness />, { container: document.getElementById('root') as HTMLElement })
    const trigger = screen.getByText('open')
    trigger.focus()
    fireEvent.click(trigger)

    const dialog = await screen.findByRole('dialog', { name: 'Panel' })
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(document.activeElement).toBe(dialog)
    expect(document.getElementById('root')?.inert).toBe(true)
    expect((window.history.state as { __sheets?: string[] }).__sheets).toHaveLength(1)

    fireEvent.keyDown(dialog, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.getElementById('root')?.inert).toBe(false)
    expect(document.activeElement).toBe(trigger)
  })

  it('closes when the back gesture pops its history entry', async () => {
    render(<SheetHarness />, { container: document.getElementById('root') as HTMLElement })
    fireEvent.click(screen.getByText('open'))
    await screen.findByRole('dialog')
    act(() => {
      window.history.replaceState({}, '') // the entry the sheet pushed is gone
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('keeps Tab focus inside the dialog', async () => {
    render(<SheetHarness />, { container: document.getElementById('root') as HTMLElement })
    fireEvent.click(screen.getByText('open'))
    const dialog = await screen.findByRole('dialog')
    const close = screen.getByRole('button', { name: 'Kapat' })
    const field = screen.getByLabelText('field')
    close.focus()
    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(field)
    fireEvent.keyDown(dialog, { key: 'Tab' })
    expect(document.activeElement).toBe(close)
  })
})

describe('ConfirmSheet', () => {
  it('requires typing the word (Turkish upper case) before confirming', async () => {
    let confirmed = false
    render(
      <ConfirmSheet
        open
        onClose={() => {}}
        onConfirm={() => {
          confirmed = true
        }}
        title="Sil?"
        body="Geri alınamaz."
        confirmLabel="Hepsini sil"
        destructive
        typeToConfirm="SİL"
      />,
    )
    const action = await screen.findByRole('button', { name: 'Hepsini sil' })
    expect((action as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'sil' } })
    expect((action as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(action)
    await waitFor(() => expect(confirmed).toBe(true))
  })
})

describe('form controls', () => {
  it('Toggle is a switch that reports its state', () => {
    let value = false
    render(<Toggle aria-label="Su" checked={false} onChange={(v) => (value = v)} />)
    const sw = screen.getByRole('switch', { name: 'Su' })
    fireEvent.click(sw)
    expect(value).toBe(true)
  })

  it('SegmentedControl is a radio group with arrow-key navigation', () => {
    function Harness() {
      const [v, setV] = useState<'a' | 'b' | 'c'>('a')
      return (
        <SegmentedControl
          label="Tema"
          value={v}
          onChange={setV}
          options={[
            { value: 'a', label: 'Sistem' },
            { value: 'b', label: 'Açık' },
            { value: 'c', label: 'Koyu' },
          ]}
        />
      )
    }
    render(<Harness />)
    const group = screen.getByRole('radiogroup', { name: 'Tema' })
    expect(screen.getByRole('radio', { name: 'Sistem' }).getAttribute('aria-checked')).toBe('true')
    fireEvent.keyDown(group, { key: 'ArrowLeft' })
    expect(screen.getByRole('radio', { name: 'Koyu' }).getAttribute('aria-checked')).toBe('true')
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Koyu' }))
  })
})
