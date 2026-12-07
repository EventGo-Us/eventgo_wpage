// Lógica simple para el contador del carrito
if (typeof trd !== 'function') {
    window.trd = function(id, fallback = '') {
        return (typeof TRADUCCIONES_GENERAL !== 'undefined' && TRADUCCIONES_GENERAL && TRADUCCIONES_GENERAL[id])
            ? TRADUCCIONES_GENERAL[id]
            : fallback;
    };
}

// let itemCount = 0;
const cartCountElement = document.getElementById('cartCount');

document.addEventListener('DOMContentLoaded', function() {
    const blackoutRanges = typeof BLACKOUT_DATES !== 'undefined' && Array.isArray(BLACKOUT_DATES)
        ? BLACKOUT_DATES.filter(range => range && range.from && range.to)
        : [];

    // SECCION DE CALENDARIO 
    const fp = flatpickr("#calendarioRango", {
        mode: "range",
        inline: true,
        locale: "es",
        minDate: "today",
        disable: [date => {
            const fecha = [
                date.getFullYear(),
                String(date.getMonth() + 1).padStart(2, '0'),
                String(date.getDate()).padStart(2, '0')
            ].join('-');

            return blackoutRanges.some(range => fecha >= range.from && fecha <= range.to);
        }],
        dateFormat: "Y-m-d"
    });

    const hInicio = document.getElementById('hInicio');
    const hFin = document.getElementById('hFin');

    // 2. Llenar selectores con etiquetas AM/PM pero valores en 24h
    function llenarHoras() {
        for (let i = 0; i < 24; i++) {
            let valor24 = i.toString().padStart(2, '0') + ":00";
            let ampm = i >= 12 ? 'PM' : 'AM';
            let h12 = i % 12 || 12;
            let label = `${h12}:00 ${ampm}`;
            
            hInicio.innerHTML += `<option value="${valor24}">${label}</option>`;
            hFin.innerHTML += `<option value="${valor24}">${label}</option>`;
        }
    }
    llenarHoras();

    // 3. Sugerencia de +8 horas
    hInicio.addEventListener('change', function() {
        let h = parseInt(this.value.split(':')[0]);
        let nuevaH = (h + 8) % 24;
        hFin.value = nuevaH.toString().padStart(2, '0') + ":00";
    });

    // 4. Confirmar y formatear para datetime-local
    document.getElementById('btnConfirmar').addEventListener('click', function() {
        const fechas = fp.selectedDates;
        
        if (fechas.length < 1) {
            lanzarAlerta(trd(1, "Por favor seleccione una fecha"), 'warning');
            return;
        }
/*
        if (fechas.length === 1) {

            const f1 = fechas[0].toLocaleDateString('sv-SE'); // sv-SE devuelve YYYY-MM-DD
            const f2 = fechas[0].toLocaleDateString('sv-SE');

            // Los inputs datetime-local requieren el formato: YYYY-MM-DDTHH:mm
            document.getElementById('fechahorainicio').value = `${f1}T${hInicio.value}`;
            document.getElementById('fechahorafin').value = `${f2}T${hFin.value}`;            

        }
        else{
        // Formato ISO local: YYYY-MM-DD
            const f1 = fechas[0].toLocaleDateString('sv-SE'); // sv-SE devuelve YYYY-MM-DD
            const f2 = fechas[1].toLocaleDateString('sv-SE');

            // Los inputs datetime-local requieren el formato: YYYY-MM-DDTHH:mm
            document.getElementById('fechahorainicio').value = `${f1}T${hInicio.value}`;
            document.getElementById('fechahorafin').value = `${f2}T${hFin.value}`;
        }
*/            
        bootstrap.Modal.getInstance(document.getElementById('modalReserva')).hide();
    });

$(document).ready(function() {


    // 2. Al dar clic en el icono pequeño (Reabrir)
    $('#btnReabrirCalendario').on('click', function() {
        if ($('#contenedorCalendario').is(':visible')) {
            // Si está visible, lo oculta y muestra el resumen
            $('#contenedorCalendario').slideUp(400, function() {
                $('#resumenFecha').fadeIn(300);
            });
        } else {
            // Si está oculto, muestra el calendario y oculta el resumen
            $('#resumenFecha').fadeOut(300, function() {
                $('#contenedorCalendario').slideDown(400);
            });
        }
    });

    // Quitar error del input al escribir
    $('#calendarioRango').on('change', function() {
        $(this).removeClass('is-invalid');
    });

    limpiarCarritoSiPeriodoVencido();
    setearComponentesCabecera();
    
    renderizarCarrito()

    // Opcional: Si cambian las horas después de seleccionar fecha, actualizar cabecera
    $('#hInicio, #hFin').on('change', function() {
        const fechaActual = $('#textoFechaRango').text();
        const cOde = $('#CUPON').val();
        const tYpe = $('#TIPOCUPON').val();
        const vAl = $('#DESCUENTO').val();            
        if(fechaActual !== "-- / -- / --") {
            guardarCabecera(fechaActual, $('#hInicio').val(), $('#hFin').val(),cOde,tYpe,vAl);
        }
    });    



    var $target = $("#EmailMessage");

    // Validamos si el ID existe en la página
    if ($target.length > 0) {
        $('html, body').animate({
            scrollTop: $target.offset().top
        }, 800);
    }
    
    //pintarLogCarrito();

    validarRangoFecha()


});    

    // Valores iniciales
    hInicio.value = "08:00";
    hInicio.dispatchEvent(new Event('change'));



});

function cart_update(items){
    
    let carrito = obtenerCarrito();
    items.forEach(product => {
        //alert(product.id)
        const existe = carrito.find(item => item.id === product.id);
        if (existe) {
            existe.precio = product.precio;
            existe.existencia = product.existencia;
        }
    });
    guardarCarrito(carrito);    
}


const STORAGE_KEY = 'ds_jumper_cart';

// 1. LA BASE: Leer directamente del LocalStorage (Nivel 0)
function obtenerDatosRaw() {
    const datos = localStorage.getItem(STORAGE_KEY);
    const estructuraInicial = { 
        items: [], 
        cabecera: { fecha: "", hInicio: "", hFin: "" },
        cupon: { code:"", type:"", val:"" } // Estructura por defecto
    };

    if (!datos) return estructuraInicial;

    try {
        const parsed = JSON.parse(datos);
        // Mezclamos con la estructura inicial para asegurar que cabecera exista
        return { ...estructuraInicial, ...parsed };
    } catch (e) {
        return estructuraInicial;
    }
}

function limpiarCarritoSiPeriodoVencido() {
    const cabecera = obtenerDatosRaw().cabecera || {};
    const fechas = String(cabecera.fecha || '').match(/\d{4}-\d{2}-\d{2}/g);

    if (!fechas || fechas.length === 0) return;

    const [year, month, day] = fechas[fechas.length - 1].split('-').map(Number);
    const fechaFin = new Date(year, month - 1, day);

    if (
        fechaFin.getFullYear() !== year ||
        fechaFin.getMonth() !== month - 1 ||
        fechaFin.getDate() !== day
    ) return;

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    if (fechaFin < hoy) {
        localStorage.removeItem(STORAGE_KEY);
    }
}

// 2. OBTENER ITEMS: Extrae solo el arreglo de productos
function obtenerCarrito() {
    const data = obtenerDatosRaw();
    return data.items || []; 
}

// 3. OBTENER CABECERA: Extrae solo el objeto de fechas/horas
function obtenerCabecera() {
    const data = obtenerDatosRaw();
    return data.cabecera || { fecha: "", hInicio: "", hFin: "" };
}

// 4. GUARDAR CARRITO (Actualiza solo productos, mantiene cabecera)
function guardarCarrito(nuevosItems) {
    let data = obtenerDatosRaw();
    data.items = nuevosItems;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    renderizarCarrito(); // Solo llama a la UI
    //pintarLogCarrito();

}

// 5. GUARDAR CABECERA (Actualiza periodo, mantiene productos)
function guardarCabecera(fecha, hInicio, hFin) {
    let data = obtenerDatosRaw();
    data.cabecera = {
        fecha: fecha,
        hInicio: hInicio,
        hFin: hFin
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function validar_cupon(){
    const valor = $('#cupon').val().trim();
    if (valor !=""){
        const datos = {
            IdCupon: valor,
        };

        $.ajax({
            url: url_api+'validate_coupon',
            type: 'POST',
            contentType: 'application/json',
            data: JSON.stringify(datos),
            headers: {
                'Authorization': 'Bearer ' + token,
                'X-ID-CLIENT': id_client
            },
            success: function(response) {
                if (response.status != 'error'){
                    lanzarAlerta(response.Message, 'success');

                $('#CUPON').val(response.code);
                $('#TIPOCUPON').val(response.type);
                $('#DESCUENTO').val(response.val);                    

                guardarCupon(response.code,response.type,response.val)
                
                let STotal = $('#checkout_subtotal').text();
                STotal = STotal.replace("$", "");
                $('#chEtiquetaCupon').text("Descuento ( "+response.code+" )")

                let Descuento = $('#chDescuento').text();
                Descuento = Descuento.replace("$", "");
                if (response.type == 'amount'){
                    Descuento = response.val * 1;
                }
                else{
                    Descuento = STotal * ( response.val / 100 );
                }

                $('#chDescuento').text(`$${Descuento.toFixed(2)}`)

                let TarjetaRegalo = $('#chTarjetaRegalo').text();
                TarjetaRegalo = TarjetaRegalo.replace("$", "");                

                let Total = $('#checkout_total').text();
                //Total = Total.replace("$", "");
                Total = STotal - Descuento - TarjetaRegalo;
                $('#checkout_total').text(`$${Total.toFixed(2)}`)                    


                }
                else{
                    lanzarAlerta(response.Message, 'error');
                }




            },
            error: function(xhr, status, error) {
                lanzarAlerta(response.Message, 'error');
                //console.error('Error:', error);
                //mostrarError('Error al revalidar el carrito');
            }
        });    
    }
    else{
        lanzarAlerta(trd(3, "Por favor seleccione una fecha"), 'warning');
    }
}


function guardarCupon(code,type,val) {
    let data = obtenerDatosRaw();
    data.cupon = {
        code: code, 
        type: type, 
        val: val 
    };
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    
    animarCarritoConMensaje(trd(21, "Cupón aplicado"));
    renderizarCarrito();
    //pintarLogCarrito();
}

// --- 2. AGREGAR ELEMENTO ---
function agregarAlCarrito(producto,cantidad) {
    let carrito = obtenerCarrito();
    
    // Verificar si ya existe para solo sumar cantidad
    const existe = carrito.find(item => item.id === producto.id);
    if (existe) {
        existe.cantidad += cantidad;
    } else {
        producto.cantidad = cantidad;
        carrito.push(producto);
    }
    guardarCarrito(carrito);

    animarCarritoConMensaje(trd(20, "Producto agregado al carrito"));

}

function animarCarritoConMensaje(producto) {
    // Crear elemento de notificación
    const notificacion = document.createElement('div');
    notificacion.textContent = `✓ ${producto} !!`;
    notificacion.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ffffff;
        color: black;
        padding: 10px 20px;
        border-radius: 5px;
        z-index: 9999;
        opacity: 0;
        transform: translateY(-20px);
        transition: all 0.3s ease;
    `;
    
    document.body.appendChild(notificacion);
    
    // Animar entrada
    setTimeout(() => {
        notificacion.style.opacity = '1';
        notificacion.style.transform = 'translateY(0)';
    }, 100);
    
    // Animar el carrito
    const cartIcon = document.querySelector('#cartIcon i');
    cartIcon.style.transform = 'scale(1.2)';
    cartIcon.style.transition = 'transform 0.2s ease';
    
    setTimeout(() => {
        cartIcon.style.transform = 'scale(1)';
    }, 200);
    
    // Remover notificación
    setTimeout(() => {
        notificacion.style.opacity = '0';
        notificacion.style.transform = 'translateY(-20px)';
        setTimeout(() => {
            document.body.removeChild(notificacion);
        }, 300);
    }, 2000);
}

function agregarExtraAItem(itemId, itemRl,Name,Price,Image,Url,Quantity,grupoExclusivo = null) {


    const extra = {
        id: itemRl, // ID único de tu base de datos (MySQL)
        nombre: Name,
        precio: Price,
        imagen: Image,
        url: Url,
        cantidad: 1,
        existencia: Quantity,
        subtotal: Price * 1,
        ...(grupoExclusivo ? { grupo: grupoExclusivo } : {})
    };    

    
    let carrito = obtenerCarrito();

    const item = carrito.find(p => String(p.id) === String(itemId));
    
    if (item) {

        if (!item.adicionales) item.adicionales = [];
        
        const existeExtra = item.adicionales.find(a => String(a.id) === String(extra.id));
        
        if (!existeExtra) {

            if (grupoExclusivo) {
                item.adicionales = item.adicionales.filter(a => a.grupo !== grupoExclusivo);
            }
            
            item.adicionales.push(extra);
            // GuardarCarrito ya se encarga de actualizar LocalStorage y refrescar la UI
            guardarCarrito(carrito); 

            animarCarritoConMensaje(trd(20, "Producto agregado al carrito"));            

        } else {

            console.log("Este extra ya está incluido en este producto.");
        }
    }
}

// --- 3. INCREMENTAR / DECREMENTAR ---
function cambiarCantidad(id, delta) {
    let carrito = obtenerCarrito();
    const item = carrito.find(p => p.id === id);    
    if (item) {
        if (item.cantidad + delta > item.existencia)
            return;
        
        item.cantidad += delta;
        // Si la cantidad llega a 0, lo eliminamos
        if (item.cantidad <= 0) {
            eliminarDelCarrito(id);
        } else {
            guardarCarrito(carrito);
        }
        
            if (typeof actualID !== 'undefined') {                
                MAX_STOCK += (delta * -1) ;
                $('#stock-val').html(MAX_STOCK);
            }        
    }
}

// --- 4. ELIMINAR ELEMENTO ---
function eliminarDelCarrito(id) {
    let carrito = obtenerCarrito();
    carrito = carrito.filter(item => item.id !== id);
    guardarCarrito(carrito);
}

function eliminarAdicionalDeItem(itemId, adicionalId) {
    let carrito = obtenerCarrito();
    
    // Buscamos el producto principal asegurando que los IDs coincidan como strings
    const item = carrito.find(p => String(p.id) === String(itemId));
    
    if (item && item.adicionales) {
        // Filtramos comparando también como strings para mayor seguridad
        const totalAntes = item.adicionales.length;
        item.adicionales = item.adicionales.filter(a => String(a.id) !== String(adicionalId));
        
        // Verificamos si realmente se borró algo antes de guardar
        if (item.adicionales.length !== totalAntes) {
            guardarCarrito(carrito);
            //console.log(`Extra ${adicionalId} eliminado del item ${itemId}`);
        } else {
            //console.warn("No se encontró el adicional con ID:", adicionalId);
        }
    }
}

function cambiarCantidadAdicional(itemId, adicionalId, delta) {
    const carrito = obtenerCarrito();
    const item = carrito.find(p => String(p.id) === String(itemId));
    const extra = item && item.adicionales
        ? item.adicionales.find(a => String(a.id) === String(adicionalId))
        : null;

    if (!item || !extra) return;

    const cantidadActual = Number(extra.cantidad) || 1;
    const nuevaCantidad = cantidadActual + delta;
    const existencia = Number(extra.existencia);
    const cantidadItem = Number(item.cantidad) || 1;

    if (nuevaCantidad < 1 || !Number.isFinite(existencia) || nuevaCantidad * cantidadItem > existencia) return;

    extra.cantidad = nuevaCantidad;
    extra.subtotal = (Number(extra.precio) || 0) * nuevaCantidad;
    guardarCarrito(carrito);
}

// --- 5. CALCULAR TOTALES (Dinero y Cantidades) ---
function obtenerTotales() {
    const carrito = obtenerCarrito();

    const calculos = carrito.reduce((acc, item) => {
        const cantidadItem = Number(item.cantidad) || 0;
        let precioItem = Number(item.precio) || 0;
        // Sumar precios de adicionales si existen
        if (item.adicionales) {
            precioItem += item.adicionales.reduce((sum, ad) => {
                const cantidadExtra = Number(ad.cantidad) || 1;
                return sum + ((Number(ad.precio) || 0) * cantidadExtra);
            }, 0);
            acc.cantidadTotal += item.adicionales.reduce((sum, ad) => {
                return sum + ((Number(ad.cantidad) || 1) * cantidadItem);
            }, 0);
        }
        
        acc.subtotal += (precioItem * cantidadItem);
        acc.cantidadTotal += cantidadItem;
        return acc;
    }, { subtotal: 0, cantidadTotal: 0 });

    return {
        subtotal: calculos.subtotal,
        total: calculos.subtotal, // Aquí puedes aplicar impuestos o descuentos si gustas
        cantidadTotal: calculos.cantidadTotal
    };
}


function renderizarCarrito() {
    const carrito = obtenerCarrito();
    const $contenedor = $('#modalReserva .px-3.pb-4'); // El div donde van los productos
    const totales = obtenerTotales();
    let Descuento = 0;
    
    // Limpiar contenedor pero mantener el label
    $contenedor.html('<label class="small fw-bold text-muted text-uppercase d-block mb-3" style="font-size: 0.65rem;">' + trd(4, "Productos seleccionados") + '</label>');

    if (carrito.length === 0) {
        $contenedor.append('<p class="text-center text-muted my-4">' + trd(5, "Tu carrito está vacío") + '</p>');
    }

    carrito.forEach(item => {

        let htmlListaExtras = '';
        const cantidadItem = Number(item.cantidad) || 0;
        const subtotalItem = (Number(item.precio) || 0) * cantidadItem;

        if (item.adicionales && item.adicionales.length > 0) {
            // Contenedor con fondo sutil para agrupar los extras del producto
            htmlListaExtras = '<div class="mt-2 border-top pt-2 bg-light rounded-2 p-2 shadow-sm">';
            htmlListaExtras += '<p class="fw-bold mb-2 text-muted" style="font-size: 0.65rem; letter-spacing: 0.5px;"><i class="fa-solid fa-plus-circle me-1 text-success"></i> ' + trd(6, "Adicionales") + '</p>';

            item.adicionales.forEach(extra => {
                // Si no tienes imagen para el extra, puedes usar un placeholder o un icono
                const imgExtra = extra.imagen ?  extra.imagen : 'https://via.placeholder.com/35';
                const cantidadExtra = Number(extra.cantidad) || 1;
                const existenciaExtra = Number(extra.existencia);
                const cantidadItem = Number(item.cantidad) || 1;
                const subtotalExtra = (Number(extra.precio) || 0) * cantidadExtra;
                const puedeAgregarExtra = Number.isFinite(existenciaExtra)
                    && (cantidadExtra + 1) * cantidadItem <= existenciaExtra;
                
                htmlListaExtras += `
                    <div class="d-flex justify-content-between align-items-center mb-2 animate__animated animate__fadeIn">
                        <div class="d-flex align-items-center">
                            <img src="${imgExtra}" class="rounded-circle border me-2" 
                                style="width: 35px; height: 35px; object-fit: cover; background: #fff;">
                            
                            <div>
                                <span class="d-block fw-bold text-dark" style="font-size: 0.75rem; line-height: 1;">${extra.nombre}</span>
                                <span class="text-muted" style="font-size: 0.7rem;">+$${formatCurrency(Number(extra.precio) || 0)} × ${cantidadExtra} = $${formatCurrency(subtotalExtra)}</span>
                            </div>
                        </div>

                        <div class="d-flex align-items-center ms-2">
                            <div class="btn-group btn-group-sm border rounded-pill bg-white">
                                <button type="button" class="btn btn-light py-0 px-2 fw-bold"
                                        onclick="cambiarCantidadAdicional('${item.id}', '${extra.id}', -1)"
                                        ${cantidadExtra <= 1 ? 'disabled' : ''}>-</button>
                                <span class="px-2 bg-white fw-bold align-self-center">${cantidadExtra}</span>
                                <button type="button" class="btn btn-light py-0 px-2 fw-bold"
                                        onclick="cambiarCantidadAdicional('${item.id}', '${extra.id}', 1)"
                                        ${puedeAgregarExtra ? '' : 'disabled'}>+</button>
                            </div>
                            <button type="button" class="btn btn-link text-danger p-0 border-0 ms-2"
                                    onclick="eliminarAdicionalDeItem('${item.id}', '${extra.id}')"
                                    title="${trd(7, "Eliminar adicional")}">
                                <i class="fa-solid fa-circle-xmark fs-6"></i>
                            </button>
                        </div>
                    </div>`;
            });
            htmlListaExtras += '</div>';
        }    
/*
        const html = `
            <div class="card border-0 shadow-sm mb-3 rounded-3 overflow-hidden" data-id="${item.id}">
                <div class="row g-0 align-items-start">
                    <div class="col-4 p-2">
                        <a href="${item.url}" class="d-block text-center">
                            <img src="${item.imagen}" class="img-fluid rounded-2" style="object-fit: contain; max-height: 75px;">
                        </a>
                    </div>
                    <div class="col-8">
                        <div class="card-body py-2 px-3">
                            <div class="d-flex justify-content-between align-items-start">
                                        <div>
                                            <a href="#url-del-producto" class="text-decoration-none text-dark">
                                                <h6 class="mb-0 fw-bold small">${item.nombre}</h6>
                                            </a>
                                            <p class="text-muted mb-2 small" style="font-size: 0.7rem;">Incluye insumos</p>
                                        </div>                            
                                
                                <button type="button" class="btn btn-link text-danger p-0 border-0" onclick="eliminarDelCarrito(${item.id})">
                                    <i class="fa-regular fa-trash-can"></i>
                                </button>
                            </div>
                            <div class="d-flex justify-content-between align-items-center mt-3">
                                <div class="btn-group btn-group-sm border rounded-pill bg-light">
                                    <button class="btn btn-light py-0 px-2 fw-bold" onclick="cambiarCantidad(${item.id}, -1)">-</button>
                                    <span class="px-2 bg-light fw-bold align-self-center">${item.cantidad}</span>
                                    <button class="btn btn-light py-0 px-2 fw-bold" onclick="cambiarCantidad(${item.id}, 1)">+</button>
                                </div>
                                <span class="fw-bold text-dark">$${(item.precio * item.cantidad).toLocaleString('es-MX')}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;
*/

        // Definimos el overlay solo si no hay existencia
        const overlayNoDisponible = item.existencia <= 0 
            ? `<div class="not-available-overlay">${trd(8, "No disponible")}</div>` 
            : '';

        // Aplicamos un filtro de escala de grises a la imagen si no hay stock
        const styleImagen = item.existencia <= 0 ? 'filter: grayscale(1); opacity: 0.5;' : '';

        const html = `
            <div class="card border-0 shadow-sm mb-3 rounded-3 overflow-hidden ${item.existencia <= 0 ? 'bg-light' : ''}" data-id="${item.id}">
                <div class="row g-0 align-items-start">
                    <div class="col-4 p-2 position-relative"> <a href="${item.url}" class="d-block text-center">
                            <img src="${item.imagen}" class="img-fluid rounded-2" 
                                style="object-fit: contain; max-height: 75px; ${styleImagen}">
                        </a>
                        ${overlayNoDisponible} 
                    </div>
                    <div class="col-8">
                        <div class="card-body py-2 px-3">
                            <div class="d-flex justify-content-between align-items-start">
                                <div>
                                    <a href="${item.url}" class="text-decoration-none text-dark">
                                        <h6 class="mb-0 fw-bold small">${item.nombre}</h6>
                                    </a>
                                    <p class="text-muted mb-2 small" style="font-size: 0.7rem;">
                                        ${item.existencia <= 0 ? `<span class="text-danger fw-bold">${trd(9, "Agotado")}</span>` : trd(10, "Disponible")}
                                    </p>
                                </div>                               
                                <button type="button" class="btn btn-link text-danger p-0 border-0" onclick="eliminarDelCarrito(${item.id})">
                                    <i class="fa-regular fa-trash-can"></i>
                                </button>
                            </div>
                            <div class="d-flex justify-content-between align-items-center mt-3">
                                <div class="btn-group btn-group-sm border rounded-pill bg-light ${item.existencia <= 0 ? 'opacity-50' : ''}">
                                    <button class="btn btn-light py-0 px-2 fw-bold" onclick="cambiarCantidad(${item.id}, -1)" ${item.existencia <= 0 ? 'disabled' : ''}>-</button>
                                    <span class="px-2 bg-light fw-bold align-self-center">${item.cantidad}</span>
                                    <button class="btn btn-light py-0 px-2 fw-bold" onclick="cambiarCantidad(${item.id}, 1)" ${item.existencia <= 0 ? 'disabled' : ''}>+</button>
                                </div>
                                <span class="fw-bold text-dark">$${formatCurrency(subtotalItem)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;

        //html+=  htmlListaExtras;
        $contenedor.append(html+htmlListaExtras);
    });

    // Actualizar Totales en el Footer
    $('#Articulos').html(`${trd(11, "Artículos")} (${totales.cantidadTotal} ${trd(12, "piezas")})`);
    cartCountElement.innerText = totales.cantidadTotal;
    $('#SubTotal').html(`$${formatCurrency(totales.subtotal)} ${CURRENCY_}`);

    
    const data = obtenerDatosRaw();
    if (data.cupon){
        $('#CUPON').val(data.cupon.code);
        $('#TIPOCUPON').val(data.cupon.type);
        $('#DESCUENTO').val(data.cupon.val);         

        if (data.cupon.code){
            if (data.cupon.code != ""){
                $('#EtiquetaCupon').html(`  ${trd(18, "Cupón")} ( ${data.cupon.code} )`);
                if (data.cupon.type == 'percentage'){
                    Descuento = totales.total *  (data.cupon.val / 100);
                }
                else{
                    Descuento =  data.cupon.val;
                }
            }
        }
        else{
            $('#EtiquetaCupon').html(` ${trd(13, "Cupón")}`);
        }
        $('#Descuento').html(`$${formatCurrency(Descuento)} ${CURRENCY_}`);

        if (Descuento < totales.total)
            totales.total = totales.total - Descuento;
    }

    $('.modal-footer .fs-5 .text-primary').html(`$${formatCurrency(totales.total)} ${CURRENCY_}`);
}

function setearComponentesCabecera() {
    const datos = obtenerDatosRaw();

    if (datos.cabecera) {
        const { fecha, hInicio, hFin } = datos.cabecera;
        const {  cOde, tYpe, vAl } = datos.cupon;

        // 1. Setear el texto del resumen (si ya se había confirmado)
        
        if (fecha && fecha !== "") {
            $('#textoFechaRango').text(fecha);
            //$('#calendarioRango').val(fecha);
            $('#calendarioRango')[0]._flatpickr.setDate(fecha);
            

            const calendario = $('#calendarioRango')[0]._flatpickr;
            const fechas = calendario.selectedDates;

            if (fechas.length === 2) {
                const fechaInicial = fechas[0];
                const fechaFinal = fechas[1];
                
                // Formato YYYY-MM-DD
                const formatoFecha = (date) => {
                    const year = date.getFullYear();
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const day = String(date.getDate()).padStart(2, '0');
                    return `${year}-${month}-${day}`;
                };
                
                const fechaInicialStr = formatoFecha(fechaInicial);
                const fechaFinalStr = formatoFecha(fechaFinal);
                
                //console.log('Fecha inicial:', fechaInicialStr);
                //console.log('Fecha final:', fechaFinalStr);
                $('#FI').val(fechaInicialStr); // Objeto Date
                $('#FF').val(fechaFinalStr);   // Objeto Date            
            }   
            
            
            if (fechas.length === 1) {
                const fechaInicial = fechas[0];
                //const fechaFinal = fechas[1];
                
                // Formato YYYY-MM-DD
                const formatoFecha = (date) => {
                    const year = date.getFullYear();
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const day = String(date.getDate()).padStart(2, '0');
                    return `${year}-${month}-${day}`;
                };
                
                const fechaInicialStr = formatoFecha(fechaInicial);
                const fechaFinalStr = formatoFecha(fechaInicial);
                
                //console.log('Fecha inicial:', fechaInicialStr);
                //console.log('Fecha final:', fechaFinalStr);
                $('#FI').val(fechaInicialStr); // Objeto Date
                $('#FF').val(fechaFinalStr);   // Objeto Date            
            }             



            // Ocultar calendario y mostrar resumen visualmente
            $('#contenedorCalendario').hide();
            $('#resumenFecha').removeClass('d-none').show();
        }

        // 2. Setear los selects de hora
        if (hInicio) $('#hInicio').val(hInicio);
        if (hFin) $('#hFin').val(hFin);
        
        $('#CUPON').val(cOde);
        $('#TIPOCUPON').val(tYpe);
        $('#DESCUENTO').val(vAl);    
            

    }

}

$('#btnConfirmarFecha').on('click', function() {
    const $btn = $(this); // Guardamos la referencia al botón
    const $btn2 = $('#btnConfirmar'); // Guardamos la referencia al botón
    const fechaVal = $('#calendarioRango').val();
    const hInicio = $('#hInicio').val();
    const hFin = $('#hFin').val();
    const cOde = $('#CUPON').val();
    const tYpe = $('#TIPOCUPON').val();
    const vAl = $('#DESCUENTO').val();    
    
    if (fechaVal !== "") {
        // Guardar en la sesión del navegador
        guardarCabecera(fechaVal, hInicio, hFin, cOde, tYpe, vAl);      

        const calendario = $('#calendarioRango')[0]._flatpickr;
        const fechas = calendario.selectedDates;

        let fechaInicialStr = "";
        let fechaFinalStr = "";

        if (fechas.length === 2) {
            const fechaInicial = fechas[0];
            const fechaFinal = fechas[1];
            
            // Formato YYYY-MM-DD
            const formatoFecha = (date) => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            };
            
            fechaInicialStr = formatoFecha(fechaInicial);
            fechaFinalStr = formatoFecha(fechaFinal);
            
            $('#FI').val(fechaInicialStr); 
            $('#FF').val(fechaFinalStr);   
        }

        // --- DETECTAR PARÁMETROS EN URL Y RECARGAR ---
        const urlParams = new URLSearchParams(window.location.search);
        
        const esFichaProducto = urlParams.has('Id') && urlParams.has('Idp');
        const tienePeriodoEnUrl = urlParams.has('SD') && urlParams.has('ED');

        if (esFichaProducto || tienePeriodoEnUrl) {
            // 1. Forzar a que el contenedor se quede visible y detener animaciones
            // $('#contenedorCalendario').stop().show();

            // 2. Deshabilitar botón y colocar Spinner
            $btn.prop('disabled', true)
                .html('<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> ' + trd(19, "Actualizando..."));

            $btn2.prop('disabled', true)
                .html('<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> ' + trd(19, "Actualizando..."));                

            if (fechaInicialStr && fechaFinalStr) {
                urlParams.set('SD', fechaInicialStr);
                urlParams.set('ED', fechaFinalStr);
            }
            if (hInicio) urlParams.set('SH', hInicio);
            if (hFin) urlParams.set('EH', hFin);

   const carrito = obtenerCarrito();

    const datos = {
    items: carrito.map(item => ({
        id: item.id,
        precio: item.precio,
        cantidad: item.cantidad,
        existencia: item.existencia
    })),

    SD: $('#FI').val(),
    ED: $('#FF').val(),
    SH: hInicio,
    EH: hFin
};

$.ajax({
    url: url_api+'cart_update',
    type: 'POST',
    contentType: 'application/json',
    data: JSON.stringify(datos),
    headers: {
        'Authorization': 'Bearer ' + token,
        'X-ID-CLIENT': id_client
    },
    success: function(response) {
        console.log('Éxito:', response);
        // Procesar respuesta
        cart_update(response.data);
        window.location.search = urlParams.toString();
    },
    error: function(xhr, status, error) {
        console.error('Error:', error);
        //mostrarError(trd(2, "Error"));
    }
});    



            // 3. Delay para que el navegador renderice el spinner antes de la recarga
            //setTimeout(function() {
                //window.location.search = urlParams.toString();
            //}, 150);
            
            return; // Importante: detenemos el flujo aquí para que NO ejecute el slideUp de abajo
        }
        // ---------------------------------------------

        // Efectos visuales (Solo se ejecutan si NO se recarga la página)
        $('#textoFechaRango').text(fechaVal);
        $('#contenedorCalendario').slideUp(400, function() {
            $('#resumenFecha').removeClass('d-none').hide().fadeIn();
        });
        
    } else {
        lanzarAlerta(" " + trd(14, "Por favor complete el rango de fechas"), 'warning');
    }
});


function pintarLogCarrito() {
    const data = obtenerDatosRaw();
    
    console.group("%c🛒 ESTADO DEL CARRITO", "color: #ffffff; background: #2196f3; padding: 4px 10px; border-radius: 4px; font-weight: bold;");
    
    // 1. Mostrar Cabecera (Periodo y Horas)
    console.log("%c📅 Periodo de Reserva:", "font-weight: bold; color: #1565c0;");
    if (data.cabecera) {
        console.table([data.cabecera]);        
    } else {
        console.warn("No hay datos de cabecera configurados.");
    }

    if (data.cupon) {
        console.table([data.cupon]);        
    } else {
        console.warn("No hay datos de cabecera configurados.");
    }    

    // 2. Mostrar Productos y sus Extras
    console.log("%c📦 Productos en Carrito:", "font-weight: bold; color: #2e7d32;");
    if (data.items && data.items.length > 0) {
        // Creamos una versión para la tabla que resuma los extras para que sea legible
        const resumenTabla = data.items.map(item => ({
            ID: item.id,
            Producto: item.nombre,
            Cant: item.cantidad,
            Precio: `$${item.precio}`,
            Extras: item.adicionales ? item.adicionales.length : 0,
            Subtotal: `$${(item.precio * item.cantidad).toFixed(2)}`
        }));
        
        console.table(resumenTabla);

        // 3. Detalle profundo de extras (si existen)
        data.items.forEach(item => {
            if (item.adicionales && item.adicionales.length > 0) {
                console.groupCollapsed(`+ Detalles Extras de: ${item.nombre}`);
                console.table(item.adicionales);
                console.groupEnd();
            }
        });
    } else {
        console.log("El carrito está vacío.");
    }

    // 4. Totales Finales
    const totales = obtenerTotales();
    console.log(`%cTOTAL FINAL: $${totales.total.toFixed(2)}`, "font-weight: bold; font-size: 14px; color: #d32f2f;");
    
    console.groupEnd();
}

function validarRangoFecha() {
    const input = document.getElementById("textoFechaRango");
    if (!input){
        mostrarPopup(trd(15, "No se encontró el elemento de fecha"));
        return false;        
    }

    const valor = input.innerText.trim();
    if (!valor || valor.includes("--") || valor === "") {
        mostrarPopup(trd(16, "Debes seleccionar un rango de fechas válido"));
        $('#btnConfirmar').hide();
        
        return false;
    }

    // 2. Extraer la fecha final (asumiendo formato "YYYY-MM-DD to YYYY-MM-DD")
    const fechas = valor.split(" to ");
    const fechaFinStr = fechas[fechas.length - 1]; // Toma la segunda fecha
    const fechaFin = new Date(fechaFinStr);
    
    // Creamos la fecha actual a las 00:00 para una comparación justa
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    // 3. Validar si está en el pasado
    if (fechaFin < hoy) {
        mostrarPopup(trd(17, "La fecha no puede ser en el pasado"));
        $('#btnConfirmar').hide();
        return false;
    }

    //console.log("Fecha válida");
    $('#btnConfirmar').show();
    return true;
}

function mostrarPopup(mensaje) {
    // Crear un elemento div para el popup temporal
    const popup = document.createElement("div");
    popup.innerText = mensaje;
    
    // Estilos rápidos para visibilidad
    Object.assign(popup.style, {
        position: "fixed",
        top: "20px",
        left: "50%",
        transform: "translateX(-50%)",
        backgroundColor: "#ff4d4d",
        color: "white",
        padding: "15px 25px",
        borderRadius: "8px",
        zIndex: "1000",
        boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
        fontFamily: "sans-serif"
    });

    document.body.appendChild(popup);

    // Desvanecer y eliminar después de 3 segundos
    setTimeout(() => {
        popup.style.transition = "opacity 0.5s";
        popup.style.opacity = "0";
        setTimeout(() => popup.remove(), 500);
    }, 3000);
}

function lanzarAlerta(mensaje, tipo = 'info') {
    const config = {
        error:   { titulo: 'Error',   clase: 'text-danger',  bg: 'bg-danger',  btn: 'btn-danger',  icon: 'bi-x-circle' },
        warning: { titulo: 'Atención',clase: 'text-warning', bg: 'bg-warning', btn: 'btn-warning', icon: 'bi-exclamation-triangle' },
        success: { titulo: 'Éxito',    clase: 'text-success', bg: 'bg-success', btn: 'btn-success', icon: 'bi-check-circle' },
        info:    { titulo: 'Aviso',    clase: 'text-info',    bg: 'bg-info',    btn: 'btn-info',    icon: 'bi-info-circle' }
    };

    const c = config[tipo] || config.info;

    // Aplicar estilos y contenido
    $('#modalTitulo').text(c.titulo).attr('class', 'fw-bold text-uppercase ' + c.clase);
    $('#mensajeAlerta').text(mensaje);
    $('#modalHeaderColor').attr('class', 'py-1 ' + c.bg);
    $('#modalIcono').html(`<i class="bi ${c.icon} ${c.clase}"></i>`);
    $('#btnCerrarModal').attr('class', 'btn btn-sm px-4 ' + c.btn);

    // Mostrar modal
    const instance = bootstrap.Modal.getOrCreateInstance(document.getElementById('modalAlerta'));
    instance.show();
}

function formatCurrency(total) {
    var neg = false;
    if(total < 0) {
        neg = true;
        total = Math.abs(total);
    }
    //return (neg ? "-$" : '$') + parseFloat(total, 10).toFixed(2).replace(/(\d)(?=(\d{3})+\.)/g, "$1,").toString();
    return  parseFloat(total, 10).toFixed(2).replace(/(\d)(?=(\d{3})+\.)/g, "$1,").toString();
}


    $('.lang-option').on('click', function(e) {
        e.preventDefault();

        $.ajax({
            url: (typeof url_base !== 'undefined' ? url_base : '') + 'change_lng.php',
            type: 'POST',
            data: { lang: $(this).data('lang') },
            dataType: 'json',
            success: function(response) {
                if (response.status === 'success') {
                    // Recargamos para que el servidor lea la nueva sesión de idioma
                    location.reload(); 
                }
            }
        });
        
    });
