const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function badge(text, button = false) {
    return {
        textContent: text,
        attributes: { 'data-webhook-template': 'webhook-123' },
        classList: { contains: name => button && name === 'webhook-trigger' },
        onclick: () => 'modal',
        setAttribute(name, value) { this.attributes[name] = value; }
    };
}

const conciliado = badge('LIQUIDADO CONCILIADO', true);
const compe = badge('LIQUIDADO COMPE');
const manual = badge('BAIXA MANUAL ENVIADA');
const rejeitado = badge('REJEITADO');
const divergente = badge('LIQUIDADO VALOR DIVERGENTE CONCILIADO');
const desconhecido = badge('STATUS NOVO');
const combinado = badge('LIQUIDADO COMPE, LIQUIDADO CONCILIADO', true);
const badges = [conciliado, compe, manual, rejeitado, divergente, desconhecido, combinado];
const click = conciliado.onclick;
const texts = badges.map(item => item.textContent);
const source = fs.readFileSync(path.join(__dirname, '../addons/rel_conciliacao_sicredi/status-tooltips.js'), 'utf8');
vm.runInNewContext(source, { document: { querySelectorAll: () => badges } });

assert.equal(conciliado.title, 'Pagamento confirmado pelo Sicredi e conciliado pelo addon no MK-Auth.');
assert.equal(compe.title, 'Pagamento do boleto realizado em outro banco, via compensação.');
assert.match(manual.title, /Cancelamento solicitado.*aguardando confirmação/);
assert.match(rejeitado.title, /Webhook não processado no MK-Auth/);
assert.match(divergente.title, /valor divergente/);
assert.match(desconhecido.title, /consulte os detalhes/);
assert.match(combinado.title, /LIQUIDADO COMPE:.*outro banco/);
assert.match(combinado.title, /LIQUIDADO CONCILIADO:.*conciliado pelo addon/);
for (const item of badges.filter(item => item !== combinado)) {
    assert.ok(item.title.length <= 100);
    assert.ok(!item.title.includes('\n'));
}
assert.equal(compe.attributes.tabindex, '0');
assert.equal(compe.attributes.role, 'note');
assert.match(compe.attributes['aria-label'], /^LIQUIDADO COMPE\./);
assert.equal(conciliado.onclick, click);
assert.equal(conciliado.attributes['data-webhook-template'], 'webhook-123');
assert.deepEqual(badges.map(item => item.textContent), texts);
console.log('PASS: descricoes de status, baixa versus pagamento, divergencias, multiplos eventos, acessibilidade e clique preservado.');
