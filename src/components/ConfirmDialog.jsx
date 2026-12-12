import { useRef } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel = 'Отмена',
  tone = 'danger',
  onConfirm,
  onCancel,
}) {
  // Radix закрывает окно и после подтверждения, вызывая onOpenChange(false).
  // Без этого флага «Отмена» срабатывала бы уже после «Удалить» и возвращала
  // пользователя на экран только что удалённой идеи.
  const confirmedRef = useRef(false);

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !confirmedRef.current) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-[22px] leading-tight">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-[15px] text-muted-foreground [overflow-wrap:anywhere]">
            {message}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            variant={tone === 'danger' ? 'destructive' : 'default'}
            onClick={() => {
              confirmedRef.current = true;
              onConfirm();
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
