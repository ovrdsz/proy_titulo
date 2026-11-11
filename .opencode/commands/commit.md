---
description: Commit y push de frontend y backend
---

Haz commit y push de todos los cambios locales en este proyecto y en el repo hermano.

Repos, en este orden:

1. Este directorio (frontend).
2. `../backendGestionTicketsNacimiento` (backend).

Para cada repo:

1. Revisa `git status --porcelain` y `git diff HEAD` (incluye untracked con `git status`).
2. Si no hay cambios, omítelo e informa que está limpio.
3. Si hay cambios, ejecuta `git add -A` y haz un commit con un mensaje de una sola línea.
4. Ejecuta `git push` en la rama actual.

Formato del mensaje: minúscula inicial, español simple, sin prefijos tipo `feat:` ni Conventional Commits, sin punto final. Describe el cambio en una frase corta, por ejemplo:

- `se agrega validación de RUT en formulario de nacimiento`
- `se corrigen estilos del panel admin y se eliminan feriados`

No uses `--force` ni reescribas historial. Los cambios de cada repo van en su propio commit. Al final informa por repo: mensaje usado y resultado del push; si algo falla, muestra el error.
