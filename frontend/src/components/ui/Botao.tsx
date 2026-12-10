import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: "principal" | "secundario" | "texto";
  largo?: boolean;
};

export function Botao({ variante = "secundario", largo, className, type = "button", ...resto }: Props) {
  const classes = ["botao", `botao-${variante}`, largo && "botao-largo", className].filter(Boolean).join(" ");
  return <button type={type} className={classes} {...resto} />;
}
