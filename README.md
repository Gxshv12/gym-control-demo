# Gym Demo · SoftGest

Demostración para recepción de un gimnasio. Todo el catálogo, los socios y los movimientos son ficticios. La aplicación guarda la sesión y los cambios en este navegador y no envía información a ningún servidor.

## Abrir la demo

Puedes abrir `index.html` en Chrome, Edge o Firefox. Para ejecutarla mediante un servidor local:

```bash
python -m http.server 8000
```

Desde la misma carpeta, abre [http://localhost:8000](http://localhost:8000). No necesitas instalar dependencias de aplicación ni usar una base de datos para probarla.

## Qué mostrar

1. **Recepción:** inicia sesión como `recepcion` o `admin` con la contraseña ficticia `GymDemo2026`. Solo administración puede dar de alta productos, reponer existencias y reiniciar la demo.
2. **Checador:** prueba `GYM-001` (vigente) y `GYM-002` (vencido); el historial conserva el resultado y la razón.
3. **Cuotas:** registra un pago del socio vencido y vuelve a checarlo para ver el cambio de vigencia.
4. **Inventario:** vende dos aguas `AG-01` y comprueba que las existencias bajen de 24 a 22. Prueba también un producto con stock bajo.
5. **Alertas:** consulta los socios vencidos y próximos a vencer. Son avisos internos del panel, no mensajes a clientes.

## Ramas

- `main`: versión estable para mostrar.
- `dev`: cambios de desarrollo.
- `stage`: revisión antes de pasar a `main`.

## Alcance

Esta versión es solo una demostración comercial. Las cuentas de muestra no son autenticación segura. Los pagos y ventas son registros simulados: no procesan dinero, emiten facturas ni conectan terminales. El checador no acciona un torniquete. La operación real requiere autenticación del lado servidor, roles, base de datos compartida y respaldos, protección de datos personales, y revisar las reglas de acceso y cobro del negocio.
