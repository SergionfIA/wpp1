import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@shared/routes";
import { Redirect } from "wouter";
import { Loader2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&q=80&w=1600";

const loginSchema = z.object({
  username: z.string().min(1, "Usuário é obrigatório"),
  password: z.string().min(1, "Senha é obrigatória"),
});

export default function Auth() {
  const { user, login, isLoggingIn } = useAuth();

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  if (user) {
    return <Redirect to="/" />;
  }

  const onSubmit = (data: z.infer<typeof loginSchema>) => {
    login(data);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8">
          <div className="flex flex-col space-y-2 text-center lg:text-left">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center text-primary-foreground font-bold text-2xl mx-auto lg:mx-0 mb-4 shadow-lg shadow-primary/30">
              W
            </div>
            <h1
              className="text-3xl font-display font-bold tracking-tight"
              data-testid="text-login-title"
            >
              Bem-vindo de volta
            </h1>
            <p className="text-muted-foreground">
              Acesse o painel de gestão WABA Manager
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Usuário</FormLabel>
                    <FormControl>
                      <Input
                        data-testid="input-username"
                        placeholder="admin"
                        {...field}
                        className="h-11 rounded-xl bg-muted/30 border-border/50 focus:bg-background transition-all"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Senha</FormLabel>
                    <FormControl>
                      <Input
                        data-testid="input-password"
                        type="password"
                        placeholder="********"
                        {...field}
                        className="h-11 rounded-xl bg-muted/30 border-border/50 focus:bg-background transition-all"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                data-testid="button-login"
                type="submit"
                className="w-full h-11 rounded-xl font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all mt-4"
                disabled={isLoggingIn}
              >
                {isLoggingIn ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Entrando...
                  </>
                ) : (
                  "Entrar"
                )}
              </Button>

              <div className="text-center text-sm text-muted-foreground pt-4">
                <p>
                  Login padrão:{" "}
                  <span className="font-mono text-xs bg-muted px-1 py-0.5 rounded">
                    admin
                  </span>{" "}
                  /{" "}
                  <span className="font-mono text-xs bg-muted px-1 py-0.5 rounded">
                    admin
                  </span>
                </p>
              </div>
            </form>
          </Form>
        </div>
      </div>

      <div className="hidden lg:block relative bg-muted overflow-hidden">
        <div className="absolute inset-0 bg-primary/20 mix-blend-multiply z-10" />
        <img
          src={HERO_IMAGE}
          alt="Colaboração no escritório"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-20 flex items-end p-12">
          <blockquote className="space-y-2 max-w-lg">
            <p className="text-xl font-medium text-white/90 leading-relaxed">
              "Esta plataforma revolucionou a forma como gerenciamos o suporte
              ao cliente no WhatsApp. Só os recursos de automação já nos
              economizaram 20 horas por semana."
            </p>
            <footer className="text-white/70 font-display font-medium">
              — Maria Silva, Diretora de Operações
            </footer>
          </blockquote>
        </div>
      </div>
    </div>
  );
}
