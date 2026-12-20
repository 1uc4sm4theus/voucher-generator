# Vouchers LavaiLavem

App simples na Vercel: **login por vendedor → registra a reserva numa planilha Google → gera voucher em PDF com as regras → envia o link pelo WhatsApp (wa.me)**. Sem banco de dados: a planilha é o banco.

## Testar agora no seu computador (sem Google)

```bash
npm install
npm run dev      # http://localhost:3000
```
Modo de teste (dados em memória). Entre com **Roziana** e a senha `demo1234`. Ela é a única com acesso e já vem com os passeios de agosto/2026 carregados.

## Colocar no ar (≈ 20 min)

### 1. Planilha
1. No Google Drive: **Novo → Upload de arquivo** com `planilha/Modelo_Vouchers_LavaiLavem.xlsx` → abrir com Google Planilhas → **Arquivo → Salvar como Planilhas Google**.
2. A aba `Reservas` já traz os 64 passeios de agosto/2026 da Roziana. Para trazer mais histórico, cole linhas convertidas para as colunas novas (ver aba `De-Para`).
3. Copie o ID da planilha (trecho entre `/d/` e `/edit` na URL).

### 2. Conta de serviço (o app "entra" na planilha)
1. console.cloud.google.com → novo projeto → ativar **Google Sheets API**.
2. **IAM → Contas de serviço → Criar** → aba **Chaves → Adicionar chave → JSON**.
3. Na planilha: **Compartilhar** com o e-mail da conta de serviço (`...@...iam.gserviceaccount.com`) como **Editor**.

### 3. Senhas dos vendedores
Na aba `Vendedores`, coluna `PIN_Hash`, cole o resultado de:
```bash
npm run hash-pin SenhaDoVendedor      # mínimo 6 caracteres
```
Coluna `Perfil`: `admin` vê tudo; `vendedor` vê só as próprias reservas. Nesta versão só a **Roziana** está com `Ativo = Sim`; para liberar outra pessoa, troque para `Sim` e gere o PIN_Hash. `Ativo = Não` corta o acesso na hora.

### 4. Vercel
Importe o projeto (GitHub ou `vercel` CLI) e configure em **Settings → Environment Variables**:

| Variável | Valor |
|---|---|
| `SHEET_ID` | ID da planilha |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | `client_email` do JSON |
| `GOOGLE_PRIVATE_KEY` | `private_key` do JSON (com os `\n`) |
| `SESSION_SECRET` | texto aleatório ≥ 32 caracteres (`openssl rand -base64 32`) |
| `BLOB_READ_WRITE_TOKEN` | (opcional) **Storage → Blob → Create**; liga o upload de comprovantes |
| `PUBLIC_BASE_URL` | (opcional) seu domínio, ex. `https://voucher.lavailavem.com.br` |

Logo no PDF: coloque `public/logo.png` (PNG) e faça deploy.

## Como as regras do voucher funcionam
- Aba `Regras`: cada linha é uma regra. Bloco `Geral` vale para todos; os outros blocos valem para o `Tipo` ligado a eles na aba `Tipos`.
- Aba `Parametros`: números e textos usados nas regras (`{cancel_sem_custo_horas}`, `{contato_whatsapp}` etc.). Mudou a política? Edite a planilha, sem novo deploy.
- **Os textos entregues são um rascunho genérico. Revise antes de usar com clientes.**

## Segurança (resumo)
- Senhas guardadas com scrypt (hash), nunca em texto. Sessão em cookie `HttpOnly` assinado, 14 dias.
- Cada vendedor só acessa as próprias reservas. Escrita só com sessão válida e origem do mesmo domínio.
- O link do voucher (`/v/<ROW_ID>`) é público de propósito: o ROW_ID tem 22 caracteres aleatórios. Ele não mostra vendedor, comprovantes nem observações internas.
- Limite conhecido: o freio contra tentativas de senha é só um atraso por tentativa. Use senhas de 8+ caracteres.

## Limites conhecidos
- Planilha como banco aguenta bem dezenas de milhares de linhas, mas fica lenta depois disso: arquive por ano (nova planilha) quando passar de ~30 mil.
- O código `LL-000123` é gerado lendo a planilha; duas reservas salvas no mesmo segundo por pessoas diferentes podem repetir o código (raro).
- Upload de comprovante: até 4 MB por arquivo (fotos são reduzidas no celular).
