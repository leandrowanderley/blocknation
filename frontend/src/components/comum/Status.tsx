import type { StatusTransacao } from "../../state/useTransacao";

export function Status({ status }: { status: StatusTransacao | null }) {
  if (!status) return null;
  return (
    <p className={status.tipo === "info" ? undefined : status.tipo} role={status.tipo === "erro" ? "alert" : "status"}>
      {status.texto}
    </p>
  );
}
