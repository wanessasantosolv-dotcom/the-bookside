#!/usr/bin/env python3
"""Planeja ou aplica as migrações SQL versionadas do Bookside."""

import argparse
from hashlib import sha256
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import unquote, urlsplit


PROJETOS = {
    "homologação": "pjvujkqdgomqtbvbxmlc",
    "produção": "jkkstqmrcsrahlkdybmj",
}
NOME = re.compile(r"(\d{14})_[a-z0-9_]+\.sql")
DIRETORIO = Path(__file__).resolve().parents[1] / "supabase" / "migrations"
HISTORICO = "bookside_migracoes.historico"


def ambiente_postgres(uri, projeto):
    esquema, _, restante = uri.strip().partition("://")
    credencial, arroba, servidor = restante.rpartition("@")
    usuario, separador, senha = map(unquote, credencial.partition(":"))
    if esquema not in {"postgres", "postgresql"} or not (arroba and separador and senha):
        raise ValueError("Configure SUPABASE_DB_URL com uma URI PostgreSQL completa.")

    try:
        destino = urlsplit(f"{esquema}://{servidor}")
        host = destino.hostname or ""
        porta = destino.port or 5432
    except ValueError:
        raise ValueError("O endereço PostgreSQL está inválido.") from None

    direto = host == f"db.{projeto}.supabase.co"
    pooler = host.endswith(".pooler.supabase.com") and usuario.endswith(f".{projeto}")
    if not (direto or pooler) or destino.path != "/postgres":
        raise ValueError("A conexão não aponta para o projeto Supabase esperado.")
    if porta != 5432:
        raise ValueError("Use a URI Direct connection ou Session pooler na porta 5432.")

    # Usa somente os componentes acima. Parâmetros da URI não alteram modo TLS
    # nem as opções da sessão, e a senha fica fora dos argumentos do processo.
    ambiente = {k: v for k, v in os.environ.items() if not k.startswith("PG") and k != "SUPABASE_DB_URL"}
    return ambiente | {
        "PGHOST": host,
        "PGPORT": str(porta),
        "PGDATABASE": "postgres",
        "PGUSER": usuario,
        "PGPASSWORD": senha,
        "PGCONNECT_TIMEOUT": "10",
        "PGSSLMODE": "require",
    }


def ler_migracoes(diretorio):
    vistos = set()
    for caminho in sorted(diretorio.glob("*.sql")):
        nome = NOME.fullmatch(caminho.name)
        if not nome:
            raise ValueError(f"Nome de migração inválido: {caminho.name}")
        versao = nome.group(1)
        if versao in vistos:
            raise ValueError(f"Versão de migração repetida: {versao}")
        vistos.add(versao)
        dados = caminho.read_bytes()
        yield versao, caminho.name, sha256(dados).hexdigest(), dados.decode("utf-8")


def literal_sql(texto, nome):
    marca = f"${nome}$"
    while marca in texto:
        nome += "_"
        marca = f"${nome}$"
    return f"{marca}{texto}{marca}"


def gerar_sql(migracoes, aplicar):
    if aplicar:
        yield f"""
begin;
set local lock_timeout = '10s';
select pg_advisory_xact_lock(674311, 8641);
create schema if not exists bookside_migracoes;
revoke all on schema bookside_migracoes from public, anon, authenticated;
create table if not exists {HISTORICO} (
  versao text primary key,
  arquivo text not null,
  sha256 text not null,
  aplicada_em timestamptz not null default now()
);
revoke all on table {HISTORICO} from public, anon, authenticated;
"""
    else:
        yield "begin read only;"

    for versao, arquivo, checksum, sql in migracoes:
        acao = f"raise notice 'Pendente: {arquivo}';"
        if aplicar:
            acao = f"""
    raise notice 'Aplicando: {arquivo}';
    execute {literal_sql(sql, "sql")};
    insert into {HISTORICO} (versao, arquivo, sha256)
      values ('{versao}', '{arquivo}', '{checksum}');
"""
        corpo = f"""
declare
  registrada record;
begin
  if to_regclass('{HISTORICO}') is not null then
    select arquivo, sha256 into registrada from {HISTORICO} where versao = '{versao}';
    if found then
      if registrada.arquivo <> '{arquivo}' or registrada.sha256 <> '{checksum}' then
        raise exception 'Migração já aplicada foi alterada: {arquivo}';
      end if;
      raise notice 'Já aplicada: {arquivo}';
      return;
    end if;
  end if;
  {acao}
end
"""
        yield f"do {literal_sql(corpo, 'migracao')};"
    yield "commit;" if aplicar else "rollback;"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ambiente", choices=PROJETOS)
    parser.add_argument("operacao", choices=("planejar", "aplicar"))
    args = parser.parse_args()
    if args.ambiente == "produção" and os.environ.get("GITHUB_REF") != "refs/heads/main":
        parser.error("O ambiente de produção exige a branch main.")

    try:
        migracoes = list(ler_migracoes(DIRETORIO))
        ambiente = ambiente_postgres(os.environ.get("SUPABASE_DB_URL", ""), PROJETOS[args.ambiente])
    except (OSError, ValueError) as erro:
        parser.exit(1, f"{erro}\n")

    aplicar = args.operacao == "aplicar"
    if not migracoes:
        print("Nenhuma migração versionada neste commit.", flush=True)
    transacao = "\n".join(gerar_sql(migracoes, aplicar and bool(migracoes))) + "\n"
    resultado = subprocess.run(
        ["psql", "-X", "-w", "-q", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=terse", "-f", "-"],
        input=transacao, text=True, env=ambiente,
    )
    if resultado.returncode == 0:
        print(f"{args.ambiente}: {args.operacao} concluído.")
    return resultado.returncode


if __name__ == "__main__":
    raise SystemExit(main())
