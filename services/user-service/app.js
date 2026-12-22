const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const pool = require("./db");
const { startUserRegisteredConsumer } = require("./events");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("./swagger");
const userRoutes = require("./routes/user.routes");
const { notFoundHandler, errorHandler } = require("./middleware/error-handler");

const app = express();
const PORT = Number(process.env.PORT || 5002);
const UPLOAD_DIR = path.join(__dirname, "uploads");

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.use("/uploads", express.static(UPLOAD_DIR, {
  dotfiles: "deny",
  index: false,
  fallthrough: false,
  setHeaders(res) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=86400");
  }
}));

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    return res.json({ service: "user-service", status: "ok" });
  } catch (error) {
    console.error("UserService health check failed:", error);
    return res.status(503).json({ service: "user-service", status: "database unavailable" });
  }
});

app.use("/users", userRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => console.log(`UserService started on port ${PORT}`));
startUserRegisteredConsumer().catch(error => console.error("UserRegistered consumer stopped:", error));
