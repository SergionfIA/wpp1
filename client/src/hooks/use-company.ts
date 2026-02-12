import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";

// === COMPANY ===
export function useCompany() {
  return useQuery({
    queryKey: [api.company.get.path],
    queryFn: async () => {
      const res = await fetch(api.company.get.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch company");
      return api.company.get.responses[200].parse(await res.json());
    },
  });
}

type UpdateCompanyInput = z.infer<typeof api.company.update.input>;

export function useUpdateCompany() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: UpdateCompanyInput) => {
      const res = await fetch(api.company.update.path, {
        method: api.company.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update company");
      return api.company.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.company.get.path] });
      toast({ title: "Saved", description: "Company settings updated" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update settings", variant: "destructive" });
    },
  });
}

// === USERS ===
export function useUsers() {
  return useQuery({
    queryKey: [api.users.list.path],
    queryFn: async () => {
      const res = await fetch(api.users.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch users");
      return api.users.list.responses[200].parse(await res.json());
    },
  });
}

type CreateUserInput = z.infer<typeof api.users.create.input>;

export function useCreateUser() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateUserInput) => {
      const res = await fetch(api.users.create.path, {
        method: api.users.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create user");
      return api.users.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.users.list.path] });
      toast({ title: "Success", description: "Team member added" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add user", variant: "destructive" });
    },
  });
}

// === CHATBOTS ===
export function useChatbots() {
  return useQuery({
    queryKey: [api.chatbots.list.path],
    queryFn: async () => {
      const res = await fetch(api.chatbots.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch chatbots");
      return api.chatbots.list.responses[200].parse(await res.json());
    },
  });
}

type CreateChatbotInput = z.infer<typeof api.chatbots.create.input>;

export function useCreateChatbot() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateChatbotInput) => {
      const res = await fetch(api.chatbots.create.path, {
        method: api.chatbots.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create chatbot");
      return api.chatbots.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.chatbots.list.path] });
      toast({ title: "Success", description: "Chatbot flow created" });
    },
  });
}
