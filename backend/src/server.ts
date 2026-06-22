import { env } from "./config/env";
import { app } from "./app";

const server = app.listen(env.PORT, () => {
  console.info(`API Amor e biscoito ouvindo na porta ${env.PORT}`);
});

function shutdown(signal: NodeJS.Signals): void {
  console.info(`Recebido ${signal}. Encerrando servidor HTTP.`);
  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
