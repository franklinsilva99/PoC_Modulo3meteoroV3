const fs = require("fs");
const path = require("path");

const htmlPath = path.join(__dirname, "intpronostico.html");
const catalogoPath = path.join(__dirname, "catalogo_data.js");

let html = fs.readFileSync(htmlPath, "utf-8");
let catalogo = fs.readFileSync(catalogoPath, "utf-8");

// Build the new script section
const newScript = `<script>
(function(){
    "use strict";

    var DIAS_SEMANA = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
    var MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
    var ICONOS_CLIMA = [
        {value:"sunny",label:"Soleado"},
        {value:"partly_cloudy_day",label:"Parcialmente nublado"},
        {value:"cloud",label:"Nublado"},
        {value:"rainy",label:"Lluvia"},
        {value:"thunderstorm",label:"Tormenta"},
        {value:"foggy",label:"Neblina"},
        {value:"weather_snowy",label:"Nieve"},
        {value:"air",label:"Ventoso"}
    ];

${catalogo.trim()}

    var idCounter = 0;
    function uid(){ return "id_"+Date.now()+"_"+(++idCounter); }

    function fmtFecha(fecha){ return DIAS_SEMANA[fecha.getDay()]+" "+fecha.getDate()+" "+MESES[fecha.getMonth()].substring(0,3); }
    function fmtFechaFull(fecha){ return fecha.getDate()+" de "+MESES[fecha.getMonth()]+" del "+fecha.getFullYear(); }
    function fmtFechaShort(fecha){ return ("0"+fecha.getDate()).slice(-2)+"/"+("0"+(fecha.getMonth()+1)).slice(-2)+"/"+fecha.getFullYear(); }
    function fmtHora(fecha){ return ("0"+fecha.getHours()).slice(-2)+":"+("0"+fecha.getMinutes()).slice(-2); }
    function fmtDateTime(fecha){ return fmtFechaShort(fecha)+" "+fmtHora(fecha); }

    function hoy(){ var d=new Date(); d.setHours(0,0,0,0); return d; }
    function fecha(diasOffset){
        var d = new Date();
        d.setDate(d.getDate()+diasOffset);
        d.setHours(0,0,0,0);
        return d;
    }

    function calcDistancia(lat1,lon1,lat2,lon2){
        var R=6371;
        var dLat=(lat2-lat1)*Math.PI/180;
        var dLon=(lon2-lon1)*Math.PI/180;
        var a=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)*Math.sin(dLon/2);
        var c=2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
        return Math.round(R*c);
    }

    function getEstacionesDZ(sector){
        return CATALOGO_ESTACIONES[sector] || [];
    }

    function getEstacionInfo(sector, stationId){
        var estaciones = getEstacionesDZ(sector);
        for(var i=0;i<estaciones.length;i++){
            if(estaciones[i].id===stationId) return estaciones[i];
        }
        return null;
    }

    function getUnusedStationIds(){
        var sector = state.forecast.sector;
        var todas = getEstacionesDZ(sector);
        var usadas = {};
        for(var i=0;i<state.forecast.locations.length;i++){
            usadas[state.forecast.locations[i].stationId] = true;
        }
        return todas.filter(function(e){ return !usadas[e.id]; });
    }

    function getStationTypeLabel(tipo, tipoLabel){
        return '<span class="text-body-sm">'+tipoLabel+'</span>';
    }

    var state = {
        darkMode: false,
        currentUser: {
            name: "JUAN BENITO VALDERRAMA ARTEAGA",
            dependency: "DIRECCION GENERAL DE METEOROLOGIA",
            avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuBqSkhiv4-40JrBCg8WK0hS8zw_bHVArf3b7ZOfFlVkYy2QwhKJO39F6K-iriJz_TCjbSVtKddBRUL9-pHgtF9M7Vuw4n5M2S_WL2BsptO0fAiist9qxQNZJjgtAwulI8ezVq7xhuKJ1he-LIhQZw1PUPmw7toVUaT2vzFyJVMm-T097ZpjCaUUL5iN6oaNzDfGIYmfyZ7xkKbvyTZPO7YLDCE1HPdDE7k9nzqmNgzlInyfS5HkJg"
        },
        forecast: {
            sector: "DZ 08",
            zone: "NORTE",
            emissionDate: fecha(0),
            openingDate: new Date(),
            sendDate: null,
            validFrom: fecha(1),
            pronosticador: "JUAN BENITO VALDERRAMA ARTEAGA",
            locations: []
        }
    };

    function initForecastData(){
        var vf = state.forecast.validFrom;
        var sector = state.forecast.sector;
        var estaciones = getEstacionesDZ(sector);
        var initial = estaciones.slice(0, 3); // First 3 stations from the DZ
        state.forecast.locations = [];
        for(var i=0;i<initial.length;i++){
            var s = initial[i];
            var daysCount = 2;
            var days = [];
            for(var j=0;j<daysCount;j++){
                var d = new Date(vf);
                d.setDate(d.getDate()+j);
                days.push({
                    id: uid(),
                    date: d,
                    max: 30+Math.floor(Math.random()*6),
                    min: 20+Math.floor(Math.random()*5),
                    condition: j===0?"Cielo nublado parcial.":"Lluvia ligera.",
                    checked: j===0,
                    icon: j===0?"partly_cloudy_day":"rainy"
                });
            }
            state.forecast.locations.push({
                id: uid(),
                stationId: s.id,
                name: s.name,
                registeredDate: new Date(),
                days: days
            });
        }
    }

    function getDayLabel(date){ return fmtFecha(date); }

    function updatePageTitle(){
        var el = document.getElementById("page-title");
        if(el){
            var sector = state.forecast.sector;
            var mapInfo = DZ_MAP.filter(function(m){return m.dz===sector;})[0];
            var deptos = mapInfo ? mapInfo.deptos.join(", ") : sector;
            el.innerHTML = '<span class="material-symbols-outlined text-secondary">cloud_queue</span> Pronóstico '+sector+' - '+deptos;
        }
    }

    // ===== RENDER =====
    function renderHeaderInfo(){
        var u = state.currentUser;
        var d = new Date();
        document.getElementById("header-user-info").innerHTML =
            "<span>"+fmtFechaFull(d)+"</span>"+
            "<span>Dependencia: "+u.dependency+"</span>"+
            "<span>Usuario: "+u.name+"</span>";
    }

    function renderMetadata(){
        var f = state.forecast;
        var totalEstaciones = getEstacionesDZ(f.sector).length;
        var h = "";
        h += '<div class="bg-surface-container-lowest border border-outline-variant rounded-DEFAULT p-4 grid grid-cols-1 md:grid-cols-3 gap-6 shadow-sm">';
        h += '<div class="flex flex-col gap-4">';
        h += '<div class="flex flex-col gap-1"><label class="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-wider">Fecha de emisión</label><div class="font-data-mono text-body-sm px-3 py-2 bg-surface-container-low border border-outline-variant rounded-DEFAULT">'+fmtFechaFull(f.emissionDate)+'</div></div>';
        h += '<div class="flex flex-col gap-1"><label class="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-wider">Pronosticador</label><div class="font-body-md text-body-sm px-3 py-2 bg-surface-container-low border border-outline-variant rounded-DEFAULT truncate">'+f.pronosticador+'</div></div>';
        h += '<div class="flex flex-col gap-1"><label class="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-wider">Sector (DZ)</label><select data-action="update-sector" class="form-select w-full font-body-md text-body-sm px-3 py-2 bg-surface-container-lowest border border-outline rounded-DEFAULT focus:border-secondary focus:ring-1 focus:ring-secondary outline-none">';
        for(var i=0;i<DZ_MAP.length;i++){
            var dz = DZ_MAP[i];
            h += '<option value="'+dz.dz+'"'+(f.sector===dz.dz?' selected':'')+'>'+dz.dz+' - '+dz.deptos.join(", ")+' ('+dz.count+' est.)</option>';
        }
        h += '</select><span class="font-body-sm text-body-sm text-on-surface-variant mt-0.5">'+totalEstaciones+' estaciones registradas en esta DZ</span></div></div>';
        h += '<div class="flex flex-col gap-4">';
        h += '<div class="flex flex-col gap-1"><label class="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-wider">Fecha de apertura</label><div class="font-data-mono text-body-sm px-3 py-2 bg-surface-container-low border border-outline-variant rounded-DEFAULT">'+fmtDateTime(f.openingDate)+'</div></div>';
        h += '<div class="flex flex-col gap-1"><label class="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-wider">Zona</label><select data-action="update-zone" class="form-select w-full font-body-md text-body-sm px-3 py-2 bg-surface-container-lowest border border-outline rounded-DEFAULT focus:border-secondary focus:ring-1 focus:ring-secondary outline-none">';
        var optsZona = ["NORTE","SUR","CENTRO","ESTE","OESTE"];
        for(var j=0;j<optsZona.length;j++){ h += '<option'+(f.zone===optsZona[j]?' selected':'')+'>'+optsZona[j]+'</option>'; }
        h += '</select></div></div>';
        h += '<div class="flex flex-col gap-4">';
        h += '<div class="flex flex-col gap-1"><label class="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-wider">Fecha de envío</label><div class="font-data-mono text-body-sm px-3 py-2 bg-surface-container-low border border-outline-variant rounded-DEFAULT text-center">'+(f.sendDate?fmtDateTime(f.sendDate):"-")+'</div></div>';
        h += '<div class="flex flex-col gap-1"><label class="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-wider">Válido a partir de</label><div class="font-data-mono text-body-sm px-3 py-2 bg-surface-container-low border border-outline-variant rounded-DEFAULT">'+fmtFechaShort(f.validFrom)+'</div></div>';
        h += '</div></div>';
        document.getElementById("metadata-container").innerHTML = h;
    }

    function renderForecastTable(){
        var f = state.forecast;
        var unused = getUnusedStationIds();
        var h = "";
        h += '<div class="bg-surface-container-lowest border border-outline-variant rounded-DEFAULT shadow-sm overflow-hidden flex flex-col">';
        h += '<div class="grid grid-cols-[1.3fr_0.35fr_0.35fr_1.6fr_0.3fr_0.45fr_0.3fr] gap-2 bg-surface-container-low border-b border-outline-variant p-3 font-title-sm text-body-sm text-primary font-bold">';
        h += '<div class="px-2">Pronóstico para los días</div>';
        h += '<div class="px-2 text-center">Máx</div>';
        h += '<div class="px-2 text-center">Mín</div>';
        h += '<div class="px-2">Condición / Descripción</div>';
        h += '<div class="px-2 text-center">Check</div>';
        h += '<div class="px-2 text-center">Icono</div>';
        h += '<div class="px-2 text-center"></div>';
        h += '</div><div class="flex flex-col divide-y divide-outline-variant">';
        for(var i=0;i<f.locations.length;i++){
            h += renderLocation(f.locations[i]);
        }
        h += '</div>';
        h += '<div class="p-3 border-t border-outline-variant flex justify-center items-center gap-3 flex-wrap">';
        if(unused.length>0){
            h += '<select id="add-station-select" class="form-select font-body-md text-body-sm px-3 py-2 bg-surface-container-lowest border border-outline rounded-DEFAULT focus:border-secondary focus:ring-1 focus:ring-secondary outline-none min-w-[260px]"><option value="">-- Seleccionar estación de '+f.sector+' --</option>';
            for(var k=0;k<unused.length;k++){
                var u = unused[k];
                h += '<option value="'+u.id+'">'+u.name+' ('+u.alt+'msnm, '+u.tipoLabel+', '+u.provincia+')</option>';
            }
            h += '</select>';
            h += '<button id="btn-add-station" class="bg-secondary text-on-secondary hover:bg-secondary/80 px-4 py-2 rounded-DEFAULT flex items-center gap-2 transition-colors font-title-sm text-body-sm">';
            h += '<span class="material-symbols-outlined text-sm">add_location_alt</span> Agregar estación</button>';
        } else {
            h += '<span class="text-on-surface-variant text-body-sm font-body-sm">Todas las estaciones de '+f.sector+' han sido agregadas</span>';
        }
        h += '</div></div>';
        document.getElementById("forecast-container").innerHTML = h;
    }

    function renderLocation(loc){
        var sector = state.forecast.sector;
        var info = getEstacionInfo(sector, loc.stationId);
        var h = '<div class="flex flex-col">';
        h += '<div class="bg-surface-container-high/50 p-2 px-4 flex justify-between items-center border-b border-outline-variant flex-wrap gap-y-2">';
        h += '<div class="flex items-center gap-3 flex-wrap">';
        h += '<span class="font-title-sm text-body-md font-bold text-on-surface">'+loc.name+'</span>';
        if(info){
            h += '<span class="text-body-sm text-on-surface-variant">'+info.alt+'msnm</span>';
            h += '<span class="text-body-sm text-on-surface-variant">'+info.tipoLabel+'</span>';
            h += '<span class="text-body-sm text-on-surface-variant text-xs">'+info.provincia+'</span>';
        }
        h += '<span class="font-body-sm text-body-sm text-primary">Pronóstico registrado el <span class="text-error font-data-mono">'+fmtFechaShort(loc.registeredDate)+'</span></span>';
        h += '</div>';
        h += '<div class="flex items-center gap-1 flex-wrap">';
        h += '<button data-action="nearby" data-location-id="'+loc.id+'" class="station-action-btn text-primary border border-outline-variant hover:bg-surface-container-high" title="Estaciones cercanas"><span class="material-symbols-outlined text-sm">near_me</span> Cercanas</button>';
        h += '<button data-action="change-station" data-location-id="'+loc.id+'" class="station-action-btn text-secondary border border-outline-variant hover:bg-surface-container-high" title="Cambiar estación"><span class="material-symbols-outlined text-sm">swap_horiz</span> Cambiar</button>';
        h += '<button data-action="details" data-location-id="'+loc.id+'" class="station-action-btn text-on-surface-variant border border-outline-variant hover:bg-surface-container-high" title="Detalles de la estación"><span class="material-symbols-outlined text-sm">info</span> Detalles</button>';
        h += '<button data-action="clear-station" data-location-id="'+loc.id+'" class="station-action-btn text-yellow-700 dark:text-yellow-400 border border-outline-variant hover:bg-surface-container-high" title="Limpiar pronóstico"><span class="material-symbols-outlined text-sm">refresh</span> Limpiar</button>';
        h += '<button data-action="add-day" data-location-id="'+loc.id+'" class="station-action-btn text-secondary border border-outline-variant hover:bg-surface-container-high" title="Agregar día"><span class="material-symbols-outlined text-sm">add_circle</span> Día</button>';
        h += '<button data-action="remove-location" data-location-id="'+loc.id+'" class="station-action-btn text-error border border-error/30 hover:bg-error/10" title="Quitar estación"><span class="material-symbols-outlined text-sm">delete</span></button>';
        h += '</div></div>';
        for(var i=0;i<loc.days.length;i++){
            h += renderDay(loc.id, loc.days[i]);
        }
        h += '</div>';
        return h;
    }

    function renderDay(locationId, day){
        var iconsOptions = "";
        for(var i=0;i<ICONOS_CLIMA.length;i++){
            iconsOptions += '<option value="'+ICONOS_CLIMA[i].value+'"'+(day.icon===ICONOS_CLIMA[i].value?' selected':'')+'>'+ICONOS_CLIMA[i].label+'</option>';
        }
        var h = '<div class="grid grid-cols-[1.3fr_0.35fr_0.35fr_1.6fr_0.3fr_0.45fr_0.3fr] gap-2 p-3 items-center hover:bg-surface-bright transition-colors border-b border-outline-variant border-dashed day-row">';
        h += '<div class="px-2 font-body-md text-body-sm text-on-surface-variant flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-secondary block shrink-0"></span> '+getDayLabel(day.date)+'</div>';
        h += '<div class="px-2"><input data-field="max" data-location-id="'+locationId+'" data-day-id="'+day.id+'" class="w-full text-center font-data-mono px-2 py-1 border border-outline rounded-DEFAULT focus:border-secondary focus:ring-1 focus:ring-secondary text-sm" type="number" value="'+day.max+'"></div>';
        h += '<div class="px-2"><input data-field="min" data-location-id="'+locationId+'" data-day-id="'+day.id+'" class="w-full text-center font-data-mono px-2 py-1 border border-outline rounded-DEFAULT focus:border-secondary focus:ring-1 focus:ring-secondary text-sm" type="number" value="'+day.min+'"></div>';
        h += '<div class="px-2"><textarea data-field="condition" data-location-id="'+locationId+'" data-day-id="'+day.id+'" class="w-full px-2 py-1 border border-outline rounded-DEFAULT focus:border-secondary focus:ring-1 focus:ring-secondary text-sm resize-y min-h-[36px] font-body-sm text-on-surface-variant" rows="1">'+day.condition+'</textarea></div>';
        h += '<div class="px-2 flex justify-center"><input data-field="checked" data-location-id="'+locationId+'" data-day-id="'+day.id+'" class="w-4 h-4 text-secondary border-outline rounded focus:ring-secondary" type="checkbox"'+(day.checked?' checked':'')+'></div>';
        h += '<div class="px-2"><select data-field="icon" data-location-id="'+locationId+'" data-day-id="'+day.id+'" class="w-full text-center font-body-sm px-1 py-1 border border-outline rounded-DEFAULT focus:border-secondary focus:ring-1 focus:ring-secondary text-sm bg-surface-container-lowest">'+iconsOptions+'</select></div>';
        h += '<div class="px-2 flex justify-center"><button data-action="remove-day" data-location-id="'+locationId+'" data-day-id="'+day.id+'" class="text-error/70 hover:text-error p-1 rounded transition-colors" title="Eliminar día"><span class="material-symbols-outlined text-sm">close</span></button></div>';
        h += '</div>';
        return h;
    }

    function renderAll(){
        renderHeaderInfo();
        renderMetadata();
        renderForecastTable();
        updatePageTitle();
    }

    // ===== TOOLTIP =====
    function closeTooltip(){
        var tip = document.getElementById("station-tooltip");
        if(tip) tip.parentNode.removeChild(tip);
    }

    function showTooltip(anchorEl, contentHTML){
        closeTooltip();
        var tip = document.createElement("div");
        tip.id = "station-tooltip";
        tip.className = "fixed z-[100] bg-surface-container-lowest border border-outline rounded-DEFAULT shadow-lg p-4 text-body-sm font-body-sm";
        tip.style.minWidth = "300px";
        tip.style.maxWidth = "420px";
        tip.innerHTML = contentHTML;
        document.body.appendChild(tip);

        var rect = anchorEl.getBoundingClientRect();
        var tipW = tip.offsetWidth;
        var tipH = tip.offsetHeight;
        var left = rect.left;
        var top = rect.bottom + 6;

        if(left + tipW > window.innerWidth-8) left = window.innerWidth - tipW - 8;
        if(left < 8) left = 8;
        if(top + tipH > window.innerHeight-8) top = rect.top - tipH - 6;

        tip.style.left = left + "px";
        tip.style.top = top + "px";

        setTimeout(function(){
            document.addEventListener("click", function handler(e){
                if(!tip.contains(e.target) && e.target !== anchorEl && !anchorEl.contains(e.target)){
                    closeTooltip();
                    document.removeEventListener("click", handler);
                }
            });
        },10);
    }

    // ===== ACTIONS =====
    function findLocation(id){
        return state.forecast.locations.filter(function(l){return l.id===id;})[0];
    }

    function findDay(locationId, dayId){
        var loc = findLocation(locationId);
        if(!loc) return null;
        return loc.days.filter(function(d){return d.id===dayId;})[0];
    }

    function addStationFromCatalog(stationId){
        if(!stationId) return;
        var sector = state.forecast.sector;
        var info = getEstacionInfo(sector, stationId);
        if(!info) return;
        var vf = state.forecast.validFrom;
        var loc = {
            id: uid(),
            stationId: info.id,
            name: info.name,
            registeredDate: new Date(),
            days: [{ id:uid(), date:new Date(vf), max:30, min:22, condition:"Sin pronóstico.", checked:false, icon:"cloud" }]
        };
        state.forecast.locations.push(loc);
        renderForecastTable();
        updatePageTitle();
        toast("Estación "+info.name+" agregada","success");
    }

    function changeStation(locationId, newStationId, anchorEl){
        closeTooltip();
        if(!newStationId) return;
        var loc = findLocation(locationId);
        if(!loc) return;
        var sector = state.forecast.sector;
        if(loc.stationId === newStationId) return;
        if(!confirm("¿Cambiar esta fila a la estación seleccionada? Se mantendrán los días de pronóstico.")) return;
        var info = getEstacionInfo(sector, newStationId);
        if(!info) return;
        loc.stationId = info.id;
        loc.name = info.name;
        loc.registeredDate = new Date();
        renderForecastTable();
        toast("Estación cambiada a "+info.name,"info");
    }

    function removeLocation(locationId){
        var loc = findLocation(locationId);
        if(!loc) return;
        if(!confirm("¿Quitar la estación "+loc.name+" del pronóstico actual?")) return;
        state.forecast.locations = state.forecast.locations.filter(function(l){return l.id!==locationId;});
        renderForecastTable();
        updatePageTitle();
        toast("Estación "+loc.name+" retirada","warning");
    }

    function addDay(locationId){
        var loc = findLocation(locationId);
        if(!loc) return;
        var lastDay = loc.days[loc.days.length-1];
        var newDate = new Date(lastDay.date);
        newDate.setDate(newDate.getDate()+1);
        loc.days.push({ id:uid(), date:newDate, max:30, min:22, condition:"Sin pronóstico.", checked:false, icon:"cloud" });
        renderForecastTable();
        toast("Día agregado a "+loc.name,"success");
    }

    function removeDay(locationId, dayId){
        var loc = findLocation(locationId);
        if(!loc) return;
        if(loc.days.length<=1){ toast("Cada estación debe tener al menos 1 día","warning"); return; }
        if(!confirm("¿Eliminar este día de pronóstico?")) return;
        loc.days = loc.days.filter(function(d){return d.id!==dayId;});
        renderForecastTable();
        toast("Día eliminado","warning");
    }

    function clearStationForecast(locationId){
        var loc = findLocation(locationId);
        if(!loc) return;
        if(!confirm("¿Limpiar todo el pronóstico de "+loc.name+"? Se restablecerá a 1 día por defecto.")) return;
        var vf = state.forecast.validFrom;
        loc.days = [{ id:uid(), date:new Date(vf), max:30, min:22, condition:"Sin pronóstico.", checked:false, icon:"cloud" }];
        loc.registeredDate = new Date();
        renderForecastTable();
        toast("Pronóstico de "+loc.name+" reiniciado","warning");
    }

    function showStationDetails(locationId, anchorEl){
        var loc = findLocation(locationId);
        if(!loc) return;
        var info = getEstacionInfo(state.forecast.sector, loc.stationId);
        if(!info) return;
        var h = '<div class="flex flex-col gap-2">';
        h += '<div class="flex items-center justify-between"><span class="font-title-sm text-body-md font-bold text-on-surface">'+info.name+'</span><button onclick="(function(){var t=document.getElementById(\\\'station-tooltip\\\');if(t)t.parentNode.removeChild(t);})()" class="text-on-surface-variant hover:text-error"><span class="material-symbols-outlined text-sm">close</span></button></div>';
        h += '<div class="border-t border-outline-variant/50 my-1"></div>';
        h += '<div class="grid grid-cols-2 gap-2 text-body-sm">';
        h += '<span class="text-on-surface-variant">Provincia:</span><span class="text-on-surface">'+info.provincia+'</span>';
        h += '<span class="text-on-surface-variant">Departamento:</span><span class="text-on-surface">'+info.depto+'</span>';
        h += '<span class="text-on-surface-variant">Tipo:</span><span class="text-on-surface">'+info.tipoLabel+'</span>';
        h += '<span class="text-on-surface-variant">Código:</span><span class="text-on-surface font-data-mono">'+info.id+'</span>';
        h += '<span class="text-on-surface-variant">Altitud:</span><span class="text-on-surface font-data-mono">'+info.alt+' msnm</span>';
        h += '<span class="text-on-surface-variant">Latitud:</span><span class="text-on-surface font-data-mono">'+info.lat.toFixed(4)+'°</span>';
        h += '<span class="text-on-surface-variant">Longitud:</span><span class="text-on-surface font-data-mono">'+info.lon.toFixed(4)+'°</span>';
        h += '</div>';
        h += '<div class="border-t border-outline-variant/50 my-1"></div>';
        h += '<span class="text-body-sm text-on-surface-variant">Días de pronóstico: <strong>'+loc.days.length+'</strong></span>';
        h += '</div>';
        showTooltip(anchorEl, h);
    }

    function showNearbyStations(locationId, anchorEl){
        var loc = findLocation(locationId);
        if(!loc) return;
        var sector = state.forecast.sector;
        var info = getEstacionInfo(sector, loc.stationId);
        if(!info) return;

        var cercanas = [];
        for(var dzKey in CATALOGO_ESTACIONES){
            var estaciones = CATALOGO_ESTACIONES[dzKey];
            for(var i=0;i<estaciones.length;i++){
                if(estaciones[i].id===loc.stationId && dzKey===sector) continue;
                var dist = calcDistancia(info.lat, info.lon, estaciones[i].lat, estaciones[i].lon);
                cercanas.push({estacion:estaciones[i], distancia:dist, dz:dzKey, mismaDZ:(dzKey===sector)});
            }
        }
        cercanas.sort(function(a,b){return a.distancia - b.distancia;});
        cercanas = cercanas.slice(0, 30);

        var enDZ = 0; var fueraDZ = 0;
        for(var k=0;k<cercanas.length;k++){ if(cercanas[k].mismaDZ) enDZ++; else fueraDZ++; }

        var h = '<div class="flex flex-col gap-2">';
        h += '<div class="flex items-center justify-between"><span class="font-title-sm text-body-md font-bold text-on-surface">Estaciones cercanas a '+info.name+'</span><button onclick="(function(){var t=document.getElementById(\\\'station-tooltip\\\');if(t)t.parentNode.removeChild(t);})()" class="text-on-surface-variant hover:text-error"><span class="material-symbols-outlined text-sm">close</span></button></div>';
        h += '<div class="border-t border-outline-variant/50 my-1"></div>';
        h += '<span class="text-body-sm text-on-surface-variant">Top '+cercanas.length+' más cercanas — '+enDZ+' en '+sector+' + '+fueraDZ+' en otras DZ</span>';
        if(fueraDZ>0){
            h += '<div class="flex items-center gap-3 text-xs text-on-surface-variant"><span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-primary/30 border border-primary/50"></span> '+sector+'</span><span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-surface-container-high border border-outline-variant"></span> Otra DZ</span></div>';
        }
        h += '<div class="flex flex-col gap-1 max-h-[280px] overflow-y-auto">';
        for(var j=0;j<cercanas.length;j++){
            var c = cercanas[j];
            var dotColor = c.distancia<50?'bg-green-500':c.distancia<150?'bg-yellow-500':'bg-error';
            var bgClass = c.mismaDZ ? 'bg-surface-container-low' : 'bg-surface-container-high border border-outline-variant/40';
            h += '<div class="flex items-center justify-between px-2 py-1.5 rounded-DEFAULT text-body-sm '+bgClass+'">';
            h += '<div class="flex items-center gap-2 min-w-0">';
            h += '<span class="w-1.5 h-1.5 rounded-full shrink-0 '+dotColor+'"></span>';
            h += '<span class="text-on-surface font-medium truncate">'+c.estacion.name+'</span>';
            if(!c.mismaDZ){
                h += '<span class="text-xs shrink-0 px-1.5 py-0.5 rounded text-on-secondary bg-secondary/70 font-data-mono">'+c.dz+'</span>';
            }
            h += '<span class="text-on-surface-variant text-xs truncate">('+c.estacion.alt+'msnm, '+c.estacion.tipoLabel+')</span>';
            h += '</div>';
            h += '<span class="font-data-mono text-on-surface-variant text-xs shrink-0 ml-2">'+c.distancia+' km</span>';
            h += '</div>';
        }
        h += '</div></div>';
        showTooltip(anchorEl, h);
    }

    function showChangeStationDropdown(locationId, anchorEl){
        var loc = findLocation(locationId);
        if(!loc) return;
        var sector = state.forecast.sector;
        var todas = getEstacionesDZ(sector);

        var h = '<div class="flex flex-col gap-2">';
        h += '<span class="font-title-sm text-body-md font-bold text-on-surface">Cambiar estación</span>';
        h += '<div class="border-t border-outline-variant/50 my-1"></div>';
        h += '<span class="text-body-sm text-on-surface-variant">Seleccione la estación por la cual reemplazar <strong>'+loc.name+'</strong>:</span>';
        h += '<select id="change-station-select" class="form-select w-full font-body-md text-body-sm px-3 py-1.5 bg-surface-container-lowest border border-outline rounded-DEFAULT focus:border-secondary outline-none">';
        h += '<option value="">-- Seleccionar --</option>';
        for(var i=0;i<todas.length;i++){
            var sel = todas[i].id===loc.stationId?' selected':'';
            h += '<option value="'+todas[i].id+'"'+sel+'>'+todas[i].name+' ('+todas[i].alt+'msnm, '+todas[i].tipoLabel+')</option>';
        }
        h += '</select>';
        h += '<button id="btn-confirm-change" class="bg-secondary text-on-secondary px-3 py-1.5 rounded-DEFAULT flex items-center justify-center gap-2 text-body-sm font-body-md hover:bg-secondary/80 transition-colors mt-1">';
        h += '<span class="material-symbols-outlined text-sm">swap_horiz</span> Confirmar cambio</button>';
        h += '</div>';
        showTooltip(anchorEl, h);

        setTimeout(function(){
            var confirmBtn = document.getElementById("btn-confirm-change");
            var select = document.getElementById("change-station-select");
            if(confirmBtn && select){
                confirmBtn.addEventListener("click",function(){
                    changeStation(locationId, select.value, anchorEl);
                });
            }
        },20);
    }

    function updateDayField(locationId, dayId, field, value){
        var day = findDay(locationId, dayId);
        if(!day) return;
        if(field==="max"||field==="min"){ value = parseInt(value,10); if(isNaN(value)) value=0; }
        if(field==="checked"){ value = !!value; }
        day[field] = value;
    }

    function saveForecast(){
        state.forecast.sendDate = new Date();
        state.forecast.openingDate = new Date();
        renderAll();
        toast("Pronóstico guardado exitosamente","success");
    }

    function onChangeSector(newSector){
        state.forecast.sector = newSector;
        state.forecast.locations = [];
        renderAll();
        toast("DZ cambiada a "+newSector+". Agregue estaciones para iniciar el pronóstico.","info");
    }

    // ===== DARK MODE =====
    function initDarkMode(){
        var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
        if(prefersDark) setDarkMode(true);
        window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(e){
            setDarkMode(e.matches);
        });
    }

    function toggleDarkMode(){
        setDarkMode(!state.darkMode);
    }

    function setDarkMode(on){
        state.darkMode = on;
        var html = document.documentElement;
        if(on){ html.classList.add("dark"); } else { html.classList.remove("dark"); }
        var icon = document.getElementById("dark-mode-icon");
        if(icon){ icon.textContent = on ? "light_mode" : "dark_mode"; }
    }

    // ===== SIDEBAR =====
    function toggleSidebar(){
        var sidebar = document.getElementById("sidebar");
        var overlay = document.getElementById("sidebar-overlay");
        var isOpen = sidebar.classList.contains("open");
        if(isOpen){ sidebar.classList.remove("open"); overlay.classList.remove("active"); }
        else { sidebar.classList.add("open"); overlay.classList.add("active"); }
    }

    function closeSidebar(){
        var sidebar = document.getElementById("sidebar");
        var overlay = document.getElementById("sidebar-overlay");
        sidebar.classList.remove("open");
        overlay.classList.remove("active");
    }

    // ===== TOASTS =====
    function toast(message, type){
        type = type || "info";
        var colors = {success:"bg-green-600",warning:"bg-yellow-600",info:"bg-blue-600",error:"bg-error"};
        var icons = {success:"check_circle",warning:"warning",info:"info",error:"error"};
        var bg = colors[type]||colors.info;
        var icn = icons[type]||icons.info;
        var container = document.getElementById("toast-container");
        var el = document.createElement("div");
        el.className = "toast flex items-center gap-2 px-4 py-3 rounded-DEFAULT text-white text-body-sm font-body-md shadow-lg pointer-events-auto "+bg;
        el.innerHTML = '<span class="material-symbols-outlined text-sm">'+icn+'</span><span>'+message+'</span>';
        container.appendChild(el);
        setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); },3000);
    }

    // ===== EVENT DELEGATION =====
    function setupEvents(){
        document.getElementById("forecast-container").addEventListener("click",function(e){
            var btn = e.target.closest("[data-action]");
            if(!btn) return;
            e.stopPropagation();
            var action = btn.dataset.action;
            var locId = btn.dataset.locationId;
            var dayId = btn.dataset.dayId;
            if(action==="remove-location"){ removeLocation(locId); return; }
            if(action==="add-day"){ addDay(locId); return; }
            if(action==="remove-day"){ removeDay(locId, dayId); return; }
            if(action==="nearby"){ showNearbyStations(locId, btn); return; }
            if(action==="details"){ showStationDetails(locId, btn); return; }
            if(action==="change-station"){ showChangeStationDropdown(locId, btn); return; }
            if(action==="clear-station"){ clearStationForecast(locId); return; }
        });

        document.getElementById("forecast-container").addEventListener("change",function(e){
            var el = e.target.closest("[data-field]");
            if(!el) return;
            var field = el.dataset.field;
            var locId = el.dataset.locationId;
            var dayId = el.dataset.dayId;
            var value = el.type==="checkbox" ? el.checked : el.value;
            updateDayField(locId, dayId, field, value);
        });

        document.getElementById("forecast-container").addEventListener("input",function(e){
            var el = e.target.closest("[data-field]");
            if(!el) return;
            if(el.type==="checkbox") return;
            var field = el.dataset.field;
            var locId = el.dataset.locationId;
            var dayId = el.dataset.dayId;
            updateDayField(locId, dayId, field, el.value);
        });

        document.getElementById("metadata-container").addEventListener("change",function(e){
            var el = e.target.closest("[data-action]");
            if(!el) return;
            var action = el.dataset.action;
            if(action==="update-sector"){ onChangeSector(el.value); return; }
            if(action==="update-zone"){ state.forecast.zone = el.value; }
        });

        document.getElementById("btn-save").addEventListener("click",saveForecast);
        document.getElementById("btn-back").addEventListener("click",function(){ toast("Navegando atrás...","info"); });
        document.getElementById("btn-close").addEventListener("click",function(){
            if(confirm("¿Desea cerrar esta vista?")){ toast("Vista cerrada","info"); }
        });
        document.getElementById("btn-logout").addEventListener("click",function(){ toast("Sesión cerrada","info"); });
        document.getElementById("btn-dark-mode").addEventListener("click",toggleDarkMode);
        document.getElementById("menu-toggle").addEventListener("click",toggleSidebar);
        document.getElementById("sidebar-overlay").addEventListener("click",closeSidebar);

        document.getElementById("forecast-container").addEventListener("click",function(e){
            if(e.target.id==="btn-add-station"){
                var select = document.getElementById("add-station-select");
                if(select && select.value){
                    addStationFromCatalog(select.value);
                } else {
                    toast("Seleccione una estación del catálogo","warning");
                }
            }
        });

        var navLinks = document.querySelectorAll(".nav-link");
        for(var i=0;i<navLinks.length;i++){
            navLinks[i].addEventListener("click",function(e){
                e.preventDefault();
                closeSidebar();
                toast("Navegando a "+this.textContent.trim(),"info");
            });
        }

        document.addEventListener("click",function(e){
            var tip = document.getElementById("station-tooltip");
            if(tip && !tip.contains(e.target)){
                var trigger = document.querySelector("[data-action].active-trigger");
                if(!trigger || !trigger.contains(e.target)){
                    closeTooltip();
                }
            }
        });
    }

    function init(){
        initDarkMode();
        initForecastData();
        renderAll();
        setupEvents();
    }

    document.addEventListener("DOMContentLoaded",init);
})();
</script>`;

// Replace the script section
const scriptStart = html.indexOf("<script>");
const scriptEnd = html.lastIndexOf("</script>") + "</script>".length;

if (scriptStart >= 0 && scriptEnd > scriptStart) {
    html = html.substring(0, scriptStart) + newScript + html.substring(scriptEnd);
    fs.writeFileSync(htmlPath, html, "utf-8");
    console.log("Updated intpronostico.html with real station catalog");
    console.log("New file size:", html.length, "bytes");
} else {
    console.error("Could not find script tags in HTML");
}
