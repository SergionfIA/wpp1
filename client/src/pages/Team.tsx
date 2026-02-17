import { useState } from "react";
import {
  useUsers,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
} from "@/hooks/use-company";
import { UserPlus, Search, Shield, Pencil, Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrador",
  supervisor: "Supervisor",
  atendente: "Atendente",
  leitura: "Apenas Leitura",
};

type RoleType = "admin" | "atendente" | "supervisor" | "leitura";

interface EditFormData {
  name: string;
  role: RoleType;
  password: string;
  active: boolean;
}

export default function Team() {
  const { data: users, isLoading } = useUsers();
  const { mutate: createUser, isPending: isCreating } = useCreateUser();
  const { mutate: updateUser, isPending: isUpdating } = useUpdateUser();
  const { mutate: deleteUser, isPending: isDeleting } = useDeleteUser();

  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    username: "",
    password: "",
    role: "atendente" as RoleType,
  });

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [editFormData, setEditFormData] = useState<EditFormData>({
    name: "",
    role: "atendente",
    password: "",
    active: true,
  });

  const [searchQuery, setSearchQuery] = useState("");

  const handleCreate = () => {
    if (!formData.name || !formData.username || !formData.password) return;
    createUser(formData, {
      onSuccess: () => {
        setIsOpen(false);
        setFormData({
          name: "",
          username: "",
          password: "",
          role: "atendente",
        });
      },
    });
  };

  const handleOpenEdit = (user: {
    id: number;
    name: string;
    role: string;
    active: boolean;
  }) => {
    setEditingUserId(user.id);
    setEditFormData({
      name: user.name,
      role: user.role as RoleType,
      password: "",
      active: user.active,
    });
    setEditDialogOpen(true);
  };

  const handleUpdate = () => {
    if (!editingUserId || !editFormData.name) return;
    const data: {
      name: string;
      role: RoleType;
      active: boolean;
      password?: string;
    } = {
      name: editFormData.name,
      role: editFormData.role,
      active: editFormData.active,
    };
    if (editFormData.password) {
      data.password = editFormData.password;
    }
    updateUser(
      { id: editingUserId, data },
      {
        onSuccess: () => {
          setEditDialogOpen(false);
          setEditingUserId(null);
        },
      },
    );
  };

  const handleDelete = (id: number) => {
    deleteUser(id);
  };

  const filteredUsers = users?.filter((user) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      user.name.toLowerCase().includes(q) ||
      user.username.toLowerCase().includes(q) ||
      (ROLE_LABELS[user.role] || user.role).toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1
            className="text-3xl font-display font-bold tracking-tight"
            data-testid="text-team-title"
          >
            Gestao de Equipe
          </h1>
          <p className="text-muted-foreground mt-1">
            Gerencie usuarios, funcoes e permissoes de acesso.
          </p>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button
              className="shadow-lg shadow-primary/25"
              data-testid="button-add-user"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Adicionar Usuario
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar Membro da Equipe</DialogTitle>
              <DialogDescription>
                Crie uma nova conta de usuario para sua equipe.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome Completo</Label>
                <Input
                  id="name"
                  data-testid="input-user-name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="username">Usuario</Label>
                  <Input
                    id="username"
                    data-testid="input-user-username"
                    value={formData.username}
                    onChange={(e) =>
                      setFormData({ ...formData, username: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Funcao</Label>
                  <Select
                    value={formData.role}
                    onValueChange={(v: any) =>
                      setFormData({ ...formData, role: v })
                    }
                  >
                    <SelectTrigger data-testid="select-user-role">
                      <SelectValue placeholder="Selecionar funcao" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="atendente">Atendente</SelectItem>
                      <SelectItem value="supervisor">Supervisor</SelectItem>
                      <SelectItem value="admin">Administrador</SelectItem>
                      <SelectItem value="leitura">Apenas Leitura</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  data-testid="input-user-password"
                  type="password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={handleCreate}
                disabled={isCreating}
                data-testid="button-create-user"
              >
                {isCreating ? "Criando..." : "Criar Conta"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm">
        <div className="p-4 border-b border-border">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar usuarios..."
              className="pl-9"
              data-testid="input-search-users"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuario</TableHead>
              <TableHead>Funcao</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Acoes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">
                  Carregando usuarios...
                </TableCell>
              </TableRow>
            ) : filteredUsers && filteredUsers.length > 0 ? (
              filteredUsers.map((user) => (
                <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>
                          {user.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div
                          className="font-medium"
                          data-testid={`text-user-name-${user.id}`}
                        >
                          {user.name}
                        </div>
                        <div
                          className="text-xs text-muted-foreground"
                          data-testid={`text-user-username-${user.id}`}
                        >
                          {user.username}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className="font-normal gap-1 pl-2"
                      data-testid={`badge-user-role-${user.id}`}
                    >
                      <Shield className="w-3 h-3 text-muted-foreground" />
                      {ROLE_LABELS[user.role] || user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div
                      className="flex items-center gap-2"
                      data-testid={`status-user-${user.id}`}
                    >
                      <div
                        className={`w-2 h-2 rounded-full ${user.active ? "bg-green-500" : "bg-red-500"}`}
                      />
                      <span className="text-sm text-muted-foreground">
                        {user.active ? "Ativo" : "Inativo"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        data-testid={`button-edit-user-${user.id}`}
                        onClick={() => handleOpenEdit(user)}
                      >
                        <Pencil className="w-4 h-4 mr-1" />
                        Editar
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            data-testid={`button-delete-user-${user.id}`}
                          >
                            <Trash2 className="w-4 h-4 mr-1 text-destructive" />
                            <span className="text-destructive">Excluir</span>
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              Confirmar exclusao
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Tem certeza que deseja excluir o usuario{" "}
                              <strong>{user.name}</strong>? Esta acao nao pode
                              ser desfeita.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel
                              data-testid={`button-cancel-delete-${user.id}`}
                            >
                              Cancelar
                            </AlertDialogCancel>
                            <AlertDialogAction
                              data-testid={`button-confirm-delete-${user.id}`}
                              onClick={() => handleDelete(user.id)}
                              disabled={isDeleting}
                            >
                              {isDeleting
                                ? "Excluindo..."
                                : "Confirmar Exclusao"}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-center py-8 text-muted-foreground"
                >
                  Nenhum usuario encontrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Usuario</DialogTitle>
            <DialogDescription>
              Atualize as informacoes do usuario.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Nome</Label>
              <Input
                id="edit-name"
                data-testid="input-edit-user-name"
                value={editFormData.name}
                onChange={(e) =>
                  setEditFormData({ ...editFormData, name: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-role">Funcao</Label>
              <Select
                value={editFormData.role}
                onValueChange={(v: any) =>
                  setEditFormData({ ...editFormData, role: v })
                }
              >
                <SelectTrigger data-testid="select-edit-user-role">
                  <SelectValue placeholder="Selecionar funcao" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="atendente">Atendente</SelectItem>
                  <SelectItem value="supervisor">Supervisor</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                  <SelectItem value="leitura">Apenas Leitura</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-password">
                Senha (deixe vazio para manter a atual)
              </Label>
              <Input
                id="edit-password"
                data-testid="input-edit-user-password"
                type="password"
                placeholder="Nova senha (opcional)"
                value={editFormData.password}
                onChange={(e) =>
                  setEditFormData({ ...editFormData, password: e.target.value })
                }
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="edit-active">Status</Label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  {editFormData.active ? "Ativo" : "Inativo"}
                </span>
                <Switch
                  id="edit-active"
                  data-testid="switch-edit-user-active"
                  checked={editFormData.active}
                  onCheckedChange={(checked) =>
                    setEditFormData({ ...editFormData, active: checked })
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              data-testid="button-cancel-edit"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleUpdate}
              disabled={isUpdating}
              data-testid="button-save-edit"
            >
              {isUpdating ? "Salvando..." : "Salvar Alteracoes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
