/* Variaciones de compras y préstamos: la interfaz solo lee el último cálculo de Python. */
(function () {
  function enableVariationTableSort(table) {
    if (!table || table.dataset.sortBound === '1') return;
    table.dataset.sortBound = '1';
    const heads = table.querySelectorAll('thead th[data-sort-column]');
    heads.forEach((th) => {
      const base = th.dataset.baseLabel || th.textContent.replace(/[▲▼↕]/g, '').trim();
      th.dataset.baseLabel = base;
      if (!th.querySelector('.sort-arrow')) {
        th.innerHTML = base + ' <span class="sort-arrow" style="opacity:.35">↕</span>';
      }
      th.title = th.title || 'Tocá para ordenar esta columna';
    });

    table.querySelector('thead')?.addEventListener('click', (ev) => {
      const th = ev.target.closest('th[data-sort-column]');
      if (!th) return;
      const col = Number(th.dataset.sortColumn);
      const dir = th.dataset.sortDirection === 'asc' ? 'desc' : 'asc';
      heads.forEach((h) => {
        h.dataset.sortDirection = '';
        h.classList.remove('sort-active');
        const arrow = h.querySelector('.sort-arrow');
        if (arrow) {
          arrow.textContent = '↕';
          arrow.style.opacity = '.35';
        }
        if (h.dataset.baseLabel) {
          h.innerHTML =
            h.dataset.baseLabel +
            ' <span class="sort-arrow" style="opacity:.35">↕</span>';
        }
      });
      th.dataset.sortDirection = dir;
      th.classList.add('sort-active');
      th.innerHTML =
        th.dataset.baseLabel +
        ` <span class="sort-arrow">${dir === 'asc' ? '▲' : '▼'}</span>`;

      const tbody = table.querySelector('tbody');
      if (!tbody) return;
      const rows = Array.from(tbody.querySelectorAll('tr')).filter(
        (r) => !r.classList.contains('tot') && !r.classList.contains('total-row')
      );
      const totals = Array.from(tbody.querySelectorAll('tr.tot, tr.total-row'));
      const parseVal = (txt) => {
        const t = String(txt || '')
          .replace(/\s/g, '')
          .replace(/\$/g, '')
          .replace(/%/g, '')
          .replace(/\./g, '')
          .replace(',', '.')
          .replace(/[^\d.\-+]/g, '');
        const n = parseFloat(t);
        return isFinite(n) ? n : String(txt || '').toLocaleLowerCase('es');
      };
      rows.sort((a, b) => {
        const av = parseVal(a.children[col]?.textContent);
        const bv = parseVal(b.children[col]?.textContent);
        let cmp = 0;
        if (typeof av === 'number' && typeof bv === 'number') cmp = av - bv;
        else cmp = String(av).localeCompare(String(bv), 'es', { numeric: true });
        return dir === 'asc' ? cmp : -cmp;
      });
      rows.forEach((r) => tbody.appendChild(r));
      totals.forEach((r) => tbody.appendChild(r));
    });
  }

  function fmtNum(n, money) {
    const v = Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 0 });
    return money ? '$' + v : v;
  }

  function diffCells(x, y, money) {
    const d = Number(x || 0) - Number(y || 0);
    const p = Number(y || 0) !== 0 ? (d / Number(y)) * 100 : null;
    const c = d > 0 ? '#16834a' : d < 0 ? '#c0392b' : '#59636e';
    const dif =
      '<td style="text-align:right;white-space:nowrap;color:' +
      c +
      '">' +
      (d > 0 ? '+' : '') +
      fmtNum(d, money) +
      '</td>';
    const varc =
      '<td style="text-align:right;white-space:nowrap;font-weight:700;color:' +
      c +
      '">' +
      (p === null
        ? '—'
        : (p > 0 ? '+' : '') + p.toFixed(1).replace('.', ',') + ' %') +
      '</td>';
    return dif + varc;
  }

  function pctCell(p) {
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
  }

  function fechaAR(value) {
    return new Date(value + 'T00:00:00Z').toLocaleDateString('es-AR', {
      timeZone: 'UTC'
    });
  }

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

      const rows = defs
        .map(([label, key]) => {
          const money = monetarios.has(key);
          return (
            '<tr>' +
            '<td style="text-align:left"><strong>' +
            label +
            '</strong></td>' +
            '<td style="text-align:right">' +
            fmtNum(actual[key], money) +
            '</td>' +
            '<td class="col-group-start group-mes" style="text-align:right">' +
            fmtNum(mes[key], money) +
            '</td>' +
            diffCells(actual[key], mes[key], money) +
            '<td class="col-group-start group-anio" style="text-align:right">' +
            fmtNum(anio[key], money) +
            '</td>' +
            diffCells(actual[key], anio[key], money) +
            '</tr>'
          );
        })
        .join('');

      const generado = data.generado_en
        ? new Date(data.generado_en).toLocaleString('es-AR')
        : '—';

      status.innerHTML =
        '<span class="variation-dot ready"></span><div><strong>Último cálculo: ' +
        generado +
        '</strong><p>Actual: ' +
        fechaAR(data.actual_desde) +
        ' al ' +
        fechaAR(data.actual_hasta) +
        ' · Comparaciones con igual cantidad de días.</p></div>';

      result.innerHTML =
        '<div style="overflow-x:auto"><table class="variation-table" style="min-width:860px">' +
        '<thead>' +
        '<tr class="col-group-row">' +
        '<th rowspan="2" style="text-align:left;vertical-align:bottom">Indicador</th>' +
        '<th rowspan="2" style="text-align:right;vertical-align:bottom" data-sort-column="1" title="Valor del período actual">Actual</th>' +
        '<th colspan="3" class="col-group-start group-mes">Comparación vs. mes anterior</th>' +
        '<th colspan="3" class="col-group-start group-anio">Comparación vs. año anterior</th>' +
        '</tr>' +
        '<tr class="col-cols-row">' +
        '<th class="col-group-start group-mes" data-sort-column="2" title="Valor del mes anterior (misma cantidad de días)">Valor mes</th>' +
        '<th class="group-mes" data-sort-column="3" title="Actual menos mes anterior">Diferencia</th>' +
        '<th class="group-mes" data-sort-column="4" title="Variación porcentual respecto al mes anterior">Var. %</th>' +
        '<th class="col-group-start group-anio" data-sort-column="5" title="Valor del año anterior (misma cantidad de días)">Valor año</th>' +
        '<th class="group-anio" data-sort-column="6" title="Actual menos año anterior">Diferencia</th>' +
        '<th class="group-anio" data-sort-column="7" title="Variación porcentual respecto al año anterior">Var. %</th>' +
        '</tr>' +
        '</thead>' +
        '<tbody>' +
        rows +
        '</tbody></table></div>' +
        '<p class="note" style="margin-top:12px">Mes anterior: ' +
        fechaAR(data.mes_desde) +
        ' al ' +
        fechaAR(data.mes_hasta) +
        ' · Año anterior: ' +
        fechaAR(data.anio_desde) +
        ' al ' +
        fechaAR(data.anio_hasta) +
        '. · Clic en un encabezado para ordenar.</p>';

      result.querySelectorAll('table.variation-table').forEach(enableVariationTableSort);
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

      const rows = defs
        .map(([label, key, money]) => {
          return (
            '<tr>' +
            '<td style="text-align:left"><strong>' +
            label +
            '</strong></td>' +
            '<td style="text-align:right">' +
            fmtNum(actual[key], money) +
            '</td>' +
            '<td class="col-group-start group-mes" style="text-align:right">' +
            fmtNum(mes[key], money) +
            '</td>' +
            diffCells(actual[key], mes[key], money) +
            '<td class="col-group-start group-anio" style="text-align:right">' +
            fmtNum(anio[key], money) +
            '</td>' +
            diffCells(actual[key], anio[key], money) +
            '</tr>'
          );
        })
        .join('');

      const generado = data.generado_en
        ? new Date(data.generado_en).toLocaleString('es-AR')
        : '—';

      let lineasHtml = '';
      const lineas = values.lineas || values.lineas_actuales || [];
      const tot = values.lineas_totales || null;

      if (lineas.length) {
        const rowLinea = (x, isTotal) => {
          const deltaOpsMes =
            x.delta_ops_mes != null
              ? x.delta_ops_mes
              : Number(x.operaciones || 0) - Number(x.operaciones_mes || 0);
          const deltaImpMes =
            x.delta_imp_mes != null
              ? x.delta_imp_mes
              : Number(x.importe_solicitado || 0) - Number(x.importe_mes || 0);
          const deltaOpsAnio =
            x.delta_ops_anio != null
              ? x.delta_ops_anio
              : Number(x.operaciones || 0) - Number(x.operaciones_anio || 0);
          const deltaImpAnio =
            x.delta_imp_anio != null
              ? x.delta_imp_anio
              : Number(x.importe_solicitado || 0) - Number(x.importe_anio || 0);

          return (
            '<tr class="' +
            (isTotal ? 'total-row' : '') +
            '">' +
            '<td style="text-align:left">' +
            String(x.linea || '').replace(/[<>&]/g, ' ') +
            '</td>' +
            '<td style="text-align:right">' +
            fmtNum(x.operaciones, false) +
            '</td>' +
            '<td style="text-align:right">' +
            fmtNum(x.importe_solicitado, true) +
            '</td>' +
            '<td class="col-group-start group-mes" style="text-align:right">' +
            fmtNum(x.operaciones_mes, false) +
            '</td>' +
            '<td class="group-mes" style="text-align:right">' +
            fmtNum(deltaOpsMes, false) +
            '</td>' +
            pctCell(x.delta_pct_ops_mes).replace('<td', '<td class="group-mes"') +
            '<td class="group-mes" style="text-align:right">' +
            fmtNum(x.importe_mes, true) +
            '</td>' +
            '<td class="group-mes" style="text-align:right">' +
            fmtNum(deltaImpMes, true) +
            '</td>' +
            pctCell(x.delta_pct_imp_mes).replace('<td', '<td class="group-mes"') +
            '<td class="col-group-start group-anio" style="text-align:right">' +
            fmtNum(x.operaciones_anio, false) +
            '</td>' +
            '<td class="group-anio" style="text-align:right">' +
            fmtNum(deltaOpsAnio, false) +
            '</td>' +
            pctCell(x.delta_pct_ops_anio).replace('<td', '<td class="group-anio"') +
            '<td class="group-anio" style="text-align:right">' +
            fmtNum(x.importe_anio, true) +
            '</td>' +
            '<td class="group-anio" style="text-align:right">' +
            fmtNum(deltaImpAnio, true) +
            '</td>' +
            pctCell(x.delta_pct_imp_anio).replace('<td', '<td class="group-anio"') +
            '</tr>'
          );
        };

        const bodyLineas =
          lineas.map((x) => rowLinea(x, false)).join('') +
          (tot ? rowLinea(tot, true) : '');

        lineasHtml =
          '<h4 style="margin:22px 0 10px;font-size:14px">Préstamos por línea · actual vs mes / año <span style="font-weight:400;color:#77818c">(misma altura de ciclo)</span></h4>' +
          '<p class="note" style="margin:-4px 0 10px">Cada bloque compara el período actual con el mismo tramo del mes y del año anterior. Clic en un encabezado para ordenar.</p>' +
          '<div style="overflow-x:auto"><table class="variation-table variation-lineas" style="min-width:1180px;font-size:12.5px">' +
          '<thead>' +
          '<tr class="col-group-row">' +
          '<th rowspan="2" style="text-align:left;vertical-align:bottom;min-width:140px">Línea</th>' +
          '<th colspan="2">Período actual</th>' +
          '<th colspan="6" class="col-group-start group-mes">Vs. mes anterior</th>' +
          '<th colspan="6" class="col-group-start group-anio">Vs. año anterior</th>' +
          '</tr>' +
          '<tr class="col-cols-row">' +
          '<th data-sort-column="1" title="Operaciones del período actual">Ops</th>' +
          '<th data-sort-column="2" title="Importe solicitado del período actual">Monto</th>' +
          '<th class="col-group-start group-mes" data-sort-column="3" title="Operaciones del mes anterior">Ops mes</th>' +
          '<th class="group-mes" data-sort-column="4" title="Diferencia de operaciones vs mes">Dif. ops</th>' +
          '<th class="group-mes" data-sort-column="5" title="Variación % de operaciones vs mes">Var. ops</th>' +
          '<th class="group-mes" data-sort-column="6" title="Importe del mes anterior">Monto mes</th>' +
          '<th class="group-mes" data-sort-column="7" title="Diferencia de importe vs mes">Dif. $</th>' +
          '<th class="group-mes" data-sort-column="8" title="Variación % de importe vs mes">Var. $</th>' +
          '<th class="col-group-start group-anio" data-sort-column="9" title="Operaciones del año anterior">Ops año</th>' +
          '<th class="group-anio" data-sort-column="10" title="Diferencia de operaciones vs año">Dif. ops</th>' +
          '<th class="group-anio" data-sort-column="11" title="Variación % de operaciones vs año">Var. ops</th>' +
          '<th class="group-anio" data-sort-column="12" title="Importe del año anterior">Monto año</th>' +
          '<th class="group-anio" data-sort-column="13" title="Diferencia de importe vs año">Dif. $</th>' +
          '<th class="group-anio" data-sort-column="14" title="Variación % de importe vs año">Var. $</th>' +
          '</tr>' +
          '</thead>' +
          '<tbody>' +
          bodyLineas +
          '</tbody></table></div>';
      }

      status.innerHTML =
        '<span class="variation-dot ready"></span><div><strong>Último cálculo: ' +
        generado +
        '</strong><p>Actual: ' +
        fechaAR(data.actual_desde) +
        ' al ' +
        fechaAR(data.actual_hasta) +
        ' · Comparaciones con igual cantidad de días del ciclo.</p></div>';

      result.innerHTML =
        '<div style="overflow-x:auto"><table class="variation-table" style="min-width:860px">' +
        '<thead>' +
        '<tr class="col-group-row">' +
        '<th rowspan="2" style="text-align:left;vertical-align:bottom">Indicador</th>' +
        '<th rowspan="2" style="text-align:right;vertical-align:bottom" data-sort-column="1" title="Valor del período actual">Actual</th>' +
        '<th colspan="3" class="col-group-start group-mes">Comparación vs. mes anterior</th>' +
        '<th colspan="3" class="col-group-start group-anio">Comparación vs. año anterior</th>' +
        '</tr>' +
        '<tr class="col-cols-row">' +
        '<th class="col-group-start group-mes" data-sort-column="2" title="Valor del mes anterior">Valor mes</th>' +
        '<th class="group-mes" data-sort-column="3" title="Actual menos mes anterior">Diferencia</th>' +
        '<th class="group-mes" data-sort-column="4" title="Variación porcentual vs mes">Var. %</th>' +
        '<th class="col-group-start group-anio" data-sort-column="5" title="Valor del año anterior">Valor año</th>' +
        '<th class="group-anio" data-sort-column="6" title="Actual menos año anterior">Diferencia</th>' +
        '<th class="group-anio" data-sort-column="7" title="Variación porcentual vs año">Var. %</th>' +
        '</tr>' +
        '</thead>' +
        '<tbody>' +
        rows +
        '</tbody></table></div>' +
        '<p class="note" style="margin-top:12px">Mes anterior: ' +
        fechaAR(data.mes_desde) +
        ' al ' +
        fechaAR(data.mes_hasta) +
        ' · Año anterior: ' +
        fechaAR(data.anio_desde) +
        ' al ' +
        fechaAR(data.anio_hasta) +
        '. · Clic en un encabezado para ordenar.</p>' +
        lineasHtml;

      result.querySelectorAll('table.variation-table').forEach(enableVariationTableSort);
    } catch (err) {
      result.innerHTML = '';
      status.innerHTML =
        '<span class="variation-dot pending"></span><div><strong>No se pudieron leer las variaciones</strong><p>' +
        String(err.message || err).replace(/[<>&]/g, ' ') +
        '</p></div>';
    }
  }

  function iniciar() {
    const refreshCompras = document.getElementById(
      'btn-refresh-variaciones-compras'
    );
    if (refreshCompras) {
      refreshCompras.addEventListener('click', cargarVariacionesCompras);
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
