"use client"
// 18/12 : « vu par » : une publication compte comme vue quand elle reste au moins 1 s bien à l'écran (ou qu'on l'ouvre). Une seule fois par page.
import { useEffect } from "react"
import axios_instance from "@/config/axios"

const dejaVues = new Set<string>()
export const marqueVue = (postId: string) => {
	if (!postId || dejaVues.has(postId)) return
	dejaVues.add(postId)
	axios_instance.post(`/posts/vu/${postId}`).catch(() => dejaVues.delete(postId))
}
export const useVue = (postId: string, ref: React.RefObject<HTMLElement | null>, actif = true) => {
	useEffect(() => {
		const el = ref.current
		if (!el || !actif || dejaVues.has(postId) || typeof IntersectionObserver === "undefined") return
		let t: ReturnType<typeof setTimeout> | null = null
		const o = new IntersectionObserver(([e]) => {
			if (e.isIntersecting && e.intersectionRatio >= 0.5) { if (!t) t = setTimeout(() => { marqueVue(postId); o.disconnect() }, 1000) }
			else if (t) { clearTimeout(t); t = null }
		}, { threshold: [0, 0.5, 1] })
		o.observe(el)
		return () => { o.disconnect(); if (t) clearTimeout(t) }
	}, [postId, ref, actif])
}
