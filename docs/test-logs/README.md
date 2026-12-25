# Logs dos testes

Saída completa dos testes automatizados, gerada em 25/12/2026, depois da troca para o catálogo de supermercado, usando os mesmos
comandos do README principal:

| Arquivo | Comando | Resultado |
| --- | --- | --- |
| [`backend.log`](backend.log) | `docker compose run --rm backend npm test -- --verbose` | 65 testes passando (5 arquivos) |
| [`frontend.log`](frontend.log) | `cd frontend && npx vitest run --reporter=verbose` (no Docker: `docker run --rm mercado-web-build npm test`) | 33 testes passando (5 arquivos) |

Cada push também roda os testes no GitHub Actions. Os logs de cada execução ficam na aba
[Actions](https://github.com/wlfsantos/teste-tecnico-remopt/actions) do repositório (clique numa execução
e depois no job "Backend" ou "Frontend").
