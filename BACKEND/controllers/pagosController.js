const axios = require("axios").default;
const { DLOCALGO_API_KEY, DLOCALGO_API_SECRET } = process.env;

const generatePayment = async (req, res) => {
  try {
    const { order_id, amount, country } = req.body;

    const data = {
      currency: "USD",
      amount,
      country,
      order_id,
      description: "Resumen Compra",
      success_url: "https://web.compara-seguro.com/pagos",
      back_url: "https://web.compara-seguro.com/back",
      notification_url: "https://web.compara-seguro.com/notifications",
    };

    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${DLOCALGO_API_KEY}:${DLOCALGO_API_SECRET}`,
    };

    const response = await axios.post("https://api-sbx.dlocalgo.com/v1/payments", data, { headers });
    res.send(response.data);
  } catch (error) {
    console.error(error?.response?.data || error);
    res.status(500).send({ error: "Error generando pago" });
  }
};

module.exports = { generatePayment };
