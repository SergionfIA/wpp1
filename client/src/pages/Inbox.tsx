import { useState } from "react";
import { format } from "date-fns";
import { 
  Search, 
  Filter, 
  MoreVertical, 
  Phone, 
  CheckCircle2, 
  Clock, 
  UserPlus,
  ArrowRight,
  MessageSquare
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useConversations, useConversation, useSendMessage, useUpdateConversation } from "@/hooks/use-inbox";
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
import { cn } from "@/lib/utils";
import { Conversation, Contact, Message } from "@shared/schema";

// Type guard for the joined conversation type
type ConversationWithDetails = Conversation & {
  contact: Contact;
  lastMessage?: Message;
  unreadCount: number;
};

export default function Inbox() {
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState<"open" | "waiting" | "solved">("open");
  const [search, setSearch] = useState("");

  const { data: conversations, isLoading: isLoadingList } = useConversations({ status: filterStatus });
  const { data: activeConversation, isLoading: isLoadingChat } = useConversation(selectedId);
  const { mutate: sendMessage } = useSendMessage(selectedId!);
  const { mutate: updateConversation } = useUpdateConversation(selectedId!);
  const { data: teamMembers } = useUsers();

  const filteredConversations = conversations?.filter(c => 
    c.contact.name?.toLowerCase().includes(search.toLowerCase()) || 
    c.contact.phone.includes(search)
  ) || [];

  const handleStatusChange = (status: "open" | "waiting" | "solved") => {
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
    <div className="flex h-screen bg-background pt-[1px]"> {/* pt to offset border-t if needed */}
      {/* LEFT: Conversation List */}
      <div className="w-96 border-r border-border flex flex-col bg-card">
        <div className="p-4 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search conversations..." 
              className="pl-9 h-10 rounded-xl bg-muted/50 border-transparent focus:bg-background focus:border-primary"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          
          <Tabs value={filterStatus} onValueChange={(v) => setFilterStatus(v as any)} className="w-full">
            <TabsList className="w-full grid grid-cols-3 h-9 bg-muted/50 p-1">
              <TabsTrigger value="open" className="text-xs font-medium rounded-md">Open</TabsTrigger>
              <TabsTrigger value="waiting" className="text-xs font-medium rounded-md">Waiting</TabsTrigger>
              <TabsTrigger value="solved" className="text-xs font-medium rounded-md">Solved</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <ScrollArea className="flex-1">
          {isLoadingList ? (
            <div className="p-8 text-center text-muted-foreground text-sm">Loading conversations...</div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground flex flex-col items-center">
              <MessageSquare className="w-10 h-10 mb-2 opacity-20" />
              <p className="text-sm">No {filterStatus} conversations found.</p>
            </div>
          ) : (
            <div className="flex flex-col">
              {filteredConversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setSelectedId(conv.id)}
                  className={cn(
                    "flex items-start gap-3 p-4 text-left transition-colors border-l-4",
                    selectedId === conv.id 
                      ? "bg-primary/5 border-primary" 
                      : "hover:bg-muted/50 border-transparent"
                  )}
                >
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary font-medium text-sm">
                      {conv.contact.name?.slice(0, 2).toUpperCase() || "??"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-1">
                      <span className={cn("font-medium truncate text-sm", selectedId === conv.id ? "text-foreground" : "text-foreground/90")}>
                        {conv.contact.name || conv.contact.phone}
                      </span>
                      {conv.lastMessageAt && (
                        <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                          {format(new Date(conv.lastMessageAt), "MMM d")}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate line-clamp-1 h-4">
                      {conv.lastMessage?.content || "No messages yet"}
                    </p>
                  </div>
                  {conv.unreadCount > 0 && (
                    <Badge variant="default" className="h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px]">
                      {conv.unreadCount}
                    </Badge>
                  )}
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* MIDDLE: Chat Window */}
      <div className="flex-1 flex flex-col min-w-0 bg-muted/10">
        {selectedId ? (
          <>
            {/* Chat Header */}
            <div className="h-16 border-b border-border bg-card px-6 flex items-center justify-between shadow-sm z-10">
              <div className="flex items-center gap-3">
                <Avatar className="h-9 w-9 border border-border">
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {activeConversation?.contact.name?.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-semibold text-sm leading-none">
                    {activeConversation?.contact.name || activeConversation?.contact.phone}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    {activeConversation?.contact.phone}
                    <span className="w-1 h-1 rounded-full bg-border mx-1" />
                    <span className={cn(
                      "capitalize",
                      activeConversation?.status === "open" ? "text-green-500" :
                      activeConversation?.status === "waiting" ? "text-orange-500" : "text-muted-foreground"
                    )}>
                      {activeConversation?.status}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className={cn("h-8 gap-2", activeConversation?.status === "solved" ? "bg-green-50 text-green-700 border-green-200" : "")}
                  onClick={() => handleStatusChange("solved")}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Resolve
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Messages */}
            {isLoadingChat ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <MessageList 
                messages={activeConversation?.messages || []} 
                currentUser={user} 
              />
            )}

            {/* Input */}
            <ChatInput onSend={sendMessage} disabled={activeConversation?.status === "solved"} />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground bg-muted/10 p-8">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <MessageSquare className="w-8 h-8 opacity-50" />
            </div>
            <h3 className="font-semibold text-lg text-foreground">No conversation selected</h3>
            <p className="text-sm max-w-xs text-center mt-2">
              Choose a conversation from the list to start chatting with your contacts.
            </p>
          </div>
        )}
      </div>

      {/* RIGHT: Contact Details & Actions */}
      {selectedId && activeConversation && (
        <div className="w-80 border-l border-border bg-card flex flex-col overflow-y-auto">
          <div className="p-6 text-center border-b border-border bg-muted/10">
            <Avatar className="h-20 w-20 mx-auto mb-4 border-4 border-card shadow-sm">
              <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold">
                {activeConversation.contact.name?.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <h2 className="font-bold text-lg">{activeConversation.contact.name}</h2>
            <p className="text-sm text-muted-foreground mt-1">{activeConversation.contact.phone}</p>
            <div className="flex justify-center gap-2 mt-4">
               <Button size="sm" variant="outline" className="h-8 w-8 p-0 rounded-full">
                 <Phone className="w-4 h-4" />
               </Button>
               <Button size="sm" variant="outline" className="h-8 w-8 p-0 rounded-full">
                 <UserPlus className="w-4 h-4" />
               </Button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">Conversation Status</h4>
              <div className="grid grid-cols-2 gap-2">
                <Button 
                  variant={activeConversation.status === "open" ? "default" : "outline"} 
                  size="sm" 
                  className="w-full justify-start gap-2"
                  onClick={() => handleStatusChange("open")}
                >
                  <ArrowRight className="w-3 h-3" /> Open
                </Button>
                <Button 
                  variant={activeConversation.status === "waiting" ? "secondary" : "outline"} 
                  size="sm" 
                  className="w-full justify-start gap-2"
                  onClick={() => handleStatusChange("waiting")}
                >
                  <Clock className="w-3 h-3" /> Waiting
                </Button>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
               <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">Assigned Agent</h4>
               <select 
                 className="w-full text-sm rounded-md border border-input bg-background px-3 py-2"
                 value={activeConversation.assignedToId || ""}
                 onChange={(e) => handleAssign(Number(e.target.value))}
               >
                 <option value="">Unassigned</option>
                 {teamMembers?.map(member => (
                   <option key={member.id} value={member.id}>{member.name}</option>
                 ))}
               </select>
            </div>

            <Separator />

            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">Tags</h4>
              <div className="flex flex-wrap gap-2">
                {activeConversation.contact.tags?.map((tag) => (
                  <Badge key={tag} variant="secondary" className="font-normal border border-border">
                    {tag}
                  </Badge>
                )) || <p className="text-xs text-muted-foreground italic">No tags</p>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
