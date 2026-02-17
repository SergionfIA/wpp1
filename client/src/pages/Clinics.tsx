import { useState } from "react";
import {
  useClinics,
  useCreateClinic,
  useUpdateClinic,
  useDeleteClinic,
} from "@/hooks/use-company";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Clock,
  MapPin,
  Building2,
} from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";

interface ClinicFormData {
  name: string;
  address: string;
  startTime: string;
  endTime: string;
  breakStartTime: string;
  breakEndTime: string;
  slotDurationMinutes: number;
  active: boolean;
}

const defaultFormData: ClinicFormData = {
  name: "",
  address: "",
  startTime: "08:00",
  endTime: "18:00",
  breakStartTime: "12:00",
  breakEndTime: "13:00",
  slotDurationMinutes: 30,
  active: true,
};

export default function Clinics() {
  const { data: clinics, isLoading } = useClinics();
  const { mutate: createClinic, isPending: isCreating } = useCreateClinic();
  const { mutate: updateClinic, isPending: isUpdating } = useUpdateClinic();
  const { mutate: deleteClinic } = useDeleteClinic();

  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<ClinicFormData>(defaultFormData);

  const filtered =
    clinics?.filter(
      (c) =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        (c.address || "").toLowerCase().includes(search.toLowerCase()),
    ) || [];

  function openCreate() {
    setEditingId(null);
    setFormData(defaultFormData);
    setDialogOpen(true);
  }

  function openEdit(clinic: any) {
    setEditingId(clinic.id);
    setFormData({
      name: clinic.name,
      address: clinic.address || "",
      startTime: clinic.startTime || "08:00",
      endTime: clinic.endTime || "18:00",
      breakStartTime: clinic.breakStartTime || "12:00",
      breakEndTime: clinic.breakEndTime || "13:00",
      slotDurationMinutes: clinic.slotDurationMinutes || 30,
      active: clinic.active ?? true,
    });
    setDialogOpen(true);
  }

  function handleSubmit() {
    if (editingId) {
      updateClinic(
        { id: editingId, data: formData },
        {
          onSuccess: () => setDialogOpen(false),
        },
      );
    } else {
      createClinic(formData as any, {
        onSuccess: () => setDialogOpen(false),
      });
    }
  }

  function toggleActive(clinic: any) {
    updateClinic({ id: clinic.id, data: { active: !clinic.active } });
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-clinics-title">
            Clinicas
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gerencie as clinicas e seus horarios de atendimento
          </p>
        </div>
        <Button onClick={openCreate} data-testid="button-create-clinic">
          <Plus className="w-4 h-4 mr-2" />
          Nova Clinica
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
          <CardTitle className="text-lg">Todas as Clinicas</CardTitle>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar clinica..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-search-clinic"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Building2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="font-medium">Nenhuma clinica encontrada</p>
              <p className="text-sm mt-1">
                Cadastre a primeira clinica para comecar
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Endereco</TableHead>
                  <TableHead>Horario</TableHead>
                  <TableHead>Intervalo</TableHead>
                  <TableHead>Duracao</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Acoes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((clinic) => (
                  <TableRow
                    key={clinic.id}
                    data-testid={`row-clinic-${clinic.id}`}
                  >
                    <TableCell className="font-medium">{clinic.name}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <MapPin className="w-3.5 h-3.5" />
                        <span className="text-sm">{clinic.address || "-"}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                        <span className="text-sm">
                          {clinic.startTime} - {clinic.endTime}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {clinic.breakStartTime && clinic.breakEndTime
                        ? `${clinic.breakStartTime} - ${clinic.breakEndTime}`
                        : "-"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {clinic.slotDurationMinutes || 30} min
                    </TableCell>
                    <TableCell>
                      <Badge variant={clinic.active ? "default" : "secondary"}>
                        {clinic.active ? "Ativa" : "Inativa"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Switch
                          checked={clinic.active ?? true}
                          onCheckedChange={() => toggleActive(clinic)}
                          data-testid={`switch-clinic-active-${clinic.id}`}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(clinic)}
                          data-testid={`button-edit-clinic-${clinic.id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              data-testid={`button-delete-clinic-${clinic.id}`}
                            >
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Excluir Clinica
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                Tem certeza que deseja excluir "{clinic.name}"?
                                Esta acao nao pode ser desfeita.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteClinic(clinic.id)}
                                data-testid={`button-confirm-delete-clinic-${clinic.id}`}
                              >
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Editar Clinica" : "Nova Clinica"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Atualize os dados da clinica"
                : "Preencha os dados para cadastrar uma nova clinica"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="clinic-name">Nome</Label>
              <Input
                id="clinic-name"
                value={formData.name}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="Nome da clinica"
                data-testid="input-clinic-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="clinic-address">Endereco</Label>
              <Input
                id="clinic-address"
                value={formData.address}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, address: e.target.value }))
                }
                placeholder="Endereco completo"
                data-testid="input-clinic-address"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="clinic-start">Inicio expediente</Label>
                <Input
                  id="clinic-start"
                  type="time"
                  value={formData.startTime}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, startTime: e.target.value }))
                  }
                  data-testid="input-clinic-start-time"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clinic-end">Fim expediente</Label>
                <Input
                  id="clinic-end"
                  type="time"
                  value={formData.endTime}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, endTime: e.target.value }))
                  }
                  data-testid="input-clinic-end-time"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="clinic-break-start">Inicio intervalo</Label>
                <Input
                  id="clinic-break-start"
                  type="time"
                  value={formData.breakStartTime}
                  onChange={(e) =>
                    setFormData((f) => ({
                      ...f,
                      breakStartTime: e.target.value,
                    }))
                  }
                  data-testid="input-clinic-break-start"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clinic-break-end">Fim intervalo</Label>
                <Input
                  id="clinic-break-end"
                  type="time"
                  value={formData.breakEndTime}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, breakEndTime: e.target.value }))
                  }
                  data-testid="input-clinic-break-end"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="clinic-slot">Duracao do slot (minutos)</Label>
              <Input
                id="clinic-slot"
                type="number"
                min={5}
                max={120}
                value={formData.slotDurationMinutes}
                onChange={(e) =>
                  setFormData((f) => ({
                    ...f,
                    slotDurationMinutes: Number(e.target.value),
                  }))
                }
                data-testid="input-clinic-slot-duration"
              />
            </div>
            <div className="flex items-center gap-3">
              <Switch
                id="clinic-active"
                checked={formData.active}
                onCheckedChange={(checked) =>
                  setFormData((f) => ({ ...f, active: checked }))
                }
                data-testid="switch-clinic-form-active"
              />
              <Label htmlFor="clinic-active">Clinica ativa</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!formData.name || isCreating || isUpdating}
              data-testid="button-submit-clinic"
            >
              {isCreating || isUpdating
                ? "Salvando..."
                : editingId
                  ? "Salvar"
                  : "Cadastrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
