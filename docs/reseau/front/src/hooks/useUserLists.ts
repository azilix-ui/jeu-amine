import { useQuery } from "@tanstack/react-query"
import { User } from "@/types/user"
import axios_instance from "@/config/axios"

interface UserListResponse {
	message: string
	data: User[]
	success: boolean
}

interface PostLikesResponse {
	message: string
	data: User[]
	success: boolean
}

export const useUserFollowers = (
	username: string | undefined,
	enabled = true
) => {
	return useQuery({
		queryKey: ["user-followers", username],
		queryFn: async (): Promise<User[]> => {
			if (!username) throw new Error("Nom manquant")

			const response = await axios_instance.get<UserListResponse>(
				`/users/${username}/followers`
			)
			return response.data.data
		},
		enabled: enabled && !!username,
	})
}

export const useUserFollowing = (
	username: string | undefined,
	enabled = true
) => {
	return useQuery({
		queryKey: ["user-following", username],
		queryFn: async (): Promise<User[]> => {
			if (!username) throw new Error("Nom manquant")

			const response = await axios_instance.get<UserListResponse>(
				`/users/${username}/following`
			)
			return response.data.data
		},
		enabled: enabled && !!username,
	})
}

export const usePostLikes = (postId: string | undefined, enabled = true) => {
	return useQuery({
		queryKey: ["post-likes", postId],
		queryFn: async (): Promise<User[]> => {
			if (!postId) throw new Error("Publication manquante")

			const response = await axios_instance.get<PostLikesResponse>(
				`/posts/${postId}/likes`
			)
			return response.data.data
		},
		enabled: enabled && !!postId,
	})
}

// 18/12 : qui a vu une publication, et qui a voté (seulement pour son auteur)
export const usePostVues = (postId: string | undefined, enabled = true, quoi: "vues" | "votes" = "vues") => {
	return useQuery({
		queryKey: ["post-" + quoi, postId],
		queryFn: async (): Promise<User[]> => {
			if (!postId) throw new Error("Publication manquante")
			const r = await axios_instance.get(`/posts/${postId}/${quoi}`)
			if (!r.data.success) throw new Error(r.data.message)
			return r.data.data
		},
		enabled: enabled && !!postId,
	})
}
