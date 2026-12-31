import { useEffect, useId, useRef, useState } from 'react'

/**
 * Dropdown of commands. `groups` is a list of `{ label, items }`, where an item is
 * `{ label, onSelect, disabled, keepOpen }`. Use `keepOpen` for actions people repeat, like stepping.
 */
export function ActionsMenu({ groups }) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    menuRef.current.querySelector('[role="menuitem"]')?.focus()

    function closeFromOutside(event) {
      if (!rootRef.current.contains(event.target)) setOpen(false)
    }

    document.addEventListener('pointerdown', closeFromOutside)
    return () => document.removeEventListener('pointerdown', closeFromOutside)
  }, [open])

  function close() {
    setOpen(false)
    triggerRef.current.focus()
  }

  function choose({ disabled, keepOpen, onSelect }) {
    if (disabled) return
    onSelect()
    if (!keepOpen) close()
  }

  function handleKeyDown(event) {
    const { key } = event
    if (!open) {
      if (key !== 'ArrowDown' && key !== 'ArrowUp') return
      event.preventDefault()
      setOpen(true)
      return
    }
    // Tab is not prevented, so focus carries on from the trigger.
    if (key === 'Escape' || key === 'Tab') {
      close()
      return
    }

    const items = [...menuRef.current.querySelectorAll('[role="menuitem"]')]
    const current = items.indexOf(document.activeElement)
    const targets = {
      ArrowDown: (current + 1) % items.length,
      ArrowUp: (Math.max(current, 0) - 1 + items.length) % items.length,
      Home: 0,
      End: items.length - 1,
    }
    if (!(key in targets)) return
    event.preventDefault()
    items[targets[key]].focus()
  }

  return (
    <div ref={rootRef} className="viz-menu" onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        className="viz-button viz-dropdown"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
      >
        Actions
      </button>
      {open && (
        <div ref={menuRef} id={menuId} className="viz-menu-list" role="menu" aria-label="Actions" tabIndex={-1}>
          {groups.map(({ label, items }) => (
            <div key={label} role="group" aria-label={label}>
              <p aria-hidden="true">{label}</p>
              {items.map((item, index) => (
                <button
                  key={index}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  // Not `disabled`, which would drop keyboard focus when a repeated action runs out.
                  aria-disabled={item.disabled || undefined}
                  onClick={() => choose(item)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
