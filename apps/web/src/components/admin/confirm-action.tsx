"use client";

import { Button } from "@ironrune/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@ironrune/ui/components/dialog";
import { useTranslations } from "next-intl";
import { type ComponentProps, type ReactNode, useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";

interface ConfirmActionProps {
  /** Trigger content (text and/or icon). */
  children: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Runs the change; returns a translated error message, or null on success. */
  action: () => Promise<string | null>;
  success: string;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  /** Skip the dialog for harmless, reversible actions. */
  confirm?: boolean;
  label?: string;
  /** Page to open on success, when the current one no longer exists. */
  redirectTo?: string;
}

/** Button that runs a server action (after a confirmation dialog), toasts, then refreshes. */
export function ConfirmAction({
  children,
  title,
  description,
  action,
  success,
  variant = "outline",
  size = "sm",
  confirm = true,
  label,
  redirectTo,
}: ConfirmActionProps) {
  const t = useTranslations("Admin.common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  const run = () =>
    start(async () => {
      const error = await action();
      if (error) {
        toast.error(error);
        return;
      }
      setOpen(false);
      toast.success(success);
      if (redirectTo) router.replace(redirectTo);
      else router.refresh();
    });

  if (!confirm) {
    return (
      <Button variant={variant} size={size} onClick={run} disabled={pending} aria-label={label}>
        {children}
      </Button>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={variant} size={size} aria-label={label}>
          {children}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t("cancel")}</Button>
          </DialogClose>
          <Button variant={variant === "destructive" ? "destructive" : "default"} onClick={run} disabled={pending}>
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
