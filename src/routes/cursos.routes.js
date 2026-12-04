// ---------------------------------------------------------------------
// Rutas del módulo de cursos. Se montan en /api (ver src/app.js).
// ---------------------------------------------------------------------
const express = require('express');
const {
  listarInstrumentos,
  listarLecciones,
  obtenerInstrumentoUsuario,
  elegirInstrumento
} = require('../controllers/cursos.controller');
const { verificarToken } = require('../modulo-seguridad');

const router = express.Router();

router.get('/instrumentos', listarInstrumentos);
router.get('/instrumentos/:id/lecciones', listarLecciones);
// Rutas privadas: exigen token (NC-01); el usuario sale del token, no del cuerpo ni de la URL
router.get('/usuarios/instrumento', verificarToken, obtenerInstrumentoUsuario);
router.put('/usuarios/instrumento', verificarToken, elegirInstrumento);

module.exports = router;
