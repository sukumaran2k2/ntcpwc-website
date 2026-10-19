export const metadata = { title: 'Terms of Use', description: 'NTCPWC website terms of use.' };
export default function TermsOfUsePage() {
  return (
    <div className="policy-page">
      <section className="page-hero"><h1>Terms of Use</h1></section>
      <div className="container page-content rich-text">
        <p>By accessing the NTCPWC website, you agree to these terms.</p>
        <h2>Intellectual Property</h2>
        <p>All content on this website is the property of NTCPWC / IIT Madras. Reproduction requires written permission.</p>
        <h2>Disclaimer</h2>
        <p>Information is provided in good faith. NTCPWC makes no warranties about completeness or accuracy.</p>
        <h2>Governing Law</h2>
        <p>These terms are governed by the laws of India. Disputes shall be subject to the jurisdiction of courts in Chennai.</p>
      </div>
    </div>
  );
}
