import { useState, useRef, useEffect, useMemo } from "react";
import { Send, Paperclip, Smile, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useQuickReplies } from "@/hooks/use-company";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

interface ChatInputProps {
  onSend: (content: string) => void;
  disabled?: boolean;
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [content, setContent] = useState("");
  const [quickReplyOpen, setQuickReplyOpen] = useState(false);
  const [slashMode, setSlashMode] = useState(false);
  const { data: quickReplies } = useQuickReplies();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const slashFilter =
    slashMode && content.startsWith("/") ? content.slice(1).toLowerCase() : "";

  const filteredReplies = useMemo(() => {
    if (!quickReplies) return [];
    if (!slashMode) return quickReplies;
    if (!slashFilter) return quickReplies;
    return quickReplies.filter(
      (r) =>
        r.title.toLowerCase().includes(slashFilter) ||
        r.shortcut?.toLowerCase().includes(slashFilter) ||
        r.content.toLowerCase().includes(slashFilter),
    );
  }, [quickReplies, slashMode, slashFilter]);

  useEffect(() => {
    if (content === "/") {
      setSlashMode(true);
      setQuickReplyOpen(true);
    } else if (content.startsWith("/") && slashMode) {
      if (filteredReplies.length === 0) {
        setQuickReplyOpen(false);
      } else {
        setQuickReplyOpen(true);
      }
    } else if (slashMode && !content.startsWith("/")) {
      setSlashMode(false);
      setQuickReplyOpen(false);
    }
  }, [content, slashMode, filteredReplies.length]);

  const handleSend = () => {
    if (!content.trim()) return;
    onSend(content);
    setContent("");
    setSlashMode(false);
    setQuickReplyOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    if (e.key === "Escape" && quickReplyOpen) {
      setQuickReplyOpen(false);
      setSlashMode(false);
    }
  };

  const handleSelectQuickReply = (replyContent: string) => {
    setContent(replyContent);
    setQuickReplyOpen(false);
    setSlashMode(false);
    textareaRef.current?.focus();
  };

  const handleButtonClick = () => {
    setSlashMode(false);
    setQuickReplyOpen(!quickReplyOpen);
  };

  const replyList = slashMode ? filteredReplies : quickReplies || [];

  return (
    <div className="p-4 border-t border-border bg-card/50 backdrop-blur-sm">
      <div className="flex gap-2 items-end max-w-4xl mx-auto">
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground shrink-0"
          disabled={disabled}
          data-testid="button-attachment"
        >
          <Paperclip className="w-5 h-5" />
        </Button>

        <Popover
          open={quickReplyOpen}
          onOpenChange={(open) => {
            if (!open) {
              setQuickReplyOpen(false);
              setSlashMode(false);
            }
          }}
        >
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground shrink-0"
              disabled={disabled}
              onClick={handleButtonClick}
              data-testid="button-quick-replies"
            >
              <Zap className="w-5 h-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-0" align="start" side="top">
            <div className="p-3 border-b border-border">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary" />
                <p className="text-sm font-medium">Respostas Rápidas</p>
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">
                Clique para inserir ou digite{" "}
                <Badge variant="secondary" className="text-[10px] px-1 py-0">
                  /atalho
                </Badge>{" "}
                no chat
              </p>
            </div>
            <ScrollArea className="max-h-64">
              {replyList.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground flex flex-col items-center">
                  <Zap className="w-8 h-8 mb-2 opacity-20" />
                  <p className="text-xs">
                    {slashMode
                      ? "Nenhuma resposta encontrada para este filtro."
                      : "Nenhuma resposta rápida cadastrada."}
                  </p>
                  {!slashMode && (
                    <p className="text-[10px] mt-1 text-muted-foreground/70">
                      Crie em Configurações &gt; Respostas Rápidas
                    </p>
                  )}
                </div>
              ) : (
                <div className="p-1">
                  {replyList.map((reply) => (
                    <button
                      key={reply.id}
                      className="w-full text-left px-3 py-2.5 rounded-md hover-elevate cursor-pointer transition-colors"
                      onClick={() => handleSelectQuickReply(reply.content)}
                      data-testid={`quick-reply-${reply.id}`}
                    >
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-medium text-foreground text-sm">
                          {reply.title}
                        </span>
                        {reply.shortcut && (
                          <Badge
                            variant="secondary"
                            className="text-[10px] px-1.5 py-0 font-mono"
                          >
                            /{reply.shortcut}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {reply.content}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </PopoverContent>
        </Popover>

        <div className="flex-1 relative">
          <Textarea
            ref={textareaRef}
            data-testid="input-message"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Digite uma mensagem... (/ para respostas rápidas)"
            className="min-h-[2.5rem] max-h-32 resize-none py-2.5 px-4 rounded-xl border-border focus:ring-1 focus:ring-primary focus:border-primary pr-10"
            rows={1}
            disabled={disabled}
          />
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-1 bottom-1 text-muted-foreground"
            disabled={disabled}
            data-testid="button-emoji"
          >
            <Smile className="w-5 h-5" />
          </Button>
        </div>

        <Button
          data-testid="button-send-message"
          onClick={handleSend}
          disabled={!content.trim() || disabled}
          className="shrink-0 rounded-xl shadow-lg shadow-primary/20"
          size="icon"
        >
          <Send className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
}
