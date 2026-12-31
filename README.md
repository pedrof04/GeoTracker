<div align="center">

<img src="public/favicon.svg" width="64" height="64" alt="GeoTracker logo" />

# GeoTracker

**Tracking de eventos naturais em tempo real**

[![NASA EONET](https://img.shields.io/badge/Powered%20by-NASA%20EONET-0B3D91?style=flat-square&logo=nasa)](https://eonet.gsfc.nasa.gov)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite)](https://vite.dev)
[![Leaflet](https://img.shields.io/badge/Leaflet-1.9-199900?style=flat-square&logo=leaflet)](https://leafletjs.com)

</div>

---

![GeoTracker — mapa de eventos naturais na Europa](public/preview-europa-2.png)

## Sobre

GeoTracker é uma web app que visualiza eventos geológicos e naturais em tempo real usando dados públicos da NASA EONET, do IPMA, da EMSC e do GDACS. Os eventos — fogos, tempestades, vulcões, terramotos, cheias e mais — aparecem num mapa interativo com filtros, detalhe completo e histórico de posições.

## Funcionalidades

- 🗺️ Mapa interativo CARTO que acompanha o tema (Dark Matter / Positron)
- 🔥 Suporte a 13+ categorias de eventos (fogos, vulcões, terramotos, cheias, tempestades...)
- 🌍 Filtro por região: Mundo, Europa ou Portugal (com Açores e Madeira)
- 🎛️ Filtros por estado (ativo / encerrado), período (7–90 dias) e categoria
- 🫨 Sismos com marcador proporcional à magnitude e contados à parte: já aconteceram, por isso não entram nos eventos ativos
- 🔗 Eventos repetidos entre fontes aparecem uma só vez
- 🕒 Eventos sem atualizações há mais de 14 dias aparecem esbatidos, com o tempo desde o último registo
- 🔥 Opção para esconder queimadas controladas
- 📋 Painel de detalhe com magnitude, fontes e datas, e histórico de posições nos eventos da NASA
- 🌙 Dark mode e Light mode
- 🔄 Atualização manual dos dados
- 🛟 Se uma fonte falhar, as outras continuam a aparecer e um aviso indica qual não respondeu
- 📱 Adaptado a mobile

## Stack

| Camada    | Tecnologia                              |
| --------- | --------------------------------------- |
| Framework | React 18 + Vite 6                       |
| Mapa      | Leaflet + React-Leaflet                 |
| Dados     | NASA EONET, IPMA, EMSC, GDACS           |
| Estilos   | CSS Modules + design system customizado |
| Icons     | Lucide React                            |
| Deploy    | Vercel                                  |

## Correr localmente

```bash
# 1. Clonar o repositório
git clone https://github.com/pedrof04/GeoTracker.git
cd GeoTracker

# 2. Instalar dependências
npm install

# 3. Configurar a chave da CARTO (necessária para os tiles do mapa)
echo "VITE_CARTO_KEY=a-tua-chave" > .env

# 4. Arrancar o servidor de desenvolvimento
npm run dev
```

Abre [http://localhost:5173](http://localhost:5173) no browser.

## Build para produção

```bash
npm run build
```

A `VITE_CARTO_KEY` tem de estar definida no momento do build, também no serviço de hosting.

A pasta `/dist` fica pronta para deploy em qualquer serviço de hosting estático (Vercel, Netlify, GitHub Pages).

## Estrutura do projeto

```
GeoTracker/
├── index.html
├── vite.config.js
├── .env                         # VITE_CARTO_KEY (não vai para o git)
├── CLAUDE.md                    # notas do projeto para o Claude Code
├── public/                      # favicon e imagem do README
└── src/
    ├── main.jsx                 # ponto de entrada
    ├── App.jsx                  # estado da app: filtros, seleção e sidebar
    ├── index.css                # design system, temas e estilos do Leaflet
    ├── lib/
    │   ├── sources.js           # fontes (IPMA, EMSC, EONET, GDACS) e normalização dos eventos
    │   ├── eonet.js             # API NASA EONET e funções de apoio (datas, queimadas)
    │   ├── geo.js               # regiões e deteção de eventos repetidos
    │   └── categoryConfig.js    # cor, nome e ícone de cada categoria
    ├── hooks/
    │   ├── useEvents.js         # carrega e junta os eventos das várias fontes
    │   └── useTheme.js          # dark/light mode
    └── components/              # cada um com o seu .module.css, exceto o MapView
        ├── Header.jsx           # barra de topo com contadores e controlos
        ├── Sidebar.jsx          # filtros, categorias e créditos das fontes
        ├── MapView.jsx          # mapa Leaflet com marcadores, linhas e polígonos
        └── EventDetail.jsx      # painel lateral de detalhe do evento
```

## Fontes de dados

Todas gratuitas e sem autenticação.

| Fonte | O que traz | Condições |
| ----- | ---------- | --------- |
| [NASA EONET v3](https://eonet.gsfc.nasa.gov/docs/v3) | Eventos naturais em todo o mundo | — |
| [IPMA](https://api.ipma.pt) | Sismos de magnitude 2+ em Portugal e arredores (últimos 30 dias) | Citar a fonte; uso sem fins lucrativos |
| [EMSC-CSEM](https://www.seismicportal.eu) | Sismos de magnitude 4+ na Europa | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [GDACS](https://www.gdacs.org) | Cheias, secas e fogos florestais de grande dimensão | Citar "Global Disaster Awareness and Coordination System, GDACS" |

### Limitações

- Só se carregam os 1000 eventos mais recentes da NASA. Quando há mais, o contador mostra um `+`.
- O GDACS devolve no máximo 100 eventos por pedido, por isso podem faltar cheias e secas antigas em períodos longos.
- Os fogos mais pequenos em Portugal e no resto da Europa não aparecem: o GDACS só inclui os de grande dimensão.

A informação é indicativa e não substitui a das autoridades.

## Licença

MIT — livre para usar, modificar e distribuir o código. Os dados seguem as condições de cada fonte.

---

<div align="center">
  <sub>Dados: <a href="https://eonet.gsfc.nasa.gov">NASA EONET</a>, <a href="https://www.ipma.pt">IPMA</a>, <a href="https://www.seismicportal.eu">EMSC-CSEM</a> e <a href="https://www.gdacs.org">GDACS</a> · Mapa © <a href="https://carto.com">CARTO</a> © <a href="https://openstreetmap.org">OpenStreetMap</a></sub>
  <br />
  <sub>Feito por <a href="https://pedroferreira.fun">Pedro Ferreira</a></sub>
</div>
