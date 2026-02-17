import { useState } from "react";
import { useLocation } from "wouter";
import {
  useChatbots,
  useCreateChatbot,
  useUpdateChatbot,
  useDeleteChatbot,
} from "@/hooks/use-company";
import {
  Plus,
  Bot,
  GitGraph,
  ArrowRight,
  Trash2,
  FileDown,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

export default function Chatbots() {
  const [, navigate] = useLocation();
  const { data: chatbots, isLoading } = useChatbots();
  const { mutate: createChatbot, isPending: isCreating } = useCreateChatbot();
  const { mutate: updateChatbot } = useUpdateChatbot();
  const { mutate: deleteChatbot } = useDeleteChatbot();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [keyword, setKeyword] = useState("");

  const handleCreate = () => {
    if (!name) return;
    createChatbot(
      {
        name,
        triggerKeyword: keyword,
        active: false,
        nodes: [],
        edges: [],
      },
      {
        onSuccess: () => {
          setIsOpen(false);
          setName("");
          setKeyword("");
        },
      },
    );
  };

  const handleToggleActive = (botId: number, currentActive: boolean | null) => {
    updateChatbot({ id: botId, data: { active: !currentActive } });
  };

  const handleDelete = (botId: number) => {
    deleteChatbot(botId);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1
            className="text-3xl font-display font-bold tracking-tight"
            data-testid="text-chatbots-title"
          >
            Fluxos de Chatbot
          </h1>
          <p className="text-muted-foreground mt-1">
            Crie fluxos de conversa automatizados para seus clientes.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => window.open("/api/guide/chatbot-pdf", "_blank")}
            data-testid="button-download-guide"
          >
            <FileDown className="w-4 h-4 mr-2" />
            Guia PDF
          </Button>
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button
                className="shadow-lg shadow-primary/25"
                data-testid="button-new-flow"
              >
                <Plus className="w-4 h-4 mr-2" />
                Novo Fluxo
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Criar Fluxo de Chatbot</DialogTitle>
                <DialogDescription>
                  Configure as informações básicas do seu novo fluxo de
                  automação.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome do Fluxo</Label>
                  <Input
                    id="name"
                    data-testid="input-flow-name"
                    placeholder="Ex: Mensagem de Boas-vindas"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="keyword">
                    Palavra-chave de Ativação (Opcional)
                  </Label>
                  <Input
                    id="keyword"
                    data-testid="input-flow-keyword"
                    placeholder="Ex: oi, ajuda"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={handleCreate}
                  disabled={isCreating}
                  data-testid="button-create-flow"
                >
                  {isCreating ? "Criando..." : "Criar Fluxo"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {isLoading ? (
        <div>Carregando fluxos...</div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {chatbots?.map((bot) => (
            <Card
              key={bot.id}
              className="group transition-colors"
              data-testid={`card-chatbot-${bot.id}`}
            >
              <CardHeader className="flex flex-row items-start justify-between gap-1 space-y-0 pb-2">
                <div className="p-2 bg-primary/10 rounded-lg text-primary">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Switch
                    checked={bot.active || false}
                    onCheckedChange={() =>
                      handleToggleActive(bot.id, bot.active)
                    }
                    data-testid={`switch-active-${bot.id}`}
                  />
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive"
                        data-testid={`button-delete-chatbot-${bot.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Excluir fluxo</AlertDialogTitle>
                        <AlertDialogDescription>
                          Tem certeza que deseja excluir o fluxo "{bot.name}"?
                          Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel
                          data-testid={`button-cancel-delete-${bot.id}`}
                        >
                          Cancelar
                        </AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(bot.id)}
                          data-testid={`button-confirm-delete-${bot.id}`}
                        >
                          Excluir
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <CardTitle className="text-lg">{bot.name}</CardTitle>
                <CardDescription className="mt-1 flex items-center gap-2">
                  <GitGraph className="w-3 h-3" />
                  {bot.nodes?.length || 0} nós
                </CardDescription>
                {bot.triggerKeyword && (
                  <div className="mt-4">
                    <Badge variant="secondary" className="font-mono text-xs">
                      Gatilho: {bot.triggerKeyword}
                    </Badge>
                  </div>
                )}
              </CardContent>
              <CardFooter className="pt-2">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => navigate(`/chatbots/${bot.id}/editor`)}
                  data-testid={`button-open-editor-${bot.id}`}
                >
                  Abrir Editor <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </CardFooter>
            </Card>
          ))}

          {(!chatbots || chatbots.length === 0) && (
            <div className="col-span-full flex flex-col items-center justify-center p-12 border-2 border-dashed border-border rounded-md text-muted-foreground">
              <Bot className="w-12 h-12 opacity-20 mb-4" />
              <p className="font-medium">Nenhum fluxo criado ainda</p>
              <p className="text-sm">
                Crie seu primeiro fluxo de chatbot para automatizar respostas.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
