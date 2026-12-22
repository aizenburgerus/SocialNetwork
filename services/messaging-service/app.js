const express = require("express");
const cors = require("cors");
const pool = require("./db");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("./swagger");
const messagingRoutes = require("./routes/messaging.routes");
const { notFoundHandler, errorHandler } = require("./middleware/error-handler");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    return res.json({ service: "messaging-service", status: "ok" });
  } catch (error) {
    console.error("MessagingService health check failed:", error);
    return res.status(503).json({
      service: "messaging-service",
      status: "database unavailable"
    });
  }
});

app.use("/messages", messagingRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = Number(process.env.PORT || 5004);
app.listen(PORT, () => console.log(`MessagingService started on port ${PORT}`));
