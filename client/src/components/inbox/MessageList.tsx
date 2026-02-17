import { useEffect, useRef } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Message, User } from "@shared/schema";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface MessageListProps {
  messages: Message[];
  currentUser: User | null;
}

export function MessageList({ messages, currentUser }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-default">
      {messages.length === 0 && (
        <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
          <p className="text-sm">Sem mensagens ainda. Inicie a conversa!</p>
        </div>
      )}

      {messages.map((msg, index) => {
        const isMe = msg.fromMe;
        const showAvatar = !isMe && (index === 0 || messages[index - 1].fromMe);

        return (
          <div
            key={msg.id}
            data-testid={`message-${msg.id}`}
            className={cn(
              "flex w-full gap-2 max-w-3xl",
              isMe ? "ml-auto justify-end" : "",
            )}
          >
            {!isMe && (
              <div className="w-8 flex-shrink-0">
                {showAvatar && (
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-muted text-xs">
                      C
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            )}

            <div
              className={cn(
                "px-4 py-2.5 rounded-2xl max-w-[80%] text-sm leading-relaxed shadow-sm",
                isMe
                  ? "bg-primary text-primary-foreground rounded-br-none"
                  : "bg-white dark:bg-card border border-border text-foreground rounded-bl-none",
              )}
            >
              {msg.type === "imagem" || (msg.type as string) === "image" ? (
                <div className="space-y-2">
                  <div className="rounded-lg bg-black/10 w-full h-40 flex items-center justify-center text-xs">
                    Anexo de Imagem
                  </div>
                  {msg.content && <p>{msg.content}</p>}
                </div>
              ) : (
                <p className="whitespace-pre-wrap">{msg.content}</p>
              )}

              <div
                className={cn(
                  "text-[10px] mt-1 text-right opacity-70",
                  isMe ? "text-primary-foreground/80" : "text-muted-foreground",
                )}
              >
                {msg.createdAt &&
                  format(new Date(msg.createdAt), "HH:mm", { locale: ptBR })}
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
