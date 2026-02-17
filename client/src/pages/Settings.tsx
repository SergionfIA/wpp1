import { useState } from "react";
import {
  useCompany,
  useUpdateCompany,
  useQuickReplies,
  useCreateQuickReply,
  useDeleteQuickReply,
  useGoogleCalendars,
  useClinics,
  useCalendarLinks,
  useCreateCalendarLink,
  useDeleteCalendarLink,
} from "@/hooks/use-company";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Loader2,
  MessageSquare,
  Calendar,
  Zap,
  Plus,
  Trash2,
  Link2,
  Unlink,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { useEffect } from "react";

export default function Settings() {
  const { data: company, isLoading } = useCompany();
  const { mutate: updateCompany, isPending } = useUpdateCompany();
  const { data: quickReplies, isLoading: isLoadingReplies } = useQuickReplies();
  const { mutate: createQuickReply, isPending: isCreating } =
    useCreateQuickReply();
  const { mutate: deleteQuickReply } = useDeleteQuickReply();
  const {
    data: googleCalendars,
    isLoading: isLoadingCalendars,
    isError: calendarError,
  } = useGoogleCalendars();
  const { data: clinics } = useClinics();
  const { data: calendarLinks } = useCalendarLinks();
  const { mutate: createCalendarLink, isPending: isLinking } =
    useCreateCalendarLink();
  const { mutate: deleteCalendarLink } = useDeleteCalendarLink();
  const [showNewReply, setShowNewReply] = useState(false);
  const [deleteReplyId, setDeleteReplyId] = useState<number | null>(null);
  const [newReply, setNewReply] = useState({
    title: "",
    content: "",
    shortcut: "",
  });
  const [linkCalendarId, setLinkCalendarId] = useState("");
  const [linkClinicId, setLinkClinicId] = useState("");

  const generalForm = useForm({
    defaultValues: { name: "" },
  });

  const whatsappForm = useForm({
    defaultValues: {
      whatsappPhoneId: "",
      whatsappWabaId: "",
      whatsappToken: "",
    },
  });

  useEffect(() => {
    if (company) {
      generalForm.reset({ name: company.name });
      whatsappForm.reset({
        whatsappPhoneId: company.whatsappPhoneId || "",
        whatsappWabaId: company.whatsappWabaId || "",
        whatsappToken: company.whatsappToken || "",
      });
    }
  }, [company]);

  const saveGeneral = (data: any) => {
    updateCompany({ name: data.name });
  };

  const saveWhatsapp = (data: any) => {
    updateCompany({
      whatsappPhoneId: data.whatsappPhoneId,
      whatsappWabaId: data.whatsappWabaId,
      whatsappToken: data.whatsappToken,
    });
  };

  if (isLoading) return <div className="p-8">Carregando configurações...</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div>
        <h1
          className="text-3xl font-display font-bold tracking-tight"
          data-testid="text-settings-title"
        >
          Configurações
        </h1>
        <p className="text-muted-foreground mt-1">
          Gerencie o perfil da empresa e integrações.
        </p>
      </div>

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="general" data-testid="tab-general">
            Geral
          </TabsTrigger>
          <TabsTrigger value="whatsapp" data-testid="tab-whatsapp">
            WhatsApp
          </TabsTrigger>
          <TabsTrigger value="quick-replies" data-testid="tab-quick-replies">
            Respostas Rápidas
          </TabsTrigger>
          <TabsTrigger value="integrations" data-testid="tab-integrations">
            Integrações
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <form onSubmit={generalForm.handleSubmit(saveGeneral)}>
            <Card>
              <CardHeader>
                <CardTitle>Perfil da Empresa</CardTitle>
                <CardDescription>
                  Dados da sua empresa visíveis para os membros da equipe.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome da Empresa</Label>
                  <Input
                    id="name"
                    {...generalForm.register("name")}
                    data-testid="input-company-name"
                  />
                </div>
              </CardContent>
              <CardFooter className="border-t pt-6 bg-muted/20">
                <Button
                  type="submit"
                  disabled={isPending}
                  data-testid="button-save-general"
                >
                  {isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Salvar Alterações
                </Button>
              </CardFooter>
            </Card>
          </form>
        </TabsContent>

        <TabsContent value="whatsapp">
          <form onSubmit={whatsappForm.handleSubmit(saveWhatsapp)}>
            <Card>
              <CardHeader>
                <CardTitle>WhatsApp Business API</CardTitle>
                <CardDescription>
                  Configure as credenciais da sua aplicação Meta Developer.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phoneId">ID do Número de Telefone</Label>
                    <Input
                      id="phoneId"
                      {...whatsappForm.register("whatsappPhoneId")}
                      className="font-mono text-sm"
                      data-testid="input-phone-id"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="wabaId">
                      ID da Conta WhatsApp Business
                    </Label>
                    <Input
                      id="wabaId"
                      {...whatsappForm.register("whatsappWabaId")}
                      className="font-mono text-sm"
                      data-testid="input-waba-id"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="token">Token de Acesso Permanente</Label>
                  <Input
                    id="token"
                    type="password"
                    {...whatsappForm.register("whatsappToken")}
                    className="font-mono text-sm"
                    data-testid="input-whatsapp-token"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    O token é armazenado de forma segura e nunca exibido em
                    texto simples.
                  </p>
                </div>

                <div className="rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900 p-4 mt-4">
                  <div className="flex gap-2">
                    <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <div>
                      <h4 className="font-medium text-blue-900 dark:text-blue-300 text-sm">
                        URL do Webhook
                      </h4>
                      <p className="text-xs text-blue-700 dark:text-blue-400 mt-1">
                        Use esta URL no painel do Meta App Developer:
                      </p>
                      <code className="text-xs bg-white dark:bg-blue-950 px-2 py-1 rounded border border-blue-200 dark:border-blue-800 mt-2 block w-fit">
                        {window.location.origin}/api/webhook/meta
                      </code>
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="border-t pt-6 bg-muted/20">
                <Button
                  type="submit"
                  disabled={isPending}
                  data-testid="button-save-whatsapp"
                >
                  {isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Salvar Configuração
                </Button>
              </CardFooter>
            </Card>
          </form>
        </TabsContent>

        <TabsContent value="quick-replies">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle>Respostas Rápidas</CardTitle>
                <CardDescription>
                  Crie atalhos de mensagens pré-definidas para agilizar o
                  atendimento. Use "/" no chat para acessar.
                </CardDescription>
              </div>
              <Button
                onClick={() => setShowNewReply(true)}
                data-testid="button-add-quick-reply"
              >
                <Plus className="w-4 h-4 mr-2" />
                Nova Resposta
              </Button>
            </CardHeader>
            <CardContent>
              {isLoadingReplies ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  Carregando...
                </div>
              ) : !quickReplies || quickReplies.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground flex flex-col items-center">
                  <Zap className="w-10 h-10 mb-2 opacity-20" />
                  <p className="text-sm">Nenhuma resposta rápida cadastrada.</p>
                  <p className="text-xs mt-1">
                    Crie atalhos para mensagens frequentes.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {quickReplies.map((reply) => (
                    <div
                      key={reply.id}
                      className="flex items-start justify-between gap-4 p-4 rounded-lg border border-border"
                      data-testid={`quick-reply-item-${reply.id}`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">
                            {reply.title}
                          </span>
                          {reply.shortcut && (
                            <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded font-mono">
                              /{reply.shortcut}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {reply.content}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive shrink-0"
                        onClick={() => setDeleteReplyId(reply.id)}
                        data-testid={`button-delete-reply-${reply.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Dialog open={showNewReply} onOpenChange={setShowNewReply}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nova Resposta Rápida</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="reply-title">Título</Label>
                  <Input
                    id="reply-title"
                    placeholder="Ex: Saudação inicial"
                    value={newReply.title}
                    onChange={(e) =>
                      setNewReply({ ...newReply, title: e.target.value })
                    }
                    data-testid="input-reply-title"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reply-shortcut">Atalho (opcional)</Label>
                  <Input
                    id="reply-shortcut"
                    placeholder="Ex: ola"
                    value={newReply.shortcut}
                    onChange={(e) =>
                      setNewReply({ ...newReply, shortcut: e.target.value })
                    }
                    data-testid="input-reply-shortcut"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Digite /{newReply.shortcut || "atalho"} no chat para usar
                    esta resposta.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reply-content">Mensagem</Label>
                  <Textarea
                    id="reply-content"
                    placeholder="Digite o conteúdo da mensagem..."
                    value={newReply.content}
                    onChange={(e) =>
                      setNewReply({ ...newReply, content: e.target.value })
                    }
                    rows={4}
                    data-testid="input-reply-content"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setShowNewReply(false)}
                  data-testid="button-cancel-reply"
                >
                  Cancelar
                </Button>
                <Button
                  disabled={
                    !newReply.title.trim() ||
                    !newReply.content.trim() ||
                    isCreating
                  }
                  onClick={() => {
                    createQuickReply(
                      {
                        title: newReply.title,
                        content: newReply.content,
                        shortcut: newReply.shortcut || null,
                      },
                      {
                        onSuccess: () => {
                          setShowNewReply(false);
                          setNewReply({ title: "", content: "", shortcut: "" });
                        },
                      },
                    );
                  }}
                  data-testid="button-save-reply"
                >
                  {isCreating && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Salvar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <AlertDialog
            open={deleteReplyId !== null}
            onOpenChange={(open) => !open && setDeleteReplyId(null)}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir resposta rápida</AlertDialogTitle>
                <AlertDialogDescription>
                  Tem certeza que deseja excluir esta resposta rápida? Esta ação
                  não pode ser desfeita.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel data-testid="button-cancel-delete-reply">
                  Cancelar
                </AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => {
                    if (deleteReplyId) {
                      deleteQuickReply(deleteReplyId);
                      setDeleteReplyId(null);
                    }
                  }}
                  data-testid="button-confirm-delete-reply"
                >
                  Excluir
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </TabsContent>

        <TabsContent value="integrations">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Google Agenda - Vinculos
                </CardTitle>
                <CardDescription>
                  Vincule sub-calendarios do Google a clinicas para gerenciar
                  agendamentos automaticamente.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {calendarError ? (
                  <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-4 text-sm text-destructive">
                    Google Calendar nao conectado. Verifique a integracao no
                    painel do Replit.
                  </div>
                ) : isLoadingCalendars ? (
                  <div className="text-center py-6 text-muted-foreground text-sm">
                    Carregando calendarios...
                  </div>
                ) : (
                  <>
                    <div className="space-y-4 p-4 rounded-lg border border-border">
                      <h4 className="text-sm font-medium flex items-center gap-2">
                        <Link2 className="w-4 h-4" />
                        Novo Vinculo
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Calendario Google</Label>
                          <Select
                            value={linkCalendarId}
                            onValueChange={setLinkCalendarId}
                          >
                            <SelectTrigger data-testid="select-calendar">
                              <SelectValue placeholder="Selecionar calendario" />
                            </SelectTrigger>
                            <SelectContent>
                              {googleCalendars?.map((cal) => (
                                <SelectItem key={cal.id} value={cal.id}>
                                  {cal.summary}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Clinica</Label>
                          <Select
                            value={linkClinicId}
                            onValueChange={setLinkClinicId}
                          >
                            <SelectTrigger data-testid="select-clinic-for-link">
                              <SelectValue placeholder="Selecionar clinica" />
                            </SelectTrigger>
                            <SelectContent>
                              {clinics
                                ?.filter((c) => c.active)
                                .map((c) => (
                                  <SelectItem key={c.id} value={String(c.id)}>
                                    {c.name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <Button
                          onClick={() => {
                            if (linkCalendarId && linkClinicId) {
                              const cal = googleCalendars?.find(
                                (c) => c.id === linkCalendarId,
                              );
                              createCalendarLink(
                                {
                                  clinicId: Number(linkClinicId),
                                  calendarId: linkCalendarId,
                                  calendarName: cal?.summary || "",
                                },
                                {
                                  onSuccess: () => {
                                    setLinkCalendarId("");
                                    setLinkClinicId("");
                                  },
                                },
                              );
                            }
                          }}
                          disabled={
                            !linkCalendarId || !linkClinicId || isLinking
                          }
                          data-testid="button-create-calendar-link"
                        >
                          {isLinking ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <Link2 className="w-4 h-4 mr-2" />
                          )}
                          Vincular
                        </Button>
                      </div>
                    </div>

                    {calendarLinks && calendarLinks.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-medium">Vinculos Ativos</h4>
                        {calendarLinks.map((link: any) => (
                          <div
                            key={link.id}
                            className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border"
                            data-testid={`calendar-link-${link.id}`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                              <div className="min-w-0">
                                <p className="text-sm font-medium truncate">
                                  {link.calendarName}
                                </p>
                                <p className="text-xs text-muted-foreground truncate">
                                  Clinica:{" "}
                                  {clinics?.find((c) => c.id === link.clinicId)
                                    ?.name || `ID ${link.clinicId}`}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteCalendarLink(link.id)}
                              data-testid={`button-delete-link-${link.id}`}
                            >
                              <Unlink className="w-4 h-4 text-destructive" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}

                    {googleCalendars && googleCalendars.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-medium">
                          Calendarios Disponiveis ({googleCalendars.length})
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {googleCalendars.map((cal) => {
                            const linked = calendarLinks?.find(
                              (l: any) => l.calendarId === cal.id,
                            );
                            return (
                              <div
                                key={cal.id}
                                className="flex items-center gap-2 p-2.5 rounded-lg border border-border text-sm"
                              >
                                <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                <span className="truncate flex-1">
                                  {cal.summary}
                                </span>
                                {linked && (
                                  <Badge variant="secondary">Vinculado</Badge>
                                )}
                                {cal.primary && (
                                  <Badge variant="outline">Principal</Badge>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
