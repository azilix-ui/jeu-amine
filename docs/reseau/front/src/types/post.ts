import { type Comment } from "./comment"

export type Post = {
	_id: string
	caption: string
	image: string
	type?: "image" | "video"
	video?: string | null
	musique?: { src: string; volV: number; volM: number; titre?: string } | null
	filtre?: string
	author: {
		username: string
		image?: string
		emailVerified: boolean
	}
	likes: {
		username: string
		image?: string
		emailVerified: boolean
	}[]
	isBookmarked: boolean
	bookmarksCount: number
	createdAt: string
	comments: Comment[]
	commentsCount: number
	// 18/12 : « vu par » (seulement pour l'auteur, sinon null), et les sondages
	vues?: number | null
	estMoi?: boolean
	sondage?: Sondage | null
}
export type Sondage = { question: string; options: { t: string; n: number }[]; monVote: number | null; total: number; auteur: boolean }
