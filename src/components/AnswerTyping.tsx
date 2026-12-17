"use client"

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react"

type Props = {
  answer: string
  animate?: boolean
  feed?: RefObject<HTMLDivElement | null>
  children?: ReactNode
}

export function AnswerTyping({ answer, animate = false, feed, children }: Props) {
  const [visibleLength, setVisibleLength] = useState(0)
  const follow = useRef(false)
  const typing = animate && visibleLength < answer.length

  useEffect(() => {
    if (!animate || !answer) return
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const characters = typeof Intl.Segmenter === "function"
      ? Array.from(new Intl.Segmenter("pt-BR").segment(answer), item => item.segment)
      : Array.from(answer)
    const duration = Math.min(2600, Math.max(240, characters.length * 11))
    const start = performance.now()
    let count = 0
    let length = 0
    let frame = 0

    function reveal(now: number) {
      const next = motion.matches ? characters.length
        : Math.min(characters.length, Math.max(1, Math.floor((now - start) / duration * characters.length)))
      if (next > count) {
        const container = feed?.current
        follow.current = !!container && container.scrollHeight - container.scrollTop - container.clientHeight < 44
        length += characters.slice(count, next).join("").length
        count = next
        setVisibleLength(length)
      }
      if (count < characters.length) frame = requestAnimationFrame(reveal)
    }

    frame = requestAnimationFrame(reveal)
    return () => cancelAnimationFrame(frame)
  }, [animate, answer, feed])

  useLayoutEffect(() => {
    const container = feed?.current
    if (container && follow.current) container.scrollTo(0, container.scrollHeight)
  }, [visibleLength, typing, feed])

  if (typing) return <p key="typing" className="adaTyping" aria-hidden="true">{answer.slice(0, visibleLength)}</p>
  return <><p key="complete">{answer}</p>{children}</>
}
