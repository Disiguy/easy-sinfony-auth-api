// ---------------------------------------------------------------------
// Prueba de control de acceso (M1 / NC-01): las 5 rutas privadas de la API
// deben responder 401 cuando se llaman SIN token. Usa la aplicación real
// (src/app.js) con la base de datos simulada. Equivale a la medición que hice
// en Postman. Ejecutar con:  npm test
// ---------------------------------------------------------------------
process.env.JWT_SECRET = 'clave_de_prueba';

jest.mock('../src/config/db', () => ({ query: jest.fn(), execute: jest.fn() }));

const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');

const RUTAS_PRIVADAS = [
  ['get', '/api/auth/yo'],
  ['get', '/api/progreso'],
  ['put', '/api/progreso/introduccion'],
  ['get', '/api/usuarios/instrumento'],
  ['put', '/api/usuarios/instrumento'],
];

describe('M1 - Rutas privadas sin token', () => {
  test.each(RUTAS_PRIVADAS)('%s %s responde 401 sin token', async (metodo, ruta) => {
    const res = await request(app)[metodo](ruta).send({ id_instrumento: 1, estado: 'completada' });

    expect(res.status).toBe(401);
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('controlabilidad de acceso X = 5 / 5 = 1,00', async () => {
    let conToken = 0;
    for (const [metodo, ruta] of RUTAS_PRIVADAS) {
      const res = await request(app)[metodo](ruta).send({});
      if (res.status === 401) conToken++;
    }
    expect(conToken / RUTAS_PRIVADAS.length).toBe(1);
  });
});
