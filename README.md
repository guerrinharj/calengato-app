# Calengato 2027

Aplicação web Next.js (App Router), React, TypeScript, Tailwind e Three.js via React Three Fiber. Três rotas reais: `/`, `/login`, `/admin`. Não é uma SPA de HTML estático ou navegação por hash.

## Executar

Node.js 20.9+ (recomendado Node 22).

```bash
npm install
npm run dev
```

Acesse http://localhost:3000. Para checar: `npm run typecheck` e `npm run build`.

Para preparar a conexão com o Supabase, copie `.env.example` para `.env.local` e preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com os dados públicos do projeto. Use `DATABASE_URL` apenas quando precisar de uma conexão direta ao Postgres. O Git ignora `.env.local`.

## O que existe

- Miados ligados por padrão na página inicial. Após o primeiro clique, toque ou tecla liberar o áudio no navegador, passe o cursor sobre uma foto para ouvir seu clipe. Use **Silenciar miados** para desligar. As gravações e as licenças estão nos [créditos de áudio](public/assets/meows/creditos.txt).

- Páginas em `app/`, componentes React em `components/`, constantes em `lib/campaign.ts`.
- Calendário WebGL com espiral de geometria 3D, rotação orbital X/Y, folhas frente/verso, animação de dobra entre meses adjacentes e fallback 2D. A geometria é aproximada, não baseada em medidas físicas confirmadas.
- As 26 artes do PDF em `public/assets/calendar/` (JPEG). Páginas 1–24 são fotografia/mês em pares; 25 é contracapa e 26 é capa.
- Compra com validação de campos, quantidade, total, retirada/entrega e indicação de pagamento. **Ainda não cria pedido nem cobra**.
- Login de interface e painel demonstrativo com filtros, CSV, contadores derivados dos pedidos e confirmação de retirada em memória. **Não contém autenticação real, dados reais ou persistência**. Não publicar como loja pronta.
- Preço, tiragem e pontos de retirada ilustrativos estão centralizados em `lib/campaign.ts`.

## Próximos passos com Codex

1. Instalar dependências, rodar `npm run typecheck` e `npm run build`, testar as três rotas desktop/mobile e ajustar o modelo 3D (orientação das folhas, encadernação, dimensões e animação da capa).
2. Criar Supabase Database/Auth e migrações SQL para campanha, pontos de retirada, pedidos e pagamentos. Definir roles de administração, RLS e autorização no servidor em `/admin` e em todas as ações. Remover modo demonstrativo para produção.
3. Implementar Checkout Pro no servidor. Validar preço/quantidade e estoque na base, reservar estoque atomicamente, persistir pedido, criar preferência de pagamento e redirecionar ao Mercado Pago. Não confiar no total enviado pelo browser.
4. Implementar webhook Mercado Pago com verificação de assinatura, consulta autenticada do pagamento, conferência do valor/referência/moeda, idempotência, liberação de reservas expiradas e tratamento de reembolsos. A volta do checkout não comprova pagamento. Usar a home como destino de retorno, sem criar uma quarta página de UI.
5. Conectar painel à base real, confirmar retiradas no servidor, permitir exportação de pedidos, contabilizar valores brutos e líquidos. Proteger PII e evitar vazamento de segredos.
6. Confirmar dados da campanha, regras de entrega/retirada, textos legais e privacidade. Testar PIX e cartão em ambiente de testes antes de publicar.

Não colocar o token Mercado Pago, webhook secret ou Supabase service role em variáveis `NEXT_PUBLIC_*`. O `.env.example` é somente um guia de configuração futura; as integrações ainda não foram instaladas nem conectadas.

## Estado da verificação

Os arquivos e as 26 texturas foram empacotados. A instalação npm não foi possível no ambiente de geração (dependências ausentes do cache e acesso ao registry não concluído), portanto o build, a checagem TypeScript e o teste em navegador ainda precisam ser executados localmente.

# calengato-app
