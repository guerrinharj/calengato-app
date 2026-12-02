# Calengato 2027

Aplicação web Next.js (App Router), React, TypeScript, Tailwind e Three.js via React Three Fiber. Três rotas reais: `/`, `/login`, `/admin`. Não é uma SPA de HTML estático ou navegação por hash.

## Executar

Node.js 22+.

```bash
npm install
npm run dev
```

Acesse http://localhost:3000. Para checar: `npm run typecheck` e `npm run build`.

### Login administrativo

1. Copie `.env.example` para `.env.local` e preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com os dados públicos do projeto.
2. Cadastre a conta administrativa em **Authentication → Users** no Supabase. Adicione o UUID da conta em `SUPABASE_ADMIN_USER_IDS`, com vírgulas entre os UUIDs quando houver mais de um administrador. Uma lista vazia bloqueia o painel para todas as contas.
3. Reinicie o servidor e entre em `/login` com o e-mail e a senha da conta. A sessão usa cookies HTTP-only e o servidor verifica a autorização antes de renderizar `/admin`. O botão **Sair** encerra a sessão deste navegador. Em produção, sirva a aplicação por HTTPS.

Use `DATABASE_URL` apenas quando precisar de uma conexão direta ao Postgres. O Git ignora `.env.local`.

### Conectar a conta recebedora do Mercado Pago

1. Configure `NEXT_PUBLIC_SITE_URL` com a origem HTTPS do ambiente. No painel de desenvolvedores do Mercado Pago, cadastre a URL exata `https://SEU-DOMINIO/api/mercado-pago/callback` como URL de redirecionamento e habilite PKCE.
2. Configure `MERCADO_PAGO_CLIENT_ID`, `MERCADO_PAGO_CLIENT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` e `MERCADO_PAGO_TOKEN_ENCRYPTION_KEY` no ambiente do servidor. Use `openssl rand -base64 32` para gerar a chave de criptografia e guarde-a junto dos segredos do ambiente.
3. Aplique a migração de conexão do Mercado Pago em `supabase/migrations/`. Em `/admin`, gere o convite e envie o link em particular à titular. O convite dura 30 minutos e pode ser usado uma vez. Gerar outro convite invalida o anterior.
4. A titular abre o link, entra na própria conta e autoriza pelo Mercado Pago. Ao concluir, atualize `/admin` para conferir o identificador da conta vinculada. O vínculo inicial é único.

Se o painel indicar que a tabela existe mas falta o registro inicial, execute no SQL Editor do mesmo projeto Supabase:

```sql
insert into public.mercado_pago_connection (id) values (1) on conflict (id) do nothing;
```

### Habilitar o checkout de produção

1. Aplique também a migração `20261201010000_checkout_payments.sql` no Supabase.
2. Em **Mercado Pago → Webhooks → Produção**, cadastre `https://calengato-app.vercel.app/api/mercado-pago/webhook` para **Pagamentos**. Coloque a assinatura secreta em `MERCADO_PAGO_WEBHOOK_SECRET` no servidor.
3. Configure `CALENGATO_CONFIRMED_STOCK` com a tiragem real. O checkout oferece exclusivamente entrega. Com a conta titular vinculada e a configuração verificada, use `MERCADO_PAGO_LIVE_ENABLED=true` no ambiente de produção e publique a versão atual.
4. Publique a versão atual do checkout antes de aplicar a migração `20261202000000_keep_pending_stock.sql`. A partir dessa migração, pedidos pendentes, inclusive os já existentes, ocupam estoque sem prazo de expiração local. Pedidos abandonados podem ocupar estoque até que tenham um status definitivo. O Mercado Pago controla a validade do QR Code Pix. A renovação automática da autorização ainda está pendente. Acompanhe o vencimento da autorização no painel antes de receber pedidos.

### Teste administrativo com cobrança real de R$ 1,00

Após habilitar a produção, abra `/admin` e clique em **Testar Pix ou cartão por R$ 1,00**. Use uma sessão administrativa ativa e um endereço no município do Rio de Janeiro. O servidor fixa uma unidade, R$ 1,00 e frete grátis nesse fluxo. O checkout público continua com o preço da campanha. O teste de produção usa a conta vinculada, cria um pedido real e reserva estoque.

### Testar Pix e cartão em sandbox por R$ 1,00

Abra a aplicação Calengato em Mercado Pago Developers e copie a Public Key e o Access Token de **Teste** do Checkout Bricks. O teste isolado aceita credenciais com prefixo `TEST-`. Em `.env.local` ou no ambiente **Preview** da Vercel, configure `MERCADO_PAGO_TEST_ENABLED=true`, `MERCADO_PAGO_TEST_PUBLIC_KEY` e `MERCADO_PAGO_TEST_ACCESS_TOKEN`. Use `npm run dev` localmente ou publique uma Preview.

Ao clicar em **Comprar**, o ambiente de teste apresenta um calendário de R$ 1,00 e o formulário oficial do Mercado Pago. Use um cartão de teste divulgado pelo Mercado Pago ou selecione Pix para solicitar o QR Code. O teste isolado não gera pedidos da campanha, não movimenta estoque e não usa a autorização da titular. O modo de teste fica indisponível na produção.

### Pedidos no painel

Aplique a migração em `supabase/migrations/` no banco do projeto. Para autorizar a leitura dos pedidos, execute no SQL Editor como administrador do banco, substituindo o UUID abaixo pelo da conta já presente em `SUPABASE_ADMIN_USER_IDS`:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
    || '{"calengato_orders_admin": true}'::jsonb
where id = '<UUID do administrador>'::uuid;
```

Depois da alteração, saia e entre de novo para renovar o token. A política RLS usa esse metadado protegido e concede somente leitura a administradores de pedidos. O painel exibe até 20 pedidos pagos ou com pagamento pendente, dos mais novos aos mais antigos pela data de criação.

## O que existe

- Miados ligados por padrão na página inicial. No celular, toque numa foto para ouvir o miado daquele gato. No desktop, clique na página ou pressione uma tecla para liberar o áudio e passe o cursor sobre uma foto. Use **Silenciar miado** para desligar. As gravações e as licenças estão nos [créditos de áudio](public/assets/meows/creditos.txt).

- Páginas em `app/`, componentes React em `components/`, constantes em `lib/campaign.ts`.
- Calendário WebGL com espiral de geometria 3D, rotação orbital X/Y, folhas frente/verso, animação de dobra entre meses adjacentes e fallback 2D. A geometria é aproximada, não baseada em medidas físicas confirmadas.
- As 26 artes do PDF em `public/assets/calendar/` (JPEG). Páginas 1–24 são fotografia/mês em pares; 25 é contracapa e 26 é capa.
- Checkout de entrega com validação de endereço, frete e total. O pedido é reservado quando a cobrança de produção está habilitada.
- Login com Supabase Auth e painel restrito aos UUIDs autorizados. Os pedidos pagos recentes são exibidos em cartões.
- O preço unitário é R$ 120,00 e o CEP de postagem é 22231-040. A tiragem de produção é configurada em `CALENGATO_CONFIRMED_STOCK`.

## Próximos passos com Codex

1. Instalar dependências, rodar `npm run typecheck` e `npm run build`, testar as três rotas desktop/mobile e ajustar o modelo 3D (orientação das folhas, encadernação, dimensões e animação da capa).
2. Completar as migrações SQL e políticas RLS para campanhas, estoque e pagamentos. Verificar a autorização administrativa em cada futura operação privilegiada.
3. Implementar Checkout Pro no servidor. Validar preço/quantidade e estoque na base, reservar estoque atomicamente, persistir pedido, criar preferência de pagamento e redirecionar ao Mercado Pago. Não confiar no total enviado pelo browser.
4. Implementar webhook Mercado Pago com verificação de assinatura, consulta autenticada do pagamento, conferência do valor/referência/moeda, idempotência, liberação de reservas expiradas e tratamento de reembolsos. A volta do checkout não comprova pagamento. Usar a home como destino de retorno, sem criar uma quarta página de UI.
5. Acrescentar ao painel a lista de pedidos, o acompanhamento das entregas, a exportação e os indicadores de valores brutos e líquidos.
6. Confirmar dados da campanha, regras de entrega, textos legais e privacidade. Testar PIX e cartão em ambiente de testes antes de publicar.

Mantenha a lista administrativa e os segredos de integração, como o token do Mercado Pago, o segredo do webhook e a chave Supabase service role, em variáveis exclusivas do servidor.

## Estado da verificação

Use `npm run typecheck` e `npm run build` para verificar o código. Ao configurar o projeto Supabase, confira o login com uma conta autorizada e uma conta fora da lista, além do logout e do redirecionamento de `/admin` sem sessão.

# calengato-app

### Vitrine e compra

A rota pública `/` alterna entre a composição editorial e o checkout. O calendário abre em janeiro, mantém o mês selecionado ao trocar de composição e usa um canvas WebGL por vez. O formulário continua em modo demonstrativo.

O checkout consulta apenas o CEP no ViaCEP pelo servidor, preenche UF e cidade e aplica frete cortesia aos CEPs do município do Rio de Janeiro (código IBGE 3304557). Para outros municípios, o servidor soma o frete ao total do formulário. A primeira opção é `SHIPPING_RATES_JSON`, uma lista de faixas com os campos `fromCep` e `toCep` (oito dígitos) e `pricesCents` (objeto com a quantidade como chave e a tarifa em centavos como valor). Essa opção usa tarifas definidas pela campanha e funciona sem cadastro adicional. Faixas para a mesma quantidade não podem se sobrepor. Sem uma faixa configurada, o checkout aplica as cinco cotações PAC conferidas em 01/12/2026, exclusivamente para uma unidade e os CEPs 24020-007, 01001-000, 30130-010, 70040-010 e 50030-230.

Para destinos sem tarifa na tabela, o servidor pode consultar a API Preço dos Correios com origem 22231-040. Configure o usuário, o código de acesso à API, o cartão de postagem e o código do serviço contratado conforme `.env.example`. Em `CORREIOS_PACKAGES_JSON`, informe um objeto em que cada chave é a quantidade de calendários e o valor contém `weightGrams`, `lengthCm`, `widthCm` e `heightCm` do pacote inteiro para essa quantidade. Uma unidade usa a embalagem confirmada de 15 × 11 × 8 cm e 300 g por padrão. Quantidades maiores sem embalagem configurada e cotações indisponíveis ficam sem tarifa.

Na ausência de tarifa fixa e de credenciais da API, o checkout também tenta consultar o simulador público dos Correios (PAC à vista), sem cadastro. O resultado é uma estimativa, sem embalagem, e fica em cache por até uma hora. Se o simulador estiver indisponível, o checkout informa a falha sem aplicar uma tarifa fictícia.

O recebimento de Pix e cartão depende da autorização da conta vendedora no Mercado Pago. Para abrir campos seguros de cartão dentro do checkout, a integração precisa usar o Card Payment Brick. O formulário atual apresenta o estado de cada opção de pagamento em modo demonstrativo.
