# Meu Mês

Quanto o mês custa e para onde o dinheiro vai. Sem banco de dados, sem cadastro: os dados ficam no navegador e podem ser salvos em arquivo.

```bash
npm install
npm run dev
```

`npm test`, `npm run lint` e `npm run build` verificam o projeto. A Vercel roda os três a cada push na `main` e só publica se todos passarem.

| Pasta | O que tem |
| --- | --- |
| `src/domain` | Regras e cálculos, sem tela nem gravação |
| `src/store` | Gravação no navegador e arquivo de cópia |
| `src/ui` | Peças visuais usadas em várias telas |
| `src/features` | Uma pasta por assunto: telas, diálogos e textos dele |
| `src/paths.ts` | Endereço de cada tela |

Escopo, regras de cálculo e tarefas: `docs/tarefas.md`.
