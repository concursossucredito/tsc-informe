/* Variaciones de compras y préstamos: la interfaz solo lee el último cálculo de Python. */
(function () {
  async function cargarVariacionesCompras() {
    const status = document.getElementById('variaciones-compras-status');
    const result = document.getElementById('variaciones-compras-result');
    if (!status || !result) return;

    status.innerHTML =
      '<span class="variation-dot pending"></span><div><strong>Leyendo resultados…</strong><p>Consultando el último cálculo guardado.</p></div>';

    try {
      const { data, error } = await sb
        .from('informe_variaciones_compras')
        .select(
          'generado_en,actual_desde,actual_hasta,mes_desde,mes_hasta,anio_desde,anio_hasta,indicadores'
        )
        .eq('id', 'compras')
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        throw new Error(
          'Todavía no hay resultados. Ejecutá calcular_variaciones_compras.py.'
        );
      }

      const values = data.indicadores || {};
      const actual = values.actual || {};
      const mes = values.mes || {};
      const anio = values.anio || {};
      const monetarios = new Set(['facturacion', 'ticket_promedio']);
      const defs = [
        ['Operaciones', 'operaciones'],
        ['Clientes únicos', 'clientes'],
        ['Comercios', 'comercios'],
        ['Facturación', 'facturacion'],
        ['Ticket promedio', 'ticket_promedio']
      ];

      const fmt = (n, key) => {
        const v = Number(n || 0).toLocaleString('es-AR', {
          maximumFractionDigits: 0
        });
        return monetarios.has(key) ? '$' + v : v;
      };
      const diferencia = (x, y, key) => {
        const dif = Number(x || 0) - Number(y || 0);
        const pct = Number(y || 0) !== 0 ? (dif / Number(y)) * 100 : null;
        const color = dif > 0 ? '#16834a' : dif < 0 ? '#c0392b' : '#59636e';
        const signo = dif > 0 ? '+' : '';
        return (
          '<td style="text-align:right;white-space:nowrap;color:' +
          color +
          '">' +
          signo +
          fmt(dif, key) +
          '</td><td style="text-align:right;white-space:nowrap;font-weight:700;color:' +
          color +
          '">' +
          (pct === null
            ? '—'
            : (pct > 0 ? '+' : '') + pct.toFixed(1).replace('.', ',') + ' %') +
          '</td>'
        );
      };
      const rows = defs
        .map(
          ([label, key]) =>
            '<tr><td style="padding:11px 8px"><strong>' +
            label +
            '</strong></td>' +
            '<td style="text-align:right;padding:11px 8px">' +
            fmt(actual[key], key) +
            '</td>' +
            '<td style="text-align:right;padding:11px 8px">' +
            fmt(mes[key], key) +
            '</td>' +
            diferencia(actual[key], mes[key], key) +
            '<td style="text-align:right;padding:11px 8px">' +
            fmt(anio[key], key) +
            '</td>' +
            diferencia(actual[key], anio[key], key) +
            '</tr>'
        )
        .join('');
      const fecha = (value) =>
        new Date(value + 'T00:00:00Z').toLocaleDateString('es-AR', {
          timeZone: 'UTC'
        });
      const generado = data.generado_en
        ? new Date(data.generado_en).toLocaleString('es-AR')
        : '—';

      status.innerHTML =
        '<span class="variation-dot ready"></span><div><strong>Último cálculo: ' +
        generado +
        '</strong><p>Actual: ' +
        fecha(data.actual_desde) +
        ' al ' +
        fecha(data.actual_hasta) +
        ' · Comparaciones con igual cantidad de días.</p></div>';

      result.innerHTML =
        '<div style="overflow-x:auto"><table style="width:100%;min-width:900px;border-collapse:collapse">' +
        '<thead><tr><th rowspan="2" style="text-align:left;padding:10px">Indicador</th>' +
        '<th rowspan="2" style="text-align:right;padding:10px">Actual</th>' +
        '<th colspan="3" style="text-align:center;padding:10px">Vs. mes anterior</th>' +
        '<th colspan="3" style="text-align:center;padding:10px">Vs. año anterior</th></tr>' +
        '<tr><th style="text-align:right;padding:8px">Absoluto</th><th style="text-align:right;padding:8px">Diferencia</th><th style="text-align:right;padding:8px">Variación</th>' +
        '<th style="text-align:right;padding:8px">Absoluto</th><th style="text-align:right;padding:8px">Diferencia</th><th style="text-align:right;padding:8px">Variación</th></tr></thead>' +
        '<tbody>' +
        rows +
        '</tbody></table></div>' +
        '<p class="note" style="margin-top:12px">Mes anterior: ' +
        fecha(data.mes_desde) +
        ' al ' +
        fecha(data.mes_hasta) +
        ' · Año anterior: ' +
        fecha(data.anio_desde) +
        ' al ' +
        fecha(data.anio_hasta) +
        '.</p>';
    } catch (err) {
      result.innerHTML = '';
      status.innerHTML =
        '<span class="variation-dot pending"></span><div><strong>No se pudieron leer las variaciones</strong><p>' +
        String(err.message || err).replace(/[<>&]/g, ' ') +
        '</p></div>';
    }
  }

  async function cargarVariacionesPrestamos() {
    const status = document.getElementById('variaciones-prestamos-status');
    const result = document.getElementById('variaciones-prestamos-result');
    if (!status || !result) return;

    status.innerHTML =
      '<span class="variation-dot pending"></span><div><strong>Leyendo resultados…</strong><p>Consultando el último cálculo de préstamos.</p></div>';

    try {
      const { data, error } = await sb
        .from('informe_variaciones_prestamos')
        .select(
          'generado_en,actual_desde,actual_hasta,mes_desde,mes_hasta,anio_desde,anio_hasta,indicadores'
        )
        .eq('id', 'prestamos')
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        throw new Error(
          'Todavía no hay resultados. Falta ejecutar el cálculo de variaciones de préstamos.'
        );
      }

      const values = data.indicadores || {};
      const actual = values.actual || {};
      const mes = values.mes || {};
      const anio = values.anio || {};
      const defs = [
        ['Operaciones', 'operaciones', false],
        ['Clientes únicos', 'clientes', false],
        ['Importe solicitado', 'importe_solicitado', true],
        ['Total a devolver', 'total_devolver', true],
        ['Intereses', 'interes', true],
        ['Ticket promedio solicitado', 'ticket_promedio', true]
      ];
      const fmt = (n, money) => {
        const v = Number(n || 0).toLocaleString('es-AR', {
          maximumFractionDigits: 0
        });
        return money ? '$' + v : v;
      };
      const diff = (x, y, money) => {
        const d = Number(x || 0) - Number(y || 0);
        const p = Number(y || 0) !== 0 ? (d / Number(y)) * 100 : null;
        const c = d > 0 ? '#16834a' : d < 0 ? '#c0392b' : '#59636e';
        return (
          '<td style="text-align:right;white-space:nowrap;color:' +
          c +
          '">' +
          (d > 0 ? '+' : '') +
          fmt(d, money) +
          '</td><td style="text-align:right;white-space:nowrap;font-weight:700;color:' +
          c +
          '">' +
          (p === null
            ? '—'
            : (p > 0 ? '+' : '') + p.toFixed(1).replace('.', ',') + ' %') +
          '</td>'
        );
      };
      const pctCell = (p) => {
        const n = Number(p);
        if (!isFinite(n)) return '<td style="text-align:right">—</td>';
        const c = n > 0 ? '#16834a' : n < 0 ? '#c0392b' : '#59636e';
        return (
          '<td style="text-align:right;white-space:nowrap;font-weight:700;color:' +
          c +
          '">' +
          (n > 0 ? '+' : '') +
          n.toFixed(1).replace('.', ',') +
          ' %</td>'
        );
      };
      const rows = defs
        .map(
          ([label, key, money]) =>
            '<tr><td style="padding:11px 8px"><strong>' +
            label +
            '</strong></td>' +
            '<td style="text-align:right;padding:11px 8px">' +
            fmt(actual[key], money) +
            '</td>' +
            '<td style="text-align:right;padding:11px 8px">' +
            fmt(mes[key], money) +
            '</td>' +
            diff(actual[key], mes[key], money) +
            '<td style="text-align:right;padding:11px 8px">' +
            fmt(anio[key], money) +
            '</td>' +
            diff(actual[key], anio[key], money) +
            '</tr>'
        )
        .join('');
      const fecha = (value) =>
        new Date(value + 'T00:00:00Z').toLocaleDateString('es-AR', {
          timeZone: 'UTC'
        });
      const generado = data.generado_en
        ? new Date(data.generado_en).toLocaleString('es-AR')
        : '—';

      let lineasHtml = '';
      const lineas =
        values.lineas || values.lineas_actuales || [];
      const tot = values.lineas_totales || null;
      if (lineas.length) {
        const rowLinea = (x, isTotal) => {
          const style = isTotal
            ? 'font-weight:700;background:#f6f8fa;border-top:2px solid #d0d7de'
            : '';
          return (
            '<tr style="' +
            style +
            '">' +
            '<td style="padding:9px;text-align:left">' +
            String(x.linea || '').replace(/[<>&]/g, ' ') +
            '</td>' +
            '<td style="text-align:right;padding:9px">' +
            fmt(x.operaciones, false) +
            '</td>' +
            '<td style="text-align:right;padding:9px">' +
            fmt(x.importe_solicitado, true) +
            '</td>' +
            '<td style="text-align:right;padding:9px">' +
            fmt(x.operaciones_mes, false) +
            '</td>' +
            '<td style="text-align:right;padding:9px">' +
            fmt(
              x.delta_ops_mes != null
                ? x.delta_ops_mes
                : Number(x.operaciones || 0) - Number(x.operaciones_mes || 0),
              false
            ) +
            '</td>' +
            pctCell(x.delta_pct_ops_mes) +
            '<td style="text-align:right;padding:9px">' +
            fmt(x.importe_mes, true) +
            '</td>' +
            '<td style="text-align:right;padding:9px">' +
            fmt(
              x.delta_imp_mes != null
                ? x.delta_imp_mes
                : Number(x.importe_solicitado || 0) - Number(x.importe_mes || 0),
              true
            ) +
            '</td>' +
            pctCell(x.delta_pct_imp_mes) +
            '<td style="text-align:right;padding:9px">' +
            fmt(x.operaciones_anio, false) +
            '</td>' +
            '<td style="text-align:right;padding:9px">' +
            fmt(
              x.delta_ops_anio != null
                ? x.delta_ops_anio
                : Number(x.operaciones || 0) - Number(x.operaciones_anio || 0),
              false
            ) +
            '</td>' +
            pctCell(x.delta_pct_ops_anio) +
            '<td style="text-align:right;padding:9px">' +
            fmt(x.importe_anio, true) +
            '</td>' +
            '<td style="text-align:right;padding:9px">' +
            fmt(
              x.delta_imp_anio != null
                ? x.delta_imp_anio
                : Number(x.importe_solicitado || 0) - Number(x.importe_anio || 0),
              true
            ) +
            '</td>' +
            pctCell(x.delta_pct_imp_anio) +
            '</tr>'
          );
        };

        lineasHtml =
          '<h4 style="margin:22px 0 8px">Préstamos por línea · actual vs mes / año (misma altura de ciclo)</h4>' +
          '<div style="overflow-x:auto"><table style="width:100%;min-width:1100px;border-collapse:collapse;font-size:13px">' +
          '<thead>' +
          '<tr>' +
          '<th rowspan="2" style="text-align:left;padding:8px">Línea</th>' +
          '<th colspan="2" style="text-align:center;padding:8px">Actual</th>' +
          '<th colspan="6" style="text-align:center;padding:8px">Vs. mes anterior</th>' +
          '<th colspan="6" style="text-align:center;padding:8px">Vs. año anterior</th>' +
          '</tr>' +
          '<tr>' +
          '<th style="text-align:right;padding:6px">Ops</th>' +
          '<th style="text-align:right;padding:6px">Solicitado</th>' +
          '<th style="text-align:right;padding:6px">Ops</th>' +
          '<th style="text-align:right;padding:6px">Δ ops</th>' +
          '<th style="text-align:right;padding:6px">% ops</th>' +
          '<th style="text-align:right;padding:6px">Solicitado</th>' +
          '<th style="text-align:right;padding:6px">Δ $</th>' +
          '<th style="text-align:right;padding:6px">% $</th>' +
          '<th style="text-align:right;padding:6px">Ops</th>' +
          '<th style="text-align:right;padding:6px">Δ ops</th>' +
          '<th style="text-align:right;padding:6px">% ops</th>' +
          '<th style="text-align:right;padding:6px">Solicitado</th>' +
          '<th style="text-align:right;padding:6px">Δ $</th>' +
          '<th style="text-align:right;padding:6px">% $</th>' +
          '</tr></thead><tbody>' +
          lineas.map((x) => rowLinea(x, false)).join('') +
          (tot ? rowLinea(tot, true) : '') +
          '</tbody></table></div>' +
          '<p class="note" style="margin-top:8px">Clientes en TOTAL es suma por línea (puede haber solapes entre líneas). Δ y % usan la misma ventana de días del ciclo 24→23.</p>';
      }

      status.innerHTML =
        '<span class="variation-dot ready"></span><div><strong>Último cálculo: ' +
        generado +
        '</strong><p>Actual: ' +
        fecha(data.actual_desde) +
        ' al ' +
        fecha(data.actual_hasta) +
        ' · Comparaciones con igual cantidad de días.</p></div>';

      result.innerHTML =
        '<div style="overflow-x:auto"><table style="width:100%;min-width:900px;border-collapse:collapse">' +
        '<thead><tr><th rowspan="2" style="text-align:left;padding:10px">Indicador</th><th rowspan="2" style="text-align:right;padding:10px">Actual</th>' +
        '<th colspan="3" style="text-align:center;padding:10px">Vs. mes anterior</th><th colspan="3" style="text-align:center;padding:10px">Vs. año anterior</th></tr>' +
        '<tr><th style="text-align:right;padding:8px">Absoluto</th><th style="text-align:right;padding:8px">Diferencia</th><th style="text-align:right;padding:8px">Variación</th>' +
        '<th style="text-align:right;padding:8px">Absoluto</th><th style="text-align:right;padding:8px">Diferencia</th><th style="text-align:right;padding:8px">Variación</th></tr></thead>' +
        '<tbody>' +
        rows +
        '</tbody></table></div>' +
        lineasHtml +
        '<p class="note" style="margin-top:12px">Mes anterior: ' +
        fecha(data.mes_desde) +
        ' al ' +
        fecha(data.mes_hasta) +
        ' · Año anterior: ' +
        fecha(data.anio_desde) +
        ' al ' +
        fecha(data.anio_hasta) +
        '.</p>';
    } catch (err) {
      result.innerHTML = '';
      status.innerHTML =
        '<span class="variation-dot pending"></span><div><strong>No se pudieron leer las variaciones de préstamos</strong><p>' +
        String(err.message || err).replace(/[<>&]/g, ' ') +
        '</p></div>';
    }
  }

  function iniciar() {
    document
      .querySelectorAll('#tabs button[data-p="variaciones"]')
      .forEach((button) => {
        button.addEventListener('click', () => {
          cargarVariacionesCompras();
          cargarVariacionesPrestamos();
        });
      });

    const refresh = document.getElementById('btn-refresh-variaciones');
    if (refresh) {
      refresh.addEventListener('click', () => {
        cargarVariacionesCompras();
        cargarVariacionesPrestamos();
      });
    }

    const refreshPrestamos = document.getElementById(
      'btn-refresh-variaciones-prestamos'
    );
    if (refreshPrestamos) {
      refreshPrestamos.addEventListener('click', cargarVariacionesPrestamos);
    }

    if (new URLSearchParams(window.location.search).get('vista') === 'variaciones') {
      cargarVariacionesCompras();
      cargarVariacionesPrestamos();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
