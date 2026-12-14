// VW HUB: guarda os dados na nuvem (Supabase). Roda antes do app.
// Ao abrir: copia os dados da nuvem para o navegador. A cada alteração: envia para a nuvem.
// shortcut: um registro único, o último a salvar vence; para uso real, Power Apps + SQL.
(function () {
  var API = 'https://ddfsujzmztvawabuxzdb.supabase.co/rest/v1/vw_hub_state';
  var KEY = 'sb_publishable__90A8svvg-VNCnGk9br_sw_ob8gboZk';
  var DATA = 'vwFactoryManagementDataV3';
  var online = false;
  try {
    var req = new XMLHttpRequest();
    req.open('GET', API + '?id=eq.principal&select=data', false); // síncrono: o app precisa dos dados antes de abrir
    req.setRequestHeader('apikey', KEY);
    req.send();
    if (req.status === 200) {
      online = true;
      var rows = JSON.parse(req.responseText);
      if (rows.length) localStorage.setItem(DATA, JSON.stringify(rows[0].data));
    }
  } catch (e) { /* sem rede */ }
  if (!online) {
    // Sem nuvem não envia nada: um navegador vazio apagaria os dados da nuvem.
    console.warn('VW HUB: sem conexão com a nuvem; os dados ficam só neste navegador.');
    return;
  }
  var setItem = Storage.prototype.setItem;
  var timer;
  Storage.prototype.setItem = function (key, value) {
    setItem.call(this, key, value);
    if (this !== window.localStorage || key !== DATA) return;
    clearTimeout(timer);
    timer = setTimeout(function () {
      var body = '{"id":"principal","data":' + value + ',"updated_at":"' + new Date().toISOString() + '"}';
      fetch(API, {
        method: 'POST',
        headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: body,
        keepalive: body.length < 60000, // permite terminar o envio mesmo fechando a aba
      }).then(function (res) { if (!res.ok) console.error('VW HUB: a nuvem recusou o salvamento', res.status); })
        .catch(function (err) { console.error('VW HUB: falha ao salvar na nuvem', err); });
    }, 400);
  };
})();
