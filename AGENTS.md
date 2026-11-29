# AGENTS.md — Calengato 2027

## 1. Contexto e objetivo

Calengato 2027 é uma iniciativa independente de venda de um calendário de parede para arrecadar recursos destinados às protetoras que administram colônias de gatos. O site deve ser uma experiência editorial centrada no objeto 3D, com compra simples e administração fácil para a responsável pela campanha.

O projeto deve permanecer pequeno, direto, responsivo e de baixa manutenção. Não transformar a campanha em uma plataforma genérica de e-commerce.

Idioma da interface e dos textos de atendimento: português do Brasil. Moeda: BRL. Datas e horários devem ser exibidos no contexto brasileiro (America/Sao_Paulo); persistir instantes em UTC.

## 2. Regras de trabalho para o agente

- Leia este arquivo, `README.md`, `package.json` e os arquivos afetados antes de alterar o código.
- Preserve a arquitetura e a direção de arte existentes. Não redesenhe a interface sem solicitação explícita.
- Faça mudanças incrementais e focadas no pedido atual. Não reescreva componentes não relacionados, nem introduza abstrações desnecessárias.
- Se houver uma decisão de negócio não definida, sinalize a pendência; não transforme valores ilustrativos em dados reais. Use configuração ou mocks explicitamente identificados quando necessário.
- Não altere dependências ou versões principais sem motivo técnico. Use o gerenciador npm e preserve o lockfile quando gerado.
- Nunca exponha segredos, dados pessoais ou credenciais. Não execute operações reais de cobrança, reembolso, exclusão de dados ou deploy em produção sem autorização.
- Ao terminar uma tarefa, informe arquivos alterados, decisões, comandos de verificação executados e pendências. Não afirme que um teste passou se não foi executado.
- Atualize o README e `.env.example` quando houver mudanças de configuração, instalação ou arquitetura. Nunca coloque valores reais de segredos nesses arquivos.

## 3. Stack e estrutura

Stack existente: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, CSS global, Three.js, React Three Fiber e Drei. Manter o projeto como aplicação Next.js real; não retornar a HTML estático ou navegação simulada por hash.

Integrações planejadas, ainda não conectadas no projeto inicial: Supabase (Postgres e Auth), Mercado Pago Checkout Pro. Vercel é a opção prevista de hospedagem, desde que o plano escolhido permita o uso da campanha.

```text
app/
  page.tsx                 # Site público
  login/page.tsx           # Login administrativo
  admin/page.tsx           # Dashboard administrativo
  layout.tsx
  globals.css
components/
  calendar-viewer.tsx      # Estado e controles do calendário
  calendar-scene.tsx       # Geometria, texturas e animações Three.js
  purchase-form.tsx
  login-form.tsx
  admin-dashboard.tsx
  header.tsx
lib/
  campaign.ts              # Configuração e dados demonstrativos atuais
public/assets/calendar/    # 26 imagens originais do calendário
```

Use Server Components por padrão e Client Components apenas quando interatividade, estado ou APIs do navegador exigirem. Mantenha o WebGL em componente client-side com carregamento dinâmico, sem SSR. Operações privilegiadas devem ocorrer em módulos server-only, Server Actions ou Route Handlers. Crie pastas de integração e migrações apenas quando necessárias.

## 4. Escopo: exatamente três páginas de interface

| Rota | Responsabilidade |
| --- | --- |
| `/` | Calendário 3D, apresentação do projeto e formulário de compra |
| `/login` | Autenticação exclusiva de administradores |
| `/admin` | Gestão de campanha, pedidos, pagamentos, estoque e retiradas |

Endpoints técnicos em `/api/...`, callbacks e webhooks não são novas páginas de interface. Use seções, modais ou estados dentro das três páginas existentes quando necessário. O retorno do Mercado Pago deve utilizar a home, com um estado de acompanhamento do pedido que não revele dados pessoais nem confunda retorno com confirmação do pagamento.

Não adicionar cadastro de compradores, carrinho tradicional, catálogo, cupons, aplicativo nativo ou novas páginas públicas sem solicitação. Não exigir login para comprar.

## 5. Direção de arte

- Identidade editorial, independente e minimalista, baseada nas artes do PDF original. Fundo off-white, tipografia serifada/itálica, grafismos delicados em forma de estrelas, fotografias originais e bastante espaço negativo.
- O calendário é o protagonista visual. A interface deve se comportar como uma exposição de um objeto editorial, não uma loja genérica.
- Preserve cores, composição, hierarquia tipográfica, espaçamento e componentes aprovados. Use os estilos existentes em `app/globals.css` como ponto de partida.
- Priorize desktop e mobile, com boa legibilidade, navegação por teclado, foco visível, contraste e suporte a `prefers-reduced-motion`.
- Não substituir as fotos por imagens geradas, filtros ou novas fotografias; não distorcer nem recortar as artes do calendário.

## 6. Calendário 3D

Use Three.js via React Three Fiber e Drei. Preserve e aperfeiçoe a geometria real do objeto: papel, espessura das folhas, frente e verso, espiral e articulação em torno da encadernação. A geometria atual é aproximada; confirmar dimensões e encadernação física com a cliente antes de tratá-las como definitivas.

### Mapeamento das texturas

O PDF original tem 26 páginas, exportadas para `public/assets/calendar/page-01.jpg` até `page-26.jpg`. A ordem física de visualização não coincide com a ordem do PDF:

- Capa: `page-26.jpg`.
- Janeiro: `page-01.jpg` (fotografia) + `page-02.jpg` (datas).
- Fevereiro: `page-03.jpg` + `page-04.jpg`.
- Meses seguintes: pares consecutivos até dezembro (`page-23.jpg` + `page-24.jpg`).
- Contracapa: `page-25.jpg`.

Não renumerar, substituir ou alterar a arte dessas imagens. Verifique proporção, orientação frente/verso e espaço de cor das texturas no modelo. Preserve a imagem completa.

### Interações obrigatórias

- Arrastar com mouse ou toque para girar nos eixos X e Y, sem deslocar o objeto arbitrariamente.
- Navegar entre capa, 12 meses e contracapa por setas e seletor de mês.
- Passar folhas com animação que respeite a articulação na espiral e a curvatura do papel. Evitar espelhamento, faces invertidas, interpenetração e saltos de estado.
- Restaurar a vista inicial. Manter controles acessíveis e evitar que o gesto 3D impeça toda a rolagem da página no celular.
- Disponibilizar fallback 2D com as mesmas artes quando WebGL não estiver disponível. Respeitar a preferência por movimento reduzido.
- Otimizar texturas, DPR, carregamento e renderização para dispositivos modestos; não adicionar efeitos pesados sem necessidade. Testar troca rápida de meses, capa/contracapa, rotação e redimensionamento.

## 7. Página pública e compra

Manter três seções principais, nesta ordem: visualizador 3D, explicação do projeto, formulário de compra. O texto do PDF declara que o valor arrecadado será integralmente doado às protetoras que administram colônias de gatos. Não inventar percentuais, metas, beneficiários ou afirmar que valores brutos equivalem ao repasse líquido sem confirmar taxas e custos com a cliente.

Beneficiários citados no PDF: `@classifigatosrj`, `@gatosdocampodesantana`, `@felinos.maracana`, `@fla.gato`.

Formulário: quantidade, nome, e-mail, WhatsApp, modalidade de recebimento, ponto de retirada ou endereço quando a entrega estiver habilitada. Não solicitar endereço residencial para retirada, salvo requisito explícito. Validar todos os campos relevantes no servidor, além da validação de interface. Não pedir dados de cartão no site.

Retirada é o fluxo principal previsto. Entrega em domicílio, frete, parcelamento e doação adicional dependem de confirmação da cliente. Não habilitar opções que não possam ser atendidas. Mostrar preço total, modalidade e condições antes do pagamento. Oferecer feedback claro de carregamento, sucesso, erro e pagamento pendente.

## 8. Banco de dados e autenticação (pendentes)

Usar Supabase Postgres e Auth. Criar migrações versionadas em `supabase/migrations/` quando a integração for implementada. Proposta inicial de entidades (nomes podem ser refinados conforme o schema real):

- `campaigns`: nome, preço em centavos, tiragem, disponibilidade e configurações.
- `pickup_points`: nome, endereço, instruções, horários e estado ativo.
- `orders`: referência pública opaca, dados mínimos do comprador, quantidade, valor unitário e total congelados no momento da compra, modalidade, ponto/endereço quando aplicável, status de pagamento e de fulfillment separados, timestamps e expiração da reserva.
- `payments`: identificadores Mercado Pago, referência do pedido, valor, moeda, status, taxas quando disponíveis e timestamps.
- Controle de administradores por allowlist/role protegida contra autoatribuição. Não confiar em metadados editáveis pelo próprio usuário para conceder acesso.

Usar UUIDs/identificadores não previsíveis para referências públicas, constraints e chaves estrangeiras. Valores monetários internos em centavos inteiros, convertidos corretamente para a unidade esperada pela API de pagamento. Calcular estoque e reservas com operação atômica no banco, impedindo vendas acima da tiragem mesmo com compras simultâneas. Liberar reservas vencidas/canceladas de forma idempotente, com tratamento de pagamentos tardios e reconciliação.

Habilitar RLS em todas as tabelas expostas. Acesso público somente à configuração não sensível necessária à compra. Nenhum comprador deve conseguir listar pedidos ou consultar dados de outras pessoas. Proteger `/admin` no servidor e verificar autorização novamente em cada ação/endpoint privilegiado. Redirecionar usuários não autorizados ao login. Disponibilizar logout e tratamento de sessão expirada. Não disponibilizar cadastro público de administradores.

## 9. Mercado Pago Checkout Pro (pendente)

A cliente já utiliza Mercado Pago. Implementar PIX e cartão via checkout hospedado, consultando a documentação oficial atual antes de implementar endpoints, assinatura de webhook e campos da API. Preferir SDK oficial compatível ou integração HTTP server-side bem delimitada.

Fluxo esperado:

1. Validar dados do comprador, modalidade, quantidade, preço e estoque no servidor.
2. Criar pedido pendente e reserva temporária de estoque de forma atômica.
3. Criar preferência de pagamento no Mercado Pago com referência externa vinculada ao pedido e valores provenientes do banco, nunca do browser. Tratar falhas de criação e tentativas repetidas sem duplicar pedidos/reservas indevidamente.
4. Redirecionar ao checkout hospedado. PIX/cartão são processados pelo Mercado Pago; o cliente escolhe o meio disponível no checkout conforme a configuração da preferência.
5. Receber webhook em Route Handler; verificar autenticidade conforme documentação, consultar o pagamento na API autenticada e validar conta recebedora, referência, valor, moeda e estado antes de atualizar o pedido. Processar eventos duplicados ou fora de ordem de maneira idempotente.
6. Confirmar a venda e consumir a reserva apenas após aprovação verificada. Tratar pendências, rejeições, cancelamentos, expirações, reembolsos e chargebacks, sem reverter estados ou estoque indevidamente. Pagamento aprovado após expiração deve entrar em reconciliação segura; não prometer entrega quando não houver estoque.
7. Exibir confirmação/pendência e instruções de retirada por canal definido com a cliente. O retorno do navegador ou um parâmetro de URL nunca é prova de pagamento.

Não registrar cartão, CVV, credenciais, tokens, payloads sensíveis ou dados pessoais desnecessários em logs. Não misturar ambiente de testes e produção. Testar com credenciais de teste antes de ativar cobrança real.

Variáveis já previstas em `.env.example`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
MERCADO_PAGO_ACCESS_TOKEN=
MERCADO_PAGO_WEBHOOK_SECRET=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Service role, access token e segredo do webhook são exclusivos do servidor. Jamais usar prefixo `NEXT_PUBLIC_` nesses segredos. Manter `.env.local` ignorado pelo Git.

## 10. Dashboard administrativo

Preservar painel simples, sem necessidade de conhecimentos técnicos. Conectar os indicadores e a tabela aos dados reais quando Supabase estiver pronto:

- Arrecadação bruta, taxas conhecidas, valor líquido, quantidade vendida, estoque disponível/reservado, pedidos pendentes e aguardando retirada. Não apresentar estimativas como valores liquidados. Não contabilizar pedidos não pagos como arrecadação.
- Lista de pedidos com busca, filtros por pagamento, fulfillment e ponto de retirada. Mostrar dados mínimos necessários para atendimento.
- Distribuição por ponto de coleta e exportação CSV protegida; neutralizar fórmulas em valores exportados para evitar CSV injection.
- Confirmar retirada apenas de pedidos pagos elegíveis, registrar data/administrador e persistir a operação. Separar status financeiro e logístico, em vez de utilizar um único campo para ambos.
- Configurar preço, tiragem e pontos de coleta conforme escopo confirmado. Nunca sobrescrever valores históricos de pedidos ao mudar o preço atual.
- Reembolso financeiro só via fluxo autorizado e conciliado; não simular estorno alterando apenas um status local.

## 11. Privacidade e segurança

Aplicar minimização de dados e controles compatíveis com a LGPD. Definir com a cliente responsável pela venda e pelos dados, finalidade, retenção, contato, regras de retirada, cancelamento e privacidade; disponibilizar essas informações dentro da home para preservar o limite de três páginas. Não afirmar conformidade jurídica completa sem validação responsável. Validar entradas, limitar abuso de endpoints públicos, não expor detalhes internos de erros e não incluir PII em URLs ou analytics. Usar HTTPS em produção. Testar RLS e autorização com usuário não autenticado e usuário autenticado sem privilégios.

## 12. Estado inicial e decisões pendentes

O repositório inicial é um app Next.js com frontend, cena 3D e interfaces demonstrativas. O formulário não cria pedidos/cobranças. O login não autentica. O dashboard usa dados em memória e a rota administrativa não está protegida ainda. Não publicar como loja operacional nesse estado.

R$ 50,00, tiragem de 200 e pontos Centro/Maracanã/Zona Sul são exemplos em `lib/campaign.ts`, não decisões da cliente. Confirmar preço, tiragem, datas, modalidade de venda (pré-venda ou estoque imediato), endereços/horários, entrega/frete, parcelamento, doações adicionais, conta recebedora, taxas e repasses, contato, responsáveis, política de cancelamento e medidas reais do calendário. Não usar dados fictícios em produção. Se algum dado indispensável faltar, manter o checkout desabilitado de maneira explícita.

## 13. Desenvolvimento e verificação

Node.js 20.9+ (recomendado Node 22). Comandos existentes:

```bash
npm install
npm run dev
npm run typecheck
npm run build
```

O projeto inicial não possui script de lint ou suíte de testes configurados; não alegar que existem. Adicionar testes focados quando implementar regras críticas (validação, estoque, permissões, pagamento e webhooks). Verificar desktop/mobile, as três rotas, acessibilidade, estados de formulário e WebGL/fallback. Rodar `typecheck` e `build` após alterações relevantes e testes de integração quando disponíveis. Não mascarar erros de TypeScript ou build com `any`, `@ts-ignore` ou configuração que ignore falhas.

A instalação e o build do projeto inicial não foram validados no ambiente em que foi gerado. Comece instalando dependências e resolvendo falhas reais antes de assumir que o projeto está estável.

## 14. Ordem sugerida de implementação

1. Validar instalação, build e comportamento visual/3D; corrigir erros preservando o design.
2. Implementar schema, RLS e login administrativo no Supabase.
3. Implementar persistência de pedidos, estoque/reservas e Checkout Pro.
4. Implementar webhook verificado, reconciliação e tratamento de falhas.
5. Conectar dashboard, exportação, retiradas e configurações reais.
6. Confirmar dados comerciais, revisar segurança e privacidade, testar ponta a ponta em sandbox e preparar deploy somente com autorização.

Essa ordem é um roteiro, não autorização para implementar tudo de uma vez. Siga o escopo solicitado pelo usuário em cada tarefa.
