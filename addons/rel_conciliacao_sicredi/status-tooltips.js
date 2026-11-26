(function () {
    'use strict';

    var descriptions = {
        'LIQUIDADO CONCILIADO': 'Pagamento confirmado pelo Sicredi e conciliado pelo addon no MK-Auth.',
        'LIQUIDADO MANUAL CONCILIADO': 'Pagamento manual no MK-Auth conciliado com a confirmação do Sicredi.',
        'LIQUIDADO VALOR DIVERGENTE CONCILIADO': 'Pagamento conciliado com valor divergente; confira os detalhes.',
        'LIQUIDADO MANUAL VALOR DIVERGENTE CONCILIADO': 'Pagamento manual conciliado com valor divergente; confira os detalhes.',
        'LIQUIDADO COMPE': 'Pagamento do boleto realizado em outro banco, via compensação.',
        'LIQUIDADO COMPENSADO': 'Pagamento do boleto realizado em outro banco, via compensação.',
        'LIQUIDADO PIX': 'Pagamento do boleto informado pelo Sicredi como recebido via Pix.',
        'LIQUIDADO REDE': 'Pagamento do boleto realizado na rede Sicredi.',
        'LIQUIDADO CARTORIO': 'Pagamento do boleto realizado em cartório.',
        'LIQUIDADO': 'Pagamento do boleto informado pelo Sicredi.',
        'BAIXA MANUAL ENVIADA': 'Cancelamento solicitado ao Sicredi; aguardando confirmação.',
        'BAIXA MANUAL JA RESOLVIDA': 'Boleto já baixado ou liquidado no Sicredi.',
        'BAIXA MANUAL ERRO': 'Pedido de cancelamento sem confirmação de sucesso.',
        'BAIXADO': 'Boleto baixado/cancelado; não significa pagamento.',
        'REJEITADO': 'Webhook não processado no MK-Auth; confira os detalhes.'
    };

    function describe(status) {
        var normalized = status.trim().replace(/\s+/g, ' ').toUpperCase();
        if (descriptions[normalized]) return descriptions[normalized];
        if (normalized.indexOf('LIQUIDADO COMPE ') === 0) return descriptions['LIQUIDADO COMPE'];
        return 'Status informado pela integração; consulte os detalhes.';
    }

    document.querySelectorAll('.webhook-trigger, td[data-label="Resposta"] .badge').forEach(function (badge) {
        var status = badge.getAttribute('data-status-original') || badge.textContent.trim();
        var statuses = status.split(/\s*,\s*/);
        var labels = statuses.map(function (item) {
            if (/^LIQUIDADO COMPE(?:\s|$)/i.test(item)) return 'COMPENSADO';
            if (/^LIQUIDADO$/i.test(item)) return 'PAGO';
            return item.replace(/^LIQUIDADO\s+/i, '');
        });
        var text = statuses.map(function (item, index) {
            return (statuses.length > 1 ? labels[index] + ': ' : '') + describe(item);
        }).join('\n\n');
        badge.setAttribute('data-status-original', status);
        badge.textContent = labels.join(', ');
        if (!badge.classList.contains('webhook-trigger')) {
            badge.setAttribute('tabindex', '0');
            badge.setAttribute('role', 'note');
        }
        badge.title = text;
        badge.setAttribute('aria-label', labels.join(', ') + '. ' + text);
    });
})();
