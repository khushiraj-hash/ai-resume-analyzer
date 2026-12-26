require("dotenv").config();
const { ConfigurationError } = require("./src/config/environment");

async function startServer() {
    const app = require("./src/app");
    const port = app.get("port");
    if (app.get("frontendIndex") && !require("node:fs").existsSync(app.get("frontendIndex"))) {
        throw new ConfigurationError("Frontend build missing. Run npm run build from the repository root.");
    }
    const { connectToDB, connectionDiagnostic } = require("./src/config/database");

    try {
        await connectToDB();
    } catch (error) {
        console.error(connectionDiagnostic(error));
        return process.exit(1);
    }

    app.listen(port, error => {
        if (error) {
            console.error(error.code === "EADDRINUSE" ? "Server port is already in use." : "HTTP server failed to start.");
            return process.exit(1);
        }
        console.log(`Server is running on port ${port}`);
    });
}

startServer().catch(error => {
    console.error(error instanceof ConfigurationError ? error.message : "Application startup failed.");
    process.exit(1);
});
