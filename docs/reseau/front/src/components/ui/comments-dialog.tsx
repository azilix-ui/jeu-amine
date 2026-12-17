"use client"
// Une publication ouverte en grand avec ses commentaires. PC/iPad paysage : image à gauche, commentaires à droite. Téléphone : l'un sous l'autre.
import { useEffect, useState } from "react"
import { Heart, MessageSquare, Trash2, Flag, CornerDownRight, X } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import PostActions from "@/components/ui/post-actions"
import PostHeader from "@/components/ui/post-header"
import UserProfile from "@/components/ui/user-profile"
import Media from "@/components/ui/media"
import Signaler from "@/components/ui/signaler"
import { type Post } from "@/types/post"
import { type Comment } from "@/types/comment"
import { usePostComments } from "@/hooks/usePostComments"
import { useUserStore } from "@/store/store"
import { ilya } from "@/lib/utils"
import Sondage from "@/components/ui/sondage"
import VuPar from "@/components/ui/vu-par"
import { marqueVue } from "@/hooks/useVue"

interface CommentsDialogProps {
	postData: Post
	children: React.ReactNode
	isLiked: boolean
	isBookmarked: boolean
	setLiked?: React.Dispatch<React.SetStateAction<boolean>>
	likesCount: number
	bookmarksCount: number
	toggleLike: () => void
	toggleBookmark: () => void
}

const CommentsDialog = ({ postData, children, isLiked, isBookmarked, setLiked, likesCount, bookmarksCount, toggleLike, toggleBookmark }: CommentsDialogProps) => {
	const [showHeartAnimation, setShowHeartAnimation] = useState(false)
	const [dialogOpen, setDialogOpen] = useState(false)
	const [aSignaler, setASignaler] = useState<string | null>(null)
	const { comments, addComment, removeComment } = usePostComments(postData._id, { initial: Array.isArray(postData.comments) ? postData.comments : undefined, actif: dialogOpen })
	const moi = useUserStore((s) => s.username)
	const admin = useUserStore((s) => !!s.admin)
	const auteurPost = postData.author.username === moi
	// 18/12 : répondre à un commentaire ; les réponses sont rangées sous le commentaire
	const [reponse, setReponse] = useState<{ id: string; username: string } | null>(null)
	useEffect(() => { if (dialogOpen && !auteurPost) marqueVue(postData._id); if (!dialogOpen) setReponse(null) }, [dialogOpen, auteurPost, postData._id])
	const liste: Comment[] = Array.isArray(comments) ? comments.filter((c: any) => typeof c === "object" && c?._id) : []
	const ids = new Set(liste.map((c) => c._id))
	const hauts = liste.filter((c) => !c.parent || !ids.has(c.parent))
	const reponses = (id: string) => liste.filter((c) => c.parent === id)
	const repondre = (c: Comment) => {
		setReponse({ id: c._id, username: c.author.username })
		setTimeout(() => (document.querySelector('[role="dialog"] input[aria-label="Ajouter un commentaire"]') as HTMLInputElement | null)?.focus(), 50)
	}
	const envoie = (t: string) => { addComment(reponse ? (t.startsWith("@") ? t : `@${reponse.username} ${t}`) : t, reponse?.id); setReponse(null) }
	const unComment = (comment: Comment, enfant: boolean) => {
		const peutSuppr = comment.author.username === moi || auteurPost || admin
		return (
			<div key={comment._id} className={`group flex gap-2 items-start ${enfant ? "ml-10" : ""}`}>
				{enfant && <CornerDownRight className="w-4 h-4 mt-2 shrink-0 text-gray-300" />}
				<div className="flex-1 min-w-0">
					<UserProfile username={comment.author.username} image={comment.author.image} emailVerified={comment.author.emailVerified}
						avatarSize={enfant ? 28 : 34} text={comment.text} textCreatedAt={ilya(comment.createdAt)} />
					<button type="button" onClick={() => repondre(comment)} className="ml-11 min-h-9 px-2 text-xs font-bold text-gray-500 hover:text-gray-900 cursor-pointer">Répondre</button>
				</div>
				{comment.author.username !== moi && (
					<button type="button" aria-label="Signaler ce commentaire" onClick={() => setASignaler(comment._id)}
						className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer">
						<Flag className="w-4 h-4" />
					</button>
				)}
				{peutSuppr && (
					<button type="button" aria-label="Supprimer ce commentaire" onClick={() => confirm(enfant ? "Supprimer cette réponse ?" : "Supprimer ce commentaire (et ses réponses) ?") && removeComment(comment._id)}
						className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-400 hover:bg-red-50 hover:text-red-600 cursor-pointer">
						<Trash2 className="w-4 h-4" />
					</button>
				)}
			</div>
		)
	}

	const handleDoubleClick = () => {
		if (!isLiked) {
			toggleLike()
			setLiked?.(true)
		}
		setShowHeartAnimation(true)
		setTimeout(() => setShowHeartAnimation(false), 800)
	}

	return (
		<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent className="p-0 gap-0 w-[100vw] max-w-[100vw] h-[100dvh] sm:rounded-2xl sm:w-[92vw] sm:max-w-[1100px] sm:h-[86dvh] overflow-hidden">
				<DialogTitle className="sr-only">Publication de {postData.author.username}</DialogTitle>
				<div className="flex flex-col md:flex-row h-full min-h-0">
					<div className="relative bg-black shrink-0 h-[42dvh] md:h-full md:w-[55%]" onDoubleClick={handleDoubleClick}>
						{postData.sondage ? <Sondage postId={postData._id} sondage={postData.sondage} grand /> : <Media image={postData.image} video={postData.video} musique={postData.musique} filtre={postData.filtre} alt={`Publication de ${postData.author.username}`} cover={false} />}
						<AnimatePresence>
							{showHeartAnimation && (
								<motion.div key="heart" className="absolute inset-0 flex items-center justify-center pointer-events-none z-10"
									initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.2, 0.95, 1.1, 1], opacity: [0, 1, 1, 1, 1, 0] }}
									exit={{ scale: 1, opacity: 0 }} transition={{ duration: 0.8, ease: "easeOut" }}>
									<Heart className="w-20 h-20 text-white fill-white drop-shadow-lg" />
								</motion.div>
							)}
						</AnimatePresence>
					</div>

					<div className="flex-1 min-h-0 flex flex-col md:border-l bg-white">
						<div className="px-3 py-2 border-b pr-12">
							<PostHeader username={postData.author.username} userAvatar={postData.author.image} famille={postData.author.emailVerified}
								postId={postData._id} createdAt={postData.createdAt} onDeleted={() => setDialogOpen(false)} />
						</div>

						<div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4 text-sm">
							{postData.caption && (
								<UserProfile username={postData.author.username} image={postData.author.image} emailVerified={postData.author.emailVerified}
									avatarSize={34} text={postData.caption} textCreatedAt={ilya(postData.createdAt)} />
							)}
							<div className="flex items-center gap-2 text-gray-500 font-semibold">
								<MessageSquare className="w-4 h-4" /> {comments?.length ? `${comments.length} commentaire${comments.length > 1 ? "s" : ""}` : "Pas encore de commentaire. Sois le premier !"}
							</div>
							{hauts.map((c) => (
								<div key={c._id} className="space-y-2">
									{unComment(c, false)}
									{reponses(c._id).map((r) => unComment(r, true))}
								</div>
							))}
						</div>
						<div className="border-t p-3" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
							<VuPar postId={postData._id} vues={postData.vues} />
							{reponse && (
								<div className="mb-1 flex items-center justify-between gap-2 rounded-xl bg-[#e8f4f2] px-3 py-1.5 text-sm font-semibold text-[#0f766e]">
									<span>↪ Réponse à @{reponse.username}</span>
									<button type="button" aria-label="Annuler la réponse" onClick={() => setReponse(null)} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white cursor-pointer"><X className="w-4 h-4" /></button>
								</div>
							)}
							<PostActions isLiked={isLiked} isBookmarked={isBookmarked} likesCount={likesCount} bookmarksCount={bookmarksCount}
								onToggleLike={toggleLike} onToggleBookmark={toggleBookmark} addComment={envoie} postId={postData._id} />
						</div>
					</div>
				</div>
				<Signaler genre="comment" cible={aSignaler || "0"} ouvert={!!aSignaler} fermer={() => setASignaler(null)} />
			</DialogContent>
		</Dialog>
	)
}

export default CommentsDialog
