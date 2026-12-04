// ---------------------------------------------------------------------
// Pruebas unitarias - Middleware de validación (validar.js)  [NC-02]
// Ejecutar con:  npm test
// ---------------------------------------------------------------------
const { validarRegistro, validarLogin } = require('../src/middlewares/validar');

function crearRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

const registroValido = { nombre: 'Ana', apellido: 'Pérez', correo: 'ana@correo.com', contrasena: 'Clave1234' };

describe('validarRegistro', () => {
  test('continúa si los datos son válidos', () => {
    const res = crearRes();
    const next = jest.fn();
    validarRegistro({ body: registroValido }, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  test('responde 400 si falta algún campo obligatorio', () => {
    const res = crearRes();
    const next = jest.fn();
    validarRegistro({ body: { ...registroValido, apellido: '' } }, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });

  test('responde 400 si no hay cuerpo', () => {
    const res = crearRes();
    const next = jest.fn();
    validarRegistro({}, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });

  test('responde 400 si el correo tiene formato inválido', () => {
    const res = crearRes();
    const next = jest.fn();
    validarRegistro({ body: { ...registroValido, correo: 'ana-correo.com' } }, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json.mock.calls[0][0].mensaje).toMatch(/correo/i);
    expect(next).not.toHaveBeenCalled();
  });

  test('responde 400 si la contraseña tiene menos de 8 caracteres', () => {
    const res = crearRes();
    const next = jest.fn();
    validarRegistro({ body: { ...registroValido, contrasena: '1234567' } }, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json.mock.calls[0][0].mensaje).toMatch(/8 caracteres/);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('validarLogin', () => {
  test('continúa si llegan correo y contraseña', () => {
    const res = crearRes();
    const next = jest.fn();
    validarLogin({ body: { correo: 'ana@correo.com', contrasena: 'Clave1234' } }, res, next);

    expect(next).toHaveBeenCalled();
  });

  test('responde 400 si falta la contraseña', () => {
    const res = crearRes();
    const next = jest.fn();
    validarLogin({ body: { correo: 'ana@correo.com' } }, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });

  test('responde 400 si no hay cuerpo', () => {
    const res = crearRes();
    const next = jest.fn();
    validarLogin({}, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
});
