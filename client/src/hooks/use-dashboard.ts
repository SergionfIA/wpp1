import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";

export function useDashboardStats() {
  return useQuery({
    queryKey: [api.dashboard.stats.path],
    queryFn: async () => {
      const res = await fetch(api.dashboard.stats.path, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao buscar estatísticas do painel");
      return api.dashboard.stats.responses[200].parse(await res.json());
    },
    refetchInterval: 30000,
  });
}
