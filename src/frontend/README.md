# Frontend do VolunJá

Aplicação React com Vite. A configuração do banco, as migrações e os comandos
completos para PowerShell estão no [README da raiz](../../README.md#testes-locais).

Em `src/frontend`:

```powershell
npm.cmd ci
npm.cmd run dev
```

O servidor de desenvolvimento encaminha `/api` para `127.0.0.1:8000`.
Para conferir a versão de produção com MySQL e Nginx, inicie o Docker Compose
pela raiz do repositório.

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Com o sistema e as contas fictícias em execução:

```powershell
npx.cmd playwright install chromium
$env:DEMO_PASSWORD = 'SenhaDeTeste123!'
$env:E2E_BASE_URL = 'http://127.0.0.1:8080'
npm.cmd run test:e2e
npx.cmd playwright show-report
```

Ajuste `E2E_BASE_URL` se o Compose usar outra porta. Os testes utilizam contas
próprias e removem somente os registros que criaram. Relatório e capturas ficam
em `playwright-report` e `test-results`, ignorados pelo Git; as evidências devem
ser anexadas às PRs.

As páginas privadas e o portal de recursos são carregados sob demanda. Durante
o download, a aplicação apresenta um estado de carregamento acessível. As
consultas continuam usando os serviços HTTP e a sessão compartilhados.
