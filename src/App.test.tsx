import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Profiler } from 'react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { Canvas } from './components/Canvas'
import { DragLayer } from './components/DragLayer'
import { createStressLayout } from './dev/stressLayout'
import { BuilderContext } from './state/BuilderContext'
import { createServices } from './state/createServices'

function renderApp() {
  const services = createServices()
  const view = render(
    <BuilderContext value={services}>
      <App />
    </BuilderContext>,
  )
  return { services, ...view }
}

const getCanvas = () => screen.getByRole('main')
const getBlocks = () => within(getCanvas()).queryAllByRole('group')

describe('App', () => {
  it('adds, edits and deletes a block', async () => {
    const user = userEvent.setup()
    renderApp()
    expect(screen.getByText('Start your layout')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Text/ }))
    const field = screen.getByRole('textbox', { name: 'Text' })
    await user.clear(field)
    await user.type(field, '<b>Hi</b>')
    expect(within(getCanvas()).getByText('<b>Hi</b>')).toBeInTheDocument()
    expect(getCanvas().querySelector('b')).toBeNull()

    act(() => getBlocks()[0]?.focus())
    await user.keyboard('{Delete}')
    expect(getBlocks()).toHaveLength(0)
  })

  it('shows an error for an unsafe link and keeps it out of the layout', async () => {
    const user = userEvent.setup()
    const { services } = renderApp()
    await user.click(screen.getByRole('button', { name: /^Button/ }))
    await user.type(screen.getByLabelText('Link'), 'javascript:alert(1){Enter}')
    expect(screen.getByText(/Only https, http, mailto and tel/)).toBeInTheDocument()
    expect(JSON.stringify(services.builder.get().layout)).not.toContain('javascript')
  })

  it('restores the saved layout on the next visit', async () => {
    const user = userEvent.setup()
    const { services, unmount } = renderApp()
    await user.click(screen.getByRole('button', { name: /^Container/ }))
    await user.click(screen.getByRole('button', { name: /^Image/ }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    unmount()
    expect(renderApp().services.builder.get().layout).toEqual(services.builder.get().layout)
  })

  it('starts empty with a message when the saved layout is corrupt', () => {
    localStorage.setItem('dnd-builder:layout', '{broken')
    renderApp()
    expect(screen.getByText(/could not be loaded/)).toBeInTheDocument()
    expect(getBlocks()).toHaveLength(0)
  })

  it('blocks a malformed import and applies a valid one', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Import' }))
    const dialog = screen.getByRole('dialog')
    const input = within(dialog).getByLabelText('Layout JSON')
    const submit = within(dialog).getByRole('button', { name: 'Import' })

    fireEvent.change(input, { target: { value: '{broken' } })
    expect(await within(dialog).findByText(/not valid JSON/)).toBeInTheDocument()
    expect(submit).toBeDisabled()

    const json = '{"format":"dnd-builder","version":1,"blocks":[{"type":"text"}]}'
    fireEvent.change(input, { target: { value: json } })
    await waitFor(() => expect(submit).toBeEnabled())
    await user.click(submit)
    expect(getBlocks()).toHaveLength(1)
  })
})

describe('keyboard and focus', () => {
  it.each([
    ['Link', 'https://example.com/new'],
    ['Background', '#123456'],
  ])('saves a %s that is still being typed', async (label, value) => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: /^Button/ }))
    const field = screen.getByLabelText(label)
    await user.clear(field)
    await user.type(field, value)
    await user.keyboard('{Control>}s{/Control}')
    expect(localStorage.getItem('dnd-builder:layout')).toContain(value)
    expect(field).toHaveFocus()
  })

  it.each(['Delete block', 'Duplicate block'])(
    'keeps focus in the canvas after %s',
    async (name) => {
      const user = userEvent.setup()
      renderApp()
      await user.click(screen.getByRole('button', { name: /^Text/ }))
      await user.click(within(getCanvas()).getByRole('button', { name }))
      await waitFor(() => expect(getCanvas().contains(document.activeElement)).toBe(true))
    },
  )

  it('keeps focus in the canvas after deleting from the properties panel', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: /^Text/ }))
    const panel = screen.getByRole('complementary', { name: 'Properties' })
    await user.click(within(panel).getByRole('button', { name: 'Delete block' }))
    expect(getCanvas()).toHaveFocus()
  })

  it('closes the import dialog while it is in the page, so the browser can restore focus', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Import' }))
    const wasConnected: boolean[] = []
    vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function close(
      this: HTMLDialogElement,
    ) {
      wasConnected.push(this.isConnected)
    })
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(wasConnected).toEqual([true])
  })

  it('explains why a block cannot move into a container by keyboard', async () => {
    const user = userEvent.setup()
    const { services } = renderApp()
    const { actions } = services.builder
    act(() => {
      for (let depth = 0; depth < 3; depth += 1) actions.add('container')
      const deepest = services.builder.get().selectedId
      const parentId = services.builder.get().layout.blocks[deepest ?? '']?.parentId ?? null
      actions.addAt('container', parentId, 1)
    })
    act(() => getBlocks().at(-1)?.focus())
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}')
    expect(screen.getByText(/only be nested 3 levels/)).toBeInTheDocument()
  })
})

describe('drag performance', () => {
  it('does not render the canvas during a drag, and renders once on drop', async () => {
    const services = createServices()
    services.builder.actions.replace(createStressLayout(300))
    const onRender = vi.fn()
    render(
      <BuilderContext value={services}>
        <Profiler id="canvas" onRender={onRender}>
          <Canvas viewport="desktop" isPreview={false} />
        </Profiler>
        <DragLayer />
      </BuilderContext>,
    )
    const { rootIds } = services.builder.get().layout
    const getElement = (id = '') => document.querySelector(`[data-block-id="${id}"]`) as HTMLElement
    const source = getElement(rootIds[1])
    let hovered = source
    document.elementFromPoint = () => hovered
    const onDragChange = vi.fn()
    services.drag.subscribe(onDragChange)
    onRender.mockClear()

    const pointer = { pointerId: 1, isPrimary: true, button: 0 }
    const nextFrame = () => act(() => new Promise((resolve) => requestAnimationFrame(resolve)))
    fireEvent.pointerDown(source, { ...pointer, clientX: 0, clientY: 0 })
    for (const id of rootIds.slice(2, 12)) {
      hovered = getElement(id)
      fireEvent.pointerMove(window, { ...pointer, buttons: 1, clientX: 50, clientY: 50 })
      await nextFrame()
    }
    expect(onDragChange.mock.calls.length).toBeGreaterThan(3)
    expect(onRender).not.toHaveBeenCalled()

    fireEvent.pointerUp(window, { ...pointer, clientX: 50, clientY: 50 })
    expect(services.builder.get().layout.rootIds.indexOf(rootIds[1] ?? '')).toBeGreaterThan(8)
    expect(onRender).toHaveBeenCalledTimes(1)
  })
})
