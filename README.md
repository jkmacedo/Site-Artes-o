# Gil Gomes Ateliê

Site portfólio do **Gil Gomes Ateliê**, ateliê de crochê de Campina Grande (PB). Mostra a coleção (bolsas, sousplats, peças de mesa e pelúcias) e leva o cliente direto para o **WhatsApp** para fazer o pedido.

É um site estático: só HTML, CSS e JavaScript puro, sem build, sem framework e sem backend.

## O que o site tem

- Página única, em português (`pt-BR`), com as seções: topo, hero, depoimentos, problema, sobre, **produtos**, processo (3 passos), informações (prazo, pagamento, envio), dúvidas frequentes, chamada final e rodapé.
- **Produtos com filtro por categoria**, carrossel e detalhes do produto em janela (modal). Os botões de filtro são gerados automaticamente a partir das categorias da planilha.
- **Favoritos**, guardados no navegador do visitante (`localStorage`, chave `gg_favs`).
- Botões de pedido para o WhatsApp, links de Instagram e e-mail.
- SEO: meta tags, Open Graph, dados estruturados JSON-LD (`LocalBusiness`), `robots.txt`, `sitemap.xml` e `llms.txt`.

## Estrutura

```
.
├── index.html            # página inteira
├── style.css             # estilos (variáveis de cor e fonte no :root)
├── script.js             # configuração, leitura da planilha, filtros, modal, favoritos
├── planilha-modelo.csv   # modelo da planilha de produtos
├── imagens/              # favicon, logomarca e imagem de destaque
└── docs/
    ├── llms.txt
    ├── robots.txt
    └── sitemap.xml
```

## Rodando no computador

Basta abrir o `index.html` no navegador. Para testar de forma mais fiel (principalmente a leitura da planilha), use um servidor local:

```bash
python -m http.server 8000
```

e acesse `http://localhost:8000`.

## Configuração (`script.js`)

No topo do `script.js` existe o bloco `CONFIG`. É o único lugar que você precisa editar para trocar os contatos:

| Campo | O que é | Valor atual |
|---|---|---|
| `WHATSAPP` | Número com código do país e DDD, só dígitos | `5583900000000` (**exemplo, trocar**) |
| `INSTAGRAM` | Link do perfil | `https://instagram.com/` (**trocar**) |
| `EMAIL` | E-mail de contato | `contato@exemplo.com` (**trocar**) |
| `SHEET_CSV_URL` | Link CSV da planilha de produtos | vazio |

## Cadastrando produtos pela planilha (Google Sheets)

Os produtos vêm de uma planilha do Google, então dá para atualizar a coleção sem mexer no código.

1. Crie uma planilha com os cabeçalhos do `planilha-modelo.csv`:

   `nome, categoria, preco, descricao, foto, ativo`

2. No Google Sheets: **Arquivo → Compartilhar → Publicar na Web**, escolha a aba e o formato **CSV**.
3. Copie o link gerado e cole em `SHEET_CSV_URL` no `script.js`.

Regras das colunas:

- **nome**: até 80 caracteres.
- **categoria**: até 30 caracteres. Cada categoria nova vira um botão de filtro. Há ícones próprios para Sousplat, Mesa, Bolsa e Pelúcia; as demais usam um ícone padrão.
- **preco**: aceita `R$ 1.234,50`, `89,90` ou `89.90`. Sem preço, o card mostra "Consulte o valor"; com preço, "A partir de R$ …".
- **descricao**: até 200 caracteres.
- **foto**: link de imagem que comece com `https://`.
- **ativo**: escreva `nao`, `n`, `false` ou `0` para esconder o produto sem apagar a linha.

**Plano B:** se `SHEET_CSV_URL` estiver vazio, ou a planilha não responder em 8 segundos, o site mostra 4 produtos de exemplo (Bolsa Sol, Sousplat Flor, Trilho de Mesa e Ursinho).

## Segurança

- O `index.html` tem uma **Content-Security-Policy** restrita: scripts e estilos só do próprio site (mais Google Fonts), e conexões só para o Google Sheets.
- Os dados da planilha são inseridos na página sem `innerHTML`, evitando injeção de código por quem editar a planilha.
- Só são aceitas imagens com `https://`.

## Pendências antes de divulgar

Itens que ainda estão como exemplo ou faltando:

- [ ] Trocar o telefone `5583900000000` no `script.js` e `+5583900000000` nos dados estruturados do `index.html`.
- [ ] Trocar `SEU-DOMINIO.com.br` pelo domínio real em `index.html` (canonical, `og:url`, `og:image`, JSON-LD), `docs/llms.txt`, `docs/robots.txt` e `docs/sitemap.xml`.
- [ ] Preencher Instagram e e-mail reais no `CONFIG`.
- [ ] Substituir os **depoimentos de exemplo** (`[Nome da cliente]`, `[Cidade]`, `[Depoimento...]`) por depoimentos reais.
- [ ] Trocar os três círculos `[foto]` da seção "Processo" por fotos.
- [ ] **Adicionar imagens que o HTML usa mas não estão no repositório:** `imagens/novelo-passo1.jpeg` (hoje aparece quebrada) e `og-image.jpg` (prévia ao compartilhar o link).
- [ ] A foto do artesão (`imagens/artesao1.jpeg`) **não está no repositório de propósito, por causa da LGPD** (uso de imagem de pessoa). Só adicione com autorização por escrito da pessoa fotografada. Enquanto isso, o `index.html` ainda aponta para esse arquivo, então a imagem aparece quebrada; o ideal é trocar por uma foto sem pessoas (mãos, novelos, peças) ou remover a referência.
- [ ] Publicar a planilha e preencher `SHEET_CSV_URL`.
- [ ] O aviso do `<noscript>` (linha 251 do `index.html`) usa `style=""` inline, que a CSP atual bloqueia. É só um detalhe visual para quem desativa o JavaScript; se quiser, mova para o `style.css`.
- [ ] `robots.txt` e `sitemap.xml` ficam em `docs/`, mas os buscadores procuram na **raiz** do domínio. Ao publicar, copie-os para a raiz (ou configure a hospedagem para servi-los de lá).

## Publicação

Por ser estático, funciona em qualquer hospedagem de arquivos (o plano é usar o **Cloudflare Pages**): conecte este repositório, deixe o comando de build vazio e use a raiz do projeto como pasta de saída.

## Tecnologias

HTML5, CSS3 (variáveis CSS, responsivo a partir de 700px e 820px, respeita `prefers-reduced-motion`), JavaScript puro, fontes DM Sans e Instrument Serif (Google Fonts).

Paleta: creme `#FBF5EC`, verde `#1F4A3A`, marrom `#4A2E1F`, terracota `#B5502A`, dourado `#E2B13C`.
