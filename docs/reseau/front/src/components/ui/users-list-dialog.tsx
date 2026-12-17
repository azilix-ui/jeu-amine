"use client"
import { BASE, profil, ilya } from "@/lib/utils"

import { useEffect, useState } from "react"
import Image from "next/image"
import { BadgeCheck, Loader2 } from "lucide-react"
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import {
	useUserFollowers,
	useUserFollowing,
	usePostLikes,
	usePostVues,
} from "@/hooks/useUserLists"
import { useFollowUser } from "@/hooks/useFollowUser"
import { useUserStore } from "@/store/store"
import { User } from "@/types/user"
import { useQueryClient } from "@tanstack/react-query"

interface UsersListDialogProps {
	children: React.ReactNode
	username?: string
	type: "followers" | "following" | "likes" | "vues" | "votes"
	options?: string[]   // les réponses d'un sondage (liste « votes »)
	title: string
	postId?: string // Required for likes
}

const UsersListDialog = ({
	children,
	username,
	type,
	title,
	postId,
	options,
}: UsersListDialogProps) => {
	const [open, setOpen] = useState(false)
	const currentUsername = useUserStore((state) => state.username)

	// Use appropriate hook based on type
	const followersQuery = useUserFollowers(
		username,
		type === "followers" && open
	)
	const followingQuery = useUserFollowing(
		username,
		type === "following" && open
	)
	const likesQuery = usePostLikes(postId, type === "likes" && open)
	const vuesQuery = usePostVues(postId, type === "vues" && open, "vues")
	const votesQuery = usePostVues(postId, type === "votes" && open, "votes")
	const queryClient = useQueryClient()

	let users: User[] = []
	let isLoading = false
	let error = null

	useEffect(() => {
		if (!open) return
		switch (type) {
			case "followers":
				queryClient.invalidateQueries({
					queryKey: ["user-followers", username],
				})
				break
			case "following":
				queryClient.invalidateQueries({
					queryKey: ["user-following", username],
				})
				break
			case "likes":
				queryClient.invalidateQueries({ queryKey: ["post-likes", postId] })
				break
			case "vues":
			case "votes":
				queryClient.invalidateQueries({ queryKey: ["post-" + type, postId] })
				break
		}
	}, [open, type, username, postId, queryClient])

	switch (type) {
		case "followers":
			users = followersQuery.data || []
			isLoading = followersQuery.isLoading
			error = followersQuery.error
			break
		case "following":
			users = followingQuery.data || []
			isLoading = followingQuery.isLoading
			error = followingQuery.error
			break
		case "likes":
			users = likesQuery.data || []
			isLoading = likesQuery.isLoading
			error = likesQuery.error
			break
		case "vues":
		case "votes": {
			const q = type === "vues" ? vuesQuery : votesQuery
			users = q.data || []
			isLoading = q.isLoading
			error = q.error
			break
		}
	}

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent className="sm:max-w-[400px] max-h-[600px]">
				<DialogHeader className="border-b pb-4">
					<DialogTitle className="text-center">{title}</DialogTitle>
				</DialogHeader>

				<div className="flex-1 overflow-y-auto max-h-[400px]">
					{isLoading ? (
						<div className="space-y-4 p-4">
							{Array.from({ length: 6 }).map((_, i) => (
								<div key={i} className="flex items-center gap-3">
									<div className="w-11 h-11 bg-gray-200 animate-pulse rounded-full" />
									<div className="flex-1">
										<div className="h-4 bg-gray-200 animate-pulse rounded w-20 mb-1" />
										<div className="h-3 bg-gray-200 animate-pulse rounded w-16" />
									</div>
									<div className="h-8 bg-gray-200 animate-pulse rounded w-20" />
								</div>
							))}
						</div>
					) : error ? (
						<div className="text-center py-8 text-red-500">
							<p>Impossible de charger la liste</p>
						</div>
					) : users && users.length > 0 ? (
						<div className="">
							{users.map((user: User) => (
								<UserItem
									key={user._id}
									user={user}
									currentUsername={currentUsername}
									detail={type === "votes" && options && typeof (user as any).choix === "number" ? `a voté « ${options[(user as any).choix] ?? "?"} »` : type === "vues" && (user as any).quand ? "a vu " + ilya((user as any).quand) : undefined}
								/>
							))}
						</div>
					) : (
						<div className="text-center py-8 text-gray-500">
							<p>Personne pour l&apos;instant</p>
						</div>
					)}
				</div>
			</DialogContent>
		</Dialog>
	)
}

interface UserItemProps {
	user: User
	currentUsername: string | null
	detail?: string
}

const UserItem = ({ user, currentUsername, detail }: UserItemProps) => {
	const isOwnProfile = user.username === currentUsername

	const {
		isFollowing: isFollowingState,
		isLoading: isFollowLoading,
		toggleFollow,
	} = useFollowUser(user.username, user.isFollowing || false, 0)

	return (
		<div className="flex items-center gap-3 p-2 min-h-14 hover:bg-gray-50 transition-colors cursor-pointer">
			<div className="flex-shrink-0">
				<Image
					src={user.image || "/reseau/avatar.svg"}
					alt={user.username}
					width={44}
					height={44}
					style={{
						borderRadius: "50%",
						objectFit: "cover",
						aspectRatio: "1 / 1",
					}}
				/>
			</div>

			<div
				className="flex-1 min-w-0"
				onClick={() => {
					window.location.href = BASE + profil(user.username)
				}}
			>
				<div className="flex items-center gap-1">
					<span className="font-semibold text-sm truncate">
						{user.username}
					</span>
					{user.emailVerified && (
						<BadgeCheck className="w-4 h-4 text-[#0f766e] flex-shrink-0" aria-label="Famille Missaoui" />
					)}
				</div>
				{user.name && <p className="text-gray-500 text-xs truncate">{user.name}</p>}
				{detail && <p className="text-[#0f766e] text-xs font-semibold truncate">{detail}</p>}
			</div>

			{!isOwnProfile && (
				<Button
					size="sm"
					variant={isFollowingState ? "outline" : "default"}
					onClick={toggleFollow}
					disabled={isFollowLoading}
					className="text-sm px-4 h-11 min-w-[90px] rounded-xl cursor-pointer"
				>
					{isFollowLoading ? (
						<Loader2 className="w-3 h-3 animate-spin" />
					) : isFollowingState ? (
						"Abonné(e)"
					) : (
						"Suivre"
					)}
				</Button>
			)}
		</div>
	)
}

export default UsersListDialog
