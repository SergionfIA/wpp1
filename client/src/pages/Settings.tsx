import { useCompany, useUpdateCompany } from "@/hooks/use-company";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Loader2, Save, MessageSquare, Calendar } from "lucide-react";
import { useForm } from "react-hook-form";
import { useEffect } from "react";

export default function Settings() {
  const { data: company, isLoading } = useCompany();
  const { mutate: updateCompany, isPending } = useUpdateCompany();
  
  const form = useForm({
    defaultValues: {
      name: "",
      whatsappPhoneId: "",
      whatsappWabaId: "",
      whatsappToken: "",
    }
  });

  useEffect(() => {
    if (company) {
      form.reset({
        name: company.name,
        whatsappPhoneId: company.whatsappPhoneId || "",
        whatsappWabaId: company.whatsappWabaId || "",
        whatsappToken: company.whatsappToken || "",
      });
    }
  }, [company, form]);

  const onSubmit = (data: any) => {
    updateCompany(data);
  };

  if (isLoading) return <div className="p-8">Loading settings...</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage company profile and integrations.</p>
      </div>

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="whatsapp">WhatsApp</TabsTrigger>
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
        </TabsList>

        <form onSubmit={form.handleSubmit(onSubmit)}>
          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle>Company Profile</CardTitle>
                <CardDescription>
                  Your business details visible to team members.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Company Name</Label>
                  <Input id="name" {...form.register("name")} />
                </div>
              </CardContent>
              <CardFooter className="border-t pt-6 bg-muted/20">
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Changes
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          <TabsContent value="whatsapp">
            <Card>
              <CardHeader>
                <CardTitle>WhatsApp Business API</CardTitle>
                <CardDescription>
                  Configure your Meta Developer application credentials.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phoneId">Phone Number ID</Label>
                    <Input id="phoneId" {...form.register("whatsappPhoneId")} className="font-mono text-sm" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="wabaId">WhatsApp Business Account ID</Label>
                    <Input id="wabaId" {...form.register("whatsappWabaId")} className="font-mono text-sm" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="token">Permanent Access Token</Label>
                  <Input 
                    id="token" 
                    type="password" 
                    {...form.register("whatsappToken")} 
                    className="font-mono text-sm" 
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Token is stored securely and never shown in plain text.
                  </p>
                </div>
                
                <div className="rounded-lg bg-blue-50 border border-blue-100 p-4 mt-4">
                  <div className="flex gap-2">
                    <MessageSquare className="w-5 h-5 text-blue-600" />
                    <div>
                      <h4 className="font-medium text-blue-900 text-sm">Webhook URL</h4>
                      <p className="text-xs text-blue-700 mt-1">
                        Use this URL in your Meta App Dashboard:
                      </p>
                      <code className="text-xs bg-white px-2 py-1 rounded border border-blue-200 mt-2 block w-fit">
                        https://your-domain.com/api/webhooks/whatsapp
                      </code>
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="border-t pt-6 bg-muted/20">
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Configuration
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          <TabsContent value="integrations">
            <Card>
              <CardHeader>
                <CardTitle>External Integrations</CardTitle>
                <CardDescription>
                  Connect third-party services to enhance your workflow.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-red-100 rounded-lg">
                      <Calendar className="w-6 h-6 text-red-600" />
                    </div>
                    <div>
                      <h4 className="font-medium">Google Calendar</h4>
                      <p className="text-sm text-muted-foreground">
                        Sync appointments and check availability.
                      </p>
                    </div>
                  </div>
                  <Button variant="outline">Connect</Button>
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between opacity-50">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-100 rounded-lg">
                      <div className="w-6 h-6 text-blue-600 font-bold text-center">S</div>
                    </div>
                    <div>
                      <h4 className="font-medium">Salesforce (Coming Soon)</h4>
                      <p className="text-sm text-muted-foreground">
                        Sync contacts and leads automatically.
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" disabled>Connect</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </form>
      </Tabs>
    </div>
  );
}
