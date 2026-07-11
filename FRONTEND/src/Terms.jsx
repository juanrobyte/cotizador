import React from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import "./terms.css";

const sections = [
  {
    title: "1. Aceptación de los términos",
    body: "Al acceder, cotizar, comparar o comprar servicios a través de Tu Marca, el usuario declara haber leído y aceptado estos Términos y Condiciones. Si no está de acuerdo, debe abstenerse de usar la plataforma.",
  },
  {
    title: "2. Naturaleza del servicio",
    body: "Tu Marca opera como una plataforma digital de comparación, intermediación y gestión comercial de asistencias de viaje y productos relacionados. Las coberturas, exclusiones, límites, vigencias y condiciones finales corresponden al proveedor o aseguradora seleccionada.",
  },
  {
    title: "3. Información suministrada por el usuario",
    body: "El usuario es responsable de entregar información real, completa y actualizada al momento de cotizar, registrar viajeros, seleccionar planes y realizar pagos. Errores en nombres, documentos, edades, fechas, destino o correo pueden afectar la emisión, validez o entrega del voucher.",
  },
  {
    title: "4. Cotizaciones, precios y disponibilidad",
    body: "Los precios, coberturas, promociones y disponibilidad pueden variar según destino, edad de los viajeros, duración del viaje, proveedor, moneda, descuentos aplicables y reglas comerciales vigentes. Una cotización no constituye reserva definitiva hasta la confirmación del pago y emisión correspondiente.",
  },
  {
    title: "5. Pagos y confirmación",
    body: "Los pagos son procesados por pasarelas o proveedores externos autorizados. Tu Marca no almacena datos completos de tarjetas, códigos CVV ni credenciales bancarias. La confirmación del servicio queda sujeta a la aprobación del pago y validación de la transacción.",
  },
  {
    title: "6. Emisión y validación del voucher",
    body: "Una vez confirmado el pago, se genera el voucher y se envía al correo suministrado por el usuario. El usuario puede validar su voucher desde la opción Validar Voucher. La validez del servicio depende de las fechas del viaje, estado del voucher, condiciones del proveedor y ausencia de anulaciones.",
  },
  {
    title: "7. Cambios, anulaciones y reembolsos",
    body: "Las solicitudes de cambio, anulación o reembolso están sujetas a las políticas del proveedor, condiciones del plan contratado, estado del voucher, tiempos de solicitud y normativa aplicable. Tu Marca podrá acompañar la gestión, pero la aprobación final puede depender de terceros.",
  },
  {
    title: "8. Uso permitido de la plataforma",
    body: "El usuario se compromete a no usar la plataforma para fines fraudulentos, ilegales, automatizados no autorizados, suplantación de identidad, alteración de información, ataques informáticos o cualquier conducta que afecte la operación, seguridad o reputación de Tu Marca.",
  },
  {
    title: "9. Propiedad intelectual",
    body: "La marca, diseño, contenidos, textos, imágenes, interfaces, software, logotipos y demás elementos de la plataforma pertenecen a Tu Marca o a sus licenciantes. No se autoriza su reproducción, modificación o explotación sin autorización previa y por escrito.",
  },
  {
    title: "10. Responsabilidad y limitaciones",
    body: "Tu Marca procura mantener la información actualizada y la plataforma disponible; sin embargo, no garantiza ausencia total de errores, interrupciones o fallas técnicas. La responsabilidad por la prestación médica, asistencia, cobertura o indemnización corresponde al proveedor del plan contratado según sus condiciones.",
  },
  {
    title: "11. Comunicaciones",
    body: "El usuario acepta recibir comunicaciones relacionadas con cotizaciones, pagos, vouchers, soporte, validaciones, cambios operativos y servicio al cliente por correo electrónico, teléfono, WhatsApp u otros canales suministrados durante el proceso.",
  },
  {
    title: "12. Ley aplicable",
    body: "Estos términos se interpretarán conforme a las normas aplicables al servicio contratado y a la operación comercial de Tu Marca. Cuando corresponda por tratamiento de datos personales de usuarios en Colombia, se aplicarán las disposiciones de la Ley 1581 de 2012, Decreto 1377 de 2013 y normas complementarias.",
  },
];

export default function Terms() {
  return (
    <div className="legal-page">
      <Navbar />

      <section className="legal-hero">
        <div className="legal-hero__inner">
          <span className="legal-kicker">Información legal</span>
          <h1>Términos y Condiciones</h1>
          <p>
            Reglas de uso de la plataforma, proceso de cotización, compra,
            emisión de voucher y responsabilidades del servicio.
          </p>
          <div className="legal-meta">
            <span>Tu Marca</span>
            <span>Última actualización: 2026</span>
          </div>
        </div>
      </section>

      <main className="legal-wrap">
        <aside className="legal-summary">
          <h2>Resumen</h2>
          <p>
            Tu Marca facilita la comparación y compra de asistencias de
            viaje. La cobertura final depende del plan y proveedor seleccionado.
          </p>
          <a href="/politicas-privacidad">Ver Política de Privacidad</a>
        </aside>

        <article className="legal-card">
          {sections.map((section) => (
            <section className="legal-section" key={section.title}>
              <h2>{section.title}</h2>
              <p>{section.body}</p>
            </section>
          ))}

          <div className="legal-note">
            <strong>Nota:</strong> este documento es informativo y podrá ser
            actualizado para reflejar cambios legales, comerciales o técnicos de
            la plataforma.
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
