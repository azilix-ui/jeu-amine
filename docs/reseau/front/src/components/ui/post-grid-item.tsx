import React from "react"
import CommentsDialog from "./comments-dialog"
import { Heart, MessageCircle, Clapperboard, Music2, Eye } from "lucide-react"
import { filtreCss } from "@/lib/filtres"
import { usePostLikes } from "@/hooks/usePostLikes"
import { Post } from "@/types/post"

const PostGridItem = ({ post }: { post: Post }) => {
	const {
		liked,
		bookmarked,
		likesCount,
		bookmarksCount,
		toggleBookmark,
		toggleLike,
	} = usePostLikes(post._id, post.isBookmarked, post.bookmarksCount, post.likes)

	return (
		<CommentsDialog
			key={post._id}
			postData={post}
			isLiked={liked}
			isBookmarked={bookmarked}
			likesCount={likesCount}
			bookmarksCount={bookmarksCount}
			toggleLike={toggleLike}
			toggleBookmark={toggleBookmark}
		>
			<button type="button" aria-label={`Ouvrir la publication de ${post.author.username}`} className="block w-full aspect-square relative cursor-pointer group">
				{/* eslint-disable-next-line @next/next/no-img-element */}
				{post.sondage ? (
					<span className="absolute inset-0 flex flex-col items-center justify-center gap-1 p-2 text-center text-white font-bold text-xs sm:text-sm bg-gradient-to-br from-[#0f766e] via-[#1f5fbf] to-[#7a3fd1]"><span className="text-2xl">📊</span><span className="line-clamp-3">{post.sondage.question}</span></span>
				) : (
				<img src={post.image || "/reseau/avatar.svg"} alt={post.caption ? post.caption.slice(0, 80) : `Publication de ${post.author.username}`} loading="lazy" decoding="async" style={{ filter: filtreCss(post.filtre) }} className="absolute inset-0 w-full h-full object-cover bg-gray-100" />
				)}
				{/* 18/12 : les compteurs toujours visibles (sur tablette, il n'y a pas de survol) */}
				<span className="absolute bottom-1 left-1 flex items-center gap-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-bold text-white">
					<span className="flex items-center gap-0.5"><Heart className="w-3 h-3 fill-current" />{likesCount}</span>
					<span className="flex items-center gap-0.5"><MessageCircle className="w-3 h-3 fill-current" />{post.commentsCount || 0}</span>
					{typeof post.vues === "number" && <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" />{post.vues}</span>}
				</span>
				{post.video && <Clapperboard className="absolute top-2 right-2 w-5 h-5 text-white drop-shadow" aria-label="Vidéo" />}
				{!post.video && post.musique && <Music2 className="absolute top-2 right-2 w-5 h-5 text-white drop-shadow" aria-label="Avec musique" />}

				{/* Hover overlay */}
				<div className="absolute group inset-0 hover:bg-black/40 transition-all duration-200 flex items-center justify-center">
					<div className="text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-center">
						<div className="flex items-center gap-4">
							<span className="flex items-center gap-1">
								<Heart className="w-5 h-5 fill-current" />{" "}
								{post.likes ? post.likes.length : 0}
							</span>
							<span className="flex items-center gap-1">
								<MessageCircle className="w-5 h-5 fill-current" />{" "}
								{post.commentsCount ? post.commentsCount : 0}
							</span>
						</div>
					</div>
				</div>
			</button>
		</CommentsDialog>
	)
}

export default PostGridItem
