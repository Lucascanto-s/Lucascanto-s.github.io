// Conteúdo do portfólio. Para mudar um texto, mude aqui (o app.js só desenha).
window.PORTFOLIO = {
  linha: [
    { quando: 'Expedição', problema: 'Devolução sem prova: o comprador dizia que a peça não veio ou veio errada.', solucao: 'App que grava o vídeo de cada pedido ao ler o código de barras.' },
    { quando: 'Anúncios', problema: 'Montar as fotos de cada anúncio levava muito tempo, uma a uma.', solucao: 'Ferramenta que gera as fotos pelo SKU, tira o fundo e publica.' },
    { quando: 'Gestão', problema: 'Os chefes dependiam de planilhas para ver vendas, devoluções e vídeos.', solucao: 'Site interno com login, permissões e painel.' },
    { quando: 'Balcão', problema: 'Venda no balcão não baixava estoque nem gerava recibo.', solucao: 'Pedido no ERP, estoque e recibo 10x15 em um clique.' }
  ],

  casos: [
    {
      id: 'lm', nome: 'LM Devolution & Control', tipo: 'App de desktop · em uso diário',
      resumo: 'Grava o vídeo de cada pedido ao ler o código de barras. Prova contra devolução indevida.',
      problema: 'Na expedição de uma loja que vende no Mercado Livre, não havia prova de como cada peça saía ou voltava. Reclamações de envio errado viravam prejuízo.',
      solucao: [
        'Lê o código de barras do pedido e grava o vídeo da embalagem automaticamente (envio e devolução).',
        'Visão geral do dia: horários de corte do ML e da Shopee, ritmo e o que falta gravar.',
        'Busca os pedidos na BaseLinker e confere no Mercado Livre o que já foi enviado.',
        'Reduz os vídeos com ffmpeg e manda para um canal do Telegram, que serve de arquivo.',
        'Fotos para o ML: monta imagens com prints do vídeo para abrir reclamação.',
        'Caixas e estoque: etiquetas de SKU em impressoras de rede e peças sem localização.',
        'Usuários com papéis e atualização sozinha em todos os PCs a partir de releases no GitHub.'
      ],
      extra: { titulo: 'Como as atualizações chegam nos PCs', itens: [
        'Eu gero o programa (.exe) com o PyInstaller e publico um pacote .zip como release num repositório público do GitHub, só com o programa, sem código nem dados.',
        'Cada PC consulta a API do GitHub 30 segundos depois de abrir e depois a cada 30 minutos. Se o número da versão for maior, avisa na tela.',
        'Ele só instala quando ninguém está gravando: baixa o pacote, confere se nada sai da pasta e se o .exe está completo.',
        'Um script do PowerShell espera o app fechar, faz backup da versão atual, troca os arquivos e abre o app de novo.',
        'Se algo dá errado, volta a versão anterior sozinho e registra tudo num log. A chave de acesso de cada PC fica guardada fora do pacote.'
      ] },
      numeros: [['128', 'versões publicadas'], ['2', 'PCs na operação'], ['≈ 17 mil', 'linhas de código']],
      stack: ['Python', 'pywebview', 'OpenCV', 'ffmpeg', 'API do Telegram', 'Google Sheets API', 'PyInstaller'],
      visual: 'img-lm', codigo: 'Código privado (sistema da empresa). A demonstração usa a tela real com dados fictícios.',
      links: [['Testar a demonstração', 'demos/lm/']],
      fotos: [['lm_ini', 'Visão geral: horários de corte, envios do dia e últimos vídeos'], ['lm_env', 'Envio: fila de pedidos de hoje e a câmera pronta'],
        ['lm_grav', 'Gravando: o pedido é achado pelo código de barras'], ['lm_salvo', 'Vídeo salvo: comemoração com o nome de quem gravou'],
        ['lm_dev', 'Devoluções do Mercado Livre com prazo e situação']]
    },
    {
      id: 'site', nome: 'Site de gestão Nava', tipo: 'Aplicação web · em produção',
      resumo: 'Painel de vendas e metas, vídeos dos pedidos e venda de balcão com recibo.',
      problema: 'Vendas, metas, devoluções e vídeos ficavam espalhados em planilhas, e os chefes não tinham uma visão rápida do mês.',
      solucao: [
        'Login com Google e permissões por função (chefe, vendedor, equipe).',
        'Painel do mês: faturamento por dia útil, projeção, meta, custo e comparação com o mês anterior.',
        'Vendas por plataforma (Mercado Livre, Site, Amazon, Shopee, Balcão) com bruto, líquido e comissão.',
        'Devoluções e cancelamentos com prazo do ML, prejuízo e o vídeo do pedido ao lado.',
        'Vídeos do app LM por pedido, com o link do Telegram.',
        'Venda de balcão: cria o pedido no ERP (BaseLinker), baixa o estoque e gera o recibo 10x15 com garantia.',
        'Componente de interface próprio em JavaScript sobre o Streamlit.'
      ],
      numeros: [['210', 'testes automáticos'], ['5', 'telas'], ['1 clique', 'do pedido ao recibo']],
      stack: ['Python', 'Streamlit', 'JavaScript', 'API REST (BaseLinker)', 'OAuth Google', 'Pillow', 'pytest'],
      visual: 'img-site', codigo: 'Código privado (sistema da empresa). A demonstração usa a interface real com dados fictícios.',
      links: [['Testar a demonstração', 'demos/site/']],
      fotos: [['site_painel', 'Painel: faturamento por dia útil, projeção, custo e devoluções'], ['site', 'Vendas do mês com bruto, líquido e comissão'],
        ['site_dev', 'Devoluções: tudo de cada devolução num lugar só'], ['site_videos', 'Vídeos gravados no app LM, por pedido'],
        ['recibo', 'Recibo 10x15 da venda de balcão (dados de exemplo)']]
    },
    {
      id: 'lmr', nome: 'AutoVitrine Edit', tipo: 'Automação de imagens · em uso',
      resumo: 'Gera as fotos do anúncio de cada peça, com os carros compatíveis na capa.',
      problema: 'Cada anúncio de autopeça precisa de fotos padronizadas e da lista de carros compatíveis. Fazer isso à mão para centenas de SKUs não escala.',
      solucao: [
        'Edit: recebe uma fila de SKUs, remove o fundo (rembg, OpenCV) e monta a capa com o carro e 3 ângulos.',
        'Catálogo de carros conferido por IA, que aprende com as escolhas do operador e guarda combinações.',
        'Criar anúncio: a IA (Gemini, Groq de reserva) escreve o texto e o código confere título, anos e regras.',
        'NCM pela tabela oficial do Siscomex e preço de peça usada no Mercado Livre.',
        'Robô de compatibilidade: propõe veículos e posição a partir do anúncio e espera aprovação.',
        'Backup antes de publicar, desfazer, usuários com permissões e estatísticas.'
      ],
      numeros: [['213', 'testes automáticos'], ['4', 'imagens geradas por SKU'], ['5 a 10', 'SKUs por fila']],
      stack: ['Python', 'Streamlit', 'rembg', 'OpenCV', 'Pillow', 'SQLite', 'API REST'],
      visual: 'img-auto', codigo: 'Código privado. A demonstração usa fotos reais geradas pelo programa e textos de exemplo.',
      links: [['Testar a demonstração', 'demos/autovitrine/']],
      fotos: [['auto_antes', 'Antes: a foto original da peça'], ['auto1', 'Depois: capa com o carro compatível'], ['auto2', 'Depois: ângulo 2, centralizado'],
        ['auto3', 'Depois: ângulo 3'], ['auto4', 'Depois: ângulo 4']]
    },
    {
      id: 'up', nome: 'Under Pressure', tipo: 'App de treino (PWA) · projeto pessoal',
      resumo: 'Treino do dia, carga sugerida e evolução, funcionando sem internet.',
      problema: 'Uma academia precisava de um "personal visual": treino do dia, carga sugerida e evolução do aluno, funcionando até sem internet.',
      solucao: [
        'Treino ativo: séries com carga e repetições, descanso automático com cronômetro e carga sugerida para a próxima vez.',
        'Mapa muscular: mostra os músculos do exercício, o volume da semana e o que ainda está em recuperação.',
        'Corpo: registro de peso com linha de tendência que ignora as oscilações de água e sal.',
        'Personal: monta o plano pelo objetivo, dias por semana, nível e limitações, e sugere ajustes depois dos treinos.',
        'Motor de progressão (dupla progressão, linear e deload) em funções puras testadas.',
        'Conta do aluno: QR de entrada que muda a cada 30 s, mensalidade, pagamento automático e recibos.',
        'Painel da equipe: quem chegou, alunos ativos, mensalidades atrasadas e recebimentos.',
        'Servidor com login e banco SQLite com migrações.'
      ],
      numeros: [['708', 'exercícios'], ['0', 'dependências no app'], ['Offline', 'funciona sem internet']],
      stack: ['JavaScript (ES Modules)', 'HTML e CSS', 'PWA', 'Node.js', 'SQLite', 'node --test'],
      visual: 'img-up', codigo: 'Demonstração pública com dados inventados.',
      fotos: [['up_treino', 'Treino ativo: treino de hoje, séries com carga e descanso automático'],
        ['up_musculos', 'Mapa muscular: o exercício, o volume da semana e a recuperação'],
        ['up_corpo', 'Corpo: peso, tendência e gráfico de evolução'],
        ['up_personal', 'Personal: objetivo, plano montado e treinos da semana'],
        ['up_conta', 'Conta do aluno: QR de entrada, mensalidade e pagamento automático'],
        ['up', 'Painel da equipe: quem chegou, alunos ativos e recebimentos'], ['up_fin', 'Mensalidades: atrasados, vencendo e pagamento'],
        ['up_entrada', 'Entrada: QR que muda a cada 30 s e quem está entrando']],
      links: [['Testar como aluno', 'https://lucascanto-s.github.io/under-pressure-vitrine/?entrar=aluno'], ['Testar como equipe', 'https://lucascanto-s.github.io/under-pressure-vitrine/?entrar=equipe'], ['Ver o código', 'https://github.com/Lucascanto-s/under-pressure-vitrine']]
    },
    {
      id: 'tcc', nome: 'EduIA Analytics', tipo: 'TCC · painel de dados público',
      resumo: 'Painel público sobre o uso de IA por estudantes de escolas estaduais.',
      problema: 'Como o uso de Inteligência Artificial afeta o desempenho escolar? A pesquisa ouviu estudantes de escolas estaduais de Curitiba.',
      solucao: [
        'Tratamento e categorização das respostas do questionário.',
        'Painel com indicadores, filtros por instituição e etapa e cruzamentos.',
        'Publicado no Streamlit Cloud para qualquer pessoa explorar.'
      ],
      numeros: [['236', 'estudantes'], ['8', 'escolas estaduais'], ['97%', 'usam IA para estudar']],
      stack: ['Python', 'pandas', 'Streamlit', 'visualização de dados'],
      visual: 'img-tcc', codigo: 'Código aberto.',
      fotos: [['eduia', 'Visão geral do painel publicado']],
      dorme: true,
      links: [['Testar o painel ao vivo', 'https://eduia-analytics.streamlit.app/'], ['Ver o código', 'https://github.com/Lucascanto-s/TCC-']]
    },
    {
      id: 'ods', nome: 'Soluções para os ODS', tipo: 'Projeto de extensão · UniOpet',
      resumo: 'Cursos e livros gratuitos de tecnologia em um só lugar, em português.',
      problema: 'Há muito conteúdo gratuito de tecnologia, mas espalhado em dezenas de sites e quase sempre em inglês. Quem está começando, principalmente na escola pública, não sabe por onde ir.',
      solucao: [
        'Catálogo de cursos gratuitos por área (Cisco, Fundação Bradesco, Santander), com carga horária e link oficial.',
        'Biblioteca de livros liberados pelos próprios autores, com busca por título, autor ou assunto e filtro por formato.',
        'Busca enquanto digita e filtros por área e instituição.',
        'Página que explica a ligação com os Objetivos de Desenvolvimento Sustentável da ONU (ODS 4, 9, 10 e 17).',
        'Dados abertos em JSON e todos os links verificados.',
        'Apresentado a duas turmas de um colégio estadual parceiro.'
      ],
      numeros: [['167', 'livros abertos'], ['29', 'cursos gratuitos'], ['6', 'áreas']],
      stack: ['Python', 'Streamlit', 'JSON', 'interface responsiva'],
      visual: 'img-ods', codigo: 'Código aberto.',
      fotos: [['ods', 'Página inicial da plataforma'], ['ods_cursos', 'Cursos gratuitos por área e instituição'], ['ods_livros', 'Biblioteca com busca e filtro de formato'], ['ods_ods', 'Os ODS que o projeto atende']],
      dorme: true,
      links: [['Testar o painel ao vivo', 'https://ex-opet.streamlit.app/'], ['Ver o código', 'https://github.com/Lucascanto-s/solucoes-integradas-ods']]
    }
  ],

  grupos: [
    ['Linguagens', ['Python', 'JavaScript', 'SQL', 'HTML e CSS']],
    ['Web e interfaces', ['Streamlit', 'componentes próprios em JS', 'pywebview', 'PWA']],
    ['Integrações', ['APIs REST', 'BaseLinker', 'Google Sheets', 'Telegram', 'OAuth Google']],
    ['Dados e imagem', ['pandas', 'OpenCV', 'ffmpeg', 'Pillow', 'rembg']],
    ['Qualidade e entrega', ['pytest', 'node --test', 'Git e GitHub', 'releases automáticos', 'PyInstaller']],
    ['Bancos', ['SQLite', 'migrações', 'Google Sheets como base']]
  ]
};
