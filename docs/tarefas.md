# App de finanças da família: escopo e tarefas

## Objetivo

Responder três perguntas em poucos segundos, para qualquer idade:

1. Quanto eu preciso este mês para pagar tudo?
2. Para onde o dinheiro está indo?
3. Quanto estamos economizando?

## Decisões

| Tema | Decisão |
| --- | --- |
| Aparelhos | Um só por família. Sem juntar arquivos de aparelhos diferentes. |
| Dados | Ficam no navegador (`localStorage`). Sem banco, login ou servidor. |
| Cópia | Baixar e abrir um arquivo. Abrir **substitui** tudo, com aviso antes. |
| Trocar de aparelho | Baixar no antigo, abrir no novo. |
| Idioma e moeda | Português e real. |
| Tecnologia (proposta) | Vite, React, TypeScript e Tailwind, instalável no celular, hospedado na Vercel. |

## Regras de cálculo

Valores guardados em centavos inteiros.

- **Início:** nada conta antes de janeiro de 2027. Quem começa antes já abre em janeiro.
- **Semanas do mês:** quatro blocos, como na planilha: dias 1 a 8, 9 a 15, 16 a 22 e 23 ao fim.
- **Custo de vida mensal:** (sonhos, sem a reserva nem os investimentos + fixas + semanada × 4 + sazonais do ano ÷ 12) + margem. A margem começa em 20% e pode mudar. Do sonho entra só o que ele ainda pede no mês: completo, ele sai do custo de vida e da reserva a partir do mês seguinte.
- **Investimentos:** ficam na tela Investimentos, com a reserva de segurança; os sonhos ficam numa lista embaixo. A reserva e os sonhos têm meta; nos investimentos ela é opcional. O valor por mês entra no que o mês precisa, mas não no custo de vida nem na reserva. O que já estava investido não desconta do mês.
- **Sobraram, no Resumo:** entradas recebidas − gastos − guardado e investido + tirado do guardado.
- **Reserva de segurança:** 3 × custo de vida. O número de meses pode mudar.
- **Preciso este mês:** fixas + sazonais que vencem no mês + parcelas do mês + semanada × 4 + sonhos. A margem aparece separada.
- **Falta pagar:** contas do mês ainda não marcadas como pagas. As de meses anteriores aparecem à parte, só no mês atual, e não entram na soma.
- **Não teve este mês:** uma conta ou entrada que se repete pode ser pulada em um mês; vale zero nele e segue normal nos outros.
- **Posso gastar esta semana:** semanada − gastos do dia a dia lançados no bloco atual.
- **Economia do mês:** entradas recebidas − tudo que saiu, sem contar o que foi guardado para sonhos como gasto.
- **Saldo inicial:** o que havia no banco no dia 1º do mês em que a família começou. Contas, entradas e gastos desde o dia 1º contam por cima dele.
- **Saldo do ano:** o saldo final de cada mês abre o mês seguinte. No mês atual entram também as contas atrasadas (−), as entradas de meses anteriores sem marcar (+), o que passou do planejado no dia a dia ou no guardado (−) e o que foi tirado do guardado (+).
- **Banco no vermelho, no Ano:** o título avisa os meses em que deve faltar dinheiro no banco, mesmo sem mês apertado. Mês apertado gasta mais do que entra; com os dois, aparecem os dois avisos.
- **Parcela em andamento:** cadastrada na parcela 5 de 10, conta da 5 em diante; as anteriores não viram atraso.
- **Sonho no Ano:** os meses seguintes contam com o que o plano já terá guardado; completo o sonho, ele sai da conta.
- **Usar ou retirar:** o dinheiro tirado de um sonho ou investimento volta para o saldo do mês; a compra é lançada como gasto. Sonho usado continua completo; reserva e investimentos voltam a pedir o valor por mês.
- **Apagar sonho ou investimento:** não muda meses passados. O que saiu do saldo desde o início volta no dia em que foi apagado; o que já existia antes não entra no saldo.

## Situação em 30/12/2026

Feitas: 2 a 14, 15 (falta testar em celular real) e 16. A tarefa 1 foi resolvida pelo protótipo.
No ar em https://meu-mes-two.vercel.app; cada push na `main` publica.
Faltam: 17 (teste com pessoas de idades diferentes), 18 e 19.

## Tarefas

### Etapa 1: já dá para usar

| # | Tarefa | Pronto quando |
| --- | --- | --- |
| 1 | Três modelos visuais da tela Início, para escolha | Um modelo escolhido, legível em celular de 360 px |
| 2 | Base do projeto e publicação | O endereço abre no celular e no computador |
| 3 | Cálculos, com testes | Todas as regras acima testadas, incluindo mês de 28 e de 31 dias |
| 4 | Salvar no aparelho | Fechar e abrir o navegador mantém tudo |
| 5 | Baixar e abrir a cópia | Apagar os dados e abrir o arquivo devolve tudo igual; arquivo inválido não apaga nada |
| 6 | Começo guiado: entradas, contas fixas, semanada, sazonais, sonhos | Uma pergunta por tela, dá para pular e voltar |
| 7 | Início: "Preciso este mês", "Falta pagar", "Posso gastar esta semana" | Os três números aparecem sem rolar a tela |
| 8 | Lançar gasto | Valor, categoria, salvar; dá para editar, apagar e lançar só o total da semana |
| 9 | Contas do mês, com marcar como paga | Vencidas e próximas aparecem primeiro |

### Etapa 2: entender os gastos

| # | Tarefa | Pronto quando |
| --- | --- | --- |
| 10 | Para onde foi | Maiores gastos em ordem, comparados ao planejado e ao mês anterior |
| 11 | Quanto economizamos | Economia do mês e evolução mês a mês |
| 12 | Ano | Treze meses com saldo encadeado; meses apertados destacados |
| 13 | Parcelas do cartão | A parcela entra nos meses certos e some quando acaba |
| 14 | Sonhos e reserva | Cada meta mostra quanto já tem e quanto falta |

### Etapa 3: abrir para todo mundo

| # | Tarefa | Pronto quando |
| --- | --- | --- |
| 15 | Instalar no celular e funcionar sem internet | Instalado no iPhone e no Android, abre em modo avião |
| 16 | Lembrete de cópia | Mostra "última cópia há X dias" e avisa quando passa de 7 |
| 17 | Revisão para todas as idades | Letra ampliada, contraste e leitor de tela conferidos; teste com uma pessoa idosa e um adolescente |
| 18 | Página de entrada, nome e privacidade | Explica em linguagem simples que os dados não saem do aparelho |
| 19 | Senha opcional no arquivo de cópia | Sem a senha o arquivo não abre; o aviso de que não há recuperação aparece antes |

Se a família for usar o app de verdade antes da etapa 3, as tarefas 15 e 16 sobem para a etapa 1 quando o aparelho for um iPhone, porque o Safari pode apagar dados de sites sem uso.

## Fora do escopo

Login, sincronização, juntar arquivos, conexão com banco, leitura de extrato, outras moedas.
