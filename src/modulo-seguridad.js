// modulo-seguridad.js — token de sesión (JWT) + progreso de módulos en la tabla `progreso`
// Va en src/ de easy-sinfony-auth-api. Requiere: npm i jsonwebtoken y JWT_SECRET en .env
const express = require('express');
const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET;

// Módulo de la web -> final del código de la lección en la tabla `leccion`
// (GUI-INT / UKE-INT = Introducción, GUI-PAR / UKE-PAR = Partes, GUI-TAB / UKE-TAB = Tablaturas, GUI-ACO / UKE-ACO = Acordes)
const MODULOS = new Map([['introduccion', 'INT'], ['partes', 'PAR'], ['tablaturas', 'TAB'], ['acordes', 'ACO']]);
const MODULO_POR_SUFIJO = new Map([...MODULOS].map(([m, s]) => [s, m]));

function firmarToken(u) {                       // se usa en el login
  return jwt.sign({ id: u.id_usuario, correo: u.correo }, SECRET, { expiresIn: '7d' });
}

function verificarToken(req, res, next) {
  const h = req.headers.authorization || '';
  try {
    req.usuario = jwt.verify(h.replace('Bearer ', ''), SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Sesión no válida. Inicia sesión de nuevo.' });
  }
}

function crearRouter(pool) {                    // pool = el de src/config/db.js
  const r = express.Router();

  // Confirma la sesión y devuelve los datos del usuario
  r.get('/auth/yo', verificarToken, async (req, res) => {
    const [rows] = await pool.query(
      `SELECT u.nombre, u.apellido, u.correo, u.id_instrumento, i.nombre AS instrumento
         FROM usuario u LEFT JOIN instrumento i ON i.id_instrumento = u.id_instrumento
        WHERE u.id_usuario = ?`, [req.usuario.id]);
    if (!rows.length) return res.status(401).json({ message: 'Usuario no encontrado.' });
    res.json({ usuario: rows[0] });
  });

  // Progreso del usuario en su instrumento actual
  r.get('/progreso', verificarToken, async (req, res) => {
    const [rows] = await pool.query(
      `SELECT l.codigo, p.estado
         FROM progreso p
         JOIN leccion l ON l.id_leccion = p.id_leccion
         JOIN usuario u ON u.id_usuario = p.id_usuario AND u.id_instrumento = l.id_instrumento
        WHERE p.id_usuario = ?`, [req.usuario.id]);
    const progreso = rows
      .map((f) => ({ modulo: MODULO_POR_SUFIJO.get(f.codigo.split('-').pop()), estado: f.estado }))
      .filter((f) => f.modulo);
    res.json({ progreso });
  });

  // Guarda un módulo como completado u omitido
  r.put('/progreso/:modulo', verificarToken, async (req, res) => {
    const sufijo = MODULOS.get(req.params.modulo), { estado } = req.body;
    if (!sufijo || !['completada', 'omitida'].includes(estado))
      return res.status(400).json({ message: 'Módulo o estado no válido.' });
    const [l] = await pool.query(
      `SELECT l.id_leccion FROM leccion l
         JOIN usuario u ON u.id_instrumento = l.id_instrumento
        WHERE u.id_usuario = ? AND l.codigo LIKE ?`, [req.usuario.id, '%-' + sufijo]);
    if (!l.length)
      return res.status(400).json({ message: 'Primero elige un instrumento.' });
    await pool.query(
      `INSERT INTO progreso (id_usuario, id_leccion, estado) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE estado = VALUES(estado), fecha = CURRENT_TIMESTAMP`,
      [req.usuario.id, l[0].id_leccion, estado]);
    res.json({ modulo: req.params.modulo, estado });
  });

  return r;
}

module.exports = { firmarToken, verificarToken, crearRouter };
