import { useState } from "react";
import { useChatbots, useCreateChatbot } from "@/hooks/use-company";
import { Plus, Play, MoreHorizontal, Bot, GitGraph, ArrowRight } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

export default function Chatbots() {
  const { data: chatbots, isLoading } = useChatbots();
  const { mutate: createChatbot, isPending: isCreating } = useCreateChatbot();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [keyword, setKeyword] = useState("");

  const handleCreate = () => {
    if (!name) return;
    createChatbot({ 
      name, 
      triggerKeyword: keyword, 
      active: false,
      nodes: [],
      edges: []
    }, {
      onSuccess: () => {
        setIsOpen(false);
        setName("");
        setKeyword("");
      },
    });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight" data-testid="text-chatbots-title">Fluxos de Chatbot</h1>
          <p className="text-muted-foreground mt-1">Crie fluxos de conversa automatizados para seus clientes.</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-lg shadow-primary/25" data-testid="button-new-flow">
              <Plus className="w-4 h-4 mr-2" />
              Novo Fluxo
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Fluxo de Chatbot</DialogTitle>
              <DialogDescription>
                Configure as informações básicas do seu novo fluxo de automação.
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
                <Label htmlFor="keyword">Palavra-chave de Ativação (Opcional)</Label>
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
              <Button onClick={handleCreate} disabled={isCreating} data-testid="button-create-flow">
                {isCreating ? "Criando..." : "Criar Fluxo"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div>Carregando fluxos...</div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {chatbots?.map((bot) => (
            <Card key={bot.id} className="group hover:border-primary/50 transition-colors cursor-pointer" data-testid={`card-chatbot-${bot.id}`}>
              <CardHeader className="flex flex-row items-start justify-between gap-1 space-y-0 pb-2">
                <div className="p-2 bg-primary/10 rounded-lg text-primary">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch checked={bot.active || false} />
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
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
                <Button variant="outline" className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors" data-testid={`button-open-editor-${bot.id}`}>
                  Abrir Editor <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </CardFooter>
            </Card>
          ))}
          
          {(!chatbots || chatbots.length === 0) && (
            <div className="col-span-full flex flex-col items-center justify-center p-12 border-2 border-dashed border-border rounded-xl text-muted-foreground">
              <Bot className="w-12 h-12 opacity-20 mb-4" />
              <p className="font-medium">Nenhum fluxo criado ainda</p>
              <p className="text-sm">Crie seu primeiro fluxo de chatbot para automatizar respostas.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
