# Fora do Script · Laboratório holográfico

[Abra o laboratório no GitHub Pages](https://renanrosendo780-web.github.io/fora-do-script/laboratorio/). A raiz do repositório conserva a edição anterior. O laboratório usa HTML, CSS, JavaScript e WebGL2, com uma cópia local do Three.js (licença MIT). Não exige instalar pacotes para rodar.

## Explore o laboratório

Na entrada, selecione Tupã, JARVIS ou Bancada de Dados na mesa, ou abra a HQ na vitrine. A cena é renderizada a partir de malhas com volume, materiais, luzes, profundidade e peças separadas. Arraste um modelo ou use os controles para girar. Na visão de projeto, altere a separação com o controle deslizante, **Montado**, **Desmontado** ou a pinça. Selecione uma peça para acessar sua função. Os recursos da bancada só aparecem depois de abrir a ferramenta. No celular, as setas trocam o holograma central.

Sem WebGL2, o laboratório mostra imagens renderizadas dos mesmos modelos. A rotação fica indisponível, mas a seleção, os dois estados visuais, os botões das peças e o acesso às ferramentas são preservados.

## Primeiro teste em menos de um minuto

1. Na mesa, abra **Bancada de Dados → Abrir ferramenta**, depois selecione **Usar modelo → Comparação de estoque → Prévia e colunas**. As duas fontes fictícias são editáveis.
2. Confira a chave `id` e o valor `quantidade` dos dois lados. Selecione **Executar comparação**.
3. Abra **#1026**. O Raio-X mostra os dois registros de origem e a diferença de 15 menos 18, ou seja, −3.
4. Em **Exportar**, baixe o CSV com os resultados ou a receita JSON para repetir a comparação.

Experimente **Resultados de simulados** para comparar notas por disciplina. Em **Criar do zero**, cole duas tabelas com cabeçalho ou escolha arquivos. Em **Bancada de falhas**, experimente remover a duplicata do exemplo ou mapear a coluna renomeada para `contagem`. Confira a prévia e execute de novo. A mesa mantém o último resultado válido até a nova comparação passar na validação.

## Dados e privacidade

- Leia CSV ou TSV em UTF-8 com cabeçalho único e separador de vírgula, ponto e vírgula ou tabulação. Cada fonte aceita até 5 MB, 50 mil registros, 200 colunas e 500 mil células. Escolha duas colunas distintas por fonte, uma chave única e um valor de 0 a 9 bilhões, com até seis casas decimais e sem separador de milhar.
- A variação é B menos A. Na ausência de uma chave em um lado, a conta usa zero para esse lado e sinaliza inclusão ou remoção. O número do registro inclui o cabeçalho. A prévia mostra até três registros de cada arquivo. A tabela de resultados pagina de 50 em 50 itens.
- O processamento usa a memória da aba. Recarregar limpa a sessão. O CSV exporta o resultado das regras escolhidas, independentemente da busca e dos filtros de exibição. Ele pode conter dados dos arquivos. Confira antes de compartilhar.
- A receita `fora-workflow/2` guarda o modelo, as regras e quatro posições de coluna, começando em 1. Nenhum valor, cabeçalho ou nome de arquivo vai para a receita. Use **Importar** com os dois CSVs e o JSON de até 32 KB e confirme o mapeamento, sobretudo se a ordem das colunas mudou. Receitas antigas `fora-workflow/1` continuam legíveis.
- Tupã usa perguntas públicas de exemplo e registra as tentativas apenas na sessão. JARVIS ordena uma agenda fictícia e mantém uma lista local de tarefas. Os dois funcionam sem contas nem conexão com projetos privados.

## Comandos e gestos

Clique em **Comandos** ou pressione `/`. Digite, toque em uma sugestão ou use **Falar comando**. O prefixo “Jarvis” é opcional. Os comandos de voz e texto usam o mesmo interpretador.

| Comando | O que faz |
| --- | --- |
| Jarvis, abrir a HQ | Abre a capa. Use os botões ou setas para ler as quatro páginas. |
| Mostrar projetos | Leva o foco às abas de projetos. |
| Testar a bancada com dados de exemplo | Carrega o exemplo fictício de estoque. |
| Abrir Tupã | Abre treino, caderno de erros e progresso. |
| Abrir Jarvis | Abre entrada, atalhos e lista de tarefas. |
| Abrir Raio-X | Mostra a primeira diferença ou o primeiro item disponível. |
| Usar modelo | Abre a escolha de modelos editáveis. |
| Abrir bancada de falhas | Abre os exemplos de erro. |
| Revisar diferenças | Lista os itens alterados, adicionados ou removidos. |
| Desmontar projeto / Montar projeto | Abre ou reúne as camadas. |
| Voltar para a mesa | Fecha o painel e remonta o projeto atual. |
| Fechar painel | Fecha a janela aberta. |

A voz requer permissão e reconhecimento local de português do Brasil já disponível no navegador. O microfone só é solicitado após um clique. Uma sessão termina após uma frase, cancelamento, troca de painel, perda de foco ou 15 segundos. Sem suporte local, digite ou toque nos comandos. O laboratório não envia áudio para reconhecimento remoto.

Em **Ativar gestos**, leia as instruções e escolha **Ativar câmera**. O MediaPipe e seu modelo de mãos são baixados sob demanda. O vídeo é processado no dispositivo. Mantenha a palma aberta por cerca de 750 ms para abrir os comandos, depois abaixe a mão. Para controlar as camadas, feche a pinça entre polegar e indicador por um instante e afaste os dedos gradualmente. Junte-os para remontar. Desligue em **Desligar gestos** ou saia da aba.

Sem câmera, use a barra de camadas, as setas do teclado e os botões **Montado** e **Desmontado**. Com foco no canvas ou no título, as setas trocam de projeto ou giram o holograma. As teclas 1 a 5 navegam para a mesa, projetos, sobre, resultados e contato. **Esc** fecha o painel.

## Rodar e testar

Na raiz do projeto, inicie um servidor HTTP local.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Acesse [o laboratório local](http://127.0.0.1:8000/laboratorio/). A página inicial está em `laboratorio/index.html` e o módulo principal em `laboratorio/app.js`. Sirva a raiz completa para incluir as fontes em `fonts/`.

Com Node.js recente, rode os testes de CSV, receitas, comandos e gestos.

```sh
node --test laboratorio/laboratorio.test.mjs
```

Para reverter esta atualização, use `git revert` com o identificador do commit da atualização, revise o diff e execute os testes antes de publicar. A versão anterior do laboratório está no commit `6ff398eb90467ba6863a18db8d384c323d155326`.
