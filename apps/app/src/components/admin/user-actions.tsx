"use client";

import { paths } from "@acme/config";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  toast,
} from "@acme/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  ChevronDown,
  KeyRound,
  Shield,
  ShieldOff,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { orpc } from "~/orpc/react";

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
      await invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const revokeSessions = useMutation({
    ...orpc.admin.users.revokeSessions.mutationOptions(),
    onSuccess: async (result) => {
      toast.success(`Отозвано сессий: ${result.revoked}`);
      await invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const deleteUser = useMutation({
    ...orpc.admin.users.delete.mutationOptions(),
    onSuccess: async () => {
      toast.success("Пользователь удалён");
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

  return (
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
            const reason = prompt("Причина блокировки (необязательно):");
            if (reason === null) return;
            setBanned.mutate({
              id,
              banned: true,
              reason: reason === "" ? undefined : reason,
            });
          }}
        >
          <Ban />
          {banned ? "Разблокировать" : "Заблокировать"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={pending}
          onClick={() => {
            if (confirm("Отозвать все активные сессии пользователя?")) {
              revokeSessions.mutate({ id });
            }
          }}
        >
          <KeyRound />
          Отозвать сессии
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={pending || isSelf}
          onClick={() => {
            if (
              confirm(
                "Удалить пользователя и все связанные данные? Это действие нельзя отменить.",
              )
            ) {
              deleteUser.mutate({ id });
            }
          }}
        >
          <Trash2 />
          Удалить пользователя
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
