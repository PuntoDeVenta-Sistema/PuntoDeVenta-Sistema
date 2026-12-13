# Mostrador — frontend de ventas

Aplicación React + Vite implementada a partir de [Implementacion.md](./Implementacion.md), [integracion_API.md](./integracion_API.md) y [ESTILO_DESARROLLO.md](./ESTILO_DESARROLLO.md). Consume el backend Express mediante HTTP. No incluye datos de demostración ni sustituye las validaciones comerciales del servidor.

## Preparar y ejecutar

Requiere Node.js 22.12 o posterior. En PowerShell:

```powershell
cd E:\codigo\frontend-base
npm.cmd install
Copy-Item .env.example .env
npm.cmd run dev
```

El frontend se abre en `http://localhost:5173`. Con `VITE_API_URL=/api`, Vite envía las solicitudes a `http://127.0.0.1:3000`. El backend debe estar ejecutándose por separado con su base, administrador y licencia configurados.

Para conectar desde otra PC, editar `.env` antes de compilar:

```dotenv
VITE_API_URL=http://IP-REAL-DEL-SERVIDOR:3000/api
```

No usar `localhost` como dirección de un servidor que está en otra PC. El backend debe escuchar en la interfaz de red correspondiente y aceptar el origen del frontend mediante su configuración CORS. Usar HTTPS cuando corresponda. Las variables `VITE_*` son públicas y se incorporan al bundle; cambiar la IP requiere reconstruirlo.

```powershell
npm.cmd run build
npm.cmd run preview
```

La salida está en `dist/`. El proxy de desarrollo no se incluye en la compilación: en producción usar la URL absoluta configurada, o un servidor web que reenvíe `/api` al backend si se conserva esa dirección relativa. Las tareas de VS Code para desarrollo y compilación están en [.vscode/tasks.json](./.vscode/tasks.json).

## Funciones

- Ventas: búsqueda por nombre o código exacto, carrito persistente al cambiar de vista, unidades y porciones de peso, edición y agrupación, medio de pago y atajos. Los importes anteriores al cobro se identifican como estimados. El resultado definitivo procede de la API.
- Productos: consulta de activos/inactivos, alta y edición administrativa, baja lógica, ajustes de stock con signo y motivo, recetas, importación y exportación CSV, lista PDF alfabética con precios por kg.
- Caja y usuarios: saldos consultados, apertura, cierre, conteo cero u omitido, fondo inicial antes de la primera venta, movimientos manuales, acceso con selector público, cambio de cuenta y contraseñas.
- Ventas y devoluciones: caja actual, historial mensual, precios históricos, cantidad ya devuelta y restante, devolución por porciones completas y decisión de reposición por línea.
- Estadísticas: un mes calendario por consulta, todas las páginas de hasta 200 registros, cajas/carteras, diferencias de efectivo, cantidades, peso e importes históricos, reintegros por medio y stock bajo actual.
- Licencias: estado al iniciar y cada 30 segundos, respuesta a cabeceras y HTTP 423, aviso de gracia, renovación e importación para administradores. Las consultas, exportación, acceso y cierre continúan disponibles durante bloqueo.

El UUID y el token se comparten entre pestañas del mismo origen. Un cambio de sesión descarta las consultas del contexto anterior. La caja se consulta al iniciar, después de cambios, al recuperar foco y cada 15 segundos. No hay reenvíos automáticos de operaciones comerciales. Ante una respuesta perdida, el operador revisa el historial.

## Contrato esperado

El frontend está construido **suponiendo implementados los ajustes del backend**, según lo solicitado. Los nombres concretos elegidos para las ampliaciones están en [CONTRATO_FRONTEND.md](./CONTRATO_FRONTEND.md). La integración con el backend actual puede rechazar esas llamadas hasta que se implementen.

No se modificaron los servicios, modelos, SQL ni documentos del backend. Para licencias se usa [LICENCIAS_FUNCIONAMIENTO.md](../backend-base/LICENCIAS_FUNCIONAMIENTO.md), que reemplaza el diseño v0.3 citado inicialmente.

## Estructura

[src/App.jsx](./src/App.jsx) contiene navegación y contexto compartido. Las cinco vistas están en [src/pages/](./src/pages/); los formularios y controles reutilizables, en [src/components/](./src/components/). [src/services/](./src/services/) concentra HTTP, sesión, archivos y cálculos de presentación. [src/hooks/useCarrito.js](./src/hooks/useCarrito.js) administra el carrito; los otros hooks resuelven cancelación de consultas y bloqueo de envíos.

React y React DOM renderizan la aplicación; Vite compila; jsPDF genera el PDF descargable y se carga solo al solicitarlo. Vitest, Testing Library y jsdom se usan exclusivamente para pruebas. No hay router, librería de estado global ni SDK de Supabase.

## Verificación

```powershell
npm.cmd test
npm.cmd run build
```

Las pruebas usan respuestas HTTP simuladas y cubren porciones, importes históricos, conteos cero/nulo, límites mensuales, paginación, errores e incertidumbre, invalidación entre pestañas, venta por teclado sin duplicación, conservación del carrito, cambio de cuenta, cierre sin logout, devolución y bloqueo por licencia.

La verificación contra una instalación real requiere implementar primero las ampliaciones indicadas y ejecutar el backend. Las pruebas simuladas no certifican transacciones, persistencia, permisos o cálculos del servidor.

Para la aceptación integrada, repetir los casos de [ESTILO_DESARROLLO.md](./ESTILO_DESARROLLO.md): dos pestañas y dos terminales, cierre concurrente, venta con tres porciones de 250 g y devoluciones sucesivas, pérdida de respuesta, CSV con ceros iniciales, exportación/PDF y conjuntos de más de 200 registros. Confirmar saldos y stock con respuestas reales del backend.
