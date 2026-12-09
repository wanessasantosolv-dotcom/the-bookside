# backup do banco

O plano grátis do Supabase não guarda cópias. Toda madrugada o GitHub copia o banco
(`.github/workflows/backup.yml`), tranca a cópia com uma senha e guarda por 30 dias.

O que entra: todas as tabelas do app (perfis e estantes, clubes, feed, desafios…) e as contas de login.
O que não entra: as imagens enviadas (fotos e capas), que ficam no Storage.

## configurar (uma vez)

1. **Endereço do banco.** No Supabase de produção, clique em **Connect** (no topo).
   Em **Session pooler**, copie o endereço que começa com `postgresql://postgres.` e troque
   `[YOUR-PASSWORD]` pela senha do banco. Se não lembrar a senha, crie outra em
   **Project Settings → Database → Reset database password** (o app não usa essa senha, nada quebra).
2. **Senha do backup.** Invente uma senha longa só para isso e **guarde num lugar seguro**
   (gerenciador de senhas). Sem ela, a cópia não abre.
3. No GitHub: **Settings → Secrets and variables → Actions → New repository secret**.
   - nome `SUPABASE_DB_URL`, valor: o endereço do passo 1
   - nome `BACKUP_SENHA`, valor: a senha do passo 2
4. Teste: **Actions → backup do banco → Run workflow**. Em um ou dois minutos deve ficar verde,
   com um arquivo `bookside-AAAA-MM-DD` em **Artifacts**.

Se um dia falhar, o GitHub manda um e-mail.

## recuperar

Peça ajuda (é fácil errar), mas o caminho é:

```sh
gpg -d bookside-AAAA-MM-DD.tar.gpg > copia.tar   # pede a BACKUP_SENHA
tar -xf copia.tar
pg_restore --no-owner --no-privileges --clean --if-exists -d "ENDEREÇO DO BANCO" app-AAAA-MM-DD.dump
pg_restore --no-owner --no-privileges --data-only -d "ENDEREÇO DO BANCO" contas-AAAA-MM-DD.dump
```
