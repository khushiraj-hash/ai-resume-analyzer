const dns = require("dns");
// Keep the local Atlas DNS workaround without overriding the host's resolver.
if (process.env.NODE_ENV !== "production") dns.setServers(["8.8.8.8"]);

const mongoose = require("mongoose");

function connectionDiagnostic(error) {
    if (!process.env.MONGO_URI?.trim()) {
        return "MongoDB connection URI is missing. Set MONGO_URI.";
    }
    // Server selection errors can wrap a separate failure for each database host.
    const servers = error?.reason?.servers;
    const failures = [error];
    if (servers instanceof Map) {
        for (const server of servers.values()) failures.push(server?.error);
    }
    const causes = failures.flatMap(failure => [failure, failure?.cause]).filter(Boolean);

    if (causes.some(e => e.code === 18 || e.codeName === "AuthenticationFailed" ||
        (e.code === 8000 && /auth.*fail/i.test(e.message)))) {
        return "MongoDB authentication failed. Check the database user credentials.";
    }
    if (causes.some(e => e.name === "MongoParseError")) {
        return "Invalid MongoDB connection settings. Check MONGO_URI.";
    }
    if (causes.some(e => ["ENOTFOUND", "ENODATA", "EAI_AGAIN", "ESERVFAIL"].includes(e.code) ||
        e.syscall === "querySrv" || e.syscall === "queryTxt")) {
        return "MongoDB DNS lookup failed. Check the hostname and DNS settings.";
    }
    if (causes.some(e => ["ETIMEDOUT", "ECONNREFUSED", "ENETUNREACH"].includes(e.code) ||
        ["MongooseServerSelectionError", "MongoServerSelectionError", "MongoNetworkTimeoutError"].includes(e.name))) {
        return "MongoDB unreachable. Check network connectivity and the Atlas IP access list.";
    }
    return "MongoDB connection failed. Check the database configuration and cluster availability.";
}

async function connectToDB() {
    if (!process.env.MONGO_URI?.trim()) {
        throw new Error("MongoDB connection URI is missing. Set MONGO_URI.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    mongoose.connection.on("error", error => console.error(connectionDiagnostic(error)));
    mongoose.connection.on("disconnected", () => console.warn("MongoDB disconnected."));
    mongoose.connection.on("reconnected", () => console.log("MongoDB reconnected."));
    console.log("Connected to Database");
}

module.exports = { connectToDB, connectionDiagnostic };
