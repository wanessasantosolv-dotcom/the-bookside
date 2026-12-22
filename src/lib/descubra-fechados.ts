/** Dispensar é definitivo: reúne escolhas da mesma conta sem ressuscitar cards. */
export function unirDescubraFechados(...listas: unknown[]): string[] {
  return [...new Set(listas.flatMap(lista => Array.isArray(lista)
    ? lista.filter((id): id is string => typeof id === "string" && /^[a-z0-9-]{1,80}$/.test(id))
    : []))].sort();
}
