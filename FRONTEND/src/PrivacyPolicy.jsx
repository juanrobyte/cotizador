import React from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import "./terms.css";

const rights = ["Conocer", "Actualizar", "Rectificar", "Suprimir", "Revocar autorización"];

const sections = [
  {
    title: "1. Responsable del tratamiento",
    body: "Tu Marca actúa como responsable o encargado del tratamiento de los datos personales que el usuario suministra al cotizar, comprar, validar vouchers, solicitar soporte o comunicarse con nuestros canales digitales.",
  },
  {
    title: "2. Marco normativo colombiano",
    body: "Esta Política se inspira en los principios de legalidad, finalidad, libertad, veracidad, transparencia, acceso restringido, seguridad y confidencialidad establecidos en la Ley 1581 de 2012, el Decreto 1377 de 2013 y demás normas colombianas aplicables sobre protección de datos personales.",
  },
  {
    title: "3. Datos que recolectamos",
    body: "Podemos recolectar datos de identificación, contacto, información del viaje, fechas, destino, cantidad de viajeros, edades, datos de beneficiarios, contacto de emergencia, correo electrónico, teléfono, información necesaria para emitir vouchers y datos técnicos básicos de navegación.",
  },
  {
    title: "4. Datos de pago",
    body: "Tu Marca no conserva ni almacena datos completos de tarjetas, códigos CVV, claves bancarias ni credenciales de PayPal u otros medios de pago. El procesamiento de pagos se realiza mediante pasarelas o proveedores externos autorizados. Solo podemos conservar referencias transaccionales necesarias, como identificadores de orden, estado del pago, método usado, monto y comprobantes operativos.",
  },
  {
    title: "5. Finalidades del tratamiento",
    body: "Tratamos los datos para generar cotizaciones, comparar planes, gestionar pagos, emitir y enviar vouchers, validar asistencias, prestar soporte, contactar al usuario, cumplir obligaciones legales, prevenir fraude, mantener registros operativos y mejorar la experiencia de la plataforma.",
  },
  {
    title: "6. Autorización del titular",
    body: "Al suministrar sus datos en la plataforma, el usuario autoriza de forma previa, expresa e informada el tratamiento de sus datos personales para las finalidades descritas. Cuando el usuario suministre datos de terceros viajeros, declara contar con autorización para hacerlo.",
  },
  {
    title: "7. Transferencia y transmisión de datos",
    body: "Podemos compartir datos estrictamente necesarios con proveedores de asistencia, aseguradoras, pasarelas de pago, operadores tecnológicos, servicios de correo, soporte, autoridades competentes y aliados que participen en la prestación del servicio contratado.",
  },
  {
    title: "8. Conservación de la información",
    body: "Conservamos los datos durante el tiempo necesario para cumplir las finalidades informadas, gestionar la relación comercial, atender reclamaciones, cumplir obligaciones legales y mantener trazabilidad operativa. Cuando los datos dejen de ser necesarios, se eliminarán, anonimizarán o bloquearán conforme a criterios internos de seguridad.",
  },
  {
    title: "9. Seguridad",
    body: "Aplicamos medidas razonables de seguridad administrativa, técnica y operativa para proteger la información contra acceso no autorizado, pérdida, uso indebido, alteración o divulgación. Ningún sistema es absolutamente infalible, pero trabajamos para reducir riesgos y limitar accesos según necesidad.",
  },
  {
    title: "10. Cookies y tecnologías similares",
    body: "La plataforma puede usar cookies o tecnologías similares para recordar preferencias, medir uso, mejorar rendimiento, analizar navegación y fortalecer seguridad. El usuario puede gestionar cookies desde la configuración de su navegador.",
  },
  {
    title: "11. Derechos del titular",
    body: "El titular puede solicitar conocer, actualizar, rectificar o suprimir sus datos, así como revocar la autorización cuando sea procedente. Algunas solicitudes pueden estar limitadas por obligaciones contractuales, legales, contables, fiscales o de prevención de fraude.",
  },
  {
    title: "12. Canales de atención",
    body: "Para consultas, reclamos o solicitudes relacionadas con datos personales, el titular puede contactar a Tu Marca mediante los canales de atención publicados en la plataforma. La solicitud debe incluir identificación del titular, descripción clara de la petición y datos de contacto para responder.",
  },
  {
    title: "13. Actualizaciones de la política",
    body: "Tu Marca podrá modificar esta Política de Privacidad para reflejar cambios legales, técnicos, comerciales o de operación. La versión vigente estará disponible en la página web.",
  },
];

export default function PrivacyPolicy() {
  return (
    <div className="legal-page">
      <Navbar />

      <section className="legal-hero legal-hero--privacy">
        <div className="legal-hero__inner">
          <span className="legal-kicker">Tratamiento de datos</span>
          <h1>Política de Privacidad</h1>
          <p>
            Cómo recolectamos, usamos, protegemos y conservamos los datos
            personales suministrados en Tu Marca.
          </p>
          <div className="legal-meta">
            <span>Ley 1581 de 2012</span>
            <span>Decreto 1377 de 2013</span>
          </div>
        </div>
      </section>

      <main className="legal-wrap">
        <aside className="legal-summary legal-summary--privacy">
          <h2>Compromiso clave</h2>
          <p>
            No almacenamos datos sensibles de pago como CVV, claves bancarias o
            números completos de tarjeta. Usamos solo la información necesaria
            para cotizar, emitir vouchers y prestar soporte.
          </p>
          <div className="legal-rights">
            {rights.map((right) => (
              <span key={right}>{right}</span>
            ))}
          </div>
        </aside>

        <article className="legal-card">
          {sections.map((section) => (
            <section className="legal-section" key={section.title}>
              <h2>{section.title}</h2>
              <p>{section.body}</p>
            </section>
          ))}

          <div className="legal-note legal-note--privacy">
            Esta política está redactada como base operativa para Colombia. Para
            publicación definitiva, puede ser revisada por asesoría legal según
            la razón social, domicilio y canales oficiales de la compañía.
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
