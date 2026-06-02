const AppMecanico = {
  cotizacion: { repuestos: [], gastos: [], marca: 'Chevrolet' },

  init() {
    // Inicializar fecha actual de forma automática
    document.getElementById('fecha-servicio').value = new Date().toISOString().split('T')[0];
    this.cargarConfiguraciones();
    this.vincularEventos();
    this.renderHerramientas();
    this.renderMisTrabajos();
    this.renderHistorial();
    this.activarEfecto3D();
  },

  vincularEventos() {
    // Control de Navegación por Pestañas
    document.getElementById('app-tabs').addEventListener('click', (e) => {
      const tab = e.target.closest('.tab');
      if(tab) this.switchTab(tab.dataset.tab, tab);
    });

    // Filtros Rápidos de Marcas
    document.getElementById('marcas-selector').addEventListener('click', (e) => {
      const pill = e.target.closest('.marca-pill');
      if(pill) {
        document.querySelectorAll('.marca-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.cotizacion.marca = pill.dataset.marca;
      }
    });

    // Eventos de cambios matemáticos en tiempo real
    document.getElementById('horas').addEventListener('input', () => this.calcular());
    document.getElementById('margen').addEventListener('input', () => this.calcular());
    document.getElementById('doc-nota').addEventListener('change', () => this.calcular());
    document.getElementById('doc-factura').addEventListener('change', () => this.calcular());
    
    document.querySelectorAll('.calc-hora-input').forEach(i => i.addEventListener('input', () => this.calcHora()));
    document.querySelectorAll('.taller-input').forEach(i => i.addEventListener('input', () => this.guardarConfiguraciones()));

    // Botones de acción directos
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

    document.getElementById('tipo-trabajo').addEventListener('change', (e) => {
      if(e.target.value.startsWith('custom_')) {
        this.cargarOperacionCustom(parseInt(e.target.value.split('_')[1]));
      }
    });
  },

  switchTab(id, el) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    if(el) el.classList.add('active');
    document.getElementById(`panel-${id}`).classList.add('active');
  },

  /* --- DINÁMICA DE MOVIMIENTO INTERACTIVO 3D --- */
  activarEfecto3D() {
    const appContainer = document.getElementById('main-app');
    document.body.addEventListener('mousemove', (e) => {
      if(window.innerWidth < 768) return; // Desactivado en celulares para mejorar rendimiento táctil
      const x = (window.innerWidth / 2 - e.clientX) / 45;
      const y = (window.innerHeight / 2 - e.clientY) / 45;
      appContainer.style.transform = `rotateY(${-x}deg) rotateX(${y}deg)`;
    });
  },

  /* --- CÁLCULOS MATEMÁTICOS DE COSTOS OPERATIVOS --- */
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
      iva = subtotal * 0.15; // IVA 15% Ecuador 2026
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

  /* --- CONTROL DE INVENTARIO Y ENTRADAS (MATRICES INTERNAS) --- */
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

  /* --- AMORTIZACIÓN MENSUAL DE MAQUINARIAS --- */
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
    document.getElementById('h-herramientas').value = depTotal.toFixed(2);
    this.calcHora();
  },

  /* --- OPERACIONES PERSONALIZADAS (PLANTILLAS) --- */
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
    document.getElementById('optgroup-custom').innerHTML = t.map((x,i) => `<option value="custom_${i}">⭐ ${x.nombre} (${x.horas}h)</option>`).join('');
    document.getElementById('mt-lista').innerHTML = t.map((x,i) => `
      <div class="item-row">
        <span class="item-name"><strong>${x.nombre}</strong> <span class="item-sub">(${x.horas} Horas)</span></span>
        <button class="btn danger" onclick="AppMecanico.removeMiTrabajo(${i})"><i class="ti ti-trash"></i></button>
      </div>
    `).join('');
  },

  cargarOperacionCustom(i) {
    const t = JSON.parse(localStorage.getItem('mec_ops'))||[];
    if(t[i]) document.getElementById('horas').value = t[i].horas;
    this.calcular();
  },

  /* --- BITÁCORA E HISTORIAL GLOBAL --- */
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
    document.getElementById('hist-count').innerText = h.length;
    document.getElementById('hist-facturado').innerText = `$${h.reduce((s,x)=>s+x.total,0).toFixed(2)}`;
    document.getElementById('hist-ganancia').innerText = `$${h.reduce((s,x)=>s+x.ganancia,0).toFixed(2)}`;

    document.getElementById('historial-lista').innerHTML = h.map(x => `
      <div class="item-row" style="background:var(--card-bg); margin-bottom:6px; border-radius:10px;">
        <span class="item-name"><strong>${x.marca} ${x.modelo}</strong><br><span class="item-sub">${x.fecha}</span></span>
        <span class="item-amt">$${x.total.toFixed(2)}</span>
      </div>
    `).join('');
  },

  /* --- GENERACIÓN ESTRUCTURA IMPRESIÓN PROFORMA --- */
  renderRecibo() {
    const tN = document.getElementById('t-nombre').value || 'Mi Taller Automotriz';
    const tM = document.getElementById('t-mecanico').value || 'Técnico Especialista';
    const cN = document.getElementById('c-nombre').value || 'Cliente Registrado';
    const mod = document.getElementById('vehiculo-modelo').value || 'S/M';
    
    let html = `
      <div style="border-bottom:2px solid #000; padding-bottom:10px; margin-bottom:15px; display:flex; justify-content:between;">
        <div>
          <h2 style="font-size:20px; text-transform:uppercase;">${tN}</h2>
          <p>Responsable: ${tM} | Telf: ${document.getElementById('t-telefono').value}</p>
        </div>
        <div style="text-align:right;">
          <h3>ORDEN DE SERVICIO</h3>
          <p>Fecha: ${document.getElementById('fecha-servicio').value}</p>
        </div>
      </div>
      <p><strong>Cliente:</strong> ${cN} | <strong>Cédula/RUC:</strong> ${document.getElementById('c-cedula').value}</p>
      <p><strong>Vehículo:</strong> ${this.cotizacion.marca} ${mod}</p>
      
      <table style="width:100%; margin-top:15px; border-collapse:collapse; font-size:12px;">
        <thead>
          <tr style="background:#f2f2f2;"><th style="padding:6px; text-align:left;">Detalle</th><th style="padding:6px; text-align:right;">Total</th></tr>
        </thead>
        <tbody>
          <tr><td style="padding:6px;">Mano de Obra Certificada</td><td style="padding:6px; text-align:right;">${document.getElementById('r-mano').innerText}</td></tr>
          <tr><td style="padding:6px;">Ajuste operabilidad e imprevistos</td><td style="padding:6px; text-align:right;">${document.getElementById('r-margen').innerText}</td></tr>
    `;

    this.cotizacion.repuestos.forEach(r => {
      html += `<tr><td style="padding:6px;">${r.nombre} (Repuesto)</td><td style="padding:6px; text-align:right;">$${r.venta.toFixed(2)}</td></tr>`;
    });
    this.cotizacion.gastos.forEach(g => {
      html += `<tr><td style="padding:6px;">${g.nombre} (Insumo técnico)</td><td style="padding:6px; text-align:right;">$${g.costo.toFixed(2)}</td></tr>`;
    });

    html += `
        </tbody>
      </table>
      <div style="margin-top:15px; border-top:1px solid #000; padding-top:10px; text-align:right; font-size:14px;">
        <p><strong>Total Neto a Pagar: ${document.getElementById('r-total').innerText}</strong></p>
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
    document.getElementById('t-nombre').value = c.n||'';
    document.getElementById('t-mecanico').value = c.m||'';
    document.getElementById('t-telefono').value = c.t||'';
    document.getElementById('t-ruc').value = c.r||'';
  }
};

// Disparador del ciclo de vida
document.addEventListener('DOMContentLoaded', () => AppMecanico.init());