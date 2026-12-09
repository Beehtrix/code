// Find in the open thread (Cmd+F): highlights every match with the CSS Custom Highlight API, no DOM changes, and steps through them.
import { useEffect, useRef, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { ChevronDownIcon, ChevronUpIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { FIND_ROOTS, findRanges } from './match'

export function Find({ taskId }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [at, setAt] = useState(0)
  const [count, setCount] = useState(0)
  const ranges = useRef([])
  // Bumped when the thread changes under the box (a reply arrives, a group or a file opens), so the count follows.
  const [tick, setTick] = useState(0)
  const scrolled = useRef('')
  const mark = (list, cur) => {
    const h = globalThis.CSS?.highlights
    if (!h) return
    h.delete('fl-find')
    h.delete('fl-find-now')
    if (list.length) h.set('fl-find', new Highlight(...list))
    if (list[cur]) h.set('fl-find-now', new Highlight(list[cur]))
  }
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f' && !e.shiftKey) {
        e.preventDefault()
        setOpen(true)
        setTimeout(() => document.querySelector('.fl-find input')?.select(), 0)
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    if (!open) return
    let frame = 0
    const watch = new MutationObserver((list) => {
      if (list.every((m) => (m.target instanceof Element ? m.target : m.target.parentElement)?.closest('.fl-find'))) return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setTick((t) => t + 1))
    })
    watch.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-expanded', 'hidden', 'style'] })
    return () => { watch.disconnect(); cancelAnimationFrame(frame) }
  }, [open])
  // The thread changes under the box: look again when the text, the task or the rows change.
  useEffect(() => {
    if (!open || !q) { ranges.current = []; setCount(0); mark([], 0); scrolled.current = ''; return }
    const list = [...document.querySelectorAll(FIND_ROOTS)].flatMap((r) => findRanges(r, q))
    ranges.current = list
    setCount(list.length)
    const cur = Math.min(at, Math.max(list.length - 1, 0))
    mark(list, cur)
    // Only a step or a new word moves the view; a reply arriving does not pull it away.
    const key = `${q}|${cur}|${taskId}`
    if (scrolled.current !== key) { scrolled.current = key; list[cur]?.startContainer.parentElement?.scrollIntoView({ block: 'center' }) }
  }, [open, q, at, taskId, tick])
  useEffect(() => { setAt(0) }, [q, taskId])
  useEffect(() => () => mark([], 0), [])
  const step = (d) => { if (!count) return; scrolled.current = ''; setAt((a) => (a + d + count) % count); setTick((t) => t + 1) }
  const close = () => { setOpen(false); mark([], 0); scrolled.current = '' }
  if (!open) return null
  return (
    <HStack gap={1} vAlign="center" className="fl-find">
      <TextInput label="Find in thread" isLabelHidden size="sm" value={q} onChange={setQ} placeholder="Find in thread" hasAutoFocus autoComplete="off"
        onKeyDown={(e) => { if (e.key === 'Enter') step(e.shiftKey ? -1 : 1); if (e.key === 'Escape') close() }} />
      <Text type="supporting" color="secondary">{q ? (count ? `${Math.min(at, count - 1) + 1}/${count}` : 'No match') : ''}</Text>
      <Button label="Previous match" variant="ghost" size="sm" isIconOnly isDisabled={!count} icon={<Icon icon={ChevronUpIcon} size="sm" />} onClick={() => step(-1)} />
      <Button label="Next match" variant="ghost" size="sm" isIconOnly isDisabled={!count} icon={<Icon icon={ChevronDownIcon} size="sm" />} onClick={() => step(1)} />
      <Button label="Close find" variant="ghost" size="sm" isIconOnly icon={<Icon icon={XMarkIcon} size="sm" />} onClick={close} />
    </HStack>
  )
}
