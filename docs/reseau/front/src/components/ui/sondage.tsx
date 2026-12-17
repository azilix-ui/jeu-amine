"use client"
// 18/12 (demande d'Essil) : un sondage. On touche une réponse pour voter (on peut changer d'avis) ;
// les pourcentages s'affichent après avoir voté. L'auteur voit tout de suite les résultats, et « qui a voté quoi ».
import { useState } from "react"
import toast from "react-hot-toast"
import axios_instance from "@/config/axios"
import UsersListDialog from "@/components/ui/users-list-dialog"
import { type Sondage as S } from "@/types/post"

export default function Sondage({ postId, sondage, grand = false }: { postId: string; sondage: S; grand?: boolean }) {
	const [so, setSo] = useState<S>(sondage)
	const [envoi, setEnvoi] = useState(false)
	const voir = so.monVote !== null || so.auteur
	const vote = async (k: number) => {
		if (envoi || so.auteur) return
		setEnvoi(true)
		try {
			const r = await axios_instance.post(`/posts/vote/${postId}`, { choix: k })
			if (!r.data.success) throw new Error(r.data.message)
			setSo(r.data.data)
		} catch (e: any) { toast.error(e?.message || "Le vote n'est pas parti") }
		setEnvoi(false)
	}
	return (
		<div className={`w-full h-full flex flex-col justify-center gap-3 p-5 ${grand ? "sm:p-8" : ""} bg-gradient-to-br from-[#0f766e] via-[#1f5fbf] to-[#7a3fd1] text-white`}>
			<p className="text-xs font-bold uppercase tracking-wider opacity-80">📊 Sondage</p>
			<h3 className={`font-extrabold leading-tight ${grand ? "text-2xl" : "text-xl"}`}>{so.question}</h3>
			<div className="flex flex-col gap-2">
				{so.options.map((o, k) => {
					const pc = so.total ? Math.round((o.n / so.total) * 100) : 0
					const moi = so.monVote === k
					return (
						<button key={k} type="button" disabled={envoi || so.auteur} onClick={(e) => { e.stopPropagation(); vote(k) }}
							aria-pressed={moi}
							className={`relative overflow-hidden min-h-12 rounded-2xl px-4 text-left font-bold text-base bg-white/15 border-2 ${moi ? "border-white" : "border-white/30"} ${so.auteur ? "cursor-default" : "cursor-pointer active:scale-[.98]"}`}>
							{voir && <span className="absolute inset-y-0 left-0 bg-white/30 transition-all duration-500" style={{ width: pc + "%" }} />}
							<span className="relative flex items-center justify-between gap-2">
								<span>{moi ? "✔ " : ""}{o.t}</span>
								{voir && <span className="text-sm">{pc} %</span>}
							</span>
						</button>
					)
				})}
			</div>
			<div className="flex items-center justify-between text-sm font-semibold opacity-90">
				<span>{so.total} vote{so.total > 1 ? "s" : ""}{!voir ? " · touche une réponse !" : ""}</span>
				{so.auteur && so.total > 0 && (
					<UsersListDialog postId={postId} type="votes" title="Qui a voté" options={so.options.map((o) => o.t)}>
						<button type="button" onClick={(e) => e.stopPropagation()} className="min-h-11 px-3 rounded-xl bg-white/20 cursor-pointer">Qui a voté ?</button>
					</UsersListDialog>
				)}
			</div>
		</div>
	)
}
