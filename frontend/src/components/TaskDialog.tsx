import { useEffect, useRef, type ReactNode } from 'react'

export function TaskDialog({ title, onDismiss, children, drawer = false }: {
  title: string
  onDismiss: () => void
  children: ReactNode
  drawer?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog ref={ref} aria-label={title} onCancel={onDismiss}
      className={`m-auto bg-transparent text-slate-100 backdrop:bg-black/60 backdrop:backdrop-blur-xs
        ${drawer ? 'ml-auto mr-0 w-full max-w-xl h-dvh max-h-dvh' : 'w-full max-w-md p-3'}`}>
      {children}
    </dialog>
  )
}
