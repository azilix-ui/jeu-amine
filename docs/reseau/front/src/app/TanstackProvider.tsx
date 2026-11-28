"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ReactNode, useState } from "react"

export default function ReactQueryProvider({
	children,
}: {
	children: ReactNode
}) {
	// useState ensures the client isn’t recreated on every render
	const [queryClient] = useState(() => new QueryClient({
		// 28/11 : moins de relances quand le serveur est occupé (chaque relance est une requête de plus), et pas de rechargement à chaque retour sur l'onglet
		defaultOptions: { queries: { retry: (n, e: any) => !(e?.name === "CanceledError") && n < 2, retryDelay: (n) => 1500 * 2 ** n, refetchOnWindowFocus: false, staleTime: 15_000 } },
	}))

	return (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	)
}
