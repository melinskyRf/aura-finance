# Aura Finance

Aplicação de finanças pessoais com orçamentos, metas, despesas e projeções.

## Como explorar

Cadastre transações de exemplo e observe o efeito no orçamento e nas metas. Recarregue a página para conferir a persistência local.

## Desenvolvimento local

O projeto usa React, TypeScript e Express e Vite. Use Node.js 22.13+ e npm. Na raiz do repositório, execute

```sh
npm ci --legacy-peer-deps
cp .env.example .env
```

Preencha o arquivo local conforme o [modelo](.env.example). Mantenha chaves privadas no servidor.

Inicie com `npm run dev` e abra http://localhost:3000.

## Onde alterar

- [Estrutura da aplicação](src/App.tsx)
- [`src/services/storage.ts`](src/services/storage.ts)
- [Dependências e comandos](package.json)

O navegador armazena dados localmente. Configure GEMINI_API_KEY apenas no servidor se desejar usar a análise externa. O servidor oferece uma resposta local quando a chave está ausente. Use dados de teste para avaliar os recursos.

## Validação e publicação

Use `npm run lint` para verificar o código. Gere a versão de produção com `npm run build`. Defina `NODE_ENV=production` e execute `npm start` para servir a aplicação e a API.
