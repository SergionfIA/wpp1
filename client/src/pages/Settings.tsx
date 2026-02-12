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
import { Loader2, MessageSquare, Calendar } from "lucide-react";
import { useForm } from "react-hook-form";
import { useEffect } from "react";

export default function Settings() {
  const { data: company, isLoading } = useCompany();
  const { mutate: updateCompany, isPending } = useUpdateCompany();

  const generalForm = useForm({
    defaultValues: { name: "" },
  });

  const whatsappForm = useForm({
    defaultValues: {
      whatsappPhoneId: "",
      whatsappWabaId: "",
      whatsappToken: "",
    },
  });

  useEffect(() => {
    if (company) {
      generalForm.reset({ name: company.name });
      whatsappForm.reset({
        whatsappPhoneId: company.whatsappPhoneId || "",
        whatsappWabaId: company.whatsappWabaId || "",
        whatsappToken: company.whatsappToken || "",
      });
    }
  }, [company]);

  const saveGeneral = (data: any) => {
    updateCompany({ name: data.name });
  };

  const saveWhatsapp = (data: any) => {
    updateCompany({
      whatsappPhoneId: data.whatsappPhoneId,
      whatsappWabaId: data.whatsappWabaId,
      whatsappToken: data.whatsappToken,
    });
  };

  if (isLoading) return <div className="p-8">Carregando configurações...</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold tracking-tight" data-testid="text-settings-title">Configurações</h1>
        <p className="text-muted-foreground mt-1">Gerencie o perfil da empresa e integrações.</p>
      </div>

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="general" data-testid="tab-general">Geral</TabsTrigger>
          <TabsTrigger value="whatsapp" data-testid="tab-whatsapp">WhatsApp</TabsTrigger>
          <TabsTrigger value="integrations" data-testid="tab-integrations">Integrações</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <form onSubmit={generalForm.handleSubmit(saveGeneral)}>
            <Card>
              <CardHeader>
                <CardTitle>Perfil da Empresa</CardTitle>
                <CardDescription>
                  Dados da sua empresa visíveis para os membros da equipe.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome da Empresa</Label>
                  <Input id="name" {...generalForm.register("name")} data-testid="input-company-name" />
                </div>
              </CardContent>
              <CardFooter className="border-t pt-6 bg-muted/20">
                <Button type="submit" disabled={isPending} data-testid="button-save-general">
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Salvar Alterações
                </Button>
              </CardFooter>
            </Card>
          </form>
        </TabsContent>

        <TabsContent value="whatsapp">
          <form onSubmit={whatsappForm.handleSubmit(saveWhatsapp)}>
            <Card>
              <CardHeader>
                <CardTitle>WhatsApp Business API</CardTitle>
                <CardDescription>
                  Configure as credenciais da sua aplicação Meta Developer.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phoneId">Phone Number ID</Label>
                    <Input id="phoneId" {...whatsappForm.register("whatsappPhoneId")} className="font-mono text-sm" data-testid="input-phone-id" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="wabaId">WhatsApp Business Account ID</Label>
                    <Input id="wabaId" {...whatsappForm.register("whatsappWabaId")} className="font-mono text-sm" data-testid="input-waba-id" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="token">Token de Acesso Permanente</Label>
                  <Input 
                    id="token" 
                    type="password" 
                    {...whatsappForm.register("whatsappToken")} 
                    className="font-mono text-sm" 
                    data-testid="input-whatsapp-token"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    O token é armazenado de forma segura e nunca exibido em texto simples.
                  </p>
                </div>

                <div className="rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900 p-4 mt-4">
                  <div className="flex gap-2">
                    <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <div>
                      <h4 className="font-medium text-blue-900 dark:text-blue-300 text-sm">URL do Webhook</h4>
                      <p className="text-xs text-blue-700 dark:text-blue-400 mt-1">
                        Use esta URL no painel do Meta App Developer:
                      </p>
                      <code className="text-xs bg-white dark:bg-blue-950 px-2 py-1 rounded border border-blue-200 dark:border-blue-800 mt-2 block w-fit">
                        {window.location.origin}/api/webhook/meta
                      </code>
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="border-t pt-6 bg-muted/20">
                <Button type="submit" disabled={isPending} data-testid="button-save-whatsapp">
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Salvar Configuração
                </Button>
              </CardFooter>
            </Card>
          </form>
        </TabsContent>

        <TabsContent value="integrations">
          <Card>
            <CardHeader>
              <CardTitle>Integrações Externas</CardTitle>
              <CardDescription>
                Conecte serviços de terceiros para melhorar seu fluxo de trabalho.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-red-100 dark:bg-red-950/30 rounded-lg">
                    <Calendar className="w-6 h-6 text-red-600 dark:text-red-400" />
                  </div>
                  <div>
                    <h4 className="font-medium">Google Agenda</h4>
                    <p className="text-sm text-muted-foreground">
                      Sincronize agendamentos e verifique disponibilidade.
                    </p>
                  </div>
                </div>
                <Button variant="outline" data-testid="button-connect-google">Conectar</Button>
              </div>

              <Separator />

              <div className="flex items-center justify-between opacity-50">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-100 dark:bg-blue-950/30 rounded-lg">
                    <div className="w-6 h-6 text-blue-600 dark:text-blue-400 font-bold text-center">S</div>
                  </div>
                  <div>
                    <h4 className="font-medium">Salesforce (Em Breve)</h4>
                    <p className="text-sm text-muted-foreground">
                      Sincronize contatos e leads automaticamente.
                    </p>
                  </div>
                </div>
                <Button variant="outline" disabled>Conectar</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
