import { useState, useRef, useEffect } from "react";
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

interface ChatInputProps {
  onSend: (content: string) => void;
  disabled?: boolean;
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [content, setContent] = useState("");
  const [quickReplyOpen, setQuickReplyOpen] = useState(false);
  const [quickReplyFilter, setQuickReplyFilter] = useState("");
  const { data: quickReplies } = useQuickReplies();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const filteredReplies = quickReplies?.filter(
    (r) =>
      r.title.toLowerCase().includes(quickReplyFilter.toLowerCase()) ||
      r.shortcut?.toLowerCase().includes(quickReplyFilter.toLowerCase()) ||
      r.content.toLowerCase().includes(quickReplyFilter.toLowerCase())
  ) || [];

  useEffect(() => {
    if (content.startsWith("/") && content.length > 1) {
      setQuickReplyFilter(content.slice(1));
      if (!quickReplyOpen && filteredReplies.length > 0) {
        setQuickReplyOpen(true);
      }
    } else {
      if (quickReplyOpen && content.startsWith("/")) {
      } else {
        setQuickReplyFilter("");
      }
    }
  }, [content]);

  const handleSend = () => {
    if (!content.trim()) return;
    onSend(content);
    setContent("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSelectQuickReply = (replyContent: string) => {
    setContent(replyContent);
    setQuickReplyOpen(false);
    setQuickReplyFilter("");
    textareaRef.current?.focus();
  };

  return (
    <div className="p-4 border-t border-border bg-card/50 backdrop-blur-sm">
      <div className="flex gap-2 items-end max-w-4xl mx-auto">
        <Button variant="ghost" size="icon" className="text-muted-foreground shrink-0" disabled={disabled} data-testid="button-attachment">
          <Paperclip className="w-5 h-5" />
        </Button>

        <Popover open={quickReplyOpen} onOpenChange={setQuickReplyOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground shrink-0"
              disabled={disabled}
              data-testid="button-quick-replies"
            >
              <Zap className="w-5 h-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-0" align="start" side="top">
            <div className="p-2 border-b border-border">
              <p className="text-xs font-medium text-muted-foreground px-2 py-1">Respostas Rápidas</p>
            </div>
            <ScrollArea className="max-h-60">
              {filteredReplies.length === 0 ? (
                <div className="p-4 text-center text-xs text-muted-foreground">
                  Nenhuma resposta rápida encontrada.
                </div>
              ) : (
                <div className="p-1">
                  {filteredReplies.map((reply) => (
                    <Button
                      key={reply.id}
                      variant="ghost"
                      className="w-full justify-start text-left flex-col items-start"
                      onClick={() => handleSelectQuickReply(reply.content)}
                      data-testid={`quick-reply-${reply.id}`}
                    >
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-medium text-foreground text-sm">{reply.title}</span>
                        {reply.shortcut && (
                          <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">/{reply.shortcut}</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 font-normal">{reply.content}</p>
                    </Button>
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
            placeholder="Digite uma mensagem... (/ para atalhos)"
            className="min-h-[2.5rem] max-h-32 resize-none py-2.5 px-4 rounded-xl border-border focus:ring-1 focus:ring-primary focus:border-primary pr-10"
            rows={1}
            disabled={disabled}
          />
          <Button 
            variant="ghost" 
            size="icon" 
            className="absolute right-1 bottom-1 h-8 w-8 text-muted-foreground hover:text-foreground"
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
