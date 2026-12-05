"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { paths } from "@thestariva/config";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Label,
  toast,
} from "@thestariva/ui";
import {
  Ban,
  ChevronDown,
  KeyRound,
  Shield,
  ShieldOff,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { orpc } from "~/orpc/react";

type ConfirmAction = "ban" | "revoke" | "delete";

export function AdminUserActions({
  id,
  isAdmin,
  banned,
  isSelf,
  redirectAfterDelete = false,
}: {
  id: string;
  isAdmin: boolean;
  banned: boolean;
  isSelf: boolean;
  redirectAfterDelete?: boolean;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(
    null,
  );
  const [banReason, setBanReason] = useState("");

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: orpc.admin.key() });
    router.refresh();
  };

  const setRole = useMutation({
    ...orpc.admin.users.setRole.mutationOptions(),
    onSuccess: async () => {
      toast.success("Роль обновлена");
      await invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const setBanned = useMutation({
    ...orpc.admin.users.setBanned.mutationOptions(),
    onSuccess: async () => {
      toast.success("Статус блокировки обновлён");
      setConfirmAction(null);
      setBanReason("");
      await invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const revokeSessions = useMutation({
    ...orpc.admin.users.revokeSessions.mutationOptions(),
    onSuccess: async (result) => {
      toast.success(`Отозвано сессий: ${result.revoked}`);
      setConfirmAction(null);
      await invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const deleteUser = useMutation({
    ...orpc.admin.users.delete.mutationOptions(),
    onSuccess: async () => {
      toast.success("Пользователь удалён");
      setConfirmAction(null);
      await queryClient.invalidateQueries({ queryKey: orpc.admin.key() });
      if (redirectAfterDelete) {
        router.push(paths.admin.users);
      } else {
        router.refresh();
      }
    },
    onError: (error) => toast.error(error.message),
  });

  const pending =
    setRole.isPending ||
    setBanned.isPending ||
    revokeSessions.isPending ||
    deleteUser.isPending;

  const confirmContent: Record<
    ConfirmAction,
    { title: string; description: string; action: string; destructive: boolean }
  > = {
    ban: {
      title: "Заблокировать пользователя?",
      description:
        "Пользователь не сможет войти в аккаунт, пока блокировка не будет снята.",
      action: "Заблокировать",
      destructive: true,
    },
    revoke: {
      title: "Отозвать сессии?",
      description: "Все активные сессии пользователя будут завершены.",
      action: "Отозвать сессии",
      destructive: false,
    },
    delete: {
      title: "Удалить пользователя?",
      description:
        "Пользователь и все связанные данные будут удалены. Это действие нельзя отменить.",
      action: "Удалить",
      destructive: true,
    },
  };

  function handleConfirm() {
    if (confirmAction === "ban") {
      setBanned.mutate({
        id,
        banned: true,
        reason: banReason.trim() === "" ? undefined : banReason.trim(),
      });
    } else if (confirmAction === "revoke") {
      revokeSessions.mutate({ id });
    } else if (confirmAction === "delete") {
      deleteUser.mutate({ id });
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="outline" size="sm" disabled={pending}>
              Действия <ChevronDown className="size-4" />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="min-w-56">
          <DropdownMenuItem
            disabled={pending || isSelf}
            onClick={() =>
              setRole.mutate({ id, role: isAdmin ? "user" : "admin" })
            }
          >
            {isAdmin ? <ShieldOff /> : <Shield />}
            {isAdmin ? "Снять права администратора" : "Сделать администратором"}
          </DropdownMenuItem>
          <DropdownMenuItem
            variant={banned ? "default" : "destructive"}
            disabled={pending || isSelf}
            onClick={() => {
              if (banned) {
                setBanned.mutate({ id, banned: false });
                return;
              }
              setBanReason("");
              setConfirmAction("ban");
            }}
          >
            <Ban />
            {banned ? "Разблокировать" : "Заблокировать"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={pending}
            onClick={() => setConfirmAction("revoke")}
          >
            <KeyRound />
            Отозвать сессии
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            disabled={pending || isSelf}
            onClick={() => setConfirmAction("delete")}
          >
            <Trash2 />
            Удалить пользователя
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
      >
        <AlertDialogContent>
          {confirmAction && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {confirmContent[confirmAction].title}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {confirmContent[confirmAction].description}
                </AlertDialogDescription>
              </AlertDialogHeader>
              {confirmAction === "ban" && (
                <div className="space-y-2">
                  <Label htmlFor="ban-reason">
                    Причина блокировки (необязательно)
                  </Label>
                  <Input
                    id="ban-reason"
                    value={banReason}
                    onChange={(e) => setBanReason(e.target.value)}
                    placeholder="Нарушение правил сервиса"
                  />
                </div>
              )}
              <AlertDialogFooter>
                <AlertDialogCancel>Отмена</AlertDialogCancel>
                <Button
                  variant={
                    confirmContent[confirmAction].destructive
                      ? "destructive"
                      : "default"
                  }
                  disabled={pending}
                  onClick={handleConfirm}
                >
                  {confirmContent[confirmAction].action}
                </Button>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
