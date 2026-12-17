"use client"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import axios_instance from "@/config/axios"
import toast from "react-hot-toast"

// 28/11 : les commentaires arrivent déjà avec le fil (initial) ; on ne les redemande au serveur que si on en a besoin
// (fenêtre des commentaires ouverte, ou publication sans commentaires joints). Avant : une requête par publication affichée.
export const usePostComments = (postId: string, opts: { initial?: any[]; actif?: boolean } = {}) => {
	const queryClient = useQueryClient()

	// Fetch comments from API
	const {
		data: comments = [],
		isLoading,
		error,
	} = useQuery({
		queryKey: ["comments", postId],
		queryFn: async () => {
			const response = await axios_instance.get(`/comments/get/${postId}`)
			if (!response.data.success) {
				throw new Error(response.data.message || "Impossible de charger les commentaires")
			}
			return response.data.data
		},
		enabled: opts.actif !== false,
		initialData: Array.isArray(opts.initial) ? opts.initial : undefined,
		staleTime: Array.isArray(opts.initial) ? 60_000 : 0,
	})

	const addCommentMutation = useMutation({
		mutationFn: async ({ commentText, parent }: { commentText: string; parent?: string | null }) => {
			const response = await axios_instance.post(`/comments/create/${postId}`, {
				text: commentText,
				parent: parent || undefined,
			})
			if (!response.data.success) {
				throw new Error(response.data.message || "Le commentaire n'est pas parti")
			}
			return response.data.data
		},

		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["comments", postId] })
		},
	})

	const addComment = (commentText: string, parent?: string | null) => {
		toast.promise(
			async () => {
				await addCommentMutation.mutateAsync({ commentText, parent })
			},
			{
				loading: "Envoi…",
				success: parent ? "Réponse publiée" : "Commentaire publié",
				error: "Le commentaire n'est pas parti",
			}
		)
	}

	const removeComment = (id: string) =>
		toast.promise(
			(async () => {
				const { data } = await axios_instance.post(`/comments/delete/${id}`)
				if (!data.success) throw new Error(data.message)
				queryClient.invalidateQueries({ queryKey: ["comments", postId] })
			})(),
			{ loading: "Suppression…", success: "Commentaire supprimé", error: (e: any) => e?.response?.data?.message || "Ça n'a pas marché" }
		)

	return {
		removeComment,
		comments,
		isLoading,
		error,
		addComment,
		isAddingComment: addCommentMutation.isPending,
	}
}
