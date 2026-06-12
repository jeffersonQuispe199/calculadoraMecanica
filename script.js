const AppMecanico = {
  cotizacion: { repuestos: [], gastos: [], marca: 'Chevrolet' },

  init() {
    document.getElementById('fecha-servicio').value = new Date().toISOString().split('T')[0];
    this.cargarConfiguraciones();
    this.vincularEventos();
    this.renderHerramientas();
    this.renderMisTrabajos();
    this.renderHistorial();
    this.inicializarTema();
    this.switchTab('cotizar', document.querySelector('[data-tab="cotizar"]'));
  },

  vincularEventos() {
    document.getElementById('app-tabs').addEventListener('click', (e) => {
      const tab = e.target.closest('.tab');
      if(tab) this.switchTab(tab.dataset.tab, tab);
    });

    document.getElementById('btn-theme').addEventListener('click', () => this.toggleTema());

    document.getElementById('marcas-selector').addEventListener('click', (e) => {
      const pill = e.target.closest('.marca-pill');
      if(pill) {
        document.querySelectorAll('.marca-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.cotizacion.marca = pill.dataset.marca;
      }
    });

    document.getElementById('horas').addEventListener('input', () => this.calcular());
    document.getElementById('margen').addEventListener('input', () => this.calcular());
    document.getElementById('doc-nota').addEventListener('change', () => this.calcular());
    document.getElementById('doc-factura').addEventListener('change', () => this.calcular());
    
    document.querySelectorAll('.calc-hora-input').forEach(i => i.addEventListener('input', () => this.calcHora()));

    document.getElementById('btn-add-repuesto').addEventListener('click', () => this.addRepuesto());
    document.getElementById('btn-add-gasto').addEventListener('click', () => this.addGasto());
    document.getElementById('btn-add-herramienta').addEventListener('click', () => this.addHerramienta());
    document.getElementById('btn-guardar-mi-trabajo').addEventListener('click', () => this.guardarMiTrabajo());
    document.getElementById('btn-guardar-presupuesto').addEventListener('click', () => this.guardarPresupuesto());
    document.getElementById('btn-generar-recibo').addEventListener('click', () => this.renderRecibo());
    document.getElementById('btn-volver-recibo').addEventListener('click', () => this.switchTab('cotizar'));
    document.getElementById('btn-imprimir-recibo').addEventListener('click', () => window.print());
    document.getElementById('btn-ir-mistrab').addEventListener('click', () => this.switchTab('mistrab'));
    document.getElementById('btn-limpiar-cotizacion').addEventListener('click', () => this.limpiarCotizacion());

    ['t-nombre', 't-mecanico', 't-telefono', 't-ruc'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => this.guardarConfiguraciones());
    });

    document.getElementById('tipo-trabajo').addEventListener('change', (e) => {
      if(e.target.value.startsWith('custom_')) {
        this.cargarOperacionCustom(parseInt(e.target.value.split('_')[1]));
      }
    });
  },

  switchTab(id, el) {
    // Apagar todos los paneles internos y externos
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    document.getElementById('panel-recibo').classList.remove('active');
    document.getElementById('main-app').classList.remove('hidden');

    if (id === 'recibo') {
      // Si vamos al recibo, ocultamos la app principal
      document.getElementById('main-app').classList.add('hidden');
      document.getElementById('panel-recibo').classList.add('active');
    } else {
      const tabElement = el || document.querySelector(`[data-tab="${id}"]`);
      if(tabElement) tabElement.classList.add('active');
      
      const panelElement = document.getElementById(`panel-${id}`);
      if(panelElement) panelElement.classList.add('active');
    }
  },

  inicializarTema() {
    const temaGuardado = localStorage.getItem('mec_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', temaGuardado);
    this.actualizarIconoTema(temaGuardado);
  },

  toggleTema() {
    const temaActual = document.documentElement.getAttribute('data-theme');
    const nuevoTema = temaActual === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', nuevoTema);
    localStorage.setItem('mec_theme', nuevoTema);
    this.actualizarIconoTema(nuevoTema);
  },

  actualizarIconoTema(tema) {
    const icono = document.querySelector('#btn-theme i');
    if (!icono) return;
    icono.className = tema === 'light' ? 'ti ti-moon' : 'ti ti-sun';
  },

  calcHora() {
    const alq = parseFloat(document.getElementById('h-alquiler').value)||0;
    const ser = parseFloat(document.getElementById('h-servicios').value)||0;
    const her = parseFloat(document.getElementById('h-herramientas').value)||0;
    const sueld = parseFloat(document.getElementById('h-sueldo').value)||0;
    const dias = parseFloat(document.getElementById('h-dias').value)||24;
    const hpd = parseFloat(document.getElementById('h-hpd').value)||6;

    const horasMes = dias * hpd;
    const gastosTotales = alq + ser + her + sueld;
    const costoHora = horasMes > 0 ? (gastosTotales / horasMes) : 0;

    document.getElementById('h-total-horas').innerText = horasMes;
    document.getElementById('h-gastos-total').innerText = `$${gastosTotales.toFixed(2)}`;
    document.getElementById('h-por-hora').innerText = `$${costoHora.toFixed(2)}`;
    this.calcular();
  },

  calcular() {
    const costoHoraTaller = parseFloat(document.getElementById('h-por-hora').innerText.replace('$', '')) || 15;
    const horas = parseFloat(document.getElementById('horas').value)||0;
    const margenPorcentaje = parseFloat(document.getElementById('margen').value)||0;
    document.getElementById('margen-val').innerText = `${margenPorcentaje}%`;

    const manoObraBase = horas * costoHoraTaller;
    const margenManoObra = manoObraBase * (margenPorcentaje / 100);
    const manoObraTotal = manoObraBase + margenManoObra;

    const totalRepuestos = this.cotizacion.repuestos.reduce((s, r) => s + r.venta, 0);
    const totalInsumos = this.cotizacion.gastos.reduce((s, g) => s + g.costo, 0);

    const subtotal = manoObraTotal + totalRepuestos + totalInsumos;
    let iva = 0;

    if(document.getElementById('doc-factura').checked) {
      iva = subtotal * 0.15;
      document.getElementById('r-iva-row').classList.remove('hidden');
    } else {
      document.getElementById('r-iva-row').classList.add('hidden');
    }

    const totalFinal = subtotal + iva;
    const gananciaNeta = margenManoObra + this.cotizacion.repuestos.reduce((s, r) => s + (r.venta - r.costo), 0);

    document.getElementById('r-mano').innerText = `$${manoObraBase.toFixed(2)}`;
    document.getElementById('r-margen').innerText = `$${margenManoObra.toFixed(2)}`;
    document.getElementById('r-rep-venta').innerText = `$${totalRepuestos.toFixed(2)}`;
    document.getElementById('r-gas').innerText = `$${totalInsumos.toFixed(2)}`;
    document.getElementById('r-iva').innerText = `$${iva.toFixed(2)}`;
    document.getElementById('r-total').innerText = `$${totalFinal.toFixed(2)}`;
    document.getElementById('r-ganancia').innerText = `$${gananciaNeta.toFixed(2)}`;
  },

  addRepuesto() {
    const n = document.getElementById('rep-nombre').value.trim();
    const c = parseFloat(document.getElementById('rep-costo').value)||0;
    const v = parseFloat(document.getElementById('rep-venta').value)||0;
    if(!n) return;
    this.cotizacion.repuestos.push({ id: Date.now(), nombre: n, costo: c, venta: v });
    document.getElementById('rep-nombre').value = '';
    document.getElementById('rep-costo').value = '';
    document.getElementById('rep-venta').value = '';
    this.renderListas();
  },

  removeRepuesto(id) { 
    this.cotizacion.repuestos = this.cotizacion.repuestos.filter(r=>r.id !== id); 
    this.renderListas(); 
  },

  addGasto() {
    const n = document.getElementById('gasto-nombre').value.trim();
    const c = parseFloat(document.getElementById('gasto-costo').value)||0;
    if(!n) return;
    this.cotizacion.gastos.push({ id: Date.now(), nombre: n, costo: c });
    document.getElementById('gasto-nombre').value = '';
    document.getElementById('gasto-costo').value = '';
    this.renderListas();
  },

  removeGasto(id) { 
    this.cotizacion.gastos = this.cotizacion.gastos.filter(g=>g.id !== id); 
    this.renderListas(); 
  },

  renderListas() {
    const rL = document.getElementById('repuestos-lista');
    if(this.cotizacion.repuestos.length > 0) {
      rL.classList.remove('hidden');
      rL.innerHTML = this.cotizacion.repuestos.map(r => `
        <div class="item-row">
          <span class="item-name">${r.nombre} <span class="item-sub">(Costo: $${r.costo})</span></span>
          <span class="item-amt">$${r.venta.toFixed(2)}</span>
          <button class="btn danger" onclick="AppMecanico.removeRepuesto(${r.id})"><i class="ti ti-trash"></i></button>
        </div>
      `).join('');
    } else rL.classList.add('hidden');

    const gL = document.getElementById('gastos-lista');
    if(this.cotizacion.gastos.length > 0) {
      gL.classList.remove('hidden');
      gL.innerHTML = this.cotizacion.gastos.map(g => `
        <div class="item-row">
          <span class="item-name">${g.nombre}</span>
          <span class="item-amt">$${g.costo.toFixed(2)}</span>
          <button class="btn danger" onclick="AppMecanico.removeGasto(${g.id})"><i class="ti ti-trash"></i></button>
        </div>
      `).join('');
    } else gL.classList.add('hidden');
    
    this.calcular();
  },

  addHerramienta() {
    const n = document.getElementById('her-nombre').value.trim();
    const c = parseFloat(document.getElementById('her-costo').value)||0;
    const v = parseInt(document.getElementById('her-vida').value)||60;
    if(!n || c<=0) return;
    const h = JSON.parse(localStorage.getItem('mec_her'))||[];
    h.push({id: Date.now(), nombre: n, costo: c, meses: v});
    localStorage.setItem('mec_her', JSON.stringify(h));
    document.getElementById('her-nombre').value = '';
    document.getElementById('her-costo').value = '';
    this.renderHerramientas();
  },

  removeHerramienta(id) {
    let h = JSON.parse(localStorage.getItem('mec_her'))||[];
    h = h.filter(x=>x.id !== id);
    localStorage.setItem('mec_her', JSON.stringify(h));
    this.renderHerramientas();
  },

  renderHerramientas() {
    const h = JSON.parse(localStorage.getItem('mec_her'))||[];
    let depTotal = 0;
    const list = document.getElementById('herramientas-lista');
    if(list) {
      list.innerHTML = h.map(x => {
        const dep = x.costo / x.meses;
        depTotal += dep;
        return `
          <div class="item-row">
            <span class="item-name">${x.nombre} <span class="item-sub">($${x.costo})</span></span>
            <span class="item-amt" style="color:#f59e0b">$${dep.toFixed(2)}/mes</span>
            <button class="btn danger" onclick="AppMecanico.removeHerramienta(${x.id})"><i class="ti ti-trash"></i></button>
          </div>
        `;
      }).join('');
    }
    document.getElementById('h-herramientas').value = depTotal.toFixed(2);
    this.calcHora();
  },

  guardarMiTrabajo() {
    const n = document.getElementById('mt-nombre').value.trim();
    const h = parseFloat(document.getElementById('mt-horas').value)||1;
    if(!n) return;
    const t = JSON.parse(localStorage.getItem('mec_ops'))||[];
    t.push({nombre: n, horas: h});
    localStorage.setItem('mec_ops', JSON.stringify(t));
    document.getElementById('mt-nombre').value = '';
    document.getElementById('mt-horas').value = '';
    this.renderMisTrabajos();
  },

  removeMiTrabajo(i) {
    const t = JSON.parse(localStorage.getItem('mec_ops'))||[];
    t.splice(i, 1);
    localStorage.setItem('mec_ops', JSON.stringify(t));
    this.renderMisTrabajos();
  },

  renderMisTrabajos() {
    const t = JSON.parse(localStorage.getItem('mec_ops'))||[];
    const selectOpt = document.getElementById('optgroup-custom');
    const listMt = document.getElementById('mt-lista');
    if(selectOpt) selectOpt.innerHTML = t.map((x,i) => `<option value="custom_${i}">⭐ ${x.nombre} (${x.horas}h)</option>`).join('');
    if(listMt) {
      listMt.innerHTML = t.map((x,i) => `
        <div class="item-row">
          <span class="item-name"><strong>${x.nombre}</strong> <span class="item-sub">(${x.horas} Horas)</span></span>
          <button class="btn danger" onclick="AppMecanico.removeMiTrabajo(${i})"><i class="ti ti-trash"></i></button>
        </div>
      `).join('');
    }
  },

  cargarOperacionCustom(i) {
    const t = JSON.parse(localStorage.getItem('mec_ops'))||[];
    if(t[i]) document.getElementById('horas').value = t[i].horas;
    this.calcular();
  },

  guardarPresupuesto() {
    const total = parseFloat(document.getElementById('r-total').innerText.replace('$', ''))||0;
    const gan = parseFloat(document.getElementById('r-ganancia').innerText.replace('$', ''))||0;
    if(total <= 0) return alert('No hay valores para almacenar.');

    const h = JSON.parse(localStorage.getItem('mec_hist'))||[];
    h.unshift({
      id: Date.now(),
      fecha: document.getElementById('fecha-servicio').value,
      marca: this.cotizacion.marca,
      modelo: document.getElementById('vehiculo-modelo').value || 'Modelo General',
      total: total,
      ganancia: gan
    });
    localStorage.setItem('mec_hist', JSON.stringify(h));
    this.renderHistorial();
    alert('Presupuesto guardado exitosamente.');
  },

  renderHistorial() {
    const h = JSON.parse(localStorage.getItem('mec_hist'))||[];
    document.querySelectorAll('#hist-count').forEach(el => el.innerText = h.length);
    document.getElementById('hist-facturado').innerText = `$${h.reduce((s,x)=>s+x.total,0).toFixed(2)}`;
    document.getElementById('hist-ganancia').innerText = `$${h.reduce((s,x)=>s+x.ganancia,0).toFixed(2)}`;

    document.getElementById('historial-lista').innerHTML = h.map(x => `
      <div class="item-row" style="background:var(--card-bg); margin-bottom:6px; border-radius:10px;">
        <span class="item-name"><strong>${x.marca} ${x.modelo}</strong><br><span class="item-sub">${x.fecha}</span></span>
        <span class="item-amt">$${x.total.toFixed(2)}</span>
      </div>
    `).join('');
  },

  renderRecibo() {
    const tN = document.getElementById('t-nombre').value || 'Mi Taller Automotriz';
    const tM = document.getElementById('t-mecanico').value || 'Técnico Especialista';
    const cN = document.getElementById('c-nombre').value || 'Cliente Registrado';
    const mod = document.getElementById('vehiculo-modelo').value || 'S/M';
    const obs = document.getElementById('observaciones').value.trim();
    
    let html = `
      <div style="border-bottom:2px solid #000; padding-bottom:10px; margin-bottom:15px; display:flex; justify-content:space-between; color:#000000;">
        <div>
          <h2 style="font-size:20px; text-transform:uppercase; color:#0f172a; margin:0;">${tN}</h2>
          <p style="color:#475569; margin:4px 0 0 0;">Responsable: ${tM} | Telf: ${document.getElementById('t-telefono').value}</p>
          <p style="color:#475569; margin:2px 0 0 0;">RUC: ${document.getElementById('t-ruc').value}</p>
        </div>
        <div style="text-align:right; color:#0f172a;">
          <h3 style="margin:0; font-size:16px;">ORDEN DE SERVICIO</h3>
          <p style="color:#475569; margin:4px 0 0 0;">Fecha: ${document.getElementById('fecha-servicio').value}</p>
        </div>
      </div>
      <p style="color:#0f172a; margin:5px 0;"><strong>Cliente:</strong> ${cN} | <strong>Cédula/RUC:</strong> ${document.getElementById('c-cedula').value}</p>
      <p style="color:#0f172a; margin:5px 0;"><strong>Vehículo:</strong> ${this.cotizacion.marca} ${mod}</p>
    `;

    if(obs) {
      html += `<p style="color:#0f172a; margin:8px 0; padding:8px; background:#f8fafc; border-left:3px solid #cbd5e1;"><strong>Diagnóstico / Observaciones:</strong> ${obs}</p>`;
    }

    html += `
      <table style="width:100%; margin-top:15px; border-collapse:collapse; font-size:12px; color:#0f172a;">
        <thead>
          <tr style="background:#f2f2f2;"><th style="padding:6px; text-align:left; border:1px solid #cbd5e1;">Detalle</th><th style="padding:6px; text-align:right; border:1px solid #cbd5e1;">Total</th></tr>
        </thead>
        <tbody>
          <tr><td style="padding:6px; border:1px solid #cbd5e1;">Mano de Obra Certificada</td><td style="padding:6px; text-align:right; border:1px solid #cbd5e1;">${document.getElementById('r-mano').innerText}</td></tr>
          <tr><td style="padding:6px; border:1px solid #cbd5e1;">Ajuste operabilidad e imprevistos</td><td style="padding:6px; text-align:right; border:1px solid #cbd5e1;">${document.getElementById('r-margen').innerText}</td></tr>
    `;

    this.cotizacion.repuestos.forEach(r => {
      html += `<tr><td style="padding:6px; border:1px solid #cbd5e1;">${r.nombre} (Repuesto)</td><td style="padding:6px; text-align:right; border:1px solid #cbd5e1;">$${r.venta.toFixed(2)}</td></tr>`;
    });
    this.cotizacion.gastos.forEach(g => {
      html += `<tr><td style="padding:6px; border:1px solid #cbd5e1;">${g.nombre} (Insumo técnico)</td><td style="padding:6px; text-align:right; border:1px solid #cbd5e1;">$${g.costo.toFixed(2)}</td></tr>`;
    });

    html += `
        </tbody>
      </table>
      <div style="margin-top:15px; border-top:2px solid #000; padding-top:10px; text-align:right; font-size:14px; color:#0f172a;">
        <p style="margin:0;"><strong>Total Neto a Pagar: ${document.getElementById('r-total').innerText}</strong></p>
      </div>
    `;
    document.getElementById('recibo-preview').innerHTML = html;
    this.switchTab('recibo');
  },

  limpiarCotizacion() {
    if(!confirm('¿Desea vaciar el cotizador?')) return;
    this.cotizacion.repuestos = [];
    this.cotizacion.gastos = [];
    document.getElementById('vehiculo-modelo').value = '';
    document.getElementById('horas').value = 2;
    document.getElementById('tipo-trabajo').value = '';
    document.getElementById('observaciones').value = '';
    this.renderListas();
  },

  guardarConfiguraciones() { AppMecanico.guardarDatosTaller(); },
  cargarConfiguraciones() { AppMecanico.cargarDatosTaller(); },
  
  guardarDatosTaller() {
    const c = {
      n: document.getElementById('t-nombre').value,
      m: document.getElementById('t-mecanico').value,
      t: document.getElementById('t-telefono').value,
      r: document.getElementById('t-ruc').value
    };
    localStorage.setItem('mec_conf', JSON.stringify(c));
  },
  
  cargarDatosTaller() {
    const c = JSON.parse(localStorage.getItem('mec_conf'));
    if(!c) return;
    document.getElementById('t-nombre').value = c.n||'' ;
    document.getElementById('t-mecanico').value = c.m||'' ;
    document.getElementById('t-telefono').value = c.t||'' ;
    document.getElementById('t-ruc').value = c.r||'' ;
  }
};

document.addEventListener('DOMContentLoaded', () => AppMecanico.init());