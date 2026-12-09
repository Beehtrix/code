// @ts-nocheck
// How a working task is going: the line at the end of the thread, and when the Parallel execution tab offers itself.
import { useEffect, useRef, useState } from 'react'
import { Spinner } from '@astryxdesign/core/Spinner'
import { duration, KEEP_COMMAND_MS, liveWork } from '../web/model.js'
import { Mark } from './Steps'

function useNow() {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  return now
}

// The end of the chain: "Now" is the action that runs, on the theme's subtle surface, with what it is for and its own
// time. The command's raw line sits under it. After a quiet half minute "Last activity" says how long it has been and
// the action that finished last follows as a normal row, so a long wait does not look stuck. A time that was never
// written down is left out. Only the Now row is announced when it changes.
export function Working({ rows }) {
  const now = useNow()
  const since = rows.findLast((r) => r.role === 'user')?.at
  const { running, last, activeAt } = liveWork(rows)
  const [step] = running
  const agent = step?.name.startsWith('Agent: ')
  const words = !step ? 'Working' : agent ? step.name : step.about ?? 'Running a command'
  return (
    <div className="fl-working">
      <div className="fl-now">
        <div role="status" aria-live="polite" aria-atomic="true" className="fl-act-row">
          <span className="fl-act-mark"><Spinner size="sm" label="Working" isLabelHidden /></span>
          <span className="fl-act-body">
            <span className="fl-line">
              <b className="fl-now-tag">Now</b>
              <span className="fl-act-label">{words}</span>
              {step?.startedAt && <span className="fl-took">{duration(now - step.startedAt)}</span>}
            </span>
            {step && !agent && step.about && <code className="fl-cmd" title={step.name}>{step.name}</code>}
          </span>
        </div>
        {(running.length > 1 || since) && (
          <span className="fl-line fl-now-meta">
            {running.length > 1 && <span className="fl-elapsed">+{running.length - 1} more running</span>}
            {since && <span className="fl-took">{duration(now - since)} total</span>}
          </span>
        )}
      </div>
      {activeAt > 0 && now - activeAt > 30_000 && (
        <div className="fl-quiet">
          <span className="fl-elapsed">Last activity {duration(now - activeAt)} ago</span>
          {last && (
            <ul className="fl-chain" aria-label="Last finished action">
              <li className="fl-act-item">
                <span className="fl-act-row">
                  <span className="fl-act-mark"><Mark state={last.failed ? 'failed' : 'done'} /></span>
                  <span className="fl-act-body">
                    <span className="fl-line">
                      <span className="fl-act-label">{last.command !== undefined ? last.about ?? 'Ran a command' : last.name}</span>
                      {last.ms !== undefined && <span className="fl-took">{duration(last.ms)}</span>}
                    </span>
                    {last.command !== undefined && <code className="fl-cmd" title={last.command}>{last.command}</code>}
                  </span>
                </span>
              </li>
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

// The Parallel execution tab appears when a run starts agents, or a command has run for a while, without taking the
// person away from what they read. Once for each turn, so a tab they closed stays closed until the next one.
export function useOfferParallel(agent, add) {
  const offered = useRef(new Set())
  const { current, commands } = agent.parallel
  const turn = `${agent.activeId}:${agent.rows.findLast((r) => r.role === 'user')?.key}`
  const since = Math.min(...commands.map((c) => c.startedAt ?? Infinity))
  const agents = current !== null
  useEffect(() => {
    if (offered.current.has(turn) || (!agents && since === Infinity)) return
    const offer = () => {
      offered.current.add(turn)
      add('parallel')
    }
    const t = setTimeout(offer, agents ? 0 : Math.max(0, since + KEEP_COMMAND_MS - Date.now()))
    return () => clearTimeout(t)
  }, [turn, agents, since])
}
