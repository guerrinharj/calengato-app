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

## O que existe

- Miados ligados por padrão na página inicial. Após o primeiro clique, toque ou tecla liberar o áudio no navegador, passe o cursor sobre uma foto para ouvir seu clipe. Use **Silenciar miados** para desligar. As gravações e as licenças estão nos [créditos de áudio](public/assets/meows/creditos.txt).

- Páginas em `app/`, componentes React em `components/`, constantes em `lib/campaign.ts`.
- Calendário WebGL com espiral de geometria 3D, rotação orbital X/Y, folhas frente/verso, animação de dobra entre meses adjacentes e fallback 2D. A geometria é aproximada, não baseada em medidas físicas confirmadas.
- As 26 artes do PDF em `public/assets/calendar/` (JPEG). Páginas 1–24 são fotografia/mês em pares; 25 é contracapa e 26 é capa.
- Compra com validação de campos, quantidade, total, retirada/entrega e indicação de pagamento. **Ainda não cria pedido nem cobra**.
- Login com Supabase Auth e painel restrito aos UUIDs autorizados. Os pedidos, indicadores, CSV e retiradas do painel ainda usam dados demonstrativos em memória.
- Preço, tiragem e pontos de retirada ilustrativos estão centralizados em `lib/campaign.ts`.

## Próximos passos com Codex

1. Instalar dependências, rodar `npm run typecheck` e `npm run build`, testar as três rotas desktop/mobile e ajustar o modelo 3D (orientação das folhas, encadernação, dimensões e animação da capa).
2. Criar migrações SQL e políticas RLS para campanha, pontos de retirada, pedidos e pagamentos. Verificar a autorização administrativa em cada futura operação privilegiada e substituir os dados demonstrativos pelos dados da campanha.
3. Implementar Checkout Pro no servidor. Validar preço/quantidade e estoque na base, reservar estoque atomicamente, persistir pedido, criar preferência de pagamento e redirecionar ao Mercado Pago. Não confiar no total enviado pelo browser.
4. Implementar webhook Mercado Pago com verificação de assinatura, consulta autenticada do pagamento, conferência do valor/referência/moeda, idempotência, liberação de reservas expiradas e tratamento de reembolsos. A volta do checkout não comprova pagamento. Usar a home como destino de retorno, sem criar uma quarta página de UI.
5. Conectar painel à base real, confirmar retiradas no servidor, permitir exportação de pedidos, contabilizar valores brutos e líquidos. Proteger PII e evitar vazamento de segredos.
6. Confirmar dados da campanha, regras de entrega/retirada, textos legais e privacidade. Testar PIX e cartão em ambiente de testes antes de publicar.

Mantenha a lista administrativa e os segredos de integração, como o token do Mercado Pago, o segredo do webhook e a chave Supabase service role, em variáveis exclusivas do servidor.

## Estado da verificação

Use `npm run typecheck` e `npm run build` para verificar o código. Ao configurar o projeto Supabase, confira o login com uma conta autorizada e uma conta fora da lista, além do logout e do redirecionamento de `/admin` sem sessão.

# calengato-app
