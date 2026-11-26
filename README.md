# mkauth-sicredi

Instalador dos addons e conciliador Sicredi para MK Auth.

## O que instala

- `Sicredi API - Baixas`: relatorio financeiro das baixas feitas pela API Sicredi, agrupado por dia.
- `Sicredi API - Logs`: tela web para troubleshooting dos webhooks recebidos em `sis_notificacoes`.
- Job `conciliar_sicredi_desconto.php`: concilia webhooks Sicredi `REJEITADO` quando o valor liquidado bate com valor liquido do cliente, considerando desconto/acrescimo, juros e multa.
- O job tambem cria o movimento em `sis_caixa` quando baixa o titulo e corrige retroativamente baixas `sicrediapi` sem caixa, sem duplicar historico ja existente.
- Job `enviar_baixa_manual_sicredi.php`: envia ao Sicredi o pedido de baixa para boletos pagos manualmente no MK Auth, sem reenviar titulo ja comandado.
- Cron a cada 5 minutos para executar a conciliacao.
- Entradas no menu Financeiro do MK Auth.

## Instalacao no servidor MK Auth

```bash
cd /tmp
git clone https://github.com/brsxdlols/mkauth-sicredi.git
cd mkauth-sicredi
sudo bash install.sh
```

Ou via bootstrap:

```bash
tmp=$(mktemp -d) && curl -fsSL https://github.com/brsxdlols/mkauth-sicredi/archive/refs/heads/main.tar.gz | tar -xz -C "$tmp" --strip-components=1 && sudo bash "$tmp/install.sh"; rm -rf "$tmp"
```

Se o servidor nao usa senha padrao do banco:

```bash
sudo MKAUTH_DB_PASS='sua_senha' bash install.sh
```

Variaveis aceitas:

- `MKAUTH_DIR` padrao `/opt/mk-auth`
- `MKAUTH_DB_HOST` padrao `127.0.0.1`
- `MKAUTH_DB_USER` padrao `root`
- `MKAUTH_DB_PASS` padrao `vertrigo`
- `MKAUTH_DB_NAME` padrao `mkradius`
- `INSTALL_CRON` padrao `1`
- `RUN_CONCILIADOR_NOW` padrao `1`
- `ENABLE_BAIXA_MANUAL_SICREDI` padrao `1` (cron ativo)
- `RUN_BAIXA_MANUAL_NOW` padrao `0`

Exemplo sem instalar cron:

```bash
sudo INSTALL_CRON=0 bash install.sh
```

Exemplo instalando sem aplicar conciliacao imediatamente:

```bash
sudo RUN_CONCILIADOR_NOW=0 bash install.sh
```

Exemplo desativando o cron que envia ao banco pedidos de baixa para pagamentos manuais:

```bash
sudo ENABLE_BAIXA_MANUAL_SICREDI=0 bash install.sh
```

Exemplo ativando cron e aplicando a baixa manual ja na instalacao:

```bash
sudo RUN_BAIXA_MANUAL_NOW=1 bash install.sh
```

## Teste manual

Simular conciliacao sem alterar nada:

```bash
/opt/php8/bin/php /opt/mk-auth/jobs/SICREDIAPI_ADDON/conciliar_sicredi_desconto.php --days=15
```

Aplicar manualmente:

```bash
/opt/php8/bin/php /opt/mk-auth/jobs/SICREDIAPI_ADDON/conciliar_sicredi_desconto.php --days=15 --apply
```

Log do cron:

```bash
tail -f /var/log/mk-auth/conciliar_sicredi_desconto.log
```

Simular baixa manual enviada ao Sicredi, sem chamar o banco:

```bash
/opt/php8/bin/php /opt/mk-auth/jobs/SICREDIAPI_ADDON/enviar_baixa_manual_sicredi.php --days=15 --limit=20
```

Enviar pedidos de baixa manual ao Sicredi:

```bash
/opt/php8/bin/php /opt/mk-auth/jobs/SICREDIAPI_ADDON/enviar_baixa_manual_sicredi.php --days=15 --limit=20 --apply
```

Log do cron de baixa manual:

```bash
tail -f /var/log/mk-auth/enviar_baixa_manual_sicredi.log
```

## Paginas instaladas

- `/admin/addons/rel_conciliacao_sicredi/`
- `/admin/addons/log_sicredi_api/`

Depois de instalar, use `Ctrl + F5` no navegador para limpar cache do menu/addons.

## Seguranca operacional

O conciliador so baixa titulos quando:

- webhook Sicredi esta em `sis_notificacoes` com `servico='sicredi'` e `resposta='REJEITADO'`;
- movimento e liquidacao (`LIQUIDACAO_COMPE_H5`, `LIQUIDACAO_PIX`, `LIQUIDACAO_REDE`);
- `idTituloEmpresa` aponta para um unico `id_empresa` no MK Auth, ou, quando ausente, `nossoNumero` aponta para um unico titulo;
- titulo ainda nao esta pago, ou ja foi pago manualmente e nao veio de `arq.retorno`;
- valor liquidado/principal confere com valor liquido do cadastro/plano ou valor original, com tolerancia de centavos.

O lancamento em `sis_caixa` so e criado quando nao existe historico do mesmo titulo no caixa.

O envio de baixa manual para o Sicredi so considera titulos:

- pagos no MK Auth;
- com `nossonum` preenchido;
- que nao tenham sido pagos por `sicrediapi`, `arq.retorno`, forma `boleto` ou forma identificada como `Sicredi`;
- sem registro anterior resolvido em `sicredi_baixa_manual_log`.

Antes de enviar, a rotina consulta o boleto no banco. So solicita baixa quando estiver `EM CARTEIRA`, `EM CARTEIRA PIX` ou `VENCIDO`. Retorno `202` fica registrado como enviado; boletos ja baixados ou liquidados ficam resolvidos, evitando reenvio.

Antes de instalar, o script cria backups dos arquivos de menu quando eles forem alterados.

## Relatorio e menu

O relatorio mostra 10, 20, 50 ou 100 registros por pagina, com navegacao Anterior/Proxima e uma unica rolagem vertical na pagina. Os indicadores abrangem todo o filtro; subtotais e impressao abrangem a pagina atual.

O instalador procura tambem `admin/scripts/addon.js`, `admin/addon.js` e `admin/assets/js/addon.js`. Para indicar o arquivo usado pelo servidor, defina `MKAUTH_ADDON_JS=/caminho/addon.js`. Os atalhos usam caminhos absolutos e nao dependem de `minha_url`.

### Origem da tarifa

O job `conciliar_tarifas_sicredi.php` consulta a API financeira Sicredi (Francesinha), por carteira e data, com paginacao. Usa exclusivamente `valorMovimento` dos debitos `TARIFA ENTRADA/LIQUIDACAO`, vinculados ao webhook pela agencia, posto, beneficiario, Nosso Numero, data do movimento e idTituloEmpresa. Nao usa tarifa fixa nem a taxa do cadastro do boleto.

O cron da conciliacao executa tambem a conciliacao de tarifas a cada 5 minutos, consultando os ultimos 15 dias. Tarifas podem ficar disponiveis em data diferente do credito. Sem evidencia ou com vinculo ambiguo, nao ha lancamento presumido. O relatorio sinaliza valores pendentes e liquido parcial.

A rotina atualiza `sis_lanc.tarifa_paga` e a saida de tarifa criada pelo addon em `sis_caixa`, inclusive para corrigir valores antigos dentro do periodo consultado. Preserva outros movimentos e grava a evidencia e a tarifa anterior em `sicredi_tarifa_api_log`. Em caso de falha de consulta, nenhuma tarifa e alterada naquela execucao. Nao envia pedidos de baixa ao banco.

Simulacao (padrao, sem gravar no banco de dados):

```bash
/opt/php8/bin/php /opt/mk-auth/jobs/SICREDIAPI_ADDON/conciliar_tarifas_sicredi.php --days=15
```

Aplicacao com evidencia da API:

```bash
/opt/php8/bin/php /opt/mk-auth/jobs/SICREDIAPI_ADDON/conciliar_tarifas_sicredi.php --days=15 --apply
```

Para revisar um periodo maior, aumente `--days`. A instalacao executa apenas a simulacao de tarifas; as execucoes seguintes do cron aplicam a conciliacao. Nao altere tarifas manualmente para um valor global: cada carteira tem seus proprios debitos.

O relatorio destaca o valor original do titulo e os juros pagos informados no webhook de liquidacao. Multa e exibida separadamente quando houver. Eventos repetidos nao somam encargos; pedidos de baixa manual e campos ausentes aparecem como nao informados.

## Descricao dos status

Passe o mouse sobre o status nas telas de baixas e logs para ver a explicacao contextual. COMPE identifica pagamentos em outras instituicoes; CONCILIADO indica o tratamento do evento pelo addon no MK-Auth. A confirmacao da tarifa e independente. Os textos tambem descrevem Pix, rede Sicredi, baixas manuais, divergencias de valor e rejeicoes de processamento. O clique no status do relatorio continua abrindo o modal do webhook.
