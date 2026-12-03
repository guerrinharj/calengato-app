# Calengato 2027

Calengato é uma campanha independente de venda de um calendário de parede para arrecadar recursos destinados às protetoras que administram colônias de gatos. O site reúne a vitrine editorial, a compra com entrega e um painel administrativo. A aplicação usa Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Three.js com React Three Fiber e Drei, Supabase Postgres/Auth e Mercado Pago Checkout Bricks.

- [Páginas e componentes](#páginas-e-componentes)
- [Compra, frete e estoque](#compra-frete-e-estoque)
- [Integração com o Mercado Pago](#integração-com-o-mercado-pago)
- [Supabase e acesso administrativo](#supabase-e-acesso-administrativo)
- [Conciliação manual no painel](#conciliação-manual-no-painel)
- [Ambientes e configuração](#ambientes-e-configuração)
- [Verificação e diagnóstico](#verificação-e-diagnóstico)

## Executar localmente

Use Node.js 22 ou mais recente e npm. Com o lockfile do projeto, `npm ci` instala as versões registradas.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Abra `http://localhost:3000`. A vitrine abre sem configurar pagamentos. Para testar login, preencha as variáveis públicas do Supabase e configure uma conta administrativa. Para testar pagamento, siga a configuração de sandbox. Mantenha `.env.local` fora do Git.

## Páginas e componentes

| Rota | Responsabilidade |
| --- | --- |
| [`/`](app/page.tsx) | Vitrine, apresentação da campanha e checkout dentro da mesma página. Seleciona a configuração de pagamento no servidor e entrega ao navegador os dados necessários à interface. |
| [`/login`](app/login/page.tsx) | Entrada administrativa por e-mail e senha. As ações de [login e logout](app/login/actions.ts) usam Supabase Auth. |
| [`/admin`](app/admin/page.tsx) | Verifica a sessão e a allowlist no servidor. Renderiza cards de pedidos, estado do vínculo da conta recebedora, aviso de pagamentos em revisão e ações administrativas disponíveis. |

### Vitrine e calendário

| Componente | Papel |
| --- | --- |
| [`storefront.tsx`](components/storefront.tsx) | Alterna entre vitrine e checkout, preserva o mês selecionado e mantém um canvas WebGL por vez. |
| [`landing-page.tsx`](components/landing-page.tsx), [`home-parallax.tsx`](components/home-parallax.tsx) | Compõem a página editorial, seus textos e efeitos visuais. |
| [`calendar-photos.tsx`](components/calendar-photos.tsx) | Exibe as fotos e controla os miados. No celular, toque na foto. No desktop, clique ou pressione uma tecla para liberar o áudio e passe o cursor sobre a foto. Há um controle para silenciar. [Créditos e licenças do áudio](public/assets/meows/creditos.txt) |
| [`calendar-viewer.tsx`](components/calendar-viewer.tsx) | Gerencia navegação e estado do visualizador, carrega a cena dinamicamente sem SSR e apresenta as artes em 2D quando necessário. |
| [`calendar-scene.tsx`](components/calendar-scene.tsx) | Implementa as folhas, as faces frente e verso, a espiral, a rotação X/Y e a animação de dobra ao navegar entre meses adjacentes. A geometria é aproximada. |
| [`calendar-logo.tsx`](components/calendar-logo.tsx), [`calendar-corners.tsx`](components/calendar-corners.tsx) | Renderizam a marca e os ornamentos da composição. |

As 26 artes originais ficam em [`public/assets/calendar/`](public/assets/calendar/). A capa usa `page-26.jpg`, a contracapa usa `page-25.jpg` e os meses usam pares consecutivos de foto e datas, de janeiro (`page-01.jpg` e `page-02.jpg`) a dezembro (`page-23.jpg` e `page-24.jpg`). O favicon está em [`app/icon.png`](app/icon.png). O layout raiz configura tipografia local e o idioma `pt-BR`. Os estilos ficam em [`globals.css`](app/globals.css), [`storefront.css`](app/storefront.css) e [`backoffice.css`](app/backoffice.css).

### Checkout e administração

| Componente | Papel |
| --- | --- |
| [`checkout-layout.tsx`](components/checkout-layout.tsx) | Compõe a tela de checkout e escolhe o formulário de compra ou o teste isolado, conforme a configuração recebida. |
| [`purchase-form.tsx`](components/purchase-form.tsx) | Coleta quantidade, dados de contato e endereço. Consulta a cotação por CEP, apresenta o total e inicia uma tentativa de pagamento antes de montar o formulário de pagamento de produção. |
| [`test-payment.tsx`](components/test-payment.tsx) | Apesar do nome, monta o **Payment Brick** tanto no fluxo real quanto no teste. Envia os dados do Brick ao endpoint correspondente, mostra o QR Code Pix e acompanha a confirmação do pedido de produção. |
| [`login-form.tsx`](components/login-form.tsx) | Renderiza a entrada de administradores e o retorno da ação de autenticação. |
| [`admin-dashboard.tsx`](components/admin-dashboard.tsx) | Mostra **Pedidos pagos** aguardando entrega, **Pagamentos pendentes** e **Pedidos expirados**. Pedidos pagos e entregues têm 20 registros por página. Pendentes e expirados mostram até 20 registros recentes. Os cards pagos mostram contato e endereço com CEP quando salvo. Os demais mostram valor, quantidade, situação, referência e ID do Mercado Pago quando disponível. Os expirados também mostram o fim da reserva quando registrado. Datas são exibidas em `America/Sao_Paulo`. |
| [`mercado-pago-connection.tsx`](components/mercado-pago-connection.tsx) | Apresenta a ação para gerar o convite privado de vinculação da conta recebedora. |

## Compra, frete e estoque

O checkout oferece **entrega**. O preço público atual é **R$ 120,00 por calendário**, definido em [`lib/campaign.ts`](lib/campaign.ts). O total é calculado no servidor em centavos inteiros e gravado no pedido com preço unitário, quantidade e frete. Alterações no preço da campanha afetam novas compras.

### Como o frete é calculado

1. [`GET /api/frete`](app/api/frete/route.ts) valida o CEP e consulta o ViaCEP para identificar cidade e UF. A consulta externa de CEP usa somente o CEP. O checkout usa essas informações para completar o endereço.
2. O município do Rio de Janeiro, identificado pelo código IBGE `3304557`, tem frete cortesia. A origem de postagem para as demais cotações é `22231-040`.
3. Para outros destinos, a aplicação pode usar faixas de CEP e quantidade configuradas em [`SHIPPING_RATES_JSON`](lib/shipping/rates.ts). Há também cinco cotações PAC de referência embutidas, válidas para uma unidade nos CEPs `24020-007`, `01001-000`, `30130-010`, `70040-010` e `50030-230`.
4. Sem tarifa aplicável, o servidor tenta a [API Preço dos Correios](lib/shipping/correios.ts) quando configurada. Se a API não devolver uma tarifa, pode usar o [simulador público PAC à vista](lib/shipping/public-correios.ts). A estimativa pública pode ficar em cache por até uma hora.
5. O servidor recalcula o frete ao iniciar o checkout. Se a cotação estiver indisponível, a compra fica sem valor confirmado até uma nova tentativa.

`SHIPPING_RATES_JSON` é uma lista de objetos com `fromCep`, `toCep` e `pricesCents`. Os dois CEPs têm oito dígitos. Em `pricesCents`, a chave é a quantidade e o valor é a tarifa em centavos. Evite faixas sobrepostas para a mesma quantidade. A configuração `CORREIOS_PACKAGES_JSON` usa a quantidade como chave e informa `weightGrams`, `lengthCm`, `widthCm` e `heightCm` do pacote inteiro. Uma unidade tem embalagem padrão de 15 × 11 × 8 cm e 300 g. Quantidades maiores precisam de configuração própria para cotação por embalagem.

### Como o estoque é comprometido

- A tiragem confirmada vem de `CALENGATO_CONFIRMED_STOCK`. A função Postgres `reserve_calendar_checkout` usa um bloqueio transacional para somar as unidades comprometidas e registrar uma tentativa sem ultrapassar a tiragem. Repetir a chamada com o mesmo UUID reaproveita a tentativa.
- A tentativa de checkout fica na tabela privada `checkout_attempts`. Uma tentativa pendente compromete estoque, inclusive enquanto o Pix aguarda pagamento. O sistema mantém a regra de estoque pendente sem prazo local, então checkouts abandonados podem continuar comprometendo estoque.
- A tabela `orders` recebe um novo pedido somente após a conciliação de um pagamento aprovado. A mesma transação grava o pedido pago e deixa de contar a tentativa separadamente no estoque. Recusa e cancelamento liberam as unidades de uma tentativa pendente.
- Pedidos pendentes criados pelo fluxo antigo continuam elegíveis para conciliação e ocupando estoque. O painel lista vendas pagas. Aprovações recebidas após estados terminais podem sinalizar revisão.
- O checkout solicita ao Mercado Pago validade de 8 horas para novos códigos Pix, a partir da emissão. A interface mostra o vencimento quando a API o informa. A tentativa continua vinculada à transação e pode ser conciliada depois do prazo. A liberação do estoque depende de recusa ou cancelamento confirmado, e um pedido novo só é criado após aprovação.

## Integração com o Mercado Pago

A conta recebedora pertence à titular que faz a autorização OAuth. O servidor usa essa autorização para criar e consultar pagamentos. O navegador usa a Public Key para montar o Payment Brick, que tokeniza o cartão. A aplicação envia o token ao Mercado Pago e persiste os dados necessários ao pedido. Número de cartão e CVV ficam no formulário do provedor. O checkout oferece Pix e cartão à vista dentro da home.

### Organograma da integração

```mermaid
flowchart TD
    Admin["Administrador do Calengato"] --> Invite["Convite privado de vinculação"]
    Invite --> Seller["Titular autoriza no Mercado Pago"]
    Seller --> OAuth["Callback OAuth com PKCE"]
    OAuth --> Connection["Supabase: credenciais criptografadas"]

    Buyer["Comprador na home"] --> Form["Quantidade, contato, endereço e frete"]
    Form --> Reserve["Servidor valida e registra tentativa"]
    Reserve --> Attempts["Supabase: tentativa privada e estoque comprometido"]
    Reserve --> Brick["Payment Brick: Pix ou cartão à vista"]
    Brick --> Pay["Servidor: criação ou consulta do pagamento"]
    Connection --> Pay
    Pay --> MP["Mercado Pago: API de pagamentos"]
    MP --> Result["Resultado imediato ou QR Code Pix"]
    Result --> Reconcile["Servidor: validação e conciliação"]
    MP --> Hook["Webhook assinado de pagamento"]
    Hook --> Fetch["Servidor consulta a transação autenticada"]
    Connection --> Fetch
    Fetch --> Reconcile
    Reconcile --> Attempts
    Reconcile -->|"Pagamento aprovado"| Orders["Supabase: pedido pago"]
    Attempts --> Status
    Orders --> Status["Checkout consulta o status do pedido"]
    Orders --> Panel["Painel administrativo"]
```

### 1. Vincular a conta recebedora

1. Em [`/admin`](app/admin/page.tsx), a [ação de geração do convite](app/admin/mercado-pago-actions.ts) valida o administrador e gera um link de uso único com validade de 30 minutos. Gerar outro convite invalida o anterior.
2. A titular abre [`/api/mercado-pago/autorizar`](app/api/mercado-pago/autorizar/route.ts), entra na própria conta do Mercado Pago e autoriza a aplicação. O fluxo vincula a tentativa ao navegador com cookie e usa OAuth com PKCE.
3. [`/api/mercado-pago/callback`](app/api/mercado-pago/callback/route.ts) valida o retorno e troca o código pelas credenciais no servidor. [`connection.ts`](lib/mercado-pago/connection.ts) cifra os tokens com AES-256-GCM antes da gravação no Supabase.
4. O painel passa a mostrar a conta vinculada e avisa quando a autorização expira. A renovação automática dos tokens ainda está pendente.

### 2. Iniciar o checkout e cobrar

O [endpoint de checkout](app/api/mercado-pago/checkout/route.ts) aceita três ações:

| Ação | Comportamento |
| --- | --- |
| `reserve` | Valida quantidade, nome, e-mail, WhatsApp e endereço, recalcula o frete e chama a função de estoque. Devolve o UUID da tentativa, o valor em reais e a Public Key do Brick. |
| `pay` | Consulta a tentativa, usa o total registrado no banco e envia o pagamento a `/v1/payments`. Usa o UUID como referência externa e chave de idempotência. Se a tentativa já tem ID de pagamento, consulta essa transação. Quando o Pix fica pendente, devolve o QR Code e o código copia e cola. |
| `status` | Consulta a situação no Supabase. Para uma tentativa pendente com transação vinculada, também consulta e concilia o pagamento diretamente no Mercado Pago. A interface verifica periodicamente esse estado enquanto aguarda uma confirmação. |

### 3. Confirmar e conciliar

O [webhook](app/api/mercado-pago/webhook/route.ts) lê `data.id` da URL e valida o HMAC com `x-signature`, `x-request-id` e `MERCADO_PAGO_WEBHOOK_SECRET`. Para eventos de pagamento autenticados, consulta a transação no Mercado Pago usando a autorização da conta vinculada. [`live.ts`](lib/mercado-pago/live.ts) verifica conta recebedora, ambiente de produção, moeda BRL, valor e referência do pedido antes de chamar `apply_calendar_payment`. A função do banco verifica a correspondência com a tentativa e cria o pedido pago sob bloqueio transacional somente após a aprovação.

O checkout também tenta conciliar o retorno imediato da API. Para pagamentos que mudam de estado depois, como um Pix quitado no aplicativo do banco, o webhook pode receber a atualização e a consulta de status no checkout pode recuperá-la diretamente. O painel lê o estado persistido no Supabase. Para recuperar a confirmação de um pedido antigo, siga a [conciliação manual no painel](#conciliação-manual-no-painel).

## Supabase e acesso administrativo

As migrações ficam em [`supabase/migrations/`](supabase/migrations/) e são aplicadas por ordem de versão.

| Migração | Responsabilidade |
| --- | --- |
| `20261130000000_create_orders.sql` | Tabela `orders`, índices e política RLS de leitura para administradores autorizados. |
| `20261201000000_mercado_pago_connection.sql` | Vínculo da conta recebedora e dados do convite OAuth, reservados ao servidor. |
| `20261201010000_checkout_payments.sql` | Endereço, frete, identificador do Mercado Pago, sinalizador de revisão e funções de reserva e conciliação. |
| `20261202000000_keep_pending_stock.sql` | Mantém itens pendentes no estoque comprometido sem expiração local. |
| `20261202010000_checkout_attempts.sql` | Cria tentativas privadas e passa a registrar novas vendas em `orders` após a aprovação. Aplica-se antes de publicar a versão que usa `reserve_calendar_checkout`. |

O acesso ao painel tem duas verificações:

1. Cadastre a pessoa em **Supabase → Authentication → Users** e inclua o UUID em `SUPABASE_ADMIN_USER_IDS`. Separe múltiplos UUIDs por vírgula. A [verificação no servidor](lib/supabase/admin.ts) exige sessão válida e UUID na lista.
2. Autorize a leitura dos pedidos com o metadado protegido `calengato_orders_admin`. Execute no SQL Editor do mesmo projeto Supabase, com uma conta autorizada a administrar o banco.

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
    || '{"calengato_orders_admin": true}'::jsonb
where id = '<UUID do administrador>'::uuid
returning id;
```

Após a alteração, saia e entre novamente para atualizar o token. A política RLS usa o metadado protegido e concede leitura de pedidos aos administradores autorizados. As operações privilegiadas de pagamento ficam no servidor, com a chave de serviço. Os cards apresentam os dados de contato e entrega somente na área administrativa. A tabela mantém os valores do pedido em centavos e as datas em `timestamptz`.

## Entregas no painel

Cada card mostra a situação da entrega. Em **Pedidos pagos**, clique em **Marcar como entregue**. O pedido vai para a visualização **Entregues** em `/admin?pedidos=entregues`, onde o card mostra a data da entrega. Clique em **Marcar como não entregue** no card para desfazer. Um pedido com pagamento confirmado volta à lista de pedidos pagos aguardando entrega. A entrega é independente da situação financeira, e apenas pedidos pagos podem ser marcados.

O Supabase grava a data e o UUID do administrador que marcou a entrega. Aplique [a migração de entregas](supabase/migrations/20261203000000_order_delivery.sql) antes de publicar esta versão do painel. A permissão administrativa de pedidos e a sessão válida são exigidas também na ação de atualização.

## Conciliação manual no painel

Use este fluxo quando o Mercado Pago já mostrar **Aprovado** e o Calengato ainda exibir o pedido antigo como **Pendente** ou **Expirado**.

1. Em `/admin`, localize o card e copie a **Referência**, o UUID do pedido. O **ID no Mercado Pago** identifica a transação na conta recebedora.
2. Na seção **Conta recebedora · Mercado Pago**, cole o UUID em **ID do pedido antigo** e clique em **Consultar pagamento no Mercado Pago**. A ação exige uma conta autorizada a consultar pedidos e um vínculo ativo com a conta recebedora.
3. O servidor consulta a transação vinculada e valida a referência, o valor, a moeda e a conta recebedora. A resposta indica o que aconteceu.

| Resposta ou situação | Como proceder |
| --- | --- |
| **Pagamento confirmado** | Confira o card em **Pedidos pagos**. O Supabase registrou a aprovação. |
| **Pagamento ainda pendente** | Confira o status no Mercado Pago. No Pix, a transação pode estar aguardando a transferência. As 8 horas correspondem à validade de um novo QR Code. |
| **Pagamento encaminhado para revisão** | Abra **Pedidos expirados** e confira a transação e o estoque antes de liberar o envio. A regra antiga pode ter liberado a reserva. |
| **Pedido sem transação vinculada no Mercado Pago** | Localize o ID do pagamento na conta recebedora e confirme a correspondência com o pedido. A ferramenta atual exige que a transação já esteja vinculada ao registro antigo. |

Use o resultado da consulta para orientar a conciliação e preserve a transação original. Quem já pagou não precisa pagar novamente. [Ação de conciliação administrativa](app/admin/reconcile-payment.ts)

## Ambientes e configuração

O arquivo [`.env.example`](.env.example) lista as variáveis usadas. Configure cada ambiente com as próprias credenciais. Variáveis com prefixo `NEXT_PUBLIC_` são públicas. Mantenha a chave de serviço, os segredos OAuth, a chave de criptografia e a assinatura do webhook apenas no servidor.

| Variável | Uso |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Origem do site. Use a origem HTTPS no ambiente que vincula a conta recebedora. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | URL e chave pública do projeto Supabase. |
| `SUPABASE_ADMIN_USER_IDS` | Lista de UUIDs administrativos, separada por vírgula. |
| `SUPABASE_SERVICE_ROLE_KEY` | Acesso privilegiado do servidor para pedidos e conexão. |
| `DATABASE_URL` | Conexão direta de Postgres, quando necessária para administração ou testes. |
| `MERCADO_PAGO_CLIENT_ID`, `MERCADO_PAGO_CLIENT_SECRET` | Credenciais da aplicação OAuth do Mercado Pago. |
| `MERCADO_PAGO_TOKEN_ENCRYPTION_KEY` | Chave de 32 bytes em Base64. Gere com `openssl rand -base64 32`. A leitura do vínculo existente depende da mesma chave. |
| `MERCADO_PAGO_WEBHOOK_SECRET` | Assinatura secreta configurada nos Webhooks da aplicação do Mercado Pago. |
| `MERCADO_PAGO_LIVE_ENABLED`, `CALENGATO_CONFIRMED_STOCK` | Ativação explícita de cobranças e tiragem real. |
| `MERCADO_PAGO_TEST_ENABLED`, `MERCADO_PAGO_TEST_PUBLIC_KEY`, `MERCADO_PAGO_TEST_ACCESS_TOKEN` | Teste isolado com credenciais do ambiente de teste. |
| `SHIPPING_RATES_JSON`, `CORREIOS_PACKAGES_JSON` | Tarifas por faixa de CEP e dimensões por quantidade. |
| `CORREIOS_USER`, `CORREIOS_API_CODE`, `CORREIOS_POSTING_CARD`, `CORREIOS_SERVICE_CODE` | Credenciais e serviço contratado para a API Preço dos Correios. |

### Produção

1. Configure Supabase e aplique as migrações. Em um ambiente ativo, mantenha o checkout pausado durante a transição, aplique as migrações pendentes e publique a versão do app que usa `checkout_attempts` antes de reativar as compras.
2. No Mercado Pago Developers, configure o callback OAuth exato `https://SEU-DOMINIO/api/mercado-pago/callback`, habilite PKCE e vincule a conta titular pelo painel.
3. Em **Webhooks → Produção**, configure o tópico **Pagamentos** para `https://SEU-DOMINIO/api/mercado-pago/webhook`. Coloque a assinatura secreta dessa aplicação no ambiente **Production** da Vercel. Alterações nas variáveis exigem um novo deploy.
4. Com a conta vinculada, a tiragem confirmada e o webhook configurado, habilite `MERCADO_PAGO_LIVE_ENABLED=true` no ambiente de produção. O código bloqueia cobranças reais no Vercel Preview.

Se a tabela de conexão estiver criada sem o registro inicial, o SQL de inicialização é:

```sql
insert into public.mercado_pago_connection (id)
values (1)
on conflict (id) do nothing;
```

### Teste isolado e teste administrativo

| Modo | Efeito |
| --- | --- |
| **Sandbox** | Disponível em desenvolvimento local ou Vercel Preview, com variáveis de teste e credenciais `TEST-`. Usa a rota [`/api/mercado-pago/test-payment`](app/api/mercado-pago/test-payment/route.ts) e total de R$ 1,00. O fluxo é isolado da conta titular, dos pedidos da campanha e do estoque. |
| **Teste administrativo de produção** | O painel oferece **Testar Pix ou cartão por R$ 1,00** quando a integração está habilitada. Exige sessão administrativa e endereço no município do Rio de Janeiro. Compromete estoque de uma unidade e usa a conta vinculada. A aprovação cria um pedido real. |

## Verificação e diagnóstico

```bash
npm run typecheck
npm run build
```

Os testes SQL ficam em [`supabase/tests/`](supabase/tests/). Execute `orders.sql`, `pending_stock.sql`, `checkout_attempts.sql` e `order_delivery.sql` em um Postgres de teste com as migrações e os papéis do Supabase. Os scripts fazem rollback no final. Eles cobrem a política de leitura, a retenção de estoque por pedidos pendentes, a liberação por cancelamento e a aprovação de pedidos novos e anteriores à migração.

Para validar a experiência, confira navegação do calendário, fallback 2D, cotação válida e inválida, total do pedido, Pix e cartão no sandbox, acesso administrativo e logout. Em produção, confira os status de entrega das notificações sem registrar payloads ou dados do comprador.

| Sintoma | O que conferir |
| --- | --- |
| O login abre o painel, mas os pedidos aparecem sem permissão | Confira o metadado protegido no mesmo projeto Supabase e renove a sessão. |
| O webhook recebe `401` | Confira `data.id`, os cabeçalhos de assinatura, a assinatura secreta da aplicação que enviou o evento e se o deploy ativo usa a variável de **Production** correta. |
| O webhook recebe `503` ou `502` | Confira a configuração do servidor, a validade da autorização da titular, a consulta autenticada à API e o retorno da função de conciliação. |
| Mercado Pago mostra Pix pendente | Compare o status da transação com a situação do pedido. O Pix pode estar esperando a transferência. A tentativa de checkout pode existir antes da criação da transação. |
| Mercado Pago mostra aprovação e o Calengato continua pendente | Compare o ID da transação e a referência externa com o pedido no Supabase. Confira a entrega do `payment.updated` e o indicador de revisão. O handler atual pode devolver `200` mesmo se a conciliação retornar `false`. Confirme a atualização no banco. Para um pagamento já aprovado, preserve a transação existente durante o diagnóstico. |

O painel atual lista pedidos, registra entregas manuais e sinaliza pagamentos para revisão. Rastreamento de despacho, exportação CSV, reembolso pelo painel e renovação automática do OAuth ainda estão pendentes.
