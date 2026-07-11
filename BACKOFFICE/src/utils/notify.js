import { toast } from "sonner";

function getMessage(error, fallback) {
  const msg = error?.payload?.error || error?.payload?.message || error?.message;
  return msg || fallback || "Ocurrió un error inesperado";
}

export function notifySuccess(message, description) {
  toast.success(message, description ? { description } : undefined);
}

export function notifyError(error, fallback) {
  toast.error(getMessage(error, fallback));
}

export function notifyInfo(message, description) {
  toast(message, description ? { description } : undefined);
}

export function notifyPromise(promise, messages) {
  return toast.promise(promise, {
    loading: messages?.loading || "Procesando...",
    success: messages?.success || "Operación completada",
    error: (error) => getMessage(error, messages?.error),
  });
}
