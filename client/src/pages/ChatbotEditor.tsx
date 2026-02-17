import { useState, useRef, useCallback, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useChatbots, useUpdateChatbot } from "@/hooks/use-company";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  MessageSquare,
  List,
  GitBranch,
  Zap,
  GripVertical,
  X,
  CalendarCheck,
} from "lucide-react";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface FlowNode {
  id: string;
  type: "message" | "menu" | "condition" | "action" | "agendamento";
  content: string;
  position: { x: number; y: number };
}

interface FlowEdge {
  id: string;
  source: string;
  target: string;
}

const NODE_TYPE_CONFIG = {
  message: {
    label: "Mensagem",
    icon: MessageSquare,
    color: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30",
  },
  menu: {
    label: "Menu",
    icon: List,
    color:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  },
  condition: {
    label: "Condição",
    icon: GitBranch,
    color:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",
  },
  action: {
    label: "Acao",
    icon: Zap,
    color:
      "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30",
  },
  agendamento: {
    label: "Agendamento",
    icon: CalendarCheck,
    color: "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/30",
  },
} as const;

export default function ChatbotEditor() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const chatbotId = Number(params.id);

  const { data: chatbots, isLoading } = useChatbots();
  const { mutate: updateChatbot, isPending: isSaving } = useUpdateChatbot();

  const chatbot = chatbots?.find((c) => c.id === chatbotId);

  const [nodes, setNodes] = useState<FlowNode[]>([]);
  const [edges, setEdges] = useState<FlowEdge[]>([]);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatbot) {
      setNodes((chatbot.nodes as FlowNode[]) || []);
      setEdges((chatbot.edges as FlowEdge[]) || []);
    }
  }, [chatbot]);

  const addNode = useCallback((type: FlowNode["type"]) => {
    const newNode: FlowNode = {
      id: `node_${Date.now()}`,
      type,
      content: "",
      position: { x: 200 + Math.random() * 200, y: 100 + Math.random() * 200 },
    };
    setNodes((prev) => [...prev, newNode]);
    setEditingNodeId(newNode.id);
  }, []);

  const deleteNode = useCallback(
    (nodeId: string) => {
      setNodes((prev) => prev.filter((n) => n.id !== nodeId));
      setEdges((prev) =>
        prev.filter((e) => e.source !== nodeId && e.target !== nodeId),
      );
      if (editingNodeId === nodeId) setEditingNodeId(null);
      if (connectingFrom === nodeId) setConnectingFrom(null);
    },
    [editingNodeId, connectingFrom],
  );

  const updateNodeContent = useCallback((nodeId: string, content: string) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, content } : n)),
    );
  }, []);

  const handleNodeClick = useCallback(
    (nodeId: string) => {
      if (connectingFrom && connectingFrom !== nodeId) {
        const edgeExists = edges.some(
          (e) => e.source === connectingFrom && e.target === nodeId,
        );
        if (!edgeExists) {
          const newEdge: FlowEdge = {
            id: `edge_${Date.now()}`,
            source: connectingFrom,
            target: nodeId,
          };
          setEdges((prev) => [...prev, newEdge]);
        }
        setConnectingFrom(null);
      }
    },
    [connectingFrom, edges],
  );

  const deleteEdge = useCallback((edgeId: string) => {
    setEdges((prev) => prev.filter((e) => e.id !== edgeId));
  }, []);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent, nodeId: string) => {
      if ((e.target as HTMLElement).closest("[data-drag-handle]")) {
        e.preventDefault();
        const node = nodes.find((n) => n.id === nodeId);
        if (!node || !canvasRef.current) return;
        const canvasRect = canvasRef.current.getBoundingClientRect();
        setDraggingNodeId(nodeId);
        setDragOffset({
          x: e.clientX - canvasRect.left - node.position.x,
          y: e.clientY - canvasRect.top - node.position.y,
        });
      }
    },
    [nodes],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!draggingNodeId || !canvasRef.current) return;
      const canvasRect = canvasRef.current.getBoundingClientRect();
      const newX = Math.max(0, e.clientX - canvasRect.left - dragOffset.x);
      const newY = Math.max(0, e.clientY - canvasRect.top - dragOffset.y);
      setNodes((prev) =>
        prev.map((n) =>
          n.id === draggingNodeId
            ? { ...n, position: { x: newX, y: newY } }
            : n,
        ),
      );
    },
    [draggingNodeId, dragOffset],
  );

  const handleMouseUp = useCallback(() => {
    setDraggingNodeId(null);
  }, []);

  const handleSave = () => {
    updateChatbot({
      id: chatbotId,
      data: { nodes: nodes as any, edges: edges as any },
    });
  };

  const getNodeCenter = (node: FlowNode) => ({
    x: node.position.x + 120,
    y: node.position.y + 40,
  });

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!chatbot) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4">
        <p
          className="text-muted-foreground"
          data-testid="text-chatbot-not-found"
        >
          Chatbot não encontrado
        </p>
        <Button
          variant="outline"
          onClick={() => navigate("/chatbots")}
          data-testid="button-back-not-found"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      <aside className="w-64 shrink-0 bg-slate-900 dark:bg-slate-950 text-white p-4 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:text-white"
            onClick={() => navigate("/chatbots")}
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <h2
            className="text-sm font-semibold truncate"
            data-testid="text-editor-title"
          >
            {chatbot.name}
          </h2>
        </div>

        <div className="border-t border-white/10 pt-4">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-3">
            Adicionar nó
          </p>
          <div className="flex flex-col gap-2">
            {(
              Object.entries(NODE_TYPE_CONFIG) as [
                FlowNode["type"],
                (typeof NODE_TYPE_CONFIG)[keyof typeof NODE_TYPE_CONFIG],
              ][]
            ).map(([type, config]) => (
              <Button
                key={type}
                variant="ghost"
                className="justify-start text-slate-300 hover:text-white"
                onClick={() => addNode(type)}
                data-testid={`button-add-${type}`}
              >
                <config.icon className="w-4 h-4 mr-2" />
                {config.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="border-t border-white/10 pt-4">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-3">
            Conexões
          </p>
          {connectingFrom ? (
            <div className="space-y-2">
              <p className="text-xs text-emerald-400">
                Clique em outro nó para conectar
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-slate-300 hover:text-white"
                onClick={() => setConnectingFrom(null)}
                data-testid="button-cancel-connect"
              >
                <X className="w-3 h-3 mr-2" />
                Cancelar
              </Button>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Selecione "Conectar" em um nó
            </p>
          )}
        </div>

        {edges.length > 0 && (
          <div className="border-t border-white/10 pt-4">
            <p className="text-xs text-slate-400 uppercase tracking-wider mb-3">
              Arestas ({edges.length})
            </p>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {edges.map((edge) => {
                const sourceNode = nodes.find((n) => n.id === edge.source);
                const targetNode = nodes.find((n) => n.id === edge.target);
                return (
                  <div
                    key={edge.id}
                    className="flex items-center justify-between text-xs text-slate-400 gap-1"
                  >
                    <span className="truncate">
                      {sourceNode
                        ? NODE_TYPE_CONFIG[sourceNode.type].label
                        : "?"}{" "}
                      →{" "}
                      {targetNode
                        ? NODE_TYPE_CONFIG[targetNode.type].label
                        : "?"}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-5 text-slate-500 hover:text-red-400"
                      onClick={() => deleteEdge(edge.id)}
                      data-testid={`button-delete-edge-${edge.id}`}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-auto">
          <Button
            className="w-full"
            onClick={handleSave}
            disabled={isSaving}
            data-testid="button-save-flow"
          >
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? "Salvando..." : "Salvar Fluxo"}
          </Button>
        </div>
      </aside>

      <div
        ref={canvasRef}
        className="flex-1 relative overflow-auto bg-muted/30"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        data-testid="canvas-editor"
      >
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ minWidth: "2000px", minHeight: "2000px" }}
        >
          <defs>
            <pattern
              id="grid"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.3"
                className="text-muted-foreground/20"
              />
            </pattern>
            <marker
              id="arrowhead"
              markerWidth="10"
              markerHeight="7"
              refX="10"
              refY="3.5"
              orient="auto"
            >
              <polygon
                points="0 0, 10 3.5, 0 7"
                className="fill-muted-foreground/50"
              />
            </marker>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
          {edges.map((edge) => {
            const sourceNode = nodes.find((n) => n.id === edge.source);
            const targetNode = nodes.find((n) => n.id === edge.target);
            if (!sourceNode || !targetNode) return null;
            const start = getNodeCenter(sourceNode);
            const end = getNodeCenter(targetNode);
            const midX = (start.x + end.x) / 2;
            return (
              <path
                key={edge.id}
                d={`M ${start.x} ${start.y} C ${midX} ${start.y}, ${midX} ${end.y}, ${end.x} ${end.y}`}
                fill="none"
                stroke="hsl(var(--muted-foreground) / 0.4)"
                strokeWidth="2"
                markerEnd="url(#arrowhead)"
              />
            );
          })}
        </svg>

        <div
          className="relative"
          style={{ minWidth: "2000px", minHeight: "2000px" }}
        >
          {nodes.map((node) => {
            const config = NODE_TYPE_CONFIG[node.type];
            const IconComp = config.icon;
            const isEditing = editingNodeId === node.id;
            const isConnectSource = connectingFrom === node.id;

            return (
              <div
                key={node.id}
                className="absolute"
                style={{
                  left: node.position.x,
                  top: node.position.y,
                  width: 240,
                }}
                onMouseDown={(e) => handleMouseDown(e, node.id)}
                onClick={() => handleNodeClick(node.id)}
                data-testid={`node-${node.id}`}
              >
                <Card
                  className={`border ${config.color} ${isConnectSource ? "ring-2 ring-emerald-500" : ""} ${connectingFrom && connectingFrom !== node.id ? "cursor-crosshair" : ""}`}
                >
                  <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 p-3 pb-1">
                    <div className="flex items-center gap-2">
                      <div
                        data-drag-handle
                        className="cursor-grab active:cursor-grabbing"
                      >
                        <GripVertical className="w-4 h-4 text-muted-foreground/50" />
                      </div>
                      <IconComp className="w-4 h-4" />
                      <CardTitle className="text-xs font-medium">
                        {config.label}
                      </CardTitle>
                    </div>
                    <div
                      className="flex items-center gap-0.5"
                      style={{ visibility: "visible" }}
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConnectingFrom(node.id);
                        }}
                        data-testid={`button-connect-${node.id}`}
                      >
                        <GitBranch className="w-3 h-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNode(node.id);
                        }}
                        data-testid={`button-delete-node-${node.id}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-3 pt-1">
                    {isEditing ? (
                      <Textarea
                        autoFocus
                        value={node.content}
                        onChange={(e) =>
                          updateNodeContent(node.id, e.target.value)
                        }
                        onBlur={() => setEditingNodeId(null)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") setEditingNodeId(null);
                        }}
                        placeholder="Digite o conteúdo..."
                        className="text-xs min-h-[60px] resize-none"
                        onClick={(e) => e.stopPropagation()}
                        data-testid={`textarea-node-content-${node.id}`}
                      />
                    ) : (
                      <div
                        className="text-xs text-muted-foreground min-h-[40px] cursor-text rounded-md border border-transparent hover:border-border p-2"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingNodeId(node.id);
                        }}
                        data-testid={`text-node-content-${node.id}`}
                      >
                        {node.content || "Clique para editar..."}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>

        {nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center text-muted-foreground">
              <Plus className="w-12 h-12 mx-auto opacity-20 mb-4" />
              <p className="font-medium">Nenhum nó adicionado</p>
              <p className="text-sm">
                Use a barra lateral para adicionar nós ao fluxo
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
