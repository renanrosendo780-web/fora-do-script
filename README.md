# Fora do Script

Portfólio público de Renan Rosendo: desenvolvimento web, IA aplicada e automação.

É uma HQ interativa: entre na loja, encontre o livro, arraste para girar e use dois cliques ou toques para revelar “Abrir HQ”. Também é possível usar os botões ou ir diretamente aos projetos. O visual utiliza CSS e SVG e não depende de serviços externos.

Para rodar localmente, abra `index.html` a partir desta pasta, mantendo `capa.svg` ao lado. A edição pública reúne descrições de alto nível; não inclui código, imagens ou dados internos de projetos apresentados.

## Controle por gestos (experimental)

Na página de projetos, clique em **Ativar gestos** e permita o acesso à câmera. Abra uma mão, mova-a para a metade esquerda do quadro (Tupã) ou direita (JARVIS) e junte o polegar ao indicador até confirmar. Dentro da missão, abra a mão e feche o punho por cerca de 0,7 s para voltar. Você pode desligar a câmera a qualquer momento, inclusive na missão; ela também é encerrada ao sair da página ou trocar de aba.

O reconhecimento roda no navegador com MediaPipe Hand Landmarker (Tasks Vision 0.10.21). A biblioteca e o modelo são baixados de fontes externas somente na ativação; o código não grava nem transmite imagens ou áudio. A primeira execução depende de internet, HTTPS ou localhost, câmera disponível e autorização. Cliques, toques e teclado continuam funcionando.

### Validação

- `node --test gestos.test.mjs`: testes com coordenadas e sequências sintéticas, sem câmera.
- `node gestos.browser-test.cjs`: teste opcional de integração com Playwright e detector simulado, requer Chromium instalado. Não valida o modelo real.
- Antes de publicar: testar mão real com luz frontal, esquerda/direita, pinça curta e longa, punho, perda de mão, recusa de câmera, desligamento, abertura das duas cenas em 3D, celular e mouse/teclado. O teste real da câmera e a validação do carregamento CDN ainda estão pendentes.
