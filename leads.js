/**
 * leads.js — PILAR Empresarial v3.0
 * Sistema centralizado de captura de leads
 *
 * Endpoints activos:
 *   CX   → LeadConnector webhook (ACTIVO ✅)
 *   GS   → Google Apps Script + Sheet (pendiente [VALIDAR V1/V2])
 *
 * Designed by Soul Lens · Powered by Xplorers Startups
 */

(function () {
  'use strict';

  // ── CX WEBHOOK — ACTIVO ✅ ────────────────────────────────────────────────
  var CX_ENDPOINT = 'https://services.leadconnectorhq.com/hooks/VBSG44cfUggfdFRknzJz/webhook-trigger/de609ae9-a907-4e26-950f-81c47a0c5d96';

  // ── GOOGLE APPS SCRIPT — [VALIDAR V1] ────────────────────────────────────
  // Cuando esté desplegado, pegar la URL aquí para doble captura
  var GS_ENDPOINT = ''; // https://script.google.com/macros/s/XXXXX/exec

  // ── Namespace global PILAR ────────────────────────────────────────────────
  window.PILAR = window.PILAR || {};

  /**
   * submitLead(data, redirectUrl)
   * @param {Object} data   — campos del formulario + metadatos
   * @param {string} redirectUrl — '/gracias' u otra URL de destino
   */
  window.PILAR.submitLead = function (data, redirectUrl) {

    // ── Enriquecer payload ───────────────────────────────────────────────────
    data.timestamp    = new Date().toISOString();
    data.fuente       = data.fuente    || document.location.pathname;
    data.pilar        = data.pilar     || 'general';
    data.tipo_form    = data.tipo_form || 'lead';
    data.ciudad       = data.ciudad    || '';
    data.mensaje      = data.mensaje   || '';
    data.empresa      = data.empresa   || '';
    data.url_origen   = window.location.href;
    data.utm_source   = _getParam('utm_source');
    data.utm_medium   = _getParam('utm_medium');
    data.utm_campaign = _getParam('utm_campaign');

    // ── Mapeo CX (firstName / phone para campos nativos del CRM) ────────────
    var cxPayload = {
      firstName   : (data.nombre   || '').split(' ')[0],
      lastName    : (data.nombre   || '').split(' ').slice(1).join(' '),
      phone       : data.whatsapp  || '',
      email       : data.email     || '',
      city        : data.ciudad    || '',
      source      : 'PILAR Web · ' + (data.fuente || ''),
      tags        : ['pilar-web', 'pilar-' + data.pilar, data.tipo_form],
      customField : {
        pilar       : data.pilar,
        fuente      : data.fuente,
        tipo_form   : data.tipo_form,
        empresa     : data.empresa,
        mensaje     : data.mensaje,
        giro        : data.giro        || '',
        facturacion : data.facturacion || '',
        empleados   : data.empleados   || '',
        especialidad: data.especialidad || '',
        utm_source  : data.utm_source,
        utm_medium  : data.utm_medium,
        utm_campaign: data.utm_campaign,
        url_origen  : data.url_origen,
        timestamp   : data.timestamp
      }
    };

    // ── DataLayer push ────────────────────────────────────────────────────────
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event        : 'lead_submit',
      pilar        : data.pilar,
      source       : data.fuente,
      form         : data.tipo_form,
      cx_active    : 'si',
      gs_active    : GS_ENDPOINT ? 'si' : 'no'
    });

    // ── Enviar a CX (POST JSON) ───────────────────────────────────────────────
    fetch(CX_ENDPOINT, {
      method  : 'POST',
      headers : { 'Content-Type': 'application/json' },
      body    : JSON.stringify(cxPayload),
      mode    : 'no-cors'   // webhook no requiere CORS response
    })
    .then(function () {
      // ── Enviar a Google Sheet si está configurado (backup async) ──────────
      if (GS_ENDPOINT) {
        var params = new URLSearchParams(data).toString();
        fetch(GS_ENDPOINT + '?' + params, { method: 'GET', mode: 'no-cors' })
          .catch(function () {}); // silencioso — no bloquea UX
      }
      _handleSuccess(redirectUrl);
    })
    .catch(function (err) {
      console.error('[PILAR leads.js] Error CX:', err);
      // Fallback — no bloquear UX si el fetch falla
      if (GS_ENDPOINT) {
        var params = new URLSearchParams(data).toString();
        fetch(GS_ENDPOINT + '?' + params, { method: 'GET', mode: 'no-cors' }).catch(function(){});
      }
      _handleSuccess(redirectUrl);
    });

  };

  // ── Helpers ──────────────────────────────────────────────────────────────────
  function _handleSuccess(redirectUrl) {
    if (redirectUrl) {
      window.location.href = redirectUrl;
    }
  }

  function _getParam(name) {
    try {
      return new URLSearchParams(window.location.search).get(name) || '';
    } catch (e) { return ''; }
  }

  // Exponer estado para debug
  window.PILAR.version    = 'v3.0';
  window.PILAR.cx_active  = true;
  window.PILAR.gs_pending = !GS_ENDPOINT;

})();
