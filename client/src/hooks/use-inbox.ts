import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";

type ListConversationsParams = z.infer<NonNullable<typeof api.conversations.list.input>>;
type CreateMessageInput = z.infer<typeof api.messages.create.input>;
type UpdateConversationInput = z.infer<typeof api.conversations.update.input>;

export function useConversations(params?: ListConversationsParams) {
  // Convert params to URL search string
  const queryString = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : '';
  const queryKey = [api.conversations.list.path, JSON.stringify(params)];

  return useQuery({
    queryKey,
    queryFn: async () => {
      const res = await fetch(api.conversations.list.path + queryString, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch conversations");
      return api.conversations.list.responses[200].parse(await res.json());
    },
    refetchInterval: 5000, // Poll every 5s for new messages (MVP approach)
  });
}

export function useConversation(id: number | null) {
  return useQuery({
    queryKey: [api.conversations.get.path, id],
    queryFn: async () => {
      if (!id) return null;
      const url = buildUrl(api.conversations.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch conversation");
      return api.conversations.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
    refetchInterval: 3000, // Faster poll for active chat
  });
}

export function useSendMessage(conversationId: number) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateMessageInput) => {
      const url = buildUrl(api.messages.create.path, { conversationId });
      const res = await fetch(url, {
        method: api.messages.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to send message");
      return api.messages.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.conversations.get.path, conversationId] });
      queryClient.invalidateQueries({ queryKey: [api.conversations.list.path] });
    },
    onError: () => {
      toast({ title: "Error", description: "Could not send message", variant: "destructive" });
    },
  });
}

export function useUpdateConversation(id: number) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: UpdateConversationInput) => {
      const url = buildUrl(api.conversations.update.path, { id });
      const res = await fetch(url, {
        method: api.conversations.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update conversation");
      return api.conversations.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.conversations.get.path, id] });
      queryClient.invalidateQueries({ queryKey: [api.conversations.list.path] });
      toast({ title: "Updated", description: "Conversation updated successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Update failed", variant: "destructive" });
    },
  });
}
