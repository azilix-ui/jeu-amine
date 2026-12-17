"use client"
// 18/12 : « 👁 Vu par 5 » sous ses propres publications (on touche pour voir qui)
import { Eye } from "lucide-react"
import UsersListDialog from "@/components/ui/users-list-dialog"

export default function VuPar({ postId, vues }: { postId: string; vues?: number | null }) {
	if (vues === null || vues === undefined) return null
	return (
		<UsersListDialog postId={postId} type="vues" title="Vu par">
			<button type="button" className="flex items-center gap-1.5 min-h-10 text-sm font-semibold text-gray-600 hover:text-gray-900 cursor-pointer">
				<Eye className="w-4 h-4" /> Vu par {vues} personne{vues > 1 ? "s" : ""}
			</button>
		</UsersListDialog>
	)
}
