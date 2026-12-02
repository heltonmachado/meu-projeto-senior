import { useState, useMemo } from "react";
import { filtrarPorBusca } from "../utils/format";
export function useBusca(lista, campos) {
  const [busca, setBusca] = useState("");
  const filtrados = useMemo(() => filtrarPorBusca(lista, busca, campos), [lista, busca, campos]);
  return { busca, setBusca, filtrados };
}
