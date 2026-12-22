require("dotenv").config();

async function startServer() {
    const { port } = require("./src/config/environment");
    const app = require("./src/app");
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

startServer().catch(() => {
    console.error("Application startup failed. Check the server configuration, including PORT and CLIENT_ORIGIN.");
    process.exit(1);
});
