import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Search,
  Filter,
  MoreVertical,
  Phone,
  CheckCircle2,
  Clock,
  UserPlus,
  ArrowRight,
  MessageSquare,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import {
  useConversations,
  useConversation,
  useSendMessage,
  useUpdateConversation,
  useDeleteConversation,
} from "@/hooks/use-inbox";
import { useUsers } from "@/hooks/use-company";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { MessageList } from "@/components/inbox/MessageList";
import { ChatInput } from "@/components/inbox/ChatInput";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { cn } from "@/lib/utils";
import { Conversation, Contact, Message } from "@shared/schema";

type ConversationWithDetails = Conversation & {
  contact: Contact;
  lastMessage?: Message;
  unreadCount: number;
};

const STATUS_LABELS: Record<string, string> = {
  aberto: "Aberto",
  aguardando: "Aguardando",
  resolvido: "Resolvido",
};

export default function Inbox() {
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState<
    "aberto" | "aguardando" | "resolvido"
  >("aberto");
  const [search, setSearch] = useState("");

  const { data: conversations, isLoading: isLoadingList } = useConversations({
    status: filterStatus,
  });
  const { data: activeConversation, isLoading: isLoadingChat } =
    useConversation(selectedId);
  const { mutate: sendMessage } = useSendMessage(selectedId!);
  const { mutate: updateConversation } = useUpdateConversation(selectedId!);
  const { mutate: deleteConversation } = useDeleteConversation();
  const { data: teamMembers } = useUsers();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const filteredConversations =
    conversations?.filter(
      (c) =>
        c.contact.name?.toLowerCase().includes(search.toLowerCase()) ||
        c.contact.phone.includes(search),
    ) || [];

  const handleStatusChange = (
    status: "aberto" | "aguardando" | "resolvido",
  ) => {
    if (selectedId) {
      updateConversation({ status });
    }
  };

  const handleAssign = (userId: number) => {
    if (selectedId) {
      updateConversation({ assignedToId: userId });
    }
  };

  return (
    <div className="flex h-screen bg-background pt-[1px]">
      <div className="w-96 border-r border-border flex flex-col bg-card">
        <div className="p-4 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              data-testid="input-search-conversations"
              placeholder="Buscar conversas..."
              className="pl-9 h-10 rounded-xl bg-muted/50 border-transparent focus:bg-background focus:border-primary"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <Tabs
            value={filterStatus}
            onValueChange={(v) => setFilterStatus(v as any)}
            className="w-full"
          >
            <TabsList className="w-full grid grid-cols-3 h-9 bg-muted/50 p-1">
              <TabsTrigger
                value="aberto"
                className="text-xs font-medium rounded-md"
                data-testid="tab-aberto"
              >
                Aberto
              </TabsTrigger>
              <TabsTrigger
                value="aguardando"
                className="text-xs font-medium rounded-md"
                data-testid="tab-aguardando"
              >
                Aguardando
              </TabsTrigger>
              <TabsTrigger
                value="resolvido"
                className="text-xs font-medium rounded-md"
                data-testid="tab-resolvido"
              >
                Resolvido
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <ScrollArea className="flex-1">
          {isLoadingList ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              Carregando conversas...
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground flex flex-col items-center">
              <MessageSquare className="w-10 h-10 mb-2 opacity-20" />
              <p className="text-sm">
                Nenhuma conversa {STATUS_LABELS[filterStatus]?.toLowerCase()}{" "}
                encontrada.
              </p>
            </div>
          ) : (
            <div className="flex flex-col">
              {filteredConversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setSelectedId(conv.id)}
                  data-testid={`conversation-item-${conv.id}`}
                  className={cn(
                    "flex items-start gap-3 p-4 text-left transition-colors border-l-4",
                    selectedId === conv.id
                      ? "bg-primary/5 border-primary"
                      : "hover:bg-muted/50 border-transparent",
                  )}
                >
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary font-medium text-sm">
                      {conv.contact.name?.slice(0, 2).toUpperCase() || "??"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-1">
                      <span
                        className={cn(
                          "font-medium truncate text-sm",
                          selectedId === conv.id
                            ? "text-foreground"
                            : "text-foreground/90",
                        )}
                      >
                        {conv.contact.name || conv.contact.phone}
                      </span>
                      {conv.lastMessageAt && (
                        <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                          {format(new Date(conv.lastMessageAt), "dd MMM", {
                            locale: ptBR,
                          })}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate line-clamp-1 h-4">
                      {conv.lastMessage?.content || "Sem mensagens ainda"}
                    </p>
                  </div>
                  {conv.unreadCount > 0 && (
                    <Badge
                      variant="default"
                      className="h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px]"
                    >
                      {conv.unreadCount}
                    </Badge>
                  )}
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      <div className="flex-1 flex flex-col min-w-0 bg-muted/10">
        {selectedId ? (
          <>
            <div className="h-16 border-b border-border bg-card px-6 flex items-center justify-between shadow-sm z-10">
              <div className="flex items-center gap-3">
                <Avatar className="h-9 w-9 border border-border">
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {activeConversation?.contact.name
                      ?.slice(0, 2)
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-semibold text-sm leading-none">
                    {activeConversation?.contact.name ||
                      activeConversation?.contact.phone}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    {activeConversation?.contact.phone}
                    <span className="w-1 h-1 rounded-full bg-border mx-1" />
                    <span
                      className={cn(
                        activeConversation?.status === "aberto"
                          ? "text-green-500"
                          : activeConversation?.status === "aguardando"
                            ? "text-orange-500"
                            : "text-muted-foreground",
                      )}
                    >
                      {STATUS_LABELS[activeConversation?.status || ""] ||
                        activeConversation?.status}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  data-testid="button-resolve"
                  className={cn(
                    "h-8 gap-2",
                    activeConversation?.status === "resolvido"
                      ? "bg-green-50 text-green-700 border-green-200"
                      : "",
                  )}
                  onClick={() => handleStatusChange("resolvido")}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Resolver
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      data-testid="button-conversation-menu"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onClick={() => setShowDeleteDialog(true)}
                      data-testid="button-delete-conversation"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Excluir conversa
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {isLoadingChat ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <MessageList
                messages={activeConversation?.messages || []}
                currentUser={user ?? null}
              />
            )}

            <ChatInput
              onSend={sendMessage}
              disabled={activeConversation?.status === "resolvido"}
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground bg-muted/10 p-8">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <MessageSquare className="w-8 h-8 opacity-50" />
            </div>
            <h3 className="font-semibold text-lg text-foreground">
              Nenhuma conversa selecionada
            </h3>
            <p className="text-sm max-w-xs text-center mt-2">
              Escolha uma conversa da lista para começar a atender seus
              contatos.
            </p>
          </div>
        )}
      </div>

      {selectedId && activeConversation && (
        <div className="w-80 border-l border-border bg-card flex flex-col overflow-y-auto">
          <div className="p-6 text-center border-b border-border bg-muted/10">
            <Avatar className="h-20 w-20 mx-auto mb-4 border-4 border-card shadow-sm">
              <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold">
                {activeConversation.contact.name?.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <h2 className="font-bold text-lg">
              {activeConversation.contact.name}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {activeConversation.contact.phone}
            </p>
            <div className="flex justify-center gap-2 mt-4">
              <Button
                size="sm"
                variant="outline"
                className="h-8 w-8 p-0 rounded-full"
              >
                <Phone className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 w-8 p-0 rounded-full"
              >
                <UserPlus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">
                Status da Conversa
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant={
                    activeConversation.status === "aberto"
                      ? "default"
                      : "outline"
                  }
                  size="sm"
                  className="w-full justify-start gap-2"
                  onClick={() => handleStatusChange("aberto")}
                  data-testid="button-status-aberto"
                >
                  <ArrowRight className="w-3 h-3" /> Aberto
                </Button>
                <Button
                  variant={
                    activeConversation.status === "aguardando"
                      ? "secondary"
                      : "outline"
                  }
                  size="sm"
                  className="w-full justify-start gap-2"
                  onClick={() => handleStatusChange("aguardando")}
                  data-testid="button-status-aguardando"
                >
                  <Clock className="w-3 h-3" /> Aguardando
                </Button>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">
                Atendente Responsável
              </h4>
              <select
                className="w-full text-sm rounded-md border border-input bg-background px-3 py-2"
                value={activeConversation.assignedToId || ""}
                onChange={(e) => handleAssign(Number(e.target.value))}
                data-testid="select-assigned-agent"
              >
                <option value="">Não atribuído</option>
                {teamMembers?.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>

            <Separator />

            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">
                Tags
              </h4>
              <div className="flex flex-wrap gap-2">
                {activeConversation.contact.tags?.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="font-normal border border-border"
                  >
                    {tag}
                  </Badge>
                )) || (
                  <p className="text-xs text-muted-foreground italic">
                    Sem tags
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir conversa</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir esta conversa? Todas as mensagens
              serão removidas permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete-conversation">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-confirm-delete-conversation"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (selectedId) {
                  deleteConversation(selectedId);
                  setSelectedId(null);
                }
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
