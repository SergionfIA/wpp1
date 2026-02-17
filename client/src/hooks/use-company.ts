import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";

// === EMPRESA ===
export function useCompany() {
  return useQuery({
    queryKey: [api.company.get.path],
    queryFn: async () => {
      const res = await fetch(api.company.get.path, { credentials: "include" });
      if (!res.ok) throw new Error("Falha ao buscar empresa");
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
      if (!res.ok) throw new Error("Falha ao atualizar empresa");
      return api.company.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.company.get.path] });
      toast({
        title: "Salvo",
        description: "Configurações da empresa atualizadas",
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao atualizar configurações",
        variant: "destructive",
      });
    },
  });
}

// === USUÁRIOS ===
export function useUsers() {
  return useQuery({
    queryKey: [api.users.list.path],
    queryFn: async () => {
      const res = await fetch(api.users.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Falha ao buscar usuários");
      return api.users.list.responses[200].parse(await res.json());
    },
  });
}

type CreateUserInput = z.infer<typeof api.users.create.input>;
type UpdateUserInput = z.infer<typeof api.users.update.input>;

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
      if (!res.ok) throw new Error("Falha ao criar usuário");
      return api.users.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.users.list.path] });
      toast({ title: "Sucesso", description: "Membro da equipe adicionado" });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao adicionar usuário",
        variant: "destructive",
      });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: UpdateUserInput }) => {
      const res = await fetch(buildUrl(api.users.update.path, { id }), {
        method: api.users.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao atualizar usuário");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.users.list.path] });
      toast({ title: "Sucesso", description: "Usuário atualizado" });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao atualizar usuário",
        variant: "destructive",
      });
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(buildUrl(api.users.delete.path, { id }), {
        method: api.users.delete.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao excluir usuário");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.users.list.path] });
      toast({ title: "Sucesso", description: "Usuário removido" });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao remover usuário",
        variant: "destructive",
      });
    },
  });
}

// === CHATBOTS ===
export function useChatbots() {
  return useQuery({
    queryKey: [api.chatbots.list.path],
    queryFn: async () => {
      const res = await fetch(api.chatbots.list.path, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao buscar chatbots");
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
      if (!res.ok) throw new Error("Falha ao criar chatbot");
      return api.chatbots.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.chatbots.list.path] });
      toast({ title: "Sucesso", description: "Fluxo de chatbot criado" });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao criar fluxo de chatbot",
        variant: "destructive",
      });
    },
  });
}

export function useUpdateChatbot() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: number;
      data: Partial<CreateChatbotInput>;
    }) => {
      const res = await fetch(buildUrl(api.chatbots.update.path, { id }), {
        method: api.chatbots.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao atualizar chatbot");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.chatbots.list.path] });
      toast({ title: "Sucesso", description: "Fluxo de chatbot atualizado" });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao atualizar fluxo",
        variant: "destructive",
      });
    },
  });
}

export function useDeleteChatbot() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(buildUrl(api.chatbots.delete.path, { id }), {
        method: api.chatbots.delete.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao excluir chatbot");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.chatbots.list.path] });
      toast({ title: "Sucesso", description: "Fluxo de chatbot excluído" });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao excluir fluxo",
        variant: "destructive",
      });
    },
  });
}

// === RESPOSTAS RÁPIDAS ===
export function useQuickReplies() {
  return useQuery({
    queryKey: [api.quickReplies.list.path],
    queryFn: async () => {
      const res = await fetch(api.quickReplies.list.path, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao buscar respostas rápidas");
      return api.quickReplies.list.responses[200].parse(await res.json());
    },
  });
}

type CreateQuickReplyInput = z.infer<typeof api.quickReplies.create.input>;

export function useCreateQuickReply() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateQuickReplyInput) => {
      const res = await fetch(api.quickReplies.create.path, {
        method: api.quickReplies.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao criar resposta rápida");
      return api.quickReplies.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.quickReplies.list.path] });
      toast({ title: "Sucesso", description: "Resposta rápida criada" });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao criar resposta rápida",
        variant: "destructive",
      });
    },
  });
}

export function useDeleteQuickReply() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(buildUrl(api.quickReplies.delete.path, { id }), {
        method: api.quickReplies.delete.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao excluir resposta rápida");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.quickReplies.list.path] });
      toast({ title: "Sucesso", description: "Resposta rápida excluída" });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao excluir resposta rápida",
        variant: "destructive",
      });
    },
  });
}

// === CLÍNICAS ===
export function useClinics() {
  return useQuery({
    queryKey: [api.clinics.list.path],
    queryFn: async () => {
      const res = await fetch(api.clinics.list.path, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao buscar clinicas");
      return api.clinics.list.responses[200].parse(await res.json());
    },
  });
}

type CreateClinicInput = z.infer<typeof api.clinics.create.input>;

export function useCreateClinic() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateClinicInput) => {
      const res = await fetch(api.clinics.create.path, {
        method: api.clinics.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao criar clinica");
      return api.clinics.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.clinics.list.path] });
      toast({ title: "Sucesso", description: "Clinica cadastrada" });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao criar clinica",
        variant: "destructive",
      });
    },
  });
}

export function useUpdateClinic() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: number;
      data: Partial<CreateClinicInput>;
    }) => {
      const res = await fetch(buildUrl(api.clinics.update.path, { id }), {
        method: api.clinics.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao atualizar clinica");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.clinics.list.path] });
      toast({ title: "Sucesso", description: "Clinica atualizada" });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao atualizar clinica",
        variant: "destructive",
      });
    },
  });
}

export function useDeleteClinic() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(buildUrl(api.clinics.delete.path, { id }), {
        method: api.clinics.delete.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao excluir clinica");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.clinics.list.path] });
      toast({ title: "Sucesso", description: "Clinica excluida" });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao excluir clinica",
        variant: "destructive",
      });
    },
  });
}

// === GOOGLE CALENDAR ===
export function useGoogleCalendars() {
  return useQuery({
    queryKey: [api.calendar.listCalendars.path],
    queryFn: async () => {
      const res = await fetch(api.calendar.listCalendars.path, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao listar calendarios");
      return api.calendar.listCalendars.responses[200].parse(await res.json());
    },
    retry: false,
  });
}

export function useCalendarLinks() {
  return useQuery({
    queryKey: [api.calendar.links.path],
    queryFn: async () => {
      const res = await fetch(api.calendar.links.path, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao buscar vinculos");
      return api.calendar.links.responses[200].parse(await res.json());
    },
  });
}

type CreateCalendarLinkInput = z.infer<typeof api.calendar.createLink.input>;

export function useCreateCalendarLink() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateCalendarLinkInput) => {
      const res = await fetch(api.calendar.createLink.path, {
        method: api.calendar.createLink.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao vincular calendario");
      return api.calendar.createLink.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.calendar.links.path] });
      toast({
        title: "Sucesso",
        description: "Calendario vinculado a clinica",
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao vincular calendario",
        variant: "destructive",
      });
    },
  });
}

export function useDeleteCalendarLink() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(buildUrl(api.calendar.deleteLink.path, { id }), {
        method: api.calendar.deleteLink.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Falha ao desvincular");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.calendar.links.path] });
      toast({ title: "Sucesso", description: "Vinculo removido" });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao desvincular",
        variant: "destructive",
      });
    },
  });
}
