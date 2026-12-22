# Lucas Canto · Portfólio

Site pessoal com os projetos que construí: sistemas em uso numa loja de autopeças (expedição com vídeo, site de gestão, fotos de anúncio), um app de academia e o painel de dados do meu TCC.

Site estático (HTML, CSS e JavaScript, sem framework). O site anda de lado, uma tela por seção.

Todas as telas e fotos são dos sistemas reais, com **dados de exemplo**: nenhum cliente, venda ou aluno de verdade.

## Demonstrações (dados fictícios)
- `demos/lm/`: a tela real do LM Devolution & Control com um simulador no navegador (`demo.js`). Dá para gravar um pedido de exemplo.
- `demos/site/`: a interface real do site de gestão com vendas, devoluções e vídeos fictícios (`dados.json`).
- `demos/autovitrine/`: o fluxo do AutoVitrine Edit (Edit, Anúncio, Compatibilidade, Estatísticas) com fotos reais geradas pelo programa e textos de exemplo.
- Under Pressure: https://lucascanto-s.github.io/under-pressure-vitrine/
- EduIA Analytics: https://eduia-analytics.streamlit.app/

## Rodar localmente
Abra `index.html` no navegador ou rode `python -m http.server` na pasta.

## Arquivos
- `index.html`: estrutura das telas
- `dados.js`: textos dos projetos (mude aqui)
- `app.js`: desenha os cartões, a ficha de cada projeto e a navegação de lado
- `estilo.css`: visual (preto, branco e amarelo)
- `assets/`: prints e fotos
