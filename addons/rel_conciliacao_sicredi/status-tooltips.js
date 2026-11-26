(function () {
    'use strict';

    var descriptions = {
        'LIQUIDADO CONCILIADO': 'O webhook do Sicredi informou o pagamento e o addon vinculou o evento ao título, regularizando seu processamento no MK-Auth. Conciliado descreve esse tratamento; consulte o webhook para ver o canal do pagamento. A tarifa é confirmada separadamente.',
        'LIQUIDADO MANUAL CONCILIADO': 'O título já estava pago manualmente no MK-Auth. O addon vinculou a ele a confirmação de pagamento recebida do Sicredi. A tarifa é confirmada separadamente.',
        'LIQUIDADO VALOR DIVERGENTE CONCILIADO': 'O addon vinculou o pagamento ao boleto pelos identificadores, mas o valor recebido difere das referências verificadas. Confira os valores e o webhook; conciliado não significa que os valores são iguais.',
        'LIQUIDADO MANUAL VALOR DIVERGENTE CONCILIADO': 'O título já estava pago manualmente. O addon vinculou a confirmação do Sicredi, mas encontrou diferença entre os valores recebidos e as referências verificadas. Confira o webhook e os valores.',
        'LIQUIDADO COMPE': 'Pagamento do boleto realizado em outra instituição financeira e informado pelo Sicredi via compensação bancária (COMPE). Esse status identifica o canal do pagamento.',
        'LIQUIDADO COMPENSADO': 'Pagamento do boleto realizado em outra instituição financeira e informado pelo Sicredi via compensação bancária (COMPE). Esse status identifica o canal do pagamento.',
        'LIQUIDADO PIX': 'Pagamento do boleto informado pelo Sicredi como recebido via Pix.',
        'LIQUIDADO REDE': 'Pagamento do boleto informado pelo Sicredi como realizado nos canais da própria rede Sicredi.',
        'LIQUIDADO CARTORIO': 'Pagamento do boleto informado pelo Sicredi como liquidado em cartório.',
        'LIQUIDADO': 'O retorno recebido informa a liquidação do boleto. Consulte o webhook para conferir os valores e o canal do pagamento.',
        'BAIXA MANUAL ENVIADA': 'O título já foi pago manualmente no MK-Auth e um pedido de baixa/cancelamento do boleto foi enviado ao Sicredi. O envio aceito não comprova a conclusão do cancelamento nem um novo pagamento.',
        'BAIXA MANUAL JA RESOLVIDA': 'A resposta bancária indicou que o boleto já estava baixado ou liquidado. Consulte o retorno para distinguir cancelamento de pagamento.',
        'BAIXA MANUAL ERRO': 'O pedido de baixa/cancelamento não teve confirmação de sucesso. Confira a resposta da API no webhook.',
        'BAIXADO': 'O retorno indica baixa/cancelamento do boleto. Baixa, por si só, não comprova pagamento.',
        'REJEITADO': 'O processamento do webhook não foi concluído no MK-Auth. Esse rótulo, isoladamente, não significa que o banco recusou o pagamento; confira o conteúdo recebido.'
    };

    function describe(status) {
        var normalized = status.trim().replace(/\s+/g, ' ').toUpperCase();
        if (descriptions[normalized]) return descriptions[normalized];
        if (normalized.indexOf('LIQUIDADO COMPE ') === 0) return descriptions['LIQUIDADO COMPE'];
        return 'Status registrado no retorno da integração Sicredi. Consulte o webhook para verificar o contexto; o rótulo sozinho não confirma pagamento, cancelamento ou tarifa.';
    }

    document.querySelectorAll('.webhook-trigger, td[data-label="Resposta"] .badge').forEach(function (badge) {
        var status = badge.textContent.trim();
        var statuses = status.split(/\s*,\s*/);
        var text = statuses.map(function (item) {
            return (statuses.length > 1 ? item + ': ' : '') + describe(item);
        }).join('\n\n');
        if (badge.classList.contains('webhook-trigger')) {
            text += '\n\nClique para abrir o webhook deste título.';
        } else {
            badge.setAttribute('tabindex', '0');
            badge.setAttribute('role', 'note');
        }
        badge.title = text;
        badge.setAttribute('aria-label', status + '. ' + text);
    });
})();
