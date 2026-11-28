// Mechmoum : toutes les requêtes vont au serveur PHP du site (/reseau/api), avec le cookie de session (HttpOnly)
// et l'en-tête X-Mechmoum qu'un autre site ne peut pas envoyer (protection contre les requêtes forgées).
import { useSessionExpiredStore } from "@/store/store"
import axios from "axios"
import toast from "react-hot-toast"
import { lien } from "@/lib/utils"

export const API = "/reseau/api"

const axios_instance = axios.create({
	baseURL: API,
	withCredentials: true,
	validateStatus: () => true,
	headers: { "X-Mechmoum": "1" },
	timeout: 45_000,   // 28/11 : une requête qui ne répond plus libère sa place (les envois de fichiers ont 5 min)
})

// 28/11 : quand on touchait plusieurs liens très vite, des dizaines de requêtes partaient en même temps ; celles des pages déjà
// quittées continuaient sur le serveur, et Hostinger (qui limite les processus PHP simultanés) bloquait tout le site.
// 1) au plus 4 requêtes à la fois par onglet ; 2) une lecture en attente pour une page qu'on a quittée n'est jamais envoyée ;
// 3) une réponse « serveur occupé » (5xx, 429, ou une page HTML au lieu du JSON) devient une erreur propre, au lieu de faire planter l'écran.
const MAX = 4
let enCours = 0
const file: (() => void)[] = []
const libere = () => { enCours = Math.max(0, enCours - 1); const s = file.shift(); if (s) s() }
const page = () => (typeof window === "undefined" ? "" : window.location.pathname + window.location.search)
const toujours = (url = "") => /^\/?(temps-reel|auth\/|erreur)/.test(url)
axios_instance.interceptors.request.use((config) => {
	const ici = page(); const lecture = (config.method || "get").toLowerCase() === "get"
	if (typeof FormData !== "undefined" && config.data instanceof FormData) config.timeout = 300_000
	const go = () => { enCours++; (config as any).__mc = true; return config }
	if (enCours < MAX) return go()
	return new Promise((ok, ko) => {
		file.push(() => {
			if (lecture && !toujours(config.url) && page() !== ici) { ko(new axios.CanceledError("page quittée")); libere(); return }
			ok(go())
		})
	})
})
let dernierAvis = 0
const occupe = () => { const t = Date.now(); if (t - dernierAvis > 15000) { dernierAvis = t; toast.error("Le serveur est très occupé : patiente quelques secondes.", { id: "occupe" }) } }
axios_instance.interceptors.response.use((response) => {
	if ((response.config as any).__mc) { (response.config as any).__mc = false; libere() }
	const json = String(response.headers?.["content-type"] || "").includes("json")
	if (response.status >= 500 || response.status === 429 || (!json && response.status !== 204 && typeof response.data === "string")) {
		occupe()
		return Promise.reject(Object.assign(new Error("Le serveur est occupé, réessaie dans un instant."), { response, occupe: true }))
	}
	if (
		response.status === 401 &&
		typeof window !== "undefined" &&
		!window.location.pathname.startsWith(lien("/login")) &&
		!window.location.pathname.startsWith(lien("/inscription")) &&
		!useSessionExpiredStore.getState().sessionExpired
	) {
		useSessionExpiredStore.getState().setSessionExpired(true)
		toast.error("Ta session est terminée : reconnecte-toi.")
		localStorage.removeItem("user-storage")
		setTimeout(() => {
			window.location.href = lien("/login/")
		}, 1000)
	}
	return response
}, (err) => {
	if (err?.config?.__mc) { err.config.__mc = false; libere() }
	return Promise.reject(err)
})

export default axios_instance
