import { useState } from "react";
import { useChatbots, useCreateChatbot } from "@/hooks/use-company";
import { Plus, Play, MoreHorizontal, Bot, GitGraph } from "lucide-react";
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
  const { mutate: createChatbot } = useCreateChatbot();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [keyword, setKeyword] = useState("");

  const handleCreate = () => {
    createChatbot({ 
      name, 
      triggerKeyword: keyword, 
      active: false,
      nodes: [],
      edges: []
    });
    setIsOpen(false);
    setName("");
    setKeyword("");
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Chatbot Flows</h1>
          <p className="text-muted-foreground mt-1">Create automated conversation flows for your customers.</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-lg shadow-primary/25">
              <Plus className="w-4 h-4 mr-2" />
              New Flow
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Chatbot Flow</DialogTitle>
              <DialogDescription>
                Set up the basics for your new automation flow.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Flow Name</Label>
                <Input 
                  id="name" 
                  placeholder="e.g. Welcome Message" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="keyword">Trigger Keyword (Optional)</Label>
                <Input 
                  id="keyword" 
                  placeholder="e.g. hello, help" 
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleCreate}>Create Flow</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div>Loading flows...</div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {chatbots?.map((bot) => (
            <Card key={bot.id} className="group hover:border-primary/50 transition-colors cursor-pointer">
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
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
                  {bot.nodes?.length || 0} nodes
                </CardDescription>
                {bot.triggerKeyword && (
                  <div className="mt-4">
                    <Badge variant="secondary" className="font-mono text-xs">
                      Trigger: {bot.triggerKeyword}
                    </Badge>
                  </div>
                )}
              </CardContent>
              <CardFooter className="pt-2">
                <Button variant="outline" className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  Open Editor <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </CardFooter>
            </Card>
          ))}
          
          {(!chatbots || chatbots.length === 0) && (
            <div className="col-span-full flex flex-col items-center justify-center p-12 border-2 border-dashed border-border rounded-xl text-muted-foreground">
              <Bot className="w-12 h-12 opacity-20 mb-4" />
              <p className="font-medium">No flows created yet</p>
              <p className="text-sm">Create your first chatbot flow to automate responses.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ArrowRight(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  )
}
