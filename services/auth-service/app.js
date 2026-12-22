const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("./swagger");
const pool = require("./db");
const authRoutes = require("./routes/auth.routes");
const { notFoundHandler, errorHandler } = require("./middleware/error-handler");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Проверка состояния сервиса
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    return res.json({ service: "auth-service", status: "ok" });
  } catch (error) {
    console.error("AuthService health check failed:", error);
    return res.status(503).json({
      service: "auth-service",
      status: "database unavailable"
    });
  }
});

// Маршруты аутентификации: Routes → Middleware → Controller → Service → Repository
app.use("/auth", authRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = Number(process.env.PORT || 5001);
app.listen(PORT, () => {
  console.log(`AuthService started on port ${PORT}`);
});
