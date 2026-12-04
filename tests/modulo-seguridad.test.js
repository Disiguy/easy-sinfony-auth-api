// ---------------------------------------------------------------------
// Pruebas unitarias - Módulo de seguridad (JWT y progreso)  [NC-02]
// Se prueban verificarToken y las rutas /auth/yo y /progreso con Supertest;
// la base de datos se simula (mock), por eso NO necesitan MySQL encendido.
// Ejecutar con:  npm test
// ---------------------------------------------------------------------
process.env.JWT_SECRET = 'clave_de_prueba';

const jwt = require('jsonwebtoken');
const express = require('express');
const request = require('supertest');
const { firmarToken, verificarToken, crearRouter } = require('../src/modulo-seguridad');

const pool = { query: jest.fn() };
const app = express();
app.use(express.json());
app.use('/api', crearRouter(pool));

const token = firmarToken({ id_usuario: 5, correo: 'ana@correo.com' });
const auth = { Authorization: 'Bearer ' + token };

beforeEach(() => pool.query.mockReset());

// ============================ verificarToken ============================
describe('verificarToken', () => {
  function crearRes() {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
  }

  test('sin token responde 401 y no continúa', () => {
    const res = crearRes();
    const next = jest.fn();
    verificarToken({ headers: {} }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('con token inválido responde 401', () => {
    const res = crearRes();
    const next = jest.fn();
    verificarToken({ headers: { authorization: 'Bearer abc.def.ghi' } }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('con token firmado con otra clave responde 401', () => {
    const res = crearRes();
    const next = jest.fn();
    const ajeno = jwt.sign({ id: 5 }, 'otra_clave');
    verificarToken({ headers: { authorization: 'Bearer ' + ajeno } }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('con token válido guarda el usuario en req.usuario y continúa', () => {
    const res = crearRes();
    const next = jest.fn();
    const req = { headers: { authorization: 'Bearer ' + token } };
    verificarToken(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.usuario.id).toBe(5);
    expect(req.usuario.correo).toBe('ana@correo.com');
  });
});

// ============================ GET /api/auth/yo ============================
describe('GET /api/auth/yo', () => {
  test('responde 401 sin token', async () => {
    const res = await request(app).get('/api/auth/yo');

    expect(res.status).toBe(401);
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('devuelve los datos del usuario con token válido', async () => {
    const usuario = { nombre: 'Ana', apellido: 'Pérez', correo: 'ana@correo.com', id_instrumento: 1, instrumento: 'Guitarra' };
    pool.query.mockResolvedValueOnce([[usuario]]);

    const res = await request(app).get('/api/auth/yo').set(auth);

    expect(res.status).toBe(200);
    expect(res.body.usuario).toEqual(usuario);
    expect(pool.query.mock.calls[0][1]).toEqual([5]);
  });

  test('responde 401 si el usuario del token ya no existe', async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const res = await request(app).get('/api/auth/yo').set(auth);

    expect(res.status).toBe(401);
  });
});

// ============================ GET /api/progreso ============================
describe('GET /api/progreso', () => {
  test('responde 401 sin token', async () => {
    const res = await request(app).get('/api/progreso');

    expect(res.status).toBe(401);
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('devuelve el progreso traducido a nombre de módulo', async () => {
    pool.query.mockResolvedValueOnce([[
      { codigo: 'GUI-INT', estado: 'completada' },
      { codigo: 'GUI-TAB', estado: 'omitida' },
    ]]);

    const res = await request(app).get('/api/progreso').set(auth);

    expect(res.status).toBe(200);
    expect(res.body.progreso).toEqual([
      { modulo: 'introduccion', estado: 'completada' },
      { modulo: 'tablaturas', estado: 'omitida' },
    ]);
  });
});

// ======================== PUT /api/progreso/:modulo ========================
describe('PUT /api/progreso/:modulo', () => {
  test('responde 401 sin token', async () => {
    const res = await request(app).put('/api/progreso/introduccion').send({ estado: 'completada' });

    expect(res.status).toBe(401);
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('responde 400 si el módulo no existe', async () => {
    const res = await request(app).put('/api/progreso/inventado').set(auth).send({ estado: 'completada' });

    expect(res.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('responde 400 si el estado no es válido', async () => {
    const res = await request(app).put('/api/progreso/introduccion').set(auth).send({ estado: 'terminado' });

    expect(res.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('responde 400 si el usuario aún no eligió instrumento', async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const res = await request(app).put('/api/progreso/introduccion').set(auth).send({ estado: 'completada' });

    expect(res.status).toBe(400);
    expect(pool.query).toHaveBeenCalledTimes(1);
  });

  test('guarda el módulo como completado para el usuario del token', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id_leccion: 11 }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);

    const res = await request(app).put('/api/progreso/acordes').set(auth).send({ estado: 'completada' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ modulo: 'acordes', estado: 'completada' });
    expect(pool.query.mock.calls[1][1]).toEqual([5, 11, 'completada']);
  });
});
